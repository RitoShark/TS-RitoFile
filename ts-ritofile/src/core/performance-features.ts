/**
 * Performance Features Detection
 *
 * Detects availability of native dependencies and provides graceful degradation.
 * Logs warnings when falling back to slower implementations.
 *
 * Optimizations:
 * - Caches feature detection results to avoid repeated checks
 * - Lazy initialization on first access
 * - Detailed logging for debugging feature availability
 * - Efficient fallback handling
 */

import { performanceConfig } from "./performance-config";

export interface PerformanceFeatureStatus {
  /** Native zstd compression available */
  nativeZstd: boolean;
  /** xxhash-wasm available */
  xxhashWasm: boolean;
  /** Buffer pool enabled and working */
  bufferPool: boolean;
  /** Native zlib available */
  nativeZlib: boolean;
}

/**
 * Detailed feature detection result with error information
 */
interface FeatureDetectionResult {
  available: boolean;
  error?: string;
  testDuration?: number;
}

/**
 * Performance features detection and status
 *
 * This class provides optimized feature detection with caching to avoid
 * repeated expensive checks. Results are cached after first detection.
 */
export class PerformanceFeatures {
  // Cached feature status - populated on first initialization
  private static status: PerformanceFeatureStatus = {
    nativeZstd: false,
    xxhashWasm: false,
    bufferPool: false,
    nativeZlib: false,
  };

  // Detailed detection results for debugging
  private static detectionResults: Map<
    keyof PerformanceFeatureStatus,
    FeatureDetectionResult
  > = new Map();

  // Initialization state
  private static initialized = false;
  private static initializationPromise: Promise<void> | null = null;

  /**
   * Initialize and detect all performance features
   *
   * This method is optimized to:
   * - Return immediately if already initialized (cached result)
   * - Reuse in-flight initialization promise to avoid duplicate work
   * - Run all feature tests and cache results
   * - Provide detailed logging when enabled
   */
  static async initialize(): Promise<void> {
    // Fast path: already initialized, return cached results
    if (this.initialized) {
      return;
    }

    // If initialization is in progress, wait for it
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    // Start initialization
    this.initializationPromise = this.performInitialization();

    try {
      await this.initializationPromise;
    } finally {
      this.initializationPromise = null;
    }
  }

  /**
   * Perform the actual feature detection
   * Internal method that does the heavy lifting
   */
  private static async performInitialization(): Promise<void> {
    const startTime = Date.now();

    // Test native zstd
    const zstdResult = await this.testNativeZstd();
    this.status.nativeZstd = zstdResult.available;
    this.detectionResults.set("nativeZstd", zstdResult);

    if (!zstdResult.available) {
      if (performanceConfig.debug.logPerformance) {
        console.warn(
          "[ts-ritofile] zstd-napi not available, using slower fallback compression",
        );
        if (zstdResult.error) {
          console.warn(`[ts-ritofile] zstd-napi error: ${zstdResult.error}`);
        }
      }
    }

    // Test xxhash-wasm
    const xxhashResult = await this.testXXHashWasm();
    this.status.xxhashWasm = xxhashResult.available;
    this.detectionResults.set("xxhashWasm", xxhashResult);

    if (!xxhashResult.available) {
      if (performanceConfig.debug.logPerformance) {
        console.warn(
          "[ts-ritofile] xxhash-wasm not available, using js-xxhash fallback",
        );
        if (xxhashResult.error) {
          console.warn(
            `[ts-ritofile] xxhash-wasm error: ${xxhashResult.error}`,
          );
        }
      }
    }

    // Test buffer pool
    const bufferPoolResult = this.testBufferPool();
    this.status.bufferPool = bufferPoolResult.available;
    this.detectionResults.set("bufferPool", bufferPoolResult);

    if (!bufferPoolResult.available) {
      if (performanceConfig.debug.logPerformance) {
        console.warn("[ts-ritofile] Buffer pool disabled or not working");
        if (bufferPoolResult.error) {
          console.warn(
            `[ts-ritofile] Buffer pool error: ${bufferPoolResult.error}`,
          );
        }
      }
    }

    // Test native zlib
    const zlibResult = this.testNativeZlib();
    this.status.nativeZlib = zlibResult.available;
    this.detectionResults.set("nativeZlib", zlibResult);

    if (!zlibResult.available) {
      if (performanceConfig.debug.logPerformance) {
        console.warn("[ts-ritofile] Native zlib not available");
        if (zlibResult.error) {
          console.warn(`[ts-ritofile] Native zlib error: ${zlibResult.error}`);
        }
      }
    }

    this.initialized = true;

    const totalTime = Date.now() - startTime;

    if (performanceConfig.debug.logPerformance) {
      console.log(
        "[ts-ritofile] Performance features initialized:",
        this.status,
      );
      console.log(
        `[ts-ritofile] Feature detection completed in ${totalTime}ms`,
      );

      // Log detailed results if available
      this.logDetailedResults();
    }
  }

  /**
   * Log detailed feature detection results for debugging
   */
  private static logDetailedResults(): void {
    if (!performanceConfig.debug.logPerformance) {
      return;
    }

    console.log("[ts-ritofile] Detailed feature detection results:");

    for (const [feature, result] of this.detectionResults.entries()) {
      const status = result.available ? "✓" : "✗";
      const duration = result.testDuration ? ` (${result.testDuration}ms)` : "";
      console.log(`  ${status} ${feature}${duration}`);

      if (!result.available && result.error) {
        console.log(`    Error: ${result.error}`);
      }
    }
  }

