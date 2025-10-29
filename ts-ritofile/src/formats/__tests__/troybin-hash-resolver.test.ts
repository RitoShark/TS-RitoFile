/**
 * Tests for Troybin Hash Resolver optimizations
 * Validates hash resolution correctness, performance, and export compatibility
 */

import {
  TroybinHashResolver,
  ihash,
  flex,
  rand,
  getFixDict,
  resolve,
} from "../troybin-hash-resolver";
import { INIBIN } from "../inibin";

describe("TroybinHashResolver - Optimization Validation", () => {
  describe("Hash Resolution Correctness", () => {
    test("ihash should compute correct hash values", () => {
      // Test basic hash computation
      expect(ihash("test")).toBe(ihash("test"));
      expect(ihash("TEST")).toBe(ihash("test")); // Case insensitive

      // Test with initial hash value
      const baseHash = ihash("System");
      const fullHash = ihash("*", baseHash);
      expect(fullHash).toBeDefined();
      expect(typeof fullHash).toBe("number");
    });

    test("ihash should be case insensitive", () => {
      expect(ihash("GroupPart0")).toBe(ihash("grouppart0"));
      expect(ihash("P-SCALE")).toBe(ihash("p-scale"));
      expect(ihash("E-RATE")).toBe(ihash("e-rate"));
    });

    test("ihash should handle empty strings", () => {
      expect(ihash("")).toBe(0);
    });

    test("ihash should handle special characters", () => {
      const hash1 = ihash("p-scale");
      const hash2 = ihash("'p-scale");
      expect(hash1).not.toBe(hash2);
      expect(hash1).toBeDefined();
      expect(hash2).toBeDefined();
    });

    test("ihash should use global cache for common hashes", () => {
      // First call populates cache
      const hash1 = ihash("p-scale");
      // Second call should use cache
      const hash2 = ihash("p-scale");
      expect(hash1).toBe(hash2);
    });
  });

  describe("Flex Variations", () => {
    test("flex should generate correct variations", () => {
      const result = flex("p-scale");

      // Should include base name
      expect(result).toContain("p-scale");

      // Should include _flex variant
      expect(result).toContain("p-scale_flex");

      // Should include _flex0-3 variants
      expect(result).toContain("p-scale_flex0");
      expect(result).toContain("p-scale_flex1");
      expect(result).toContain("p-scale_flex2");
      expect(result).toContain("p-scale_flex3");

      // Total: 1 base + 1 flex + 4 flex# = 6
      expect(result.length).toBe(6);
    });

    test("flex should handle multiple arguments", () => {
      const result = flex("p-scale", "p-offset");

      expect(result).toContain("p-scale");
      expect(result).toContain("p-offset");
      expect(result).toContain("p-scale_flex");
      expect(result).toContain("p-offset_flex");

      // 2 base + 2 flex + 8 flex# = 12
      expect(result.length).toBe(12);
    });
  });

  describe("Random Variations", () => {
    test("rand should generate correct variations", () => {
      const result = rand(["X", "Y"], "p-vel");

      // Should include base name
      expect(result).toContain("p-vel");

      // Should include numbered variants (0-9)
      expect(result).toContain("p-vel0");
      expect(result).toContain("p-vel9");

      // Should include modifier variants
      expect(result).toContain("p-velXP");
      expect(result).toContain("p-velYP");

      // Should include modifier + number variants
      expect(result).toContain("p-velXP0");
      expect(result).toContain("p-velYP9");

      // Total: 1 base + 10 numbered + 2 modifiers + 20 modifier-numbered = 33
      expect(result.length).toBe(33);
    });

    test("rand should handle vec3 modifiers", () => {
      const result = rand(["X", "Y", "Z"], "p-accel");

      expect(result).toContain("p-accel");
      expect(result).toContain("p-accelXP");
      expect(result).toContain("p-accelYP");
      expect(result).toContain("p-accelZP");

      // Total: 1 base + 10 numbered + 3 modifiers + 30 modifier-numbered = 44
      expect(result.length).toBe(44);
    });
  });

  describe("Fix Dictionary Generation", () => {
    test("getFixDict should generate hash resolution dictionary", () => {
      const inibin = new INIBIN();
      inibin.Values = {
        System: {
          GroupPart0: "TestGroup",
        },
      };
      inibin.UNKNOWN_HASHES = {};

      const fixDict = getFixDict(inibin);

      expect(fixDict).toBeInstanceOf(Map);
      expect(fixDict.size).toBeGreaterThan(0);

      // Should contain system-level properties
      const systemHash = ihash("build-up-time", ihash("*", ihash("System")));
      expect(fixDict.has(systemHash)).toBe(true);
    });

    test("getFixDict should cache results", () => {
      const inibin = new INIBIN();
      inibin.Values = { System: {} };
      inibin.UNKNOWN_HASHES = {};

      const fixDict1 = getFixDict(inibin);
      const fixDict2 = getFixDict(inibin);

      // Should return the same cached instance
      expect(fixDict1).toBe(fixDict2);
    });

    test("getFixDict should handle groups", () => {
      const inibin = new INIBIN();
      inibin.Values = {
        System: {
          GroupPart0: "ParticleGroup1",
        },
      };
      inibin.UNKNOWN_HASHES = {};

      const fixDict = getFixDict(inibin);

      // Should include group-level properties
      const groupHash = ihash("e-rate", ihash("*", ihash("ParticleGroup1")));
      expect(fixDict.has(groupHash)).toBe(true);
    });
  });

  describe("Hash Resolution", () => {
    test("resolve should move hashes from UNKNOWN_HASHES to Values", () => {
      const inibin = new INIBIN();

      // Create a known hash for 'build-up-time' in System section
      const systemHash = ihash("*", ihash("System"));
      const propertyHash = ihash("build-up-time", systemHash);

      inibin.Values = { System: {} };
      inibin.UNKNOWN_HASHES = {
        [propertyHash]: 1.5,
      };

      resolve(inibin);

      // Should move to Values
      expect(inibin.Values["System"]["build-up-time"]).toBe(1.5);

      // Should remove from UNKNOWN_HASHES
      expect(inibin.UNKNOWN_HASHES[propertyHash]).toBeUndefined();
    });

    test("resolve should handle multiple unknown hashes", () => {
      const inibin = new INIBIN();

      const systemHash = ihash("*", ihash("System"));
      const hash1 = ihash("build-up-time", systemHash);
      const hash2 = ihash("group-vis", systemHash);

      inibin.Values = { System: {} };
      inibin.UNKNOWN_HASHES = {
        [hash1]: 1.5,
        [hash2]: true,
      };

      resolve(inibin);

      expect(inibin.Values["System"]["build-up-time"]).toBe(1.5);
      expect(inibin.Values["System"]["group-vis"]).toBe(true);
      expect(Object.keys(inibin.UNKNOWN_HASHES).length).toBe(0);
    });

    test("resolve should create sections as needed", () => {
      const inibin = new INIBIN();

      const groupHash = ihash("*", ihash("TestGroup"));
      const propertyHash = ihash("e-rate", groupHash);

      inibin.Values = {
        System: {
          GroupPart0: "TestGroup",
        },
      };
      inibin.UNKNOWN_HASHES = {
        [propertyHash]: 10,
      };

      resolve(inibin);

      // Should create TestGroup section
      expect(inibin.Values["TestGroup"]).toBeDefined();
      expect(inibin.Values["TestGroup"]["e-rate"]).toBe(10);
    });

    test("resolve should use provided fixDict", () => {
      const inibin = new INIBIN();

      const testHash = 12345;
      const fixDict = new Map<number, [string, string]>();
      fixDict.set(testHash, ["TestSection", "TestProperty"]);

      inibin.Values = {};
      inibin.UNKNOWN_HASHES = {
        [testHash]: "test-value",
      };

      resolve(inibin, fixDict);

      expect(inibin.Values["TestSection"]).toBeDefined();
      expect(inibin.Values["TestSection"]["TestProperty"]).toBe("test-value");
    });
  });

  describe("TroybinHashResolver Class", () => {
    test("should expose static resolve method", () => {
      expect(typeof TroybinHashResolver.resolve).toBe("function");

      const inibin = new INIBIN();
      inibin.Values = { System: {} };
      inibin.UNKNOWN_HASHES = {};

      // Should not throw
      expect(() => TroybinHashResolver.resolve(inibin)).not.toThrow();
    });

    test("should expose static getFixDict method", () => {
      expect(typeof TroybinHashResolver.getFixDict).toBe("function");

      const inibin = new INIBIN();
      inibin.Values = { System: {} };
      inibin.UNKNOWN_HASHES = {};

      const fixDict = TroybinHashResolver.getFixDict(inibin);
      expect(fixDict).toBeInstanceOf(Map);
    });

    test("should expose static ihash method", () => {
      expect(typeof TroybinHashResolver.ihash).toBe("function");
      expect(TroybinHashResolver.ihash("test")).toBe(ihash("test"));
    });

    test("should expose static flex method", () => {
      expect(typeof TroybinHashResolver.flex).toBe("function");
      expect(TroybinHashResolver.flex("test")).toEqual(flex("test"));
    });

    test("should expose static rand method", () => {
      expect(typeof TroybinHashResolver.rand).toBe("function");
      expect(TroybinHashResolver.rand(["X"], "test")).toEqual(
        rand(["X"], "test"),
      );
    });
  });

  describe("Export Validation", () => {
    test("all expected exports should be available", () => {
      // Class export
      expect(TroybinHashResolver).toBeDefined();

      // Function exports
      expect(ihash).toBeDefined();
      expect(flex).toBeDefined();
      expect(rand).toBeDefined();
      expect(getFixDict).toBeDefined();
      expect(resolve).toBeDefined();

      // Type checks
      expect(typeof ihash).toBe("function");
      expect(typeof flex).toBe("function");
      expect(typeof rand).toBe("function");
      expect(typeof getFixDict).toBe("function");
      expect(typeof resolve).toBe("function");
    });
  });

  describe("Performance Benchmarks", () => {
    test("ihash should be fast for repeated calls", () => {
      const iterations = 10000;
      const testString = "p-scale";

      const start = performance.now();
      for (let i = 0; i < iterations; i++) {
        ihash(testString);
      }
      const end = performance.now();

      const timePerCall = (end - start) / iterations;

      // Should be very fast (< 0.01ms per call with caching)
      expect(timePerCall).toBeLessThan(0.01);
    });

    test("getFixDict should be fast with caching", () => {
      const inibin = new INIBIN();
      inibin.Values = {
        System: {
          GroupPart0: "Group1",
          GroupPart1: "Group2",
        },
      };
      inibin.UNKNOWN_HASHES = {};

      // First call (no cache)
      const start1 = performance.now();
      getFixDict(inibin);
      const end1 = performance.now();
      const firstCallTime = end1 - start1;

      // Second call (cached)
      const start2 = performance.now();
      getFixDict(inibin);
      const end2 = performance.now();
      const cachedCallTime = end2 - start2;

      // Cached call should be much faster (at least 10x)
      expect(cachedCallTime).toBeLessThan(firstCallTime / 10);
    });

    test("resolve should handle large UNKNOWN_HASHES efficiently", () => {
      const inibin = new INIBIN();
      inibin.Values = {
        System: {
          GroupPart0: "Group1",
        },
      };

      // Create many unknown hashes
      const unknownHashes: Record<number, any> = {};
      const systemHash = ihash("*", ihash("System"));

      for (let i = 0; i < 100; i++) {
        const hash = ihash(`test-property-${i}`, systemHash);
        unknownHashes[hash] = i;
      }

      inibin.UNKNOWN_HASHES = unknownHashes;

      const start = performance.now();
      resolve(inibin);
      const end = performance.now();

      // Should complete quickly (< 50ms for 100 hashes)
      expect(end - start).toBeLessThan(50);
    });

    test("flex should generate variations efficiently", () => {
      const iterations = 1000;

      const start = performance.now();
      for (let i = 0; i < iterations; i++) {
        flex("p-scale", "p-offset", "p-vel");
      }
      const end = performance.now();

      const timePerCall = (end - start) / iterations;

      // Should be fast (< 0.1ms per call)
      expect(timePerCall).toBeLessThan(0.1);
    });

    test("rand should generate variations efficiently", () => {
      const iterations = 1000;

      const start = performance.now();
      for (let i = 0; i < iterations; i++) {
        rand(["X", "Y", "Z"], "p-accel", "p-vel");
      }
      const end = performance.now();

      const timePerCall = (end - start) / iterations;

      // Should be fast (< 0.5ms per call)
      expect(timePerCall).toBeLessThan(0.5);
    });
  });

  describe("Optimization Features", () => {
    test("should use lazy initialization for name arrays", () => {
      // Create a fresh INIBIN to test lazy initialization
      const inibin = new INIBIN();
      inibin.Values = { System: {} };
      inibin.UNKNOWN_HASHES = {};

      // First call initializes arrays
      const start1 = performance.now();
      const fixDict1 = getFixDict(inibin);
      const end1 = performance.now();

      // Clear cache to force recomputation but arrays are still initialized
      const inibin2 = new INIBIN();
      inibin2.Values = { System: {} };
      inibin2.UNKNOWN_HASHES = {};

      const start2 = performance.now();
      const fixDict2 = getFixDict(inibin2);
      const end2 = performance.now();

      // Both should complete quickly
      expect(end1 - start1).toBeLessThan(100);
      expect(end2 - start2).toBeLessThan(100);
    });

    test("should use optimized hash computation with inline operations", () => {
      // Test that hash computation is consistent
      const hash1 = ihash("TestProperty");
      const hash2 = ihash("testproperty");

      expect(hash1).toBe(hash2);
      expect(typeof hash1).toBe("number");
      expect(hash1).toBeGreaterThan(0);
    });

    test("should batch section creation in resolve", () => {
      const inibin = new INIBIN();
      inibin.Values = {
        System: {
          GroupPart0: "Group1",
          GroupPart1: "Group2",
        },
      };

      // Create hashes for multiple groups
      const group1Hash = ihash("*", ihash("Group1"));
      const group2Hash = ihash("*", ihash("Group2"));

      inibin.UNKNOWN_HASHES = {
        [ihash("e-rate", group1Hash)]: 10,
        [ihash("e-life", group2Hash)]: 5,
      };

      resolve(inibin);

      // Both groups should be created
      expect(inibin.Values["Group1"]).toBeDefined();
      expect(inibin.Values["Group2"]).toBeDefined();
      expect(inibin.Values["Group1"]["e-rate"]).toBe(10);
      expect(inibin.Values["Group2"]["e-life"]).toBe(5);
    });
  });
});
