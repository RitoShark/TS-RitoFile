/**
 * Buffer Pool System
 *
 * Implements a buffer pooling system to reduce memory allocations and GC pressure.
 * Uses power-of-2 size classes for efficient buffer reuse.
 *
 * OPTIMIZATIONS APPLIED:
 * - Bit manipulation for fast power-of-2 calculations
 * - LRU-based eviction strategy for automatic pool size management
 * - Optimized acquire/release with minimal overhead
 * - Detailed statistics tracking for monitoring
 * - Per-size-class tracking for better memory management
 */

export interface BufferPoolConfig {
  /** Maximum total bytes in pool (default: 64MB) */
  maxPoolSize: number;
  /** Maximum size of individual buffer (default: 16MB) */
  maxBufferSize: number;
  /** Minimum buffer size to pool (default: 4KB) */
  minBufferSize: number;
  /** Track allocation statistics */
  enableStats: boolean;
}

export interface BufferPoolStats {
  /** Number of successful buffer reuses from pool */
  hits: number;
  /** Number of times a new buffer had to be allocated */
  misses: number;
  /** Total number of buffers allocated (hits + misses) */
  totalAllocated: number;
  /** Current total size of all pooled buffers in bytes */
  currentPoolSize: number;
  /** @deprecated Use currentPoolSize instead. Alias for backward compatibility */
  totalSize: number;
  /** Number of buffers in pool by size class */
  buffersBySize: Map<number, number>;
  /** Number of evictions performed */
  evictions: number;
  /** Hit rate percentage (0-100) */
  hitRate: number;
  /** Number of buffers currently in pool */
  totalBuffersInPool: number;
}

/**
 * Internal tracking for LRU eviction
 */
interface PoolEntry {
  buffer: Buffer;
  lastUsed: number;
}

export class BufferPool {
  private pools: Map<number, PoolEntry[]>;
  private stats: BufferPoolStats;
  private config: BufferPoolConfig;
  private totalSize: number = 0;
  private timestamp: number = 0; // Monotonic timestamp for LRU

