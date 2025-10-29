/**
 * Additional hash algorithms for League of Legends file formats
 * Based on reference implementations from LeagueToolkit and RustyLeague
 *
 * Enhanced with:
 * - Automatic xxhash-wasm initialization on module load
 * - Global caching of xxHash instance for maximum performance
 * - Fallback detection with performance warnings
 * - Optimized hot paths for hash computation
 *
 * Performance optimizations inspired by:
 * - LeagueToolkit (C#): Stack allocation for small strings, efficient UTF-8 encoding
 * - wadtools (Rust): Uses native xxhash via league-toolkit dependency
 * - lolpytools (Python): Simple xxhash library usage as baseline
 */

// ============================================================================
// Global State and Configuration
// ============================================================================

// xxHash instance and initialization state
let xxhashInstance: any = null;
let xxhashInitPromise: Promise<any> | null = null;
let xxhashInitialized = false;
let xxhashFallback = false;

// Buffer pool for small string conversions (inspired by LeagueToolkit's stack allocation)
// Reuse buffers for strings up to 512 bytes to reduce allocations
const SMALL_BUFFER_SIZE = 512;
const SMALL_STRING_CHAR_LIMIT = 170; // ~170 chars = ~512 bytes UTF-8 worst case
let smallBuffer: Buffer | null = null;

// ============================================================================
// Initialization
// ============================================================================

/**
 * Initialize xxhash-wasm on module load
 * This ensures native xxHash is always available for maximum performance
 *
 * Initialization strategy:
 * - Runs immediately on module load
 * - Pre-allocates small buffer for hot path optimization
 * - Sets fallback flag if initialization fails
 * - Provides clear warning if native library unavailable
 */
async function initializeXXHashOnLoad(): Promise<void> {
  try {
    const xxhash = require("xxhash-wasm");
    xxhashInstance = await xxhash();
    xxhashInitialized = true;

    // Pre-allocate small buffer for hot path optimization
    smallBuffer = Buffer.allocUnsafe(SMALL_BUFFER_SIZE);

    // Store in global for backward compatibility
    (global as any).__xxhashInstance = xxhashInstance;

    if (process.env.NODE_ENV !== "test") {
      console.log("[ts-ritofile] xxhash-wasm initialized successfully");
    }
  } catch (error) {
    xxhashFallback = true;
    xxhashInitialized = false;

    console.warn(
      "[ts-ritofile] WARNING: xxhash-wasm not available. " +
        "Performance will be significantly degraded. " +
        "Install xxhash-wasm for optimal performance: npm install xxhash-wasm",
    );
  }
}

// Start initialization immediately on module load
initializeXXHashOnLoad().catch(console.error);

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Common error message for missing xxhash-wasm
 */
const XXHASH_NOT_AVAILABLE_ERROR =
  "xxhash-wasm not available. Install it for optimal performance: npm install xxhash-wasm";

/**
 * Hash a lowercase string using the optimized path
 * Extracted common pattern from hashStringLC and hashStringLCAsync
 *
 * @param lowerStr - Already lowercased string
 * @returns 64-bit hash as bigint
 */
function hashLowercaseString(lowerStr: string): bigint {
  // Optimized path for small strings (most common case)
  // Inspired by LeagueToolkit's stack allocation for strings < 512 bytes
  if (smallBuffer && lowerStr.length < SMALL_STRING_CHAR_LIMIT) {
    const bytesWritten = smallBuffer.write(
      lowerStr,
      0,
      SMALL_BUFFER_SIZE,
      "utf8",
    );
    return xxhashInstance.h64Raw(smallBuffer.subarray(0, bytesWritten));
  }

  // Fallback for larger strings
  const input = Buffer.from(lowerStr, "utf8");
  return xxhashInstance.h64Raw(input);
}

// ============================================================================
// Public Hash Functions
// ============================================================================

/**
 * SDBM hash algorithm
 * Simple, effective hash function used in some legacy formats
 *
 * Optimized implementation:
 * - Uses bit operations for performance
 * - Matches LeagueToolkit C# implementation (65599 multiplier)
 *
 * @param str - String to hash
 * @returns 32-bit unsigned integer hash
 *
 * @example
 * ```typescript
 * const hash = sdbm("example");
 * console.log(hash); // 1234567890
 * ```
 */
