/**
 * Tests for Compression Pool
 */

import { CompressionPool } from "../compression-pool";

describe("CompressionPool", () => {
  let pool: CompressionPool;

  beforeEach(() => {
    pool = new CompressionPool({
      maxZstdContexts: 4,
      maxZlibContexts: 4,
      enableStats: true,
    });
  });

  afterEach(() => {
    pool.clear();
  });

  describe("zstd compression", () => {
    it("should acquire and release zstd context", () => {
      const testData = Buffer.from("Hello, World! ".repeat(100));

      const ctx = pool.acquireZstd(3);
      const compressed = ctx.compress(testData);
      ctx.release();

      expect(compressed).toBeDefined();
      expect(compressed.length).toBeLessThan(testData.length);
    });

    it("should reuse zstd contexts", () => {
      const testData = Buffer.from("Test data");

      // First acquisition
      const ctx1 = pool.acquireZstd(3);
      ctx1.compress(testData);
      ctx1.release();

      // Second acquisition should reuse context
      const ctx2 = pool.acquireZstd(3);
      ctx2.compress(testData);
      ctx2.release();

      const stats = pool.getStats();
      expect(stats.zstdHits).toBeGreaterThan(0);
    });

    it("should track statistics", () => {
      const testData = Buffer.from("Test data");

      const ctx = pool.acquireZstd(3);
      ctx.compress(testData);
      ctx.release();

      const stats = pool.getStats();
      expect(stats.zstdMisses).toBeGreaterThan(0);
      expect(stats.zstdActive).toBe(0);
    });
  });

  describe("zlib compression", () => {
    it("should acquire and release zlib context", () => {
      const testData = Buffer.from("Hello, World! ".repeat(100));

      const ctx = pool.acquireZlib(6);
      const compressed = ctx.compress(testData);
      ctx.release();

      expect(compressed).toBeDefined();
      expect(compressed.length).toBeLessThan(testData.length);
    });

    it("should reuse zlib contexts", () => {
      const testData = Buffer.from("Test data");

      // First acquisition
      const ctx1 = pool.acquireZlib(6);
      ctx1.compress(testData);
      ctx1.release();

      // Second acquisition should reuse context
      const ctx2 = pool.acquireZlib(6);
      ctx2.compress(testData);
      ctx2.release();

      const stats = pool.getStats();
      expect(stats.zlibHits).toBeGreaterThan(0);
    });
  });

  describe("decompression", () => {
    it("should decompress zstd data", () => {
      const testData = Buffer.from("Hello, World! ".repeat(100));

      const ctx = pool.acquireZstd(3);
      const compressed = ctx.compress(testData);
      ctx.release();

      const decompressed = pool.decompressZstd(compressed);
      expect(decompressed.equals(testData)).toBe(true);
    });

    it("should decompress gzip data", () => {
      const testData = Buffer.from("Hello, World! ".repeat(100));

      const ctx = pool.acquireZlib(6);
      const compressed = ctx.compress(testData);
      ctx.release();

      const decompressed = pool.decompressGzip(compressed);
      expect(decompressed.equals(testData)).toBe(true);
    });
  });

  describe("pool management", () => {
    it("should clear all contexts", () => {
      const testData = Buffer.from("Test data");

      const ctx = pool.acquireZstd(3);
      ctx.compress(testData);
      ctx.release();

      pool.clear();

      expect(pool.getAvailableZstdContexts()).toBe(0);
      expect(pool.getAvailableZlibContexts()).toBe(0);
    });

    it("should reset statistics", () => {
      const testData = Buffer.from("Test data");

      const ctx = pool.acquireZstd(3);
      ctx.compress(testData);
      ctx.release();

      pool.resetStats();

      const stats = pool.getStats();
      expect(stats.zstdHits).toBe(0);
      expect(stats.zstdMisses).toBe(0);
    });

    it("should respect max context limits", () => {
      const testData = Buffer.from("Test data");
      const contexts = [];

      // Acquire more contexts than the limit
      for (let i = 0; i < 6; i++) {
        contexts.push(pool.acquireZstd(3));
      }

      // Release all
      for (const ctx of contexts) {
        ctx.release();
      }

      // Pool should only have maxZstdContexts (4)
      expect(pool.getAvailableZstdContexts()).toBeLessThanOrEqual(4);
    });
  });

  describe("parallel compression", () => {
    it("should compress multiple buffers in parallel (zstd)", async () => {
      const buffers = [
        Buffer.from("Test data 1"),
        Buffer.from("Test data 2"),
        Buffer.from("Test data 3"),
        Buffer.from("Test data 4"),
      ];

      const compressed = await pool.compressParallel(buffers, "zstd", 3);

      expect(compressed).toHaveLength(4);
      for (let i = 0; i < compressed.length; i++) {
        expect(compressed[i]).toBeDefined();
        expect(compressed[i].length).toBeGreaterThan(0);

        // Verify decompression
        const decompressed = pool.decompressZstd(compressed[i]);
        expect(decompressed.equals(buffers[i])).toBe(true);
      }
    });

    it("should compress multiple buffers in parallel (zlib)", async () => {
      const buffers = [
        Buffer.from("Test data 1"),
        Buffer.from("Test data 2"),
        Buffer.from("Test data 3"),
      ];

      const compressed = await pool.compressParallel(buffers, "zlib", 6);

      expect(compressed).toHaveLength(3);
      for (let i = 0; i < compressed.length; i++) {
        expect(compressed[i]).toBeDefined();

        // Verify decompression
        const decompressed = pool.decompressGzip(compressed[i]);
        expect(decompressed.equals(buffers[i])).toBe(true);
      }
    });

    it("should decompress multiple buffers in parallel", async () => {
      const testData = [
        Buffer.from("Test data 1"),
        Buffer.from("Test data 2"),
        Buffer.from("Test data 3"),
      ];

      // Compress first
      const compressed = await pool.compressParallel(testData, "zstd", 3);

      // Decompress in parallel
      const decompressed = await pool.decompressParallel(compressed, "zstd");

      expect(decompressed).toHaveLength(3);
      for (let i = 0; i < decompressed.length; i++) {
        expect(decompressed[i].equals(testData[i])).toBe(true);
      }
    });

    it("should handle empty buffer array", async () => {
      const compressed = await pool.compressParallel([], "zstd");
      expect(compressed).toHaveLength(0);

      const decompressed = await pool.decompressParallel([], "zstd");
      expect(decompressed).toHaveLength(0);
    });

    it("should track parallel compression statistics", async () => {
      const buffers = [Buffer.from("Test data 1"), Buffer.from("Test data 2")];

      await pool.compressParallel(buffers, "zstd", 3);

      const stats = pool.getStats();
      expect(stats.parallelCompressions).toBeGreaterThan(0);
    });
  });

  describe("enhanced statistics", () => {
    it("should track compression bytes and ratio", () => {
      const testData = Buffer.from("Hello, World! ".repeat(100));

      const ctx = pool.acquireZstd(3);
      ctx.compress(testData);
      ctx.release();

      const efficiency = pool.getCompressionEfficiency();
      expect(efficiency.totalCompressed).toBeGreaterThan(0);
      expect(efficiency.totalDecompressed).toBeGreaterThan(0);
      expect(efficiency.compressionCount).toBeGreaterThan(0);
      expect(efficiency.averageRatio).toBeGreaterThan(0);
      expect(efficiency.averageRatio).toBeLessThan(1); // Should be compressed
    });

    it("should track context reuse effectiveness", () => {
      const testData = Buffer.from("Test data");

      // Use same context multiple times
      for (let i = 0; i < 5; i++) {
        const ctx = pool.acquireZstd(3);
        ctx.compress(testData);
        ctx.release();
      }

      const reuseStats = pool.getContextReuseStats();
      expect(reuseStats.zstdAvgReuse).toBeGreaterThan(1);
      expect(reuseStats.zstdMaxReuse).toBeGreaterThanOrEqual(
        reuseStats.zstdAvgReuse,
      );
    });
  });

  describe("LRU eviction", () => {
    it("should evict least recently used context when pool is full", () => {
      const testData = Buffer.from("Test data");

      // Fill pool with different levels
      const ctx1 = pool.acquireZstd(1);
      ctx1.compress(testData);
      ctx1.release();

      const ctx2 = pool.acquireZstd(2);
      ctx2.compress(testData);
      ctx2.release();

      const ctx3 = pool.acquireZstd(3);
      ctx3.compress(testData);
      ctx3.release();

      const ctx4 = pool.acquireZstd(4);
      ctx4.compress(testData);
      ctx4.release();

      // Pool is now full (4 contexts)
      // Acquire new level - should evict LRU (level 1)
      const ctx5 = pool.acquireZstd(5);
      ctx5.compress(testData);
      ctx5.release();

      // Pool should still have 4 contexts
      expect(pool.getAvailableZstdContexts()).toBe(4);
    });
  });
});
