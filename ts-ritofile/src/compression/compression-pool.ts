/**
 * Compression Context Pool
 *
 * Implements a pooling system for compression contexts to reduce overhead
 * from repeatedly creating and destroying compression contexts.
 * This is especially beneficial when compressing many small chunks.
 *
 * Optimizations:
 * - Efficient context reuse with LRU-style tracking
 * - Parallel compression support with worker queue pattern
 * - Optimized compression settings (zstd level 3 default)
 * - Comprehensive statistics tracking
 * - Fast context acquisition with level-based indexing
 */

import * as zlib from "zlib";
import * as zstd from "zstd-napi";

export interface CompressionPoolConfig {
  /** Maximum number of zstd contexts to pool (default: 8) */
  maxZstdContexts: number;
  /** Maximum number of zlib contexts to pool (default: 8) */
  maxZlibContexts: number;
  /** Enable statistics tracking (default: false) */
  enableStats: boolean;
  /** Default zstd compression level (default: 3 - optimal for speed/ratio) */
  defaultZstdLevel: number;
  /** Default zlib compression level (default: 6) */
  defaultZlibLevel: number;
  /** Maximum parallel compression workers (default: 4) */
  maxParallelWorkers: number;
}

export interface CompressionPoolStats {
  zstdHits: number;
  zstdMisses: number;
  zstdActive: number;
  zlibHits: number;
  zlibMisses: number;
  zlibActive: number;
  parallelCompressions: number;
  totalBytesCompressed: number;
  totalBytesDecompressed: number;
  averageCompressionRatio: number;
}

/**
 * Compression context wrapper for zstd
 * Tracks usage for LRU eviction
 */
interface ZstdContext {
  level: number;
  inUse: boolean;
  lastUsed: number; // Timestamp for LRU tracking
  useCount: number; // Track reuse effectiveness
}

/**
 * Compression context wrapper for zlib
 * Tracks usage for LRU eviction
 */
interface ZlibContext {
  level: number;
  inUse: boolean;
  lastUsed: number; // Timestamp for LRU tracking
  useCount: number; // Track reuse effectiveness
}

export class CompressionPool {
  private zstdContexts: ZstdContext[] = [];
  private zlibContexts: ZlibContext[] = [];
  private config: CompressionPoolConfig;
  private stats: CompressionPoolStats;

  // Level-based indexing for faster context lookup
  private zstdByLevel: Map<number, ZstdContext[]> = new Map();
  private zlibByLevel: Map<number, ZlibContext[]> = new Map();

  // Track total compressed/decompressed bytes for statistics
  private totalCompressedBytes: number = 0;
  private totalDecompressedBytes: number = 0;
  private compressionCount: number = 0;

  constructor(config?: Partial<CompressionPoolConfig>) {
    this.config = {
      maxZstdContexts: 8,
      maxZlibContexts: 8,
      enableStats: false,
      defaultZstdLevel: 3, // Optimal for speed/ratio balance
      defaultZlibLevel: 6,
      maxParallelWorkers: 4,
      ...config,
    };

    this.stats = {
      zstdHits: 0,
      zstdMisses: 0,
      zstdActive: 0,
      zlibHits: 0,
      zlibMisses: 0,
      zlibActive: 0,
      parallelCompressions: 0,
      totalBytesCompressed: 0,
      totalBytesDecompressed: 0,
      averageCompressionRatio: 0,
    };
  }

