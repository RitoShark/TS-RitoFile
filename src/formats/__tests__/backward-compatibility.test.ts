/**
 * Backward Compatibility Tests
 * Ensures all existing public APIs work unchanged after optimizations
 */

import * as fs from "fs";
import * as path from "path";
import * as tsRitofile from "../../index";
import { PerformanceFeatures } from "../../core/performance-features";
import { globalBufferPool } from "../../core/buffer-pool";
import { binHashCache } from "../../hash/bin-hash-cache";

describe("Backward Compatibility", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");

  describe("Public API Exports", () => {
    it("should export all format classes", () => {
      expect(tsRitofile.BIN).toBeDefined();
      expect(tsRitofile.WAD).toBeDefined();
      expect(tsRitofile.SKL).toBeDefined();
      expect(tsRitofile.SKN).toBeDefined();
      expect(tsRitofile.ANM).toBeDefined();
      expect(tsRitofile.TEX).toBeDefined();
      expect(tsRitofile.BNK).toBeDefined();
      expect(tsRitofile.WPK).toBeDefined();
      expect(tsRitofile.MAPGEO).toBeDefined();
      expect(tsRitofile.RST).toBeDefined();
      expect(tsRitofile.INIBIN).toBeDefined();
      expect(tsRitofile.Troy).toBeDefined();
      expect(tsRitofile.PRELOAD).toBeDefined();
      expect(tsRitofile.ReleaseManifest).toBeDefined();
    });

    it("should export all convenience functions", () => {
      expect(tsRitofile.read_skl).toBeDefined();
      expect(tsRitofile.read_skn).toBeDefined();
      expect(tsRitofile.read_anm).toBeDefined();
      expect(tsRitofile.read_bin).toBeDefined();
      expect(tsRitofile.read_wad).toBeDefined();
      expect(tsRitofile.write_skl).toBeDefined();
      expect(tsRitofile.write_skn).toBeDefined();
      expect(tsRitofile.write_anm).toBeDefined();
      expect(tsRitofile.write_bin).toBeDefined();
      expect(tsRitofile.write_wad).toBeDefined();
    });

    it("should export stream utilities", () => {
      expect(tsRitofile.BinStream).toBeDefined();
      expect(tsRitofile.StreamingWriter).toBeDefined();
    });

    it("should export hash utilities", () => {
      expect(tsRitofile.binHashCache).toBeDefined();
      expect(tsRitofile.initXXHash).toBeDefined();
      expect(tsRitofile.Elf).toBeDefined();
      expect(tsRitofile.FNV1).toBeDefined();
      expect(tsRitofile.FNV1a).toBeDefined();
    });

    it("should export structure classes", () => {
      expect(tsRitofile.Vector).toBeDefined();
      expect(tsRitofile.Quaternion).toBeDefined();
      expect(tsRitofile.Matrix4).toBeDefined();
      expect(tsRitofile.BoundingBox).toBeDefined();
      expect(tsRitofile.BoundingSphere).toBeDefined();
      expect(tsRitofile.Color).toBeDefined();
    });

    it("should export performance utilities", () => {
      expect(tsRitofile.BufferPool).toBeDefined();
      expect(tsRitofile.globalBufferPool).toBeDefined();
      expect(tsRitofile.getPerformanceConfig).toBeDefined();
      expect(tsRitofile.setPerformanceConfig).toBeDefined();
      expect(tsRitofile.PerformanceFeatures).toBeDefined();
      expect(tsRitofile.CompressionPool).toBeDefined();
      expect(tsRitofile.globalCompressionPool).toBeDefined();
    });
  });

  describe("Format Class APIs", () => {
    it("should support BIN read/write API", () => {
      const filePath = path.join(
        testFilesDir,
        "SirDexal-Archer-Ashe-Custom-Root.bin",
      );

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: BIN file not found");
        return;
      }

      const bin = new tsRitofile.BIN();

      // Test read from file path
      bin.read(filePath);
      expect(bin.entries).toBeDefined();
      expect(Array.isArray(bin.entries)).toBe(true);

      // Test write to buffer
      const buffer = bin.write(undefined, true);
      expect(Buffer.isBuffer(buffer)).toBe(true);

      // Test read from buffer
      const bin2 = new tsRitofile.BIN();
      bin2.read(undefined, buffer as Buffer);
      expect(bin2.entries.length).toBe(bin.entries.length);
    });

    it("should support SKL read/write API", () => {
      const filePath = path.join(testFilesDir, "ashe_skin63.skl");

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: SKL file not found");
        return;
      }

      const skl = new tsRitofile.SKL();

      // Test read
      skl.read(filePath);
      expect(skl.joints).toBeDefined();
      expect(Array.isArray(skl.joints)).toBe(true);

      // Test write
      const buffer = skl.write(undefined, true);
      expect(Buffer.isBuffer(buffer)).toBe(true);
    });

    it("should support WAD read/write API", () => {
      const filePath = path.join(testFilesDir, "Aatrox.wad.client");

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: WAD file not found");
        return;
      }

      const wad = new tsRitofile.WAD();

      // Test read
      wad.read(filePath);
      expect(wad.chunks).toBeDefined();
      expect(Array.isArray(wad.chunks)).toBe(true);
      expect(wad.signature).toBe("RW");
    });
  });

  describe("Convenience Functions", () => {
    it("should support read_skl convenience function", () => {
      const filePath = path.join(testFilesDir, "ashe_skin63.skl");

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: SKL file not found");
        return;
      }

      const skl = tsRitofile.read_skl(filePath);
      expect(skl).toBeDefined();
      expect(skl.joints).toBeDefined();
    });

    it("should support read_bin convenience function", () => {
      const filePath = path.join(
        testFilesDir,
        "SirDexal-Archer-Ashe-Custom-Root.bin",
      );

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: BIN file not found");
        return;
      }

      const bin = tsRitofile.read_bin(filePath);
      expect(bin).toBeDefined();
      expect(bin.entries).toBeDefined();
    });
  });

  describe("Hash Cache Compatibility", () => {
    it("should maintain hash cache functionality", () => {
      // Test basic hash operations
      const hash1 = binHashCache.nameOrHexToHash("test");
      expect(typeof hash1).toBe("number");

      const hex1 = binHashCache.hashToHex(hash1);
      expect(typeof hex1).toBe("string");

      // Test cache hit
      const hash2 = binHashCache.nameOrHexToHash("test");
      expect(hash2).toBe(hash1);

      // Test stats
      const stats = binHashCache.getStats();
      expect(stats).toBeDefined();
      expect(typeof stats.nameToHashHits).toBe("number");
      expect(typeof stats.nameToHashMisses).toBe("number");
    });

    it("should support warm cache functionality", () => {
      const commonHashes = ["test1", "test2", "test3"];

      // Warm cache should not throw
      expect(() => {
        binHashCache.warmCache(commonHashes);
      }).not.toThrow();

      // Verify hashes are cached
      const hash = binHashCache.nameOrHexToHash("test1");
      expect(typeof hash).toBe("number");
    });
  });

  describe("Graceful Degradation", () => {
    beforeAll(async () => {
      // Initialize performance features
      await PerformanceFeatures.initialize();
    });

    it("should detect native dependency availability", () => {
      const status = PerformanceFeatures.getStatus();

      expect(status).toBeDefined();
      expect(typeof status.nativeZstd).toBe("boolean");
      expect(typeof status.xxhashWasm).toBe("boolean");
      expect(typeof status.bufferPool).toBe("boolean");
      expect(typeof status.nativeZlib).toBe("boolean");
    });

    it("should work with buffer pool disabled", () => {
      const filePath = path.join(testFilesDir, "ashe_skin63.skl");

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: SKL file not found");
        return;
      }

      // Temporarily disable buffer pool
      const originalConfig = tsRitofile.getPerformanceConfig();
      tsRitofile.setPerformanceConfig({
        bufferPool: {
          ...originalConfig.bufferPool,
          enabled: false,
        },
      });

      // Should still work
      const skl = new tsRitofile.SKL();
      expect(() => {
        skl.read(filePath);
      }).not.toThrow();

      // Restore config
      tsRitofile.setPerformanceConfig(originalConfig);
    });

    it("should handle missing native dependencies gracefully", () => {
      // This test verifies that the library doesn't crash when native deps are missing
      // The actual functionality is tested by PerformanceFeatures.initialize()

      const status = PerformanceFeatures.getStatus();

      // If xxhash-wasm is not available, library should still work
      if (!status.xxhashWasm) {
        expect(() => {
          binHashCache.nameOrHexToHash("test");
        }).not.toThrow();
      }

      // If native zstd is not available, library should still work
      if (!status.nativeZstd) {
        const wad = new tsRitofile.WAD();
        expect(wad).toBeDefined();
      }
    });
  });

  describe("Buffer Pool Compatibility", () => {
    it("should support buffer pool acquire/release", () => {
      const buffer = globalBufferPool.acquire(1024);
      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.length).toBeGreaterThanOrEqual(1024);

      // Release should not throw
      expect(() => {
        globalBufferPool.release(buffer);
      }).not.toThrow();
    });

    it("should provide buffer pool statistics", () => {
      const stats = globalBufferPool.getStats();
      expect(stats).toBeDefined();
      expect(typeof stats.hits).toBe("number");
      expect(typeof stats.misses).toBe("number");
      expect(typeof stats.totalSize).toBe("number");
    });

    it("should support buffer pool clear", () => {
      expect(() => {
        globalBufferPool.clear();
      }).not.toThrow();
    });
  });

  describe("Performance Config Compatibility", () => {
    it("should get current performance config", () => {
      const config = tsRitofile.getPerformanceConfig();
      expect(config).toBeDefined();
      expect(config.bufferPool).toBeDefined();
      expect(config.streaming).toBeDefined();
      expect(config.compression).toBeDefined();
      expect(config.hash).toBeDefined();
    });

    it("should set performance config", () => {
      const originalConfig = tsRitofile.getPerformanceConfig();

      tsRitofile.setPerformanceConfig({
        debug: {
          enableStats: true,
          logPerformance: false,
        },
      });

      const newConfig = tsRitofile.getPerformanceConfig();
      expect(newConfig.debug.enableStats).toBe(true);

      // Restore original
      tsRitofile.setPerformanceConfig(originalConfig);
    });

    it("should reset performance config", () => {
      tsRitofile.setPerformanceConfig({
        debug: {
          enableStats: true,
          logPerformance: true,
        },
      });

      tsRitofile.resetPerformanceConfig();

      const config = tsRitofile.getPerformanceConfig();
      expect(config).toEqual(tsRitofile.defaultPerformanceConfig);
    });
  });
});