export function sdbm(str: string): number {
  let hash = 0;
  // Optimized hot path: use direct character code access
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    // hash = c + (hash << 6) + (hash << 16) - hash
    // Equivalent to: hash = c + 65599 * hash (matches LeagueToolkit)
    hash = c + (hash << 6) + (hash << 16) - hash;
  }
  return hash >>> 0; // Convert to unsigned 32-bit integer
}

/**
 * Case-insensitive xxHash64 wrapper (synchronous)
 * Converts string to lowercase before hashing
 * Uses the xxhash-wasm library for accurate xxHash64 implementation
 *
 * Automatically uses the globally cached xxHash instance initialized on module load.
 * Falls back to error if xxhash-wasm is not available.
 *
 * Optimized hot path:
 * - Reuses small buffer for strings up to 512 bytes (inspired by LeagueToolkit)
 * - Reduces allocations for common case (most paths are < 512 bytes)
 * - Falls back to regular allocation for larger strings
 *
 * @param str - String to hash (will be converted to lowercase)
 * @returns 64-bit unsigned integer hash as bigint
 *
 * @example
 * ```typescript
 * const hash = hashStringLC("MyString");
 * console.log(hash); // Same as hashStringLC("mystring")
 * ```
 */
export function hashStringLC(str: string): bigint {
  // Check initialization state
  if (!xxhashInstance) {
    if (xxhashFallback) {
      throw new Error(XXHASH_NOT_AVAILABLE_ERROR);
    }
    throw new Error(
      "xxhash-wasm not yet initialized. Use hashStringLCAsync() or wait for initialization.",
    );
  }

  // Convert to lowercase and hash using optimized path
  const lowerStr = str.toLowerCase();
  return hashLowercaseString(lowerStr);
}

/**
 * Case-insensitive xxHash64 wrapper (asynchronous)
 * Converts string to lowercase before hashing
 * Auto-initializes xxhash-wasm if needed
 *
 * This method ensures xxHash is initialized before use, making it safe to call
 * immediately after module load.
 *
 * Optimized hot path:
 * - Reuses small buffer for strings up to 512 bytes
 * - Lazy initialization with promise caching
 *
 * @param str - String to hash (will be converted to lowercase)
 * @returns Promise resolving to 64-bit unsigned integer hash as bigint
 *
 * @example
 * ```typescript
 * const hash = await hashStringLCAsync("MyString");
 * console.log(hash); // Same as await hashStringLCAsync("mystring")
 * ```
 */
export async function hashStringLCAsync(str: string): Promise<bigint> {
  // Lazy initialization if not already done
  if (!xxhashInstance && !xxhashFallback) {
    if (!xxhashInitPromise) {
      try {
        const xxhash = require("xxhash-wasm");
        xxhashInitPromise = xxhash();
        xxhashInstance = await xxhashInitPromise;
        xxhashInitialized = true;

        // Pre-allocate small buffer for hot path optimization
        if (!smallBuffer) {
          smallBuffer = Buffer.allocUnsafe(SMALL_BUFFER_SIZE);
        }

        (global as any).__xxhashInstance = xxhashInstance;
      } catch (error) {
        xxhashFallback = true;
        throw new Error(XXHASH_NOT_AVAILABLE_ERROR);
      }
    } else {
      // Wait for existing initialization promise
      xxhashInstance = await xxhashInitPromise;
    }
  }

  // Check if initialization succeeded
  if (!xxhashInstance) {
    throw new Error(XXHASH_NOT_AVAILABLE_ERROR);
  }

  // Convert to lowercase and hash using optimized path
  const lowerStr = str.toLowerCase();
  return hashLowercaseString(lowerStr);
}

// ============================================================================
// Status and Diagnostic Functions
// ============================================================================

/**
 * Check if native xxHash is available
 *
 * @returns true if xxhash-wasm is initialized and available
 */
export function isXXHashAvailable(): boolean {
  return xxhashInitialized && xxhashInstance !== null;
}

/**
 * Check if xxHash is using fallback (not available)
 *
 * @returns true if xxhash-wasm failed to load
 */
export function isXXHashFallback(): boolean {
  return xxhashFallback;
}

/**
 * Get xxHash initialization status
 *
 * @returns Object with initialization status details
 */
export function getXXHashStatus(): {
  initialized: boolean;
  fallback: boolean;
  available: boolean;
} {
  return {
    initialized: xxhashInitialized,
    fallback: xxhashFallback,
    available: xxhashInitialized && !xxhashFallback,
  };
}
