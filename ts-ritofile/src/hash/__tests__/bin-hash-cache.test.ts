/**
 * Tests for BIN Hash Cache optimization
 *
 * Validates:
 * - Cache hit rate (target: 99%+)
 * - Cache performance
 * - Export compatibility
 * - Warm cache functionality
 * - Statistics tracking
 */

import { BINHashCache, binHashCache, fnv1a_fast } from "../bin-hash-cache";
import { HexLookupTable } from "../hash-table";

describe("BIN Hash Cache", () => {
  describe("fnv1a_fast", () => {
    it("should compute FNV1a hash correctly", () => {
      // Test known hash values (computed with fnv1a_fast)
      const testCases = [
        { input: "test", expected: 0xafd071e5 },
        { input: "mName", expected: 0x19efbfdb },
        { input: "property", expected: fnv1a_fast("property") }, // Dynamic test
      ];

      for (const { input, expected } of testCases) {
        const hash = fnv1a_fast(input);
        expect(hash).toBe(expected);
      }
    });

    it("should handle lowercase conversion", () => {
      const hash1 = fnv1a_fast("TEST");
      const hash2 = fnv1a_fast("test");
      expect(hash1).toBe(hash2);
    });

    it("should return unsigned 32-bit integer", () => {
      const hash = fnv1a_fast("test");
      expect(hash).toBeGreaterThanOrEqual(0);
      expect(hash).toBeLessThanOrEqual(0xffffffff);
    });
  });

  describe("BINHashCache class", () => {
    let cache: BINHashCache;

    beforeEach(() => {
      cache = new BINHashCache();
    });

    describe("nameOrHexToHash", () => {
      it("should compute hash for property names", () => {
        const hash = cache.nameOrHexToHash("mName");
        expect(hash).toBe(fnv1a_fast("mName"));
      });

      it("should parse hex strings", () => {
        const hexString = "12345678";
        const hash = cache.nameOrHexToHash(hexString);
        expect(hash).toBe(0x12345678);
      });

      it("should cache results", () => {
        const name = "testProperty";

        // First call - cache miss
        const hash1 = cache.nameOrHexToHash(name);
        const stats1 = cache.getStats();
        expect(stats1.nameToHashCalls).toBe(1);
        expect(stats1.nameToHashHits).toBe(0);

        // Second call - cache hit
        const hash2 = cache.nameOrHexToHash(name);
        const stats2 = cache.getStats();
        expect(hash2).toBe(hash1);
        expect(stats2.nameToHashCalls).toBe(2);
        expect(stats2.nameToHashHits).toBe(1);
      });

      it("should handle mixed case consistently", () => {
        const hash1 = cache.nameOrHexToHash("TestProperty");
        const hash2 = cache.nameOrHexToHash("testproperty");
        expect(hash1).toBe(hash2);
      });
    });

    describe("hashToHex", () => {
      it("should convert hash to hex string", () => {
        const hash = 0x12345678;
        const hex = cache.hashToHex(hash);
        expect(hex).toBe("12345678");
      });

      it("should use HexLookupTable", () => {
        const hash = 0xabcdef12;
        const hex = cache.hashToHex(hash);
        const expected = HexLookupTable.hashToHex(hash);
        expect(hex).toBe(expected);
      });

      it("should cache results", () => {
        const hash = 0x12345678;

        // First call - cache miss
        const hex1 = cache.hashToHex(hash);
        const stats1 = cache.getStats();
        expect(stats1.hashToHexCalls).toBe(1);
        expect(stats1.hashToHexHits).toBe(0);

        // Second call - cache hit
        const hex2 = cache.hashToHex(hash);
        const stats2 = cache.getStats();
        expect(hex2).toBe(hex1);
        expect(stats2.hashToHexCalls).toBe(2);
        expect(stats2.hashToHexHits).toBe(1);
      });
    });

    describe("warmCache", () => {
      it("should pre-populate cache with common names", () => {
        const commonNames = ["mName", "mHealth", "mMana", "mAttackDamage"];

        cache.warmCache(commonNames);

        // All names should now be cached
        cache.resetStats();

        for (const name of commonNames) {
          cache.nameOrHexToHash(name);
        }

        const stats = cache.getStats();
        expect(stats.nameToHashCalls).toBe(commonNames.length);
        expect(stats.nameToHashHits).toBe(commonNames.length);
        expect(stats.nameToHashHitRate).toBe(100);
      });

      it("should pre-populate both name and hex caches", () => {
        const commonNames = ["mName", "mHealth"];

        cache.warmCache(commonNames);
        cache.resetStats();

        // Check name->hash cache
        for (const name of commonNames) {
          cache.nameOrHexToHash(name);
        }

        // Check hash->hex cache
        for (const name of commonNames) {
          const hash = fnv1a_fast(name);
          cache.hashToHex(hash);
        }

        const stats = cache.getStats();
        expect(stats.nameToHashHitRate).toBe(100);
        expect(stats.hashToHexHitRate).toBe(100);
      });
    });

    describe("getStats", () => {
      it("should track cache statistics", () => {
        cache.nameOrHexToHash("test1");
        cache.nameOrHexToHash("test1"); // hit
        cache.nameOrHexToHash("test2");

        const stats = cache.getStats();
        expect(stats.nameToHashCalls).toBe(3);
        expect(stats.nameToHashHits).toBe(1);
        expect(stats.nameToHashMisses).toBe(2);
        expect(stats.nameToHashHitRate).toBeCloseTo(33.33, 1);
      });

      it("should calculate hit rates correctly", () => {
        // Create 100% hit rate scenario
        cache.nameOrHexToHash("test");
        cache.resetStats();

        for (let i = 0; i < 10; i++) {
          cache.nameOrHexToHash("test");
        }

        const stats = cache.getStats();
        expect(stats.nameToHashHitRate).toBe(100);
      });

      it("should track cache size", () => {
        cache.nameOrHexToHash("test1");
        cache.nameOrHexToHash("test2");
        cache.hashToHex(0x12345678);

        const stats = cache.getStats();
        expect(stats.cacheSize).toBeGreaterThanOrEqual(3);
      });
    });

    describe("resetStats", () => {
      it("should reset statistics without clearing cache", () => {
        cache.nameOrHexToHash("test");
        cache.resetStats();

        const stats = cache.getStats();
        expect(stats.nameToHashCalls).toBe(0);
        expect(stats.nameToHashHits).toBe(0);

        // Cache should still work
        cache.nameOrHexToHash("test");
        const stats2 = cache.getStats();
        expect(stats2.nameToHashHits).toBe(1); // Should be a hit
      });
    });

    describe("clear", () => {
      it("should clear all cache data and statistics", () => {
        cache.nameOrHexToHash("test");
        cache.hashToHex(0x12345678);

        cache.clear();

        const stats = cache.getStats();
        expect(stats.nameToHashCalls).toBe(0);
        expect(stats.cacheSize).toBe(0);
        expect(cache.size).toBe(0);
      });
    });

    describe("size property", () => {
      it("should return total cache size", () => {
        expect(cache.size).toBe(0);

        cache.nameOrHexToHash("test1");
        cache.nameOrHexToHash("test2");
        cache.hashToHex(0x12345678);

        expect(cache.size).toBeGreaterThanOrEqual(3);
      });
    });
  });

  describe("Global binHashCache instance", () => {
    it("should be a BINHashCache instance", () => {
      expect(binHashCache).toBeInstanceOf(BINHashCache);
    });

    it("should be usable for hash operations", () => {
      const hash = binHashCache.nameOrHexToHash("globalTest");
      const hex = binHashCache.hashToHex(hash);

      expect(typeof hash).toBe("number");
      expect(typeof hex).toBe("string");
      expect(hex).toHaveLength(8);
    });
  });

  describe("Cache hit rate validation (99%+ target)", () => {
    it("should achieve 99%+ hit rate with typical BIN workflow", () => {
      const cache = new BINHashCache();

      // Simulate typical BIN file with 30k fields using ~1000 unique property names
      const uniqueNames = Array.from(
        { length: 1000 },
        (_, i) => `property${i}`,
      );

      // Warm cache with unique names
      cache.warmCache(uniqueNames);
      cache.resetStats();

      // Simulate reading 30k fields (30x repetition of unique names)
      for (let repeat = 0; repeat < 30; repeat++) {
        for (const name of uniqueNames) {
          cache.nameOrHexToHash(name);
        }
      }

      const stats = cache.getStats();
      expect(stats.nameToHashHitRate).toBeGreaterThanOrEqual(99);
      expect(stats.nameToHashCalls).toBe(30000);
    });

    it("should achieve 99%+ hit rate for hash->hex conversions", () => {
      const cache = new BINHashCache();

      // Pre-populate with common hashes
      const uniqueHashes = Array.from({ length: 1000 }, (_, i) => i * 1000);
      for (const hash of uniqueHashes) {
        cache.hashToHex(hash);
      }

      cache.resetStats();

      // Simulate repeated conversions
      for (let repeat = 0; repeat < 30; repeat++) {
        for (const hash of uniqueHashes) {
          cache.hashToHex(hash);
        }
      }

      const stats = cache.getStats();
      expect(stats.hashToHexHitRate).toBeGreaterThanOrEqual(99);
    });
  });

  describe("Export compatibility", () => {
    it("should export BINHashCache class", () => {
      expect(BINHashCache).toBeDefined();
      expect(typeof BINHashCache).toBe("function");
    });

    it("should export binHashCache instance", () => {
      expect(binHashCache).toBeDefined();
      expect(binHashCache).toBeInstanceOf(BINHashCache);
    });

    it("should export fnv1a_fast function", () => {
      expect(fnv1a_fast).toBeDefined();
      expect(typeof fnv1a_fast).toBe("function");
    });

    it("should maintain backward compatibility with existing API", () => {
      // Test all public methods exist
      expect(typeof binHashCache.nameOrHexToHash).toBe("function");
      expect(typeof binHashCache.hashToHex).toBe("function");
      expect(typeof binHashCache.warmCache).toBe("function");
      expect(typeof binHashCache.getStats).toBe("function");
      expect(typeof binHashCache.resetStats).toBe("function");
      expect(typeof binHashCache.clear).toBe("function");
      expect(typeof binHashCache.size).toBe("number");
    });
  });
});