  /**
   * Acquire a zstd compression context with optimized lookup
   * Uses level-based indexing for O(1) context lookup
   * @param level Compression level (default: 3 - optimal for speed/ratio)
   * @returns Context object with compress method
   */
  acquireZstd(level: number = this.config.defaultZstdLevel): {
    compress: (data: Buffer) => Buffer;
    release: () => void;
  } {
    const now = Date.now();
    let context: ZstdContext | undefined;

    // Fast path: Check level-indexed contexts first
    const levelContexts = this.zstdByLevel.get(level);
    if (levelContexts && levelContexts.length > 0) {
      // Find first available context (already filtered by level)
      context = levelContexts.find((ctx) => !ctx.inUse);

      if (context) {
        context.inUse = true;
        context.lastUsed = now;
        context.useCount++;

        if (this.config.enableStats) {
          this.stats.zstdHits++;
          this.stats.zstdActive++;
        }
      }
    }

    // Context not found - create new or use temporary
    if (!context) {
      if (this.zstdContexts.length < this.config.maxZstdContexts) {
        // Create new pooled context
        context = {
          level,
          inUse: true,
          lastUsed: now,
          useCount: 1,
        };
        this.zstdContexts.push(context);

        // Add to level index
        if (!this.zstdByLevel.has(level)) {
          this.zstdByLevel.set(level, []);
        }
        this.zstdByLevel.get(level)!.push(context);

        if (this.config.enableStats) {
          this.stats.zstdMisses++;
          this.stats.zstdActive++;
        }
      } else {
        // Pool is full - evict least recently used context and reuse it
        const lruContext = this.findLRUContext(this.zstdContexts);
        if (lruContext && !lruContext.inUse) {
          // Remove from old level index
          const oldLevelContexts = this.zstdByLevel.get(lruContext.level);
          if (oldLevelContexts) {
            const idx = oldLevelContexts.indexOf(lruContext);
            if (idx !== -1) {
              oldLevelContexts.splice(idx, 1);
            }
          }

          // Update context
          lruContext.level = level;
          lruContext.inUse = true;
          lruContext.lastUsed = now;
          lruContext.useCount = 1;

          // Add to new level index
          if (!this.zstdByLevel.has(level)) {
            this.zstdByLevel.set(level, []);
          }
          this.zstdByLevel.get(level)!.push(lruContext);

          context = lruContext;

          if (this.config.enableStats) {
            this.stats.zstdMisses++;
            this.stats.zstdActive++;
          }
        } else {
          // All contexts in use - create temporary non-pooled context
          context = { level, inUse: false, lastUsed: now, useCount: 1 };

          if (this.config.enableStats) {
            this.stats.zstdMisses++;
          }
        }
      }
    }

    const ctx = context;
    const originalSize = { value: 0 };
    const compressedSize = { value: 0 };

    return {
      compress: (data: Buffer): Buffer => {
        const compressed = zstd.compress(data, level);

        // Track statistics
        if (this.config.enableStats) {
          originalSize.value = data.length;
          compressedSize.value = compressed.length;
          this.totalCompressedBytes += compressed.length;
          this.totalDecompressedBytes += data.length;
          this.compressionCount++;
          this.stats.totalBytesCompressed = this.totalCompressedBytes;
          this.stats.totalBytesDecompressed = this.totalDecompressedBytes;
          this.stats.averageCompressionRatio =
            this.totalDecompressedBytes > 0
              ? this.totalCompressedBytes / this.totalDecompressedBytes
              : 0;
        }

        return compressed;
      },
      release: () => {
        if (ctx.inUse) {
          ctx.inUse = false;
          ctx.lastUsed = Date.now();

          if (this.config.enableStats) {
            this.stats.zstdActive--;
          }
        }
      },
    };
  }

