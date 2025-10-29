/**
 * Tests for PerformanceFeatures
 */

import { PerformanceFeatures } from "../performance-features";

describe("PerformanceFeatures", () => {
  beforeEach(() => {
    // Reset state before each test
    PerformanceFeatures.reset();
  });

  describe("Initialization", () => {
    it("should initialize successfully", async () => {
      await PerformanceFeatures.initialize();
      expect(PerformanceFeatures.isInitialized()).toBe(true);
    });

    it("should return immediately if already initialized", async () => {
      await PerformanceFeatures.initialize();
      const firstInit = PerformanceFeatures.isInitialized();

      await PerformanceFeatures.initialize();
      const secondInit = PerformanceFeatures.isInitialized();

      expect(firstInit).toBe(true);
      expect(secondInit).toBe(true);
    });

    it("should handle concurrent initialization calls", async () => {
      const promises = [
        PerformanceFeatures.initialize(),
        PerformanceFeatures.initialize(),
        PerformanceFeatures.initialize(),
      ];

      await Promise.all(promises);
      expect(PerformanceFeatures.isInitialized()).toBe(true);
    });
  });

  describe("Feature Status", () => {
    it("should return feature status", async () => {
      await PerformanceFeatures.initialize();
      const status = PerformanceFeatures.getStatus();

      expect(status).toHaveProperty("nativeZstd");
      expect(status).toHaveProperty("xxhashWasm");
      expect(status).toHaveProperty("bufferPool");
      expect(status).toHaveProperty("nativeZlib");

      expect(typeof status.nativeZstd).toBe("boolean");
      expect(typeof status.xxhashWasm).toBe("boolean");
      expect(typeof status.bufferPool).toBe("boolean");
      expect(typeof status.nativeZlib).toBe("boolean");
    });

    it("should check individual feature availability", async () => {
      await PerformanceFeatures.initialize();

      const nativeZstd = PerformanceFeatures.isAvailable("nativeZstd");
      const xxhashWasm = PerformanceFeatures.isAvailable("xxhashWasm");
      const bufferPool = PerformanceFeatures.isAvailable("bufferPool");
      const nativeZlib = PerformanceFeatures.isAvailable("nativeZlib");

      expect(typeof nativeZstd).toBe("boolean");
      expect(typeof xxhashWasm).toBe("boolean");
      expect(typeof bufferPool).toBe("boolean");
      expect(typeof nativeZlib).toBe("boolean");
    });

    it("should return a copy of status to prevent modification", async () => {
      await PerformanceFeatures.initialize();
      const status1 = PerformanceFeatures.getStatus();
      const status2 = PerformanceFeatures.getStatus();

      expect(status1).not.toBe(status2);
      expect(status1).toEqual(status2);
    });
  });

  describe("Detection Results", () => {
    it("should provide detailed detection results", async () => {
      await PerformanceFeatures.initialize();

      const nativeZstdResult =
        PerformanceFeatures.getDetectionResult("nativeZstd");
      expect(nativeZstdResult).toBeDefined();
      expect(nativeZstdResult).toHaveProperty("available");
      expect(typeof nativeZstdResult!.available).toBe("boolean");

      if (nativeZstdResult!.testDuration !== undefined) {
        expect(typeof nativeZstdResult!.testDuration).toBe("number");
        expect(nativeZstdResult!.testDuration).toBeGreaterThanOrEqual(0);
      }
    });

    it("should provide all detection results", async () => {
      await PerformanceFeatures.initialize();

      const allResults = PerformanceFeatures.getAllDetectionResults();
      expect(allResults.size).toBeGreaterThan(0);

      for (const [feature, result] of allResults.entries()) {
        expect(result).toHaveProperty("available");
        expect(typeof result.available).toBe("boolean");
      }
    });

    it("should include error information for unavailable features", async () => {
      await PerformanceFeatures.initialize();

      const allResults = PerformanceFeatures.getAllDetectionResults();

      for (const [feature, result] of allResults.entries()) {
        if (!result.available && result.error) {
          expect(typeof result.error).toBe("string");
          expect(result.error.length).toBeGreaterThan(0);
        }
      }
    });
  });

  describe("Wait for Initialization", () => {
    it("should wait for initialization to complete", async () => {
      const initPromise = PerformanceFeatures.initialize();
      await PerformanceFeatures.waitForInitialization();

      expect(PerformanceFeatures.isInitialized()).toBe(true);
    });

    it("should return immediately if already initialized", async () => {
      await PerformanceFeatures.initialize();

      const startTime = Date.now();
      await PerformanceFeatures.waitForInitialization();
      const duration = Date.now() - startTime;

      expect(duration).toBeLessThan(10);
    });
  });

  describe("Reset", () => {
    it("should reset initialization state", async () => {
      await PerformanceFeatures.initialize();
      expect(PerformanceFeatures.isInitialized()).toBe(true);

      PerformanceFeatures.reset();
      expect(PerformanceFeatures.isInitialized()).toBe(false);
    });

    it("should clear detection results on reset", async () => {
      await PerformanceFeatures.initialize();
      const resultsBefore = PerformanceFeatures.getAllDetectionResults();
      expect(resultsBefore.size).toBeGreaterThan(0);

      PerformanceFeatures.reset();
      const resultsAfter = PerformanceFeatures.getAllDetectionResults();
      expect(resultsAfter.size).toBe(0);
    });

    it("should allow re-initialization after reset", async () => {
      await PerformanceFeatures.initialize();
      PerformanceFeatures.reset();

      await PerformanceFeatures.initialize();
      expect(PerformanceFeatures.isInitialized()).toBe(true);
    });
  });

  describe("Warning Messages", () => {
    it("should not throw when warning about unavailable features", async () => {
      await PerformanceFeatures.initialize();

      expect(() => {
        PerformanceFeatures.warnIfUnavailable("nativeZstd", "Test operation");
        PerformanceFeatures.warnIfUnavailable("xxhashWasm", "Test operation");
        PerformanceFeatures.warnIfUnavailable("bufferPool", "Test operation");
        PerformanceFeatures.warnIfUnavailable("nativeZlib", "Test operation");
      }).not.toThrow();
    });
  });

  describe("Export Compatibility", () => {
    it("should export PerformanceFeatureStatus interface", () => {
      const status = PerformanceFeatures.getStatus();

      // Verify the interface structure
      const keys = Object.keys(status);
      expect(keys).toContain("nativeZstd");
      expect(keys).toContain("xxhashWasm");
      expect(keys).toContain("bufferPool");
      expect(keys).toContain("nativeZlib");
    });

    it("should maintain all public methods", () => {
      expect(typeof PerformanceFeatures.initialize).toBe("function");
      expect(typeof PerformanceFeatures.getStatus).toBe("function");
      expect(typeof PerformanceFeatures.isAvailable).toBe("function");
      expect(typeof PerformanceFeatures.getDetectionResult).toBe("function");
      expect(typeof PerformanceFeatures.getAllDetectionResults).toBe(
        "function",
      );
      expect(typeof PerformanceFeatures.warnIfUnavailable).toBe("function");
      expect(typeof PerformanceFeatures.isInitialized).toBe("function");
      expect(typeof PerformanceFeatures.waitForInitialization).toBe("function");
      expect(typeof PerformanceFeatures.reset).toBe("function");
    });
  });
});