  /**
   * Get current feature status
   * Returns a copy to prevent external modification
   */
  static getStatus(): PerformanceFeatureStatus {
    return { ...this.status };
  }

  /**
   * Check if a specific feature is available
   * Optimized for fast lookup with cached results
   */
  static isAvailable(feature: keyof PerformanceFeatureStatus): boolean {
    return this.status[feature];
  }

  /**
   * Get detailed detection result for a feature
   * Useful for debugging feature availability issues
   */
  static getDetectionResult(
    feature: keyof PerformanceFeatureStatus,
  ): FeatureDetectionResult | undefined {
    return this.detectionResults.get(feature);
  }

  /**
   * Get all detailed detection results
   * Returns a copy to prevent external modification
   */
  static getAllDetectionResults(): Map<
    keyof PerformanceFeatureStatus,
    FeatureDetectionResult
  > {
    return new Map(this.detectionResults);
  }

  /**
   * Test native zstd availability
   * Returns detailed result with error information and timing
   */
  private static async testNativeZstd(): Promise<FeatureDetectionResult> {
    const startTime = Date.now();

    try {
      const zstd = require("zstd-napi");

      // Try a simple compression to verify it works
      const testData = Buffer.from("test");
      await zstd.compress(testData);

      const duration = Date.now() - startTime;
      return { available: true, testDuration: duration };
    } catch (error) {
      const duration = Date.now() - startTime;
      return {
        available: false,
        error: error instanceof Error ? error.message : String(error),
        testDuration: duration,
      };
    }
  }

  /**
   * Test xxhash-wasm availability
   * Returns detailed result with error information and timing
   */
  private static async testXXHashWasm(): Promise<FeatureDetectionResult> {
    const startTime = Date.now();

    try {
      const xxhash = require("xxhash-wasm");
      const instance = await xxhash();

      // Test that it works
      instance.h32(Buffer.from("test"));

      const duration = Date.now() - startTime;
      return { available: true, testDuration: duration };
    } catch (error) {
      const duration = Date.now() - startTime;
      return {
        available: false,
        error: error instanceof Error ? error.message : String(error),
        testDuration: duration,
      };
    }
  }

  /**
   * Test buffer pool functionality
   * Returns detailed result with error information and timing
   */
  private static testBufferPool(): FeatureDetectionResult {
    const startTime = Date.now();

    try {
      // Check if buffer pool is enabled in config
      if (!performanceConfig.bufferPool.enabled) {
        const duration = Date.now() - startTime;
        return {
          available: false,
          error: "Buffer pool disabled in configuration",
          testDuration: duration,
        };
      }

      // Try to use the buffer pool
      const { globalBufferPool } = require("./buffer-pool");
      const buffer = globalBufferPool.acquire(1024);
      globalBufferPool.release(buffer);

      const duration = Date.now() - startTime;
      return { available: true, testDuration: duration };
    } catch (error) {
      const duration = Date.now() - startTime;
      return {
        available: false,
        error: error instanceof Error ? error.message : String(error),
        testDuration: duration,
      };
    }
  }

  /**
   * Test native zlib availability
   * Returns detailed result with error information and timing
   */
  private static testNativeZlib(): FeatureDetectionResult {
    const startTime = Date.now();

    try {
      const zlib = require("zlib");

      // Test that it works
      const testData = Buffer.from("test");
      zlib.deflateSync(testData);

      const duration = Date.now() - startTime;
      return { available: true, testDuration: duration };
    } catch (error) {
      const duration = Date.now() - startTime;
      return {
        available: false,
        error: error instanceof Error ? error.message : String(error),
        testDuration: duration,
      };
    }
  }

  /**
   * Log a performance warning if feature is not available
   * Optimized to check cached status quickly
   */
  static warnIfUnavailable(
    feature: keyof PerformanceFeatureStatus,
    operation: string,
  ): void {
    if (!this.status[feature] && performanceConfig.debug.logPerformance) {
      const result = this.detectionResults.get(feature);
      const errorInfo = result?.error ? ` (${result.error})` : "";
      console.warn(
        `[ts-ritofile] ${operation} using fallback implementation (${feature} not available${errorInfo})`,
      );
    }
  }

  /**
   * Check if initialization is complete
   * Useful for testing and debugging
   */
  static isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Wait for initialization to complete if in progress
   * Returns immediately if already initialized
   */
  static async waitForInitialization(): Promise<void> {
    if (this.initialized) {
      return;
    }

    if (this.initializationPromise) {
      await this.initializationPromise;
    }
  }

  /**
   * Reset initialization state (mainly for testing)
   * Clears all cached results and forces re-detection on next initialize()
   */
  static reset(): void {
    this.initialized = false;
    this.initializationPromise = null;
    this.status = {
      nativeZstd: false,
      xxhashWasm: false,
      bufferPool: false,
      nativeZlib: false,
    };
    this.detectionResults.clear();
  }
}

/**
 * Initialize performance features on module load
 * This is a non-blocking initialization that runs in the background
 */
PerformanceFeatures.initialize().catch((error) => {
  if (performanceConfig.debug.logPerformance) {
    console.error(
      "[ts-ritofile] Error initializing performance features:",
      error,
    );
  }
});