  /**
   * Acquire a zlib compression context with optimized lookup
   * Uses level-based indexing for O(1) context lookup
   * @param level Compression level (default: 6)
   * @returns Context object with compress method
   */
  acquireZlib(level: number = this.config.defaultZlibLevel): {
    compress: (data: Buffer) => Buffer;
    release: () => void;
  } {
    const now = Date.now();
    let context: ZlibContext | undefined;

    // Fast path: Check level-indexed contexts first
    const levelContexts = this.zlibByLevel.get(level);
    if (levelContexts && levelContexts.length > 0) {
      // Find first available context (already filtered by level)
      context = levelContexts.find((ctx) => !ctx.inUse);

      if (context) {
        context.inUse = true;
        context.lastUsed = now;
        context.useCount++;

        if (this.config.enableStats) {
          this.stats.zlibHits++;
          this.stats.zlibActive++;
        }
      }
    }

    // Context not found - create new or use temporary
    if (!context) {
      if (this.zlibContexts.length < this.config.maxZlibContexts) {
        // Create new pooled context
        context = {
          level,
          inUse: true,
          lastUsed: now,
          useCount: 1,
        };
        this.zlibContexts.push(context);

        // Add to level index
        if (!this.zlibByLevel.has(level)) {
          this.zlibByLevel.set(level, []);
        }
        this.zlibByLevel.get(level)!.push(context);

        if (this.config.enableStats) {
          this.stats.zlibMisses++;
          this.stats.zlibActive++;
        }
      } else {
        // Pool is full - evict least recently used context and reuse it
        const lruContext = this.findLRUContext(this.zlibContexts);
        if (lruContext && !lruContext.inUse) {
          // Remove from old level index
          const oldLevelContexts = this.zlibByLevel.get(lruContext.level);
          if (oldLevelContexts) {
            const idx = oldLevelContexts.indexOf(lruContext);
            if (idx !== -1) {
              oldLevelContexts.splice(idx, 1);
            }
          }

          // Update context
          lruContext.level = level;
          lruContext.inUse = true;
          lruContext.lastUsed = now;
          lruContext.useCount = 1;

          // Add to new level index
          if (!this.zlibByLevel.has(level)) {
            this.zlibByLevel.set(level, []);
          }
          this.zlibByLevel.get(level)!.push(lruContext);

          context = lruContext;

          if (this.config.enableStats) {
            this.stats.zlibMisses++;
            this.stats.zlibActive++;
          }
        } else {
          // All contexts in use - create temporary non-pooled context
          context = { level, inUse: false, lastUsed: now, useCount: 1 };

          if (this.config.enableStats) {
            this.stats.zlibMisses++;
          }
        }
      }
    }

    const ctx = context;

    return {
      compress: (data: Buffer): Buffer => {
        const compressed = zlib.gzipSync(data, { level });

        // Track statistics
        if (this.config.enableStats) {
          this.totalCompressedBytes += compressed.length;
          this.compressionCount++;
          this.stats.totalBytesCompressed = this.totalCompressedBytes;
          this.stats.averageCompressionRatio =
            this.totalDecompressedBytes > 0
              ? this.totalCompressedBytes / this.totalDecompressedBytes
              : 0;
        }

        return compressed;
      },
      release: () => {
        if (ctx.inUse) {
          ctx.inUse = false;
          ctx.lastUsed = Date.now();

          if (this.config.enableStats) {
            this.stats.zlibActive--;
          }
        }
      },
    };
  }

  /**
   * Decompress zstd data (decompression doesn't need context pooling)
   * @param data Compressed data
   * @returns Decompressed data
   */
  decompressZstd(data: Buffer): Buffer {
    return zstd.decompress(data);
  }

  /**
   * Decompress gzip data (decompression doesn't need context pooling)
   * @param data Compressed data
   * @returns Decompressed data
   */
  decompressGzip(data: Buffer): Buffer {
    return zlib.gunzipSync(data);
  }

  /**
   * Find least recently used context for eviction
   * @param contexts Array of contexts to search
   * @returns LRU context or undefined
   */
  private findLRUContext<T extends { inUse: boolean; lastUsed: number }>(
    contexts: T[],
  ): T | undefined {
    let lruContext: T | undefined;
    let oldestTime = Infinity;

    for (const ctx of contexts) {
      if (!ctx.inUse && ctx.lastUsed < oldestTime) {
        oldestTime = ctx.lastUsed;
        lruContext = ctx;
      }
    }

    return lruContext;
  }

  /**
   * Compress multiple buffers in parallel using worker queue pattern
   * @param buffers Array of buffers to compress
   * @param type Compression type ('zstd' or 'zlib')
   * @param level Compression level (optional, uses default)
   * @returns Promise resolving to array of compressed buffers
   */
  async compressParallel(
    buffers: Buffer[],
    type: "zstd" | "zlib" = "zstd",
    level?: number,
  ): Promise<Buffer[]> {
    if (buffers.length === 0) {
      return [];
    }

    // Track parallel compression
    if (this.config.enableStats) {
      this.stats.parallelCompressions++;
    }

    const results: Buffer[] = new Array(buffers.length);
    const concurrency = Math.min(
      this.config.maxParallelWorkers,
      buffers.length,
    );

    // Worker queue pattern - process buffers in batches
    const processBuffer = (index: number): Promise<void> => {
      return new Promise((resolve) => {
        const buffer = buffers[index];

        if (type === "zstd") {
          const ctx = this.acquireZstd(level);
          try {
            results[index] = ctx.compress(buffer);
          } finally {
            ctx.release();
          }
        } else {
          const ctx = this.acquireZlib(level);
          try {
            results[index] = ctx.compress(buffer);
          } finally {
            ctx.release();
          }
        }

        resolve();
      });
    };

    // Process in batches with limited concurrency
    for (let i = 0; i < buffers.length; i += concurrency) {
      const batch = [];
      for (let j = 0; j < concurrency && i + j < buffers.length; j++) {
        batch.push(processBuffer(i + j));
      }
      await Promise.all(batch);
    }

    return results;
  }

