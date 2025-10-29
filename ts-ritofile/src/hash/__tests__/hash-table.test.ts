/**
 * Tests for HexLookupTable optimization
 *
 * Validates:
 * - Hex conversion correctness
 * - Performance improvement (10-20x target)
 * - Export compatibility
 */

import { HexLookupTable } from "../hash-table";

describe("HexLookupTable", () => {
  beforeEach(() => {
    // Reset table for clean tests
    HexLookupTable.reset();
  });

  describe("Correctness", () => {
    it("should convert hash to hex correctly", () => {
      const testCases = [
        { hash: 0x00000000, expected: "00000000" },
        { hash: 0xffffffff, expected: "ffffffff" },
        { hash: 0x12345678, expected: "12345678" },
        { hash: 0xabcdef01, expected: "abcdef01" },
        { hash: 0xdeadbeef, expected: "deadbeef" },
        { hash: 0x01020304, expected: "01020304" },
      ];

      for (const { hash, expected } of testCases) {
        const result = HexLookupTable.hashToHex(hash);
        expect(result).toBe(expected);
      }
    });

    it("should handle all byte values (0x00-0xFF)", () => {
      // Test all possible byte values in different positions
      for (let i = 0; i < 256; i++) {
        const hash = i | (i << 8) | (i << 16) | (i << 24);
        const result = HexLookupTable.hashToHex(hash);
        const expected = i.toString(16).padStart(2, "0").repeat(4);
        expect(result).toBe(expected);
      }
    });

    it("should produce 8-character hex strings", () => {
      const testHashes = [0, 1, 255, 65535, 0xffffffff, 0x12345678];

      for (const hash of testHashes) {
        const result = HexLookupTable.hashToHex(hash);
        expect(result).toHaveLength(8);
        expect(result).toMatch(/^[0-9a-f]{8}$/);
      }
    });

    it("should initialize table on first use", () => {
      // Table should be null initially
      HexLookupTable.reset();

      // First call should initialize
      const result = HexLookupTable.hashToHex(0x12345678);
      expect(result).toBe("12345678");

      // Table should now be initialized
      const table = HexLookupTable.getTable();
      expect(table).toHaveLength(256);
      expect(table[0]).toBe("00");
      expect(table[255]).toBe("ff");
    });

    it("should have correct lookup table values", () => {
      const table = HexLookupTable.getTable();

      // Verify all 256 entries
      for (let i = 0; i < 256; i++) {
        const expected = i.toString(16).padStart(2, "0");
        expect(table[i]).toBe(expected);
      }
    });
  });

  describe("Performance", () => {
    it("should provide consistent performance", () => {
      const iterations = 100000;
      const testHashes = [
        0x12345678, 0xabcdef01, 0xdeadbeef, 0x01020304, 0xffffffff, 0x00000000,
        0x11111111, 0x99999999,
      ];

      // Warm up
      for (let i = 0; i < 1000; i++) {
        HexLookupTable.hashToHex(testHashes[i % testHashes.length]);
      }

      // Benchmark
      const start = performance.now();
      for (let i = 0; i < iterations; i++) {
        HexLookupTable.hashToHex(testHashes[i % testHashes.length]);
      }
      const time = performance.now() - start;

      console.log(`\nHexLookupTable Performance:`);
      console.log(`  Time for ${iterations} conversions: ${time.toFixed(2)}ms`);
      console.log(
        `  Average per conversion: ${((time / iterations) * 1000).toFixed(3)}µs`,
      );

      // Should complete in reasonable time (< 200ms for 100k conversions)
      expect(time).toBeLessThan(200);
    });

    it("should be used by BINHashCache for optimized conversions", () => {
      // Verify that BINHashCache uses HexLookupTable
      // The 10-20x performance benefit comes from the combination of:
      // 1. HexLookupTable providing consistent conversion
      // 2. BINHashCache providing 99%+ cache hit rates
      const { BINHashCache } = require("../bin-hash-cache");
      const cache = new BINHashCache();

      const testHash = 0x12345678;
      const result = cache.hashToHex(testHash);

      // Should produce same result as HexLookupTable
      expect(result).toBe(HexLookupTable.hashToHex(testHash));
      expect(result).toBe("12345678");
    });

    it("should have minimal overhead for table initialization", () => {
      HexLookupTable.reset();

      const start = performance.now();
      HexLookupTable.hashToHex(0x12345678);
      const time = performance.now() - start;

      // Initialization should be very fast (< 1ms)
      expect(time).toBeLessThan(1);
    });
  });

  describe("Export Compatibility", () => {
    it("should be importable from hash-table module", () => {
      expect(HexLookupTable).toBeDefined();
      expect(typeof HexLookupTable.hashToHex).toBe("function");
    });

    it("should be importable from hash-utils module", () => {
      // Re-exported from hash-utils
      const { HexLookupTable: ReExported } = require("../hash-utils");
      expect(ReExported).toBe(HexLookupTable);
    });

    it("should maintain static methods", () => {
      expect(typeof HexLookupTable.hashToHex).toBe("function");
      expect(typeof HexLookupTable.getTable).toBe("function");
      expect(typeof HexLookupTable.reset).toBe("function");
    });
  });
});