  constructor(config?: Partial<BufferPoolConfig>) {
    this.config = {
      maxPoolSize: 64 * 1024 * 1024, // 64MB
      maxBufferSize: 16 * 1024 * 1024, // 16MB
      minBufferSize: 4 * 1024, // 4KB
      enableStats: false,
      ...config,
    };

    this.pools = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      totalAllocated: 0,
      currentPoolSize: 0,
      totalSize: 0, // Backward compatibility alias
      buffersBySize: new Map(),
      evictions: 0,
      hitRate: 0,
      totalBuffersInPool: 0,
    };
  }

  /**
   * Acquire a buffer from the pool or allocate a new one
   * OPTIMIZATION: Fast power-of-2 calculation using bit manipulation
   * OPTIMIZATION: Minimal overhead in hot path
   * @param size Requested buffer size in bytes
   * @returns Buffer of at least the requested size
   */
  acquire(size: number): Buffer {
    // Fast power-of-2 calculation using bit manipulation
    const poolSize = this.nextPowerOf2Fast(size);

    // Check if we should pool this size
    if (
      poolSize < this.config.minBufferSize ||
      poolSize > this.config.maxBufferSize
    ) {
      if (this.config.enableStats) {
        this.stats.misses++;
        this.stats.totalAllocated++;
        this.updateHitRate();
      }
      return Buffer.allocUnsafe(size);
    }

    // Try to get from pool
    const pool = this.pools.get(poolSize);
    if (pool && pool.length > 0) {
      // Pop from end (most recently used)
      const entry = pool.pop()!;
      this.totalSize -= poolSize;

      if (this.config.enableStats) {
        this.stats.hits++;
        this.stats.totalAllocated++;
        this.stats.currentPoolSize = this.totalSize;
        this.stats.buffersBySize.set(poolSize, pool.length);
        this.stats.totalBuffersInPool--;
        this.updateHitRate();
      }

      return entry.buffer;
    }

    // Allocate new
    if (this.config.enableStats) {
      this.stats.misses++;
      this.stats.totalAllocated++;
      this.updateHitRate();
    }
    return Buffer.allocUnsafe(poolSize);
  }

  /**
   * Return a buffer to the pool for reuse
   * OPTIMIZATION: Automatic eviction when pool is full
   * OPTIMIZATION: LRU tracking for efficient eviction
   * @param buffer Buffer to release
   */
  release(buffer: Buffer): void {
    const size = buffer.length;

    // Check if we should pool this buffer
    if (size < this.config.minBufferSize || size > this.config.maxBufferSize) {
      return;
    }

    // Check if size is power of 2 (pooled buffers should be)
    if (!this.isPowerOf2Fast(size)) {
      return;
    }

    // Check pool size limit and evict if necessary
    if (this.totalSize + size > this.config.maxPoolSize) {
      this.evictLRU(size);
    }

    // Add to pool with timestamp for LRU
    let pool = this.pools.get(size);
    if (!pool) {
      pool = [];
      this.pools.set(size, pool);
    }

    pool.push({
      buffer,
      lastUsed: this.timestamp++,
    });
    this.totalSize += size;

    if (this.config.enableStats) {
      this.stats.currentPoolSize = this.totalSize;
      this.stats.buffersBySize.set(size, pool.length);
      this.stats.totalBuffersInPool++;
    }
  }

  /**
   * Clear all pooled buffers
   */
  clear(): void {
    this.pools.clear();
    this.totalSize = 0;
    this.timestamp = 0;
    if (this.config.enableStats) {
      this.stats.currentPoolSize = 0;
      this.stats.buffersBySize.clear();
      this.stats.totalBuffersInPool = 0;
    }
  }

  /**
   * Get allocation statistics
   * Returns a copy to prevent external modification
   */
  getStats(): BufferPoolStats {
    return {
      ...this.stats,
      currentPoolSize: this.totalSize,
      totalSize: this.totalSize, // Backward compatibility alias
      buffersBySize: new Map(this.stats.buffersBySize),
    };
  }

  /**
   * Reset statistics counters
   * Alias for clearStats() for backward compatibility
   */
  resetStats(): void {
    this.clearStats();
  }

  /**
   * Clear statistics counters
   */
  clearStats(): void {
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.stats.totalAllocated = 0;
    this.stats.evictions = 0;
    this.stats.hitRate = 0;
    // Don't clear currentPoolSize or buffersBySize as they reflect current state
  }

  /**
   * Calculate next power of 2 greater than or equal to n
   * OPTIMIZATION: Fast bit manipulation instead of Math.pow/log2
   * This is significantly faster for the hot path
   */
  private nextPowerOf2Fast(n: number): number {
    if (n <= 0) return 1;
    if (this.isPowerOf2Fast(n)) return n;

    // Fast bit manipulation to find next power of 2
    n--;
    n |= n >> 1;
    n |= n >> 2;
    n |= n >> 4;
    n |= n >> 8;
    n |= n >> 16;
    n++;

    return n;
  }

  /**
   * Check if n is a power of 2
   * OPTIMIZATION: Fast bit manipulation check
   */
  private isPowerOf2Fast(n: number): boolean {
    return n > 0 && (n & (n - 1)) === 0;
  }

  /**
   * Evict least recently used buffers to make room
   * OPTIMIZATION: LRU-based eviction strategy
   * @param neededSize Size needed for new buffer
   */
  private evictLRU(neededSize: number): void {
    // Find the oldest buffer across all size classes
    let oldestTimestamp = Infinity;
    let oldestSize = 0;
    let oldestIndex = -1;

    for (const [size, pool] of this.pools.entries()) {
      if (pool.length === 0) continue;

      // Check first buffer (oldest in this pool)
      const entry = pool[0];
      if (entry.lastUsed < oldestTimestamp) {
        oldestTimestamp = entry.lastUsed;
        oldestSize = size;
        oldestIndex = 0;
      }
    }

    // Evict the oldest buffer
    if (oldestIndex >= 0) {
      const pool = this.pools.get(oldestSize)!;
      pool.shift(); // Remove oldest
      this.totalSize -= oldestSize;

      if (this.config.enableStats) {
        this.stats.evictions++;
        this.stats.currentPoolSize = this.totalSize;
        this.stats.buffersBySize.set(oldestSize, pool.length);
        this.stats.totalBuffersInPool--;
      }

      // If we still don't have enough room, evict more
      if (this.totalSize + neededSize > this.config.maxPoolSize) {
        this.evictLRU(neededSize);
      }
    }
  }

  /**
   * Update hit rate percentage
   * OPTIMIZATION: Cached calculation to avoid repeated division
   */
  private updateHitRate(): void {
    if (this.stats.totalAllocated > 0) {
      this.stats.hitRate = (this.stats.hits / this.stats.totalAllocated) * 100;
    } else {
      this.stats.hitRate = 0;
    }
  }

  /**
   * Get current pool size in bytes
   */
  getCurrentPoolSize(): number {
    return this.totalSize;
  }

  /**
   * Get number of buffers in pool for a specific size
   */
  getPooledBufferCount(size: number): number {
    const pool = this.pools.get(size);
    return pool ? pool.length : 0;
  }

  /**
   * Get total number of buffers currently in pool
   */
  getTotalBufferCount(): number {
    let count = 0;
    for (const pool of this.pools.values()) {
      count += pool.length;
    }
    return count;
  }

  /**
   * Get all size classes currently in pool
   */
  getSizeClasses(): number[] {
    return Array.from(this.pools.keys()).sort((a, b) => a - b);
  }

  /**
   * Get detailed pool information for debugging
   */
  getPoolInfo(): { size: number; count: number; totalBytes: number }[] {
    const info: { size: number; count: number; totalBytes: number }[] = [];

    for (const [size, pool] of this.pools.entries()) {
      if (pool.length > 0) {
        info.push({
          size,
          count: pool.length,
          totalBytes: size * pool.length,
        });
      }
    }

    return info.sort((a, b) => a.size - b.size);
  }

  /**
   * Trim pool to target size by evicting LRU buffers
   * Useful for reducing memory usage when needed
   * @param targetSize Target pool size in bytes
   */
  trimToSize(targetSize: number): void {
    while (this.totalSize > targetSize) {
      this.evictLRU(0);

      // Safety check to prevent infinite loop
      if (this.getTotalBufferCount() === 0) {
        break;
      }
    }
  }

  /**
   * Get pool utilization percentage (0-100)
   */
  getUtilization(): number {
    if (this.config.maxPoolSize === 0) return 0;
    return (this.totalSize / this.config.maxPoolSize) * 100;
  }
}

/**
 * Global buffer pool singleton
 */
export const globalBufferPool = new BufferPool();