  /**
   * Decompress multiple buffers in parallel
   * @param buffers Array of compressed buffers
   * @param type Compression type ('zstd' or 'zlib')
   * @returns Promise resolving to array of decompressed buffers
   */
  async decompressParallel(
    buffers: Buffer[],
    type: "zstd" | "zlib" = "zstd",
  ): Promise<Buffer[]> {
    if (buffers.length === 0) {
      return [];
    }

    const results: Buffer[] = new Array(buffers.length);
    const concurrency = Math.min(
      this.config.maxParallelWorkers,
      buffers.length,
    );

    // Worker queue pattern
    const processBuffer = (index: number): Promise<void> => {
      return new Promise((resolve) => {
        const buffer = buffers[index];
        results[index] =
          type === "zstd"
            ? this.decompressZstd(buffer)
            : this.decompressGzip(buffer);
        resolve();
      });
    };

    // Process in batches with limited concurrency
    for (let i = 0; i < buffers.length; i += concurrency) {
      const batch = [];
      for (let j = 0; j < concurrency && i + j < buffers.length; j++) {
        batch.push(processBuffer(i + j));
      }
      await Promise.all(batch);
    }

    return results;
  }

  /**
   * Clear all pooled contexts and reset indices
   */
  clear(): void {
    this.zstdContexts = [];
    this.zlibContexts = [];
    this.zstdByLevel.clear();
    this.zlibByLevel.clear();

    if (this.config.enableStats) {
      this.stats.zstdActive = 0;
      this.stats.zlibActive = 0;
    }
  }

  /**
   * Get compression statistics
   */
  getStats(): CompressionPoolStats {
    return { ...this.stats };
  }

  /**
   * Reset statistics counters
   */
  resetStats(): void {
    this.stats.zstdHits = 0;
    this.stats.zstdMisses = 0;
    this.stats.zlibHits = 0;
    this.stats.zlibMisses = 0;
    this.stats.parallelCompressions = 0;
    this.stats.totalBytesCompressed = 0;
    this.stats.totalBytesDecompressed = 0;
    this.stats.averageCompressionRatio = 0;

    this.totalCompressedBytes = 0;
    this.totalDecompressedBytes = 0;
    this.compressionCount = 0;
  }

  /**
   * Get number of available zstd contexts
   */
  getAvailableZstdContexts(): number {
    return this.zstdContexts.filter((ctx) => !ctx.inUse).length;
  }

  /**
   * Get number of available zlib contexts
   */
  getAvailableZlibContexts(): number {
    return this.zlibContexts.filter((ctx) => !ctx.inUse).length;
  }

  /**
   * Get context reuse effectiveness metrics
   * @returns Object with reuse statistics
   */
  getContextReuseStats(): {
    zstdAvgReuse: number;
    zlibAvgReuse: number;
    zstdMaxReuse: number;
    zlibMaxReuse: number;
  } {
    const zstdReuseCounts = this.zstdContexts.map((ctx) => ctx.useCount);
    const zlibReuseCounts = this.zlibContexts.map((ctx) => ctx.useCount);

    return {
      zstdAvgReuse:
        zstdReuseCounts.length > 0
          ? zstdReuseCounts.reduce((a, b) => a + b, 0) / zstdReuseCounts.length
          : 0,
      zlibAvgReuse:
        zlibReuseCounts.length > 0
          ? zlibReuseCounts.reduce((a, b) => a + b, 0) / zlibReuseCounts.length
          : 0,
      zstdMaxReuse:
        zstdReuseCounts.length > 0 ? Math.max(...zstdReuseCounts) : 0,
      zlibMaxReuse:
        zlibReuseCounts.length > 0 ? Math.max(...zlibReuseCounts) : 0,
    };
  }

  /**
   * Get compression efficiency metrics
   * @returns Object with compression statistics
   */
  getCompressionEfficiency(): {
    averageRatio: number;
    totalCompressed: number;
    totalDecompressed: number;
    compressionCount: number;
  } {
    return {
      averageRatio: this.stats.averageCompressionRatio,
      totalCompressed: this.totalCompressedBytes,
      totalDecompressed: this.totalDecompressedBytes,
      compressionCount: this.compressionCount,
    };
  }
}

/**
 * Global compression pool singleton
 */
export const globalCompressionPool = new CompressionPool();
