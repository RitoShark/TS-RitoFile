/**
 * Performance Regression Tests
 *
 * Automated tests that fail if performance degrades >10% or memory usage increases >20%.
 * These tests should be integrated into CI pipeline.
 */

import * as fs from "fs";
import * as path from "path";
import { BIN } from "../bin";
import { WAD } from "../wad";
import { SKL } from "../skl";
import { SKN } from "../skn";
import { ANM } from "../anm";
import { binHashCache } from "../../hash/bin-hash-cache";
import { globalBufferPool } from "../../core/buffer-pool";

describe("Performance Regression Tests", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");

  // Performance thresholds
  const PERFORMANCE_DEGRADATION_THRESHOLD = 1.1; // 10% slower is a failure
  const MEMORY_INCREASE_THRESHOLD = 1.2; // 20% more memory is a failure

  // Baseline performance targets (in milliseconds)
  // These should be updated when legitimate performance improvements are made
  const BASELINE_TARGETS = {
    binRead: 100, // BIN read should complete in <100ms
    binWrite: 100, // BIN write should complete in <100ms
    sklRead: 50, // SKL read should complete in <50ms
    sklWrite: 50, // SKL write should complete in <50ms
    sknRead: 100, // SKN read should complete in <100ms
    sknWrite: 100, // SKN write should complete in <100ms
    anmRead: 50, // ANM read should complete in <50ms
    anmWrite: 50, // ANM write should complete in <50ms
    wadRead: 200, // WAD read should complete in <200ms
    hashOperation: 1, // Hash operation should complete in <1ms
    cacheHit: 0.01, // Cache hit should complete in <0.01ms
  };

  // Memory baseline targets (in bytes)
  const MEMORY_TARGETS = {
    binRead: 10 * 1024 * 1024, // 10MB
    binWrite: 10 * 1024 * 1024, // 10MB
    sklRead: 5 * 1024 * 1024, // 5MB
    sklWrite: 5 * 1024 * 1024, // 5MB
    sknRead: 20 * 1024 * 1024, // 20MB
    sknWrite: 20 * 1024 * 1024, // 20MB
    wadRead: 50 * 1024 * 1024, // 50MB
  };

  /**
   * Measure execution time of a function
   */
  function measureTime(fn: () => void): number {
    const start = performance.now();
    fn();
    const end = performance.now();
    return end - start;
  }

  /**
   * Measure memory usage of a function
   */
  function measureMemory(fn: () => void): number {
    // Force GC if available
    if (global.gc) {
      global.gc();
    }

    const before = process.memoryUsage().heapUsed;
    fn();
    const after = process.memoryUsage().heapUsed;

    return Math.max(0, after - before);
  }

  /**
   * Assert performance is within threshold
   */
  function assertPerformance(
    actual: number,
    baseline: number,
    operation: string,
  ): void {
    const threshold = baseline * PERFORMANCE_DEGRADATION_THRESHOLD;

    if (actual > threshold) {
      const degradation = (((actual - baseline) / baseline) * 100).toFixed(2);
      fail(
        `Performance regression detected for ${operation}:\n` +
          `  Expected: <${baseline.toFixed(2)}ms (baseline)\n` +
          `  Actual: ${actual.toFixed(2)}ms\n` +
          `  Degradation: ${degradation}% (threshold: 10%)`,
      );
    }
  }

  /**
   * Assert memory usage is within threshold
   */
  function assertMemory(
    actual: number,
    baseline: number,
    operation: string,
  ): void {
    const threshold = baseline * MEMORY_INCREASE_THRESHOLD;

    if (actual > threshold) {
      const increase = (((actual - baseline) / baseline) * 100).toFixed(2);
      fail(
        `Memory regression detected for ${operation}:\n` +
          `  Expected: <${(baseline / (1024 * 1024)).toFixed(2)}MB (baseline)\n` +
          `  Actual: ${(actual / (1024 * 1024)).toFixed(2)}MB\n` +
          `  Increase: ${increase}% (threshold: 20%)`,
      );
    }
  }

  describe("BIN Format Performance", () => {
    const binPath = path.join(
      testFilesDir,
      "SirDexal-Archer-Ashe-Custom-Root.bin",
    );

    it("should read BIN file within performance threshold", () => {
      if (!fs.existsSync(binPath)) {
        console.log("Skipping test: BIN file not found");
        return;
      }

      const duration = measureTime(() => {
        const bin = new BIN();
        bin.read(binPath);
      });

      assertPerformance(duration, BASELINE_TARGETS.binRead, "BIN read");
    });

    it("should write BIN file within performance threshold", () => {
      if (!fs.existsSync(binPath)) {
        console.log("Skipping test: BIN file not found");
        return;
      }

      const bin = new BIN();
      bin.read(binPath);

      const duration = measureTime(() => {
        bin.write(undefined, true);
      });

      assertPerformance(duration, BASELINE_TARGETS.binWrite, "BIN write");
    });

    it("should read BIN file within memory threshold", () => {
      if (!fs.existsSync(binPath)) {
        console.log("Skipping test: BIN file not found");
        return;
      }

      const memoryUsed = measureMemory(() => {
        const bin = new BIN();
        bin.read(binPath);
      });

      assertMemory(memoryUsed, MEMORY_TARGETS.binRead, "BIN read");
    });

    it("should write BIN file within memory threshold", () => {
      if (!fs.existsSync(binPath)) {
        console.log("Skipping test: BIN file not found");
        return;
      }

      const bin = new BIN();
      bin.read(binPath);

      const memoryUsed = measureMemory(() => {
        bin.write(undefined, true);
      });

      assertMemory(memoryUsed, MEMORY_TARGETS.binWrite, "BIN write");
    });
  });

  describe("SKL Format Performance", () => {
    const sklPath = path.join(testFilesDir, "ashe_skin63.skl");

    it("should read SKL file within performance threshold", () => {
      if (!fs.existsSync(sklPath)) {
        console.log("Skipping test: SKL file not found");
        return;
      }

      const duration = measureTime(() => {
        const skl = new SKL();
        skl.read(sklPath);
      });

      assertPerformance(duration, BASELINE_TARGETS.sklRead, "SKL read");
    });

    it("should write SKL file within performance threshold", () => {
      if (!fs.existsSync(sklPath)) {
        console.log("Skipping test: SKL file not found");
        return;
      }

      const skl = new SKL();
      skl.read(sklPath);

      const duration = measureTime(() => {
        skl.write(undefined, true);
      });

      assertPerformance(duration, BASELINE_TARGETS.sklWrite, "SKL write");
    });

    it("should read SKL file within memory threshold", () => {
      if (!fs.existsSync(sklPath)) {
        console.log("Skipping test: SKL file not found");
        return;
      }

      const memoryUsed = measureMemory(() => {
        const skl = new SKL();
        skl.read(sklPath);
      });

      assertMemory(memoryUsed, MEMORY_TARGETS.sklRead, "SKL read");
    });
  });

  describe("SKN Format Performance", () => {
    const sknPath = path.join(testFilesDir, "ashe_skin63.skn");

    it("should read SKN file within performance threshold", () => {
      if (!fs.existsSync(sknPath)) {
        console.log("Skipping test: SKN file not found");
        return;
      }

      const duration = measureTime(() => {
        const skn = new SKN();
        skn.read(sknPath);
      });

      assertPerformance(duration, BASELINE_TARGETS.sknRead, "SKN read");
    });

    it("should write SKN file within performance threshold", () => {
      if (!fs.existsSync(sknPath)) {
        console.log("Skipping test: SKN file not found");
        return;
      }

      const skn = new SKN();
      skn.read(sknPath);

      const duration = measureTime(() => {
        skn.write(undefined, true);
      });

      assertPerformance(duration, BASELINE_TARGETS.sknWrite, "SKN write");
    });

    it("should read SKN file within memory threshold", () => {
      if (!fs.existsSync(sknPath)) {
        console.log("Skipping test: SKN file not found");
        return;
      }

      const memoryUsed = measureMemory(() => {
        const skn = new SKN();
        skn.read(sknPath);
      });

      assertMemory(memoryUsed, MEMORY_TARGETS.sknRead, "SKN read");
    });
  });

  describe("ANM Format Performance", () => {
    const anmPath = path.join(testFilesDir, "ashe_skin09_recall.anm");

    it("should read ANM file within performance threshold", () => {
      if (!fs.existsSync(anmPath)) {
        console.log("Skipping test: ANM file not found");
        return;
      }

      const duration = measureTime(() => {
        const anm = new ANM();
        anm.read(anmPath);
      });

      assertPerformance(duration, BASELINE_TARGETS.anmRead, "ANM read");
    });

    it("should write ANM file within performance threshold", () => {
      if (!fs.existsSync(anmPath)) {
        console.log("Skipping test: ANM file not found");
        return;
      }

      const anm = new ANM();
      anm.read(anmPath);

      const duration = measureTime(() => {
        anm.write(undefined, true);
      });

      assertPerformance(duration, BASELINE_TARGETS.anmWrite, "ANM write");
    });
  });

  describe("WAD Format Performance", () => {
    const wadPath = path.join(testFilesDir, "Aatrox.wad.client");

    it("should read WAD file within performance threshold", () => {
      if (!fs.existsSync(wadPath)) {
        console.log("Skipping test: WAD file not found");
        return;
      }

      const duration = measureTime(() => {
        const wad = new WAD();
        wad.read(wadPath);
      });

      assertPerformance(duration, BASELINE_TARGETS.wadRead, "WAD read");
    });

    it("should read WAD file within memory threshold", () => {
      if (!fs.existsSync(wadPath)) {
        console.log("Skipping test: WAD file not found");
        return;
      }

      const memoryUsed = measureMemory(() => {
        const wad = new WAD();
        wad.read(wadPath);
      });

      assertMemory(memoryUsed, MEMORY_TARGETS.wadRead, "WAD read");
    });

    it("should use streaming read for large WAD files", () => {
      if (!fs.existsSync(wadPath)) {
        console.log("Skipping test: WAD file not found");
        return;
      }

      const duration = measureTime(() => {
        const wad = new WAD();
        wad.readStreaming(wadPath);
      });

      // Streaming should be at least as fast as regular read
      assertPerformance(
        duration,
        BASELINE_TARGETS.wadRead,
        "WAD streaming read",
      );
    });
  });

  describe("Hash Operations Performance", () => {
    it("should compute hash within performance threshold", () => {
      const testString = "test_hash_string";

      const duration = measureTime(() => {
        for (let i = 0; i < 1000; i++) {
          binHashCache.nameOrHexToHash(testString + i);
        }
      });

      const avgDuration = duration / 1000;
      assertPerformance(
        avgDuration,
        BASELINE_TARGETS.hashOperation,
        "Hash computation",
      );
    });

    it("should have fast cache hits", () => {
      const testString = "cached_hash_string";

      // Warm up cache
      binHashCache.nameOrHexToHash(testString);

      const duration = measureTime(() => {
        for (let i = 0; i < 10000; i++) {
          binHashCache.nameOrHexToHash(testString);
        }
      });

      const avgDuration = duration / 10000;
      assertPerformance(avgDuration, BASELINE_TARGETS.cacheHit, "Cache hit");
    });

    it("should maintain high cache hit rate", () => {
      // Reset stats
      binHashCache.resetStats();

      // Perform operations with repeated hashes
      const testStrings = ["hash1", "hash2", "hash3", "hash4", "hash5"];

      for (let i = 0; i < 100; i++) {
        for (const str of testStrings) {
          binHashCache.nameOrHexToHash(str);
        }
      }

      const stats = binHashCache.getStats();
      const hitRate =
        stats.nameToHashHits /
        (stats.nameToHashHits + stats.nameToHashMisses);

      // Should have >95% hit rate
      expect(hitRate).toBeGreaterThan(0.95);
    });
  });

  describe("Buffer Pool Performance", () => {
    it("should reduce allocations through pooling", () => {
      // Hit/miss counters are only recorded when stats tracking is enabled
      // (off by default), so turn it on for this measurement and restore after.
      const cfg = (globalBufferPool as any).config;
      const prev = cfg.enableStats;
      cfg.enableStats = true;
      try {
        // Clear pool
        globalBufferPool.clear();
        globalBufferPool.clearStats();

        // Perform operations that use buffer pool
        for (let i = 0; i < 100; i++) {
          const buffer = globalBufferPool.acquire(4096);
          globalBufferPool.release(buffer);
        }

        const stats = globalBufferPool.getStats();

        // First acquire is a miss; the rest reuse the released buffer, so the
        // hit rate should be high.
        const hitRate = stats.hits / (stats.hits + stats.misses);
        expect(hitRate).toBeGreaterThan(0.9);
      } finally {
        cfg.enableStats = prev;
      }
    });

    it("should not exceed memory limits", () => {
      globalBufferPool.clear();

      // Acquire many buffers
      const buffers: Buffer[] = [];
      for (let i = 0; i < 100; i++) {
        buffers.push(globalBufferPool.acquire(1024 * 1024)); // 1MB each
      }

      // Release all
      for (const buffer of buffers) {
        globalBufferPool.release(buffer);
      }

      const stats = globalBufferPool.getStats();

      // Should not exceed configured max pool size (64MB default)
      expect(stats.totalSize).toBeLessThanOrEqual(64 * 1024 * 1024);
    });
  });

  describe("Integration Performance", () => {
    it("should handle multiple format operations efficiently", () => {
      const sklPath = path.join(testFilesDir, "ashe_skin63.skl");
      const sknPath = path.join(testFilesDir, "ashe_skin63.skn");
      const anmPath = path.join(testFilesDir, "ashe_skin09_recall.anm");

      if (
        !fs.existsSync(sklPath) ||
        !fs.existsSync(sknPath) ||
        !fs.existsSync(anmPath)
      ) {
        console.log("Skipping test: required files not found");
        return;
      }

      const duration = measureTime(() => {
        // Read multiple formats
        const skl = new SKL();
        skl.read(sklPath);

        const skn = new SKN();
        skn.read(sknPath);

        const anm = new ANM();
        anm.read(anmPath);

        // Write them back
        skl.write(undefined, true);
        skn.write(undefined, true);
        anm.write(undefined, true);
      });

      // Combined operations should complete in reasonable time
      const combinedThreshold =
        BASELINE_TARGETS.sklRead +
        BASELINE_TARGETS.sklWrite +
        BASELINE_TARGETS.sknRead +
        BASELINE_TARGETS.sknWrite +
        BASELINE_TARGETS.anmRead +
        BASELINE_TARGETS.anmWrite;

      assertPerformance(
        duration,
        combinedThreshold,
        "Multiple format operations",
      );
    });
  });
});
