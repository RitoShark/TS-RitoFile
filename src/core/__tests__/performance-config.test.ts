/**
 * Tests for performance configuration
 */

import {
  getPerformanceConfig,
  setPerformanceConfig,
  resetPerformanceConfig,
  defaultPerformanceConfig,
  PerformanceConfig,
} from "../performance-config";

describe("Performance Config", () => {
  beforeEach(() => {
    // Reset to defaults before each test
    resetPerformanceConfig();
  });

  describe("getPerformanceConfig", () => {
    it("should return default configuration initially", () => {
      const config = getPerformanceConfig();
      expect(config.bufferPool.enabled).toBe(true);
      expect(config.bufferPool.maxPoolSize).toBe(64 * 1024 * 1024);
      expect(config.streaming.chunkSize).toBe(4 * 1024 * 1024);
      expect(config.compression.zstdLevel).toBe(3);
      expect(config.hash.cacheSize).toBe(100000);
    });

    it("should return a frozen object", () => {
      const config = getPerformanceConfig();
      expect(Object.isFrozen(config)).toBe(true);
      expect(Object.isFrozen(config.bufferPool)).toBe(true);
    });

    it("should return cached object on repeated calls", () => {
      const config1 = getPerformanceConfig();
      const config2 = getPerformanceConfig();
      expect(config1).toBe(config2); // Same reference
    });
  });

  describe("setPerformanceConfig", () => {
    it("should merge partial configuration", () => {
      setPerformanceConfig({
        bufferPool: {
          maxPoolSize: 128 * 1024 * 1024,
        },
      });

      const config = getPerformanceConfig();
      expect(config.bufferPool.maxPoolSize).toBe(128 * 1024 * 1024);
      expect(config.bufferPool.enabled).toBe(true); // Other values preserved
    });

    it("should invalidate cache after setting", () => {
      const config1 = getPerformanceConfig();
      setPerformanceConfig({
        streaming: {
          chunkSize: 8 * 1024 * 1024,
        },
      });
      const config2 = getPerformanceConfig();
      expect(config1).not.toBe(config2); // Different reference
      expect(config2.streaming.chunkSize).toBe(8 * 1024 * 1024);
    });

    it("should validate maxPoolSize range", () => {
      expect(() => {
        setPerformanceConfig({
          bufferPool: {
            maxPoolSize: 500 * 1024, // Too small (< 1MB)
          },
        });
      }).toThrow(/maxPoolSize must be between/);

      expect(() => {
        setPerformanceConfig({
          bufferPool: {
            maxPoolSize: 2 * 1024 * 1024 * 1024, // Too large (> 1GB)
          },
        });
      }).toThrow(/maxPoolSize must be between/);
    });

    it("should validate maxBufferSize range", () => {
      expect(() => {
        setPerformanceConfig({
          bufferPool: {
            maxBufferSize: 1024, // Too small (< 4KB)
          },
        });
      }).toThrow(/maxBufferSize must be between/);
    });

    it("should validate minBufferSize range", () => {
      expect(() => {
        setPerformanceConfig({
          bufferPool: {
            minBufferSize: 500, // Too small (< 1KB)
          },
        });
      }).toThrow(/minBufferSize must be between/);
    });

    it("should validate minBufferSize < maxBufferSize", () => {
      expect(() => {
        setPerformanceConfig({
          bufferPool: {
            minBufferSize: 8 * 1024 * 1024,
            maxBufferSize: 4 * 1024 * 1024,
          },
        });
      }).toThrow(/minBufferSize.*cannot be greater than maxBufferSize/);
    });

    it("should validate chunkSize range", () => {
      expect(() => {
        setPerformanceConfig({
          streaming: {
            chunkSize: 1024, // Too small (< 64KB)
          },
        });
      }).toThrow(/chunkSize must be between/);
    });

    it("should validate parallelWorkers range", () => {
      expect(() => {
        setPerformanceConfig({
          streaming: {
            parallelWorkers: 0, // Too small
          },
        });
      }).toThrow(/parallelWorkers must be between/);

      expect(() => {
        setPerformanceConfig({
          streaming: {
            parallelWorkers: 100, // Too large
          },
        });
      }).toThrow(/parallelWorkers must be between/);
    });

    it("should validate parallelWorkers is integer", () => {
      expect(() => {
        setPerformanceConfig({
          streaming: {
            parallelWorkers: 4.5,
          },
        });
      }).toThrow(/parallelWorkers must be an integer/);
    });

    it("should validate zstdLevel range", () => {
      expect(() => {
        setPerformanceConfig({
          compression: {
            zstdLevel: 0, // Too small
          },
        });
      }).toThrow(/zstdLevel must be between/);

      expect(() => {
        setPerformanceConfig({
          compression: {
            zstdLevel: 25, // Too large
          },
        });
      }).toThrow(/zstdLevel must be between/);
    });

    it("should validate zstdLevel is integer", () => {
      expect(() => {
        setPerformanceConfig({
          compression: {
            zstdLevel: 3.5,
          },
        });
      }).toThrow(/zstdLevel must be an integer/);
    });

    it("should validate cacheSize range", () => {
      expect(() => {
        setPerformanceConfig({
          hash: {
            cacheSize: 100, // Too small
          },
        });
      }).toThrow(/cacheSize must be between/);
    });

    it("should validate cacheSize is integer", () => {
      expect(() => {
        setPerformanceConfig({
          hash: {
            cacheSize: 10000.5,
          },
        });
      }).toThrow(/cacheSize must be an integer/);
    });
  });

  describe("resetPerformanceConfig", () => {
    it("should reset to default configuration", () => {
      setPerformanceConfig({
        bufferPool: {
          maxPoolSize: 128 * 1024 * 1024,
        },
        streaming: {
          chunkSize: 8 * 1024 * 1024,
        },
      });

      resetPerformanceConfig();

      const config = getPerformanceConfig();
      expect(config.bufferPool.maxPoolSize).toBe(64 * 1024 * 1024);
      expect(config.streaming.chunkSize).toBe(4 * 1024 * 1024);
    });

    it("should invalidate cache after reset", () => {
      setPerformanceConfig({
        bufferPool: {
          maxPoolSize: 128 * 1024 * 1024,
        },
      });
      const config1 = getPerformanceConfig();

      resetPerformanceConfig();
      const config2 = getPerformanceConfig();

      expect(config1).not.toBe(config2);
    });
  });

  describe("defaultPerformanceConfig", () => {
    it("should be frozen", () => {
      expect(Object.isFrozen(defaultPerformanceConfig)).toBe(true);
      expect(Object.isFrozen(defaultPerformanceConfig.bufferPool)).toBe(true);
    });

    it("should have expected default values", () => {
      expect(defaultPerformanceConfig.bufferPool.enabled).toBe(true);
      expect(defaultPerformanceConfig.bufferPool.maxPoolSize).toBe(
        64 * 1024 * 1024,
      );
      expect(defaultPerformanceConfig.bufferPool.maxBufferSize).toBe(
        16 * 1024 * 1024,
      );
      expect(defaultPerformanceConfig.bufferPool.minBufferSize).toBe(4 * 1024);
      expect(defaultPerformanceConfig.bufferPool.enableStats).toBe(false);

      expect(defaultPerformanceConfig.streaming.chunkSize).toBe(
        4 * 1024 * 1024,
      );
      expect(defaultPerformanceConfig.streaming.enableParallel).toBe(true);
      expect(defaultPerformanceConfig.streaming.parallelWorkers).toBe(4);

      expect(defaultPerformanceConfig.compression.reuseContexts).toBe(true);
      expect(defaultPerformanceConfig.compression.zstdLevel).toBe(3);
      expect(defaultPerformanceConfig.compression.enableParallel).toBe(true);

      expect(defaultPerformanceConfig.hash.warmCache).toBe(true);
      expect(defaultPerformanceConfig.hash.cacheSize).toBe(100000);

      expect(defaultPerformanceConfig.debug.enableStats).toBe(false);
      expect(defaultPerformanceConfig.debug.logPerformance).toBe(false);
    });
  });

  describe("Type exports", () => {
    it("should export PerformanceConfig type", () => {
      // This is a compile-time check
      const config: PerformanceConfig = getPerformanceConfig() as any;
      expect(config).toBeDefined();
    });
  });
});
