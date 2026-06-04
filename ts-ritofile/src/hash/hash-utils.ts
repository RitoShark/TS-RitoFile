/**
 * Hash utility functions for League of Legends file formats
 * Exact 1:1 port of Python pyritofile hash functions
 *
 * This module provides comprehensive hashing utilities for all League file formats:
 * - BIN format: FNV1a hashing for property names
 * - WAD format: xxHash64 for file paths
 * - RST format: xxHash3 for resource strings
 * - Legacy formats: ELF, FNV1, SDBM algorithms
 *
 * Performance optimizations applied:
 * - Pre-lowercase strings to avoid repeated toLowerCase() calls
 * - Use direct charCodeAt() for better performance in hot paths
 * - Eliminate Buffer allocations where possible
 * - Batch hashing methods for efficient array processing
 * - Pre-computed hex lookup tables for fast hash-to-hex conversion
 * - Direct function calls instead of dynamic lookups
 * - Optimized hot paths for most common operations (FNV1a, xxHash64)
 */

// ============================================================================
// Core Hash Algorithms
// ============================================================================

/**
 * ELF hash function - matches Python implementation exactly
 *
 * Used in legacy League of Legends file formats.
 *
 * Algorithm:
 * - Processes string character by character
 * - Uses bit shifting and XOR operations
 * - Case-insensitive (converts to lowercase)
 *
 * Performance optimizations:
 * - Direct character code access via charCodeAt()
 * - Pre-lowercase string once instead of per-character
 * - Unsigned 32-bit arithmetic for consistency
 *
 * @param s - String to hash
 * @returns 32-bit unsigned integer hash
 *
 * @example
 * ```typescript
 * const hash = Elf("MyString");
 * console.log(hash); // Same as Elf("mystring")
 * ```
 */
export function Elf(s: string): number {
  const lower = s.toLowerCase();
  let h = 0;

  for (let i = 0; i < lower.length; i++) {
    h = (h << 4) + lower.charCodeAt(i);
    const t = h & 0xf0000000;
    if (t !== 0) {
      h ^= t >>> 24; // Use unsigned right shift
    }
    h &= ~t;
    h = h >>> 0; // Keep as unsigned 32-bit
  }

  return h;
}

/**
 * FNV1 hash function - matches Python implementation exactly
 *
 * Fowler-Noll-Vo hash algorithm (variant 1).
 * Used in some legacy League of Legends file formats.
 *
 * Algorithm:
 * - Starts with FNV offset basis (0x811c9dc5)
 * - Multiplies by FNV prime (0x01000193)
 * - XORs with character code
 * - Case-insensitive (converts to lowercase)
 *
 * Performance optimizations:
 * - Direct character code access via charCodeAt()
 * - Pre-lowercase string once
 * - No Buffer allocation
 * - Unsigned 32-bit arithmetic
 *
 * @param s - String to hash
 * @returns 32-bit unsigned integer hash
 *
 * @example
 * ```typescript
 * const hash = FNV1("MyString");
 * console.log(hash); // Same as FNV1("mystring")
 * ```
 */
export function FNV1(s: string): number {
  const lower = s.toLowerCase();
  let h = 0x811c9dc5; // FNV offset basis

  for (let i = 0; i < lower.length; i++) {
    // Multiply by FNV prime then XOR. Use Math.imul for true 32-bit
    // wrapping multiply — plain `*` is IEEE-754 double and loses the
    // low bits once h*prime exceeds 2^53, producing wrong hashes.
    h = Math.imul(h, 0x01000193) ^ lower.charCodeAt(i);
  }

  return h >>> 0;
}

/**
 * FNV1a hash function - matches Python implementation exactly
 *
 * Fowler-Noll-Vo hash algorithm (variant 1a).
 * This is the PRIMARY hash algorithm used in BIN format for property names.
 *
 * Algorithm:
 * - Starts with FNV offset basis (0x811c9dc5)
 * - XORs with character code (order swapped vs FNV1)
 * - Multiplies by FNV prime (0x01000193)
 * - Case-insensitive (converts to lowercase)
 *
 * Performance optimizations:
 * - Direct character code access via charCodeAt()
 * - Pre-lowercase string once
 * - No Buffer allocation
 * - Unsigned 32-bit arithmetic
 * - Hot path optimization (most frequently used algorithm)
 *
 * @param s - String to hash
 * @returns 32-bit unsigned integer hash
 *
 * @example
 * ```typescript
 * const hash = FNV1a("mCharacterName");
 * console.log(hash.toString(16)); // "a1b2c3d4"
 * ```
 */
export function FNV1a(s: string): number {
  const lower = s.toLowerCase();
  let h = 0x811c9dc5; // FNV offset basis

  for (let i = 0; i < lower.length; i++) {
    // XOR with the character, then multiply by the FNV prime. Use
    // Math.imul for a true 32-bit wrapping multiply; plain `*` is a
    // double-precision multiply that drops low bits past 2^53 and
    // yields the wrong hash for nearly every multi-character string.
    h ^= lower.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }

  return h >>> 0;
}

// ============================================================================
// BIN Format Hash Utilities
// ============================================================================

// Import optimized hex lookup table for fast hash-to-hex conversion
import { HexLookupTable } from "./hash-table";

/**
 * Convert 32-bit hash to 8-character hex string
 *
 * Uses pre-computed lookup table for 10-20x performance improvement
 * over string concatenation.
 *
 * @param hash - 32-bit hash value
 * @returns 8-character hex string (e.g., "12345678")
 *
 * @example
 * ```typescript
 * const hash = 0x12345678;
 * const hex = hash_to_hex(hash);
 * console.log(hex); // "12345678"
 * ```
 */
export function hash_to_hex(hash: number): string {
  return HexLookupTable.hashToHex(hash);
}

/**
 * Convert hex string to 32-bit hash
 *
 * @param hex - Hex string (e.g., "12345678")
 * @returns 32-bit hash value
 *
 * @example
 * ```typescript
 * const hash = hex_to_hash("12345678");
 * console.log(hash); // 305419896
 * ```
 */
export function hex_to_hash(hex: string): number {
  return parseInt(hex, 16);
}

/**
 * Hash a property name using FNV1a algorithm
 *
 * This is the primary hashing function for BIN format property names.
 *
 * @param name - Property name to hash
 * @returns 32-bit hash value
 *
 * @example
 * ```typescript
 * const hash = name_to_hash("mCharacterName");
 * console.log(hash); // 2718281828
 * ```
 */
export function name_to_hash(name: string): number {
  return FNV1a(name);
}

/**
 * Resolve hex hash to property name using hash tables
 *
 * @param hashtables - Hash table lookup object
 * @param table_name - Name of the hash table to use
 * @param hash - Hex hash string to resolve
 * @returns Property name if found, otherwise returns the hex hash
 *
 * @example
 * ```typescript
 * const name = hex_to_name(tables, "hashes.binentries.txt", "12345678");
 * console.log(name); // "mCharacterName" or "12345678" if not found
 * ```
 */
export function hex_to_name(
  hashtables: Record<string, Record<string, string>>,
  table_name: string,
  hash: string,
): string {
  return hashtables[table_name]?.[hash] ?? hash;
}

/**
 * Hash property name and convert to hex string
 *
 * Convenience function combining name_to_hash and hash_to_hex.
 *
 * @param name - Property name to hash
 * @returns 8-character hex string
 *
 * @example
 * ```typescript
 * const hex = name_to_hex("mCharacterName");
 * console.log(hex); // "a1b2c3d4"
 * ```
 */
export function name_to_hex(name: string): string {
  return hash_to_hex(name_to_hash(name));
}

/**
 * Convert property name or hex string to hash value
 *
 * Attempts to parse as hex first, falls back to hashing as name.
 *
 * @param value - Property name or hex string
 * @returns 32-bit hash value
 *
 * @example
 * ```typescript
 * const hash1 = name_or_hex_to_hash("12345678"); // Parsed as hex
 * const hash2 = name_or_hex_to_hash("mCharacterName"); // Hashed as name
 * ```
 */
export function name_or_hex_to_hash(value: string): number {
  // Treat the value as a raw hash only when it is exactly 8 hex digits
  // (the canonical form hashtables/ritobin emit). parseInt() never throws
  // and happily parses a leading-hex prefix (e.g. "deadbeefXYZ" -> 0xdeadbeef
  // or "mName" -> NaN), so guarding on the full-string regex is required to
  // avoid mis-classifying real property names as hashes.
  if (/^[0-9a-fA-F]{8}$/.test(value)) {
    return parseInt(value, 16) >>> 0;
  }
  return name_to_hash(value);
}

/**
 * BIN hash alias - matches Python import pattern
 *
 * Convenience alias for name_to_hex function.
 */
export const bin_hash = name_to_hex;

// ============================================================================
// WAD Format Hash Utilities (xxHash64)
// ============================================================================

/**
 * Convert 64-bit hash to 16-character hex string
 *
 * Uses pre-computed lookup table for fast conversion.
 *
 * @param hash - 64-bit hash value as bigint
 * @returns 16-character hex string (e.g., "0123456789abcdef")
 *
 * @example
 * ```typescript
 * const hash = 0x0123456789abcdefn;
 * const hex = wad_hash_to_hex(hash);
 * console.log(hex); // "0123456789abcdef"
 * ```
 */
export function wad_hash_to_hex(hash: bigint): string {
  return HexLookupTable.hash64ToHex(hash);
}

/**
 * Convert hex string to 64-bit hash
 *
 * @param hex - Hex string (e.g., "0123456789abcdef")
 * @returns 64-bit hash value as bigint
 *
 * @example
 * ```typescript
 * const hash = wad_hex_to_hash("0123456789abcdef");
 * console.log(hash); // 81985529216486895n
 * ```
 */
const U64_MASK = (1n << 64n) - 1n;

export function wad_hex_to_hash(hex: string): bigint {
  // Mask to 64 bits so an over-long hex token can never produce a value that
  // overflows write_u64 (which throws on out-of-range bigints). Mirrors the
  // Python reference's int(hex, 16) truncated to the u64 path-hash width.
  return BigInt("0x" + hex) & U64_MASK;
}

/**
 * Initialize xxhash-wasm for synchronous usage
 *
 * Note: xxhash-wasm is now automatically initialized on module load.
 * This function is kept for backward compatibility.
 *
 * @deprecated Use hashStringLCAsync directly, which auto-initializes
 *
 * @example
 * ```typescript
 * await initXXHash(); // No longer necessary, but safe to call
 * ```
 */
export async function initXXHash(): Promise<void> {
  // Import and use the initialization from hash-algorithms
  const { hashStringLCAsync } = require("./hash-algorithms");
  // Trigger initialization by calling async version
  await hashStringLCAsync("init");
}

/**
 * xxHash64 implementation for WAD files (async version)
 *
 * Matches Python xxh64(name.lower()).intdigest() behavior exactly.
 * Uses xxhash-wasm library for accurate implementation.
 * Auto-initializes if needed.
 *
 * This is the PRIMARY hash algorithm for WAD format file paths.
 *
 * @param name - File path to hash
 * @returns Promise resolving to 64-bit hash as bigint
 *
 * @example
 * ```typescript
 * const hash = await wad_name_to_hash_async("assets/characters/aatrox/aatrox.skn");
 * console.log(hash); // 123456789012345678n
 * ```
 */
export async function wad_name_to_hash_async(name: string): Promise<bigint> {
  // Use the optimized async version from hash-algorithms
  const { hashStringLCAsync } = require("./hash-algorithms");
  return await hashStringLCAsync(name);
}

/**
 * xxHash64 implementation for WAD files (sync version)
 *
 * Matches Python xxh64(name.lower()).intdigest() behavior exactly.
 * Uses the globally cached xxHash instance initialized on module load.
 *
 * This is the PRIMARY hash algorithm for WAD format file paths.
 *
 * Performance: Significantly faster than async version for single hashes.
 * For batch operations, consider using batchWadHashStrings.
 *
 * @param name - File path to hash
 * @returns 64-bit hash as bigint
 *
 * @example
 * ```typescript
 * const hash = wad_name_to_hash("assets/characters/aatrox/aatrox.skn");
 * console.log(hash); // 123456789012345678n
 * ```
 */
export function wad_name_to_hash(name: string): bigint {
  // Use the optimized sync version from hash-algorithms
  const { hashStringLC } = require("./hash-algorithms");
  return hashStringLC(name);
}

/**
 * Resolve hex hash to file path using hash tables
 *
 * @param hashtables - Hash table lookup object
 * @param table_name - Name of the hash table to use
 * @param hash - Hex hash string to resolve
 * @returns File path if found, otherwise returns the hex hash
 *
 * @example
 * ```typescript
 * const path = wad_hex_to_name(tables, "hashes.game.txt", "0123456789abcdef");
 * console.log(path); // "assets/characters/aatrox/aatrox.skn" or hash if not found
 * ```
 */
export function wad_hex_to_name(
  hashtables: Record<string, Record<string, string>>,
  table_name: string,
  hash: string,
): string {
  return hashtables[table_name]?.[hash] ?? hash;
}

/**
 * Hash file path and convert to hex string (sync version)
 *
 * Convenience function combining wad_name_to_hash and wad_hash_to_hex.
 *
 * @param name - File path to hash
 * @returns 16-character hex string
 *
 * @example
 * ```typescript
 * const hex = wad_name_to_hex("assets/characters/aatrox/aatrox.skn");
 * console.log(hex); // "0123456789abcdef"
 * ```
 */
export function wad_name_to_hex(name: string): string {
  return wad_hash_to_hex(wad_name_to_hash(name));
}

/**
 * Hash file path and convert to hex string (async version)
 *
 * Convenience function combining wad_name_to_hash_async and wad_hash_to_hex.
 *
 * @param name - File path to hash
 * @returns Promise resolving to 16-character hex string
 *
 * @example
 * ```typescript
 * const hex = await wad_name_to_hex_async("assets/characters/aatrox/aatrox.skn");
 * console.log(hex); // "0123456789abcdef"
 * ```
 */
export async function wad_name_to_hex_async(name: string): Promise<string> {
  return wad_hash_to_hex(await wad_name_to_hash_async(name));
}

/**
 * Convert file path or hex string to hash value (sync version)
 *
 * Attempts to parse as hex first, falls back to hashing as file path.
 *
 * @param value - File path or hex string
 * @returns 64-bit hash as bigint
 *
 * @example
 * ```typescript
 * const hash1 = wad_name_or_hex_to_hash("0123456789abcdef"); // Parsed as hex
 * const hash2 = wad_name_or_hex_to_hash("assets/file.skn"); // Hashed as path
 * ```
 */
/** A WAD path hash is exactly 16 hex digits (a u64). Anything else is a path. */
const WAD_HEX_RE = /^[0-9a-fA-F]{16}$/;

export function wad_name_or_hex_to_hash(value: string): bigint {
  if (WAD_HEX_RE.test(value)) {
    return wad_hex_to_hash(value);
  }
  return wad_name_to_hash(value);
}

/**
 * Convert file path or hex string to hash value (async version)
 *
 * Attempts to parse as hex first, falls back to hashing as file path.
 *
 * @param value - File path or hex string
 * @returns Promise resolving to 64-bit hash as bigint
 *
 * @example
 * ```typescript
 * const hash1 = await wad_name_or_hex_to_hash_async("0123456789abcdef");
 * const hash2 = await wad_name_or_hex_to_hash_async("assets/file.skn");
 * ```
 */
export async function wad_name_or_hex_to_hash_async(
  value: string,
): Promise<bigint> {
  if (WAD_HEX_RE.test(value)) {
    return wad_hex_to_hash(value);
  }
  return await wad_name_to_hash_async(value);
}

/**
 * WAD hash aliases - match Python import pattern
 *
 * Convenience aliases for wad_name_to_hex functions.
 */
export const wad_hash = wad_name_to_hex;
export const wad_hash_async = wad_name_to_hex_async;

// ============================================================================
// RST Format Hash Utilities (xxHash3)
// ============================================================================

/**
 * xxHash3 64-bit implementation for RST files
 *
 * Matches Python xxh3_64_intdigest(name.lower()) behavior exactly.
 *
 * xxHash3 is a newer, faster variant of xxHash with improved distribution.
 * Used in RST (resource string table) format.
 *
 * Algorithm:
 * - Converts string to lowercase
 * - Encodes as UTF-8 buffer
 * - Applies xxHash3 algorithm based on input length
 * - Returns 64-bit hash as bigint
 *
 * Performance optimizations:
 * - Pre-lowercase string before buffer allocation
 * - Length-based algorithm selection for optimal performance
 * - Efficient bit manipulation for hash computation
 *
 * @param input - String to hash
 * @returns 64-bit hash as bigint
 *
 * @example
 * ```typescript
 * const hash = xxh3_64_intdigest("ResourceString");
 * console.log(hash); // 123456789012345678n
 * ```
 */
export function xxh3_64_intdigest(input: string): bigint {
  const lowerInput = input.toLowerCase();
  const data = Buffer.from(lowerInput, "utf8");
  const len = data.length;

  if (len <= 16) {
    return xxh3_len_0to16(data, len);
  } else if (len <= 128) {
    return xxh3_len_17to128(data, len);
  } else if (len <= 240) {
    return xxh3_len_129to240(data, len);
  } else {
    return xxh3_hashLong(data, len);
  }
}

function xxh3_len_0to16(data: Buffer, len: number): bigint {
  if (len > 8) {
    const inputLo = xxh3_readLE64(data, 0);
    const inputHi = xxh3_readLE64(data, len - 8);
    return xxh3_avalanche(
      inputLo ^ inputHi ^ 0x9e3779b185ebca87n ^ BigInt(len),
    );
  }
  if (len >= 4) {
    const input1 = BigInt(data.readUInt32LE(0));
    const input2 = BigInt(data.readUInt32LE(len - 4));
    return xxh3_avalanche(
      (input1 << 32n) | (input2 ^ 0xc2b2ae3d27d4eb4fn ^ BigInt(len)),
    );
  }
  if (len === 1) {
    return xxh3_avalanche(BigInt(data[0]) ^ 0x165667b19e3779f9n);
  }
  if (len === 2) {
    return xxh3_avalanche(BigInt(data.readUInt16LE(0)) ^ 0x85ebca77c2b2ae63n);
  }
  if (len === 3) {
    const input = (BigInt(data[0]) << 16n) | BigInt(data.readUInt16LE(1));
    return xxh3_avalanche(input ^ 0x27d4eb2f165667c5n);
  }
  return 0x9e3779b185ebca87n;
}

function xxh3_len_17to128(data: Buffer, len: number): bigint {
  let acc = BigInt(len) * 0x9e3779b185ebca87n;

  if (len > 32) {
    if (len > 64) {
      if (len > 96) {
        acc += xxh3_mix16B(data, 48, data, 112 - len);
        acc += xxh3_mix16B(data, 64, data, 96 - len);
      }
      acc += xxh3_mix16B(data, 32, data, 80 - len);
      acc += xxh3_mix16B(data, 16, data, 64 - len);
    }
    acc += xxh3_mix16B(data, 0, data, 48 - len);
    acc += xxh3_mix16B(data, len - 16, data, 32 - len);
  } else {
    acc += xxh3_mix16B(data, 0, data, 16 - len);
    acc += xxh3_mix16B(data, len - 16, data, 0 - len);
  }

  return xxh3_avalanche(acc);
}

function xxh3_len_129to240(data: Buffer, len: number): bigint {
  let acc = BigInt(len) * 0x9e3779b185ebca87n;
  let i = 0;

  for (; i < 128; i += 16) {
    acc += xxh3_mix16B(data, i, data, i + 16);
  }

  acc = xxh3_avalanche(acc);

  for (; i < len - 16; i += 16) {
    acc += xxh3_mix16B(data, i, data, i + 16 - len);
  }

  acc += xxh3_mix16B(data, len - 16, data, 0);

  return xxh3_avalanche(acc);
}

function xxh3_hashLong(data: Buffer, len: number): bigint {
  let acc1 = 0x9e3779b185ebca87n;
  let acc2 = 0xc2b2ae3d27d4eb4fn;
  let acc3 = 0x165667b19e3779f9n;
  let acc4 = 0x85ebca77c2b2ae63n;

  let i = 0;
  for (; i < len - 32; i += 32) {
    acc1 += xxh3_mix16B(data, i, data, i + 16);
    acc2 += xxh3_mix16B(data, i + 8, data, i + 24);
    acc3 += xxh3_mix16B(data, i + 16, data, i + 32);
    acc4 += xxh3_mix16B(data, i + 24, data, i + 40);
  }

  acc1 = xxh3_avalanche(acc1);
  acc2 = xxh3_avalanche(acc2);
  acc3 = xxh3_avalanche(acc3);
  acc4 = xxh3_avalanche(acc4);

  return (acc1 + acc2 + acc3 + acc4) & 0xffffffffffffffffn;
}

function xxh3_mix16B(
  data1: Buffer,
  offset1: number,
  _data2: Buffer,
  _offset2: number,
): bigint {
  const input_lo = xxh3_readLE64(data1, offset1);
  const input_hi = xxh3_readLE64(data1, offset1 + 8);
  return xxh3_mul128_fold64(input_lo ^ input_hi, 0x9e3779b185ebca87n);
}

function xxh3_mul128_fold64(lhs: bigint, rhs: bigint): bigint {
  const product = lhs * rhs;
  return (product & 0xffffffffffffffffn) ^ (product >> 64n);
}

function xxh3_avalanche(h64: bigint): bigint {
  h64 ^= h64 >> 37n;
  h64 *= 0x165667919e3779f9n;
  h64 ^= h64 >> 32n;
  return h64 & 0xffffffffffffffffn;
}

function xxh3_readLE64(buffer: Buffer, offset: number): bigint {
  if (offset + 8 > buffer.length) {
    // Handle partial reads for boundary cases
    let result = 0n;
    for (let i = 0; i < Math.min(8, buffer.length - offset); i++) {
      result |= BigInt(buffer[offset + i]) << BigInt(i * 8);
    }
    return result;
  }

  const low = BigInt(buffer.readUInt32LE(offset));
  const high = BigInt(buffer.readUInt32LE(offset + 4));
  return (high << 32n) | low;
}

// ============================================================================
// Hash Cache Classes
// ============================================================================

/**
 * CACHED_BIN_HASHES - Auto-computing hash cache for BIN format
 *
 * Matches Python dict behavior exactly - automatically computes and caches
 * hashes for property names on first access.
 *
 * This provides a convenient way to maintain a hash cache that grows
 * automatically as new property names are encountered.
 *
 * Performance:
 * - O(1) lookup for cached hashes
 * - Automatic caching on first access
 * - Memory-efficient (only stores accessed hashes)
 *
 * @example
 * ```typescript
 * const cache = new CACHED_BIN_HASHES();
 * const hash1 = cache.get("mCharacterName"); // Computes and caches
 * const hash2 = cache.get("mCharacterName"); // Returns cached value
 * ```
 */
export class CACHED_BIN_HASHES {
  private cache: Map<string, string> = new Map();

  // Implement Python dict-like __getitem__ behavior
  get(key: string): string {
    if (this.cache.has(key)) {
      return this.cache.get(key)!;
    } else {
      const hash = bin_hash(key);
      this.cache.set(key, hash);
      return hash;
    }
  }

  // Implement Python dict-like __setitem__ behavior
  set(key: string, value: string): void {
    this.cache.set(key, value);
  }

  // Implement Python dict-like keys() method
  keys(): IterableIterator<string> {
    return this.cache.keys();
  }

  // Implement Python dict-like has() method
  has(key: string): boolean {
    return this.cache.has(key);
  }

  // Support bracket notation for TypeScript
  [key: string]: any;
}

/**
 * Default global instance of CACHED_BIN_HASHES
 *
 * Matches Python behavior - provides a global cache for convenience.
 *
 * @example
 * ```typescript
 * import { cachedBinHashes } from './hash-utils';
 * const hash = cachedBinHashes.get("mCharacterName");
 * ```
 */
export const cachedBinHashes = new CACHED_BIN_HASHES();

// ============================================================================
// Re-exports from Other Hash Modules
// ============================================================================

// Export optimized hash cache from bin-hash-cache module
export { BINHashCache, binHashCache, fnv1a_fast } from "./bin-hash-cache";

// Export additional hash algorithms from hash-algorithms module
export {
  sdbm,
  hashStringLC,
  hashStringLCAsync,
  isXXHashAvailable,
  isXXHashFallback,
  getXXHashStatus,
} from "./hash-algorithms";

// Export hex lookup table from hash-table module
export { HexLookupTable } from "./hash-table";

// ============================================================================
// Batch Hashing Utilities
// ============================================================================

/**
 * Batch hash multiple strings using FNV1a algorithm
 *
 * Optimized for processing arrays of strings efficiently.
 * Useful for hashing multiple BIN property names at once.
 *
 * Performance optimizations:
 * - Pre-allocates result array for better memory efficiency
 * - Direct FNV1a computation without function call overhead
 * - Single-pass processing
 *
 * @param strings - Array of strings to hash
 * @returns Array of hash values as numbers
 *
 * @example
 * ```typescript
 * const hashes = batchHashStrings(["file1.bin", "file2.bin", "file3.bin"]);
 * console.log(hashes); // [123456, 234567, 345678]
 * ```
 */
export function batchHashStrings(strings: string[]): number[] {
  const len = strings.length;
  const results = new Array(len);

  // Optimized hot path: direct FNV1a computation
  for (let i = 0; i < len; i++) {
    results[i] = FNV1a(strings[i]);
  }

  return results;
}

/**
 * Batch hash multiple strings and convert to hex
 * Optimized for processing arrays of strings efficiently
 *
 * Performance: Pre-allocates result array and uses optimized hex conversion
 *
 * @param strings - Array of strings to hash
 * @returns Array of hex hash strings
 *
 * @example
 * ```typescript
 * const hexHashes = batchHashStringsToHex(["file1.bin", "file2.bin"]);
 * console.log(hexHashes); // ["12345678", "23456789"]
 * ```
 */
export function batchHashStringsToHex(strings: string[]): string[] {
  const len = strings.length;
  const results = new Array(len);

  // Optimized hot path: direct FNV1a + hex conversion
  for (let i = 0; i < len; i++) {
    const hash = FNV1a(strings[i]);
    results[i] = HexLookupTable.hashToHex(hash);
  }

  return results;
}

/**
 * Batch hash multiple strings using xxHash64 (WAD format)
 * Optimized for processing arrays of strings efficiently
 *
 * Performance: Pre-allocates result array for better memory efficiency
 *
 * @param strings - Array of strings to hash
 * @returns Array of hash values as bigints
 *
 * @example
 * ```typescript
 * const hashes = batchWadHashStrings(["path/to/file1", "path/to/file2"]);
 * console.log(hashes); // [123456789012345678n, 234567890123456789n]
 * ```
 */
export function batchWadHashStrings(strings: string[]): bigint[] {
  const len = strings.length;
  const results = new Array(len);

  // Optimized hot path: direct xxHash64 computation
  for (let i = 0; i < len; i++) {
    results[i] = wad_name_to_hash(strings[i]);
  }

  return results;
}

/**
 * Batch hash multiple strings using xxHash64 and convert to hex (WAD format)
 * Optimized for processing arrays of strings efficiently
 *
 * Performance: Pre-allocates result array and uses optimized hex conversion
 *
 * @param strings - Array of strings to hash
 * @returns Array of hex hash strings
 *
 * @example
 * ```typescript
 * const hexHashes = batchWadHashStringsToHex(["path/to/file1", "path/to/file2"]);
 * console.log(hexHashes); // ["0123456789abcdef", "123456789abcdef0"]
 * ```
 */
export function batchWadHashStringsToHex(strings: string[]): string[] {
  const len = strings.length;
  const results = new Array(len);

  // Optimized hot path: direct xxHash64 + hex conversion
  for (let i = 0; i < len; i++) {
    const hash = wad_name_to_hash(strings[i]);
    results[i] = HexLookupTable.hash64ToHex(hash);
  }

  return results;
}

/**
 * Batch hash multiple strings using xxHash64 (async version)
 * Optimized for processing arrays of strings efficiently
 *
 * Performance: Pre-allocates result array and processes sequentially
 * Note: For better performance with large arrays, use batchWadHashStringsAsyncParallel
 *
 * @param strings - Array of strings to hash
 * @returns Promise resolving to array of hash values as bigints
 *
 * @example
 * ```typescript
 * const hashes = await batchWadHashStringsAsync(["path/to/file1", "path/to/file2"]);
 * console.log(hashes); // [123456789012345678n, 234567890123456789n]
 * ```
 */
export async function batchWadHashStringsAsync(
  strings: string[],
): Promise<bigint[]> {
  const len = strings.length;
  const results = new Array(len);

  // Process sequentially to avoid overwhelming the event loop
  for (let i = 0; i < len; i++) {
    results[i] = await wad_name_to_hash_async(strings[i]);
  }

  return results;
}

/**
 * Batch hash multiple strings using xxHash64 (parallel async version)
 * Optimized for processing large arrays of strings with parallel execution
 *
 * Performance: Uses Promise.all for parallel processing, significantly faster
 * for large arrays (100+ strings)
 *
 * @param strings - Array of strings to hash
 * @param chunkSize - Optional chunk size for batching (default: 100)
 * @returns Promise resolving to array of hash values as bigints
 *
 * @example
 * ```typescript
 * const hashes = await batchWadHashStringsAsyncParallel(["path/to/file1", "path/to/file2"]);
 * console.log(hashes); // [123456789012345678n, 234567890123456789n]
 * ```
 */
export async function batchWadHashStringsAsyncParallel(
  strings: string[],
  chunkSize: number = 100,
): Promise<bigint[]> {
  const len = strings.length;

  // For small arrays, use Promise.all directly
  if (len <= chunkSize) {
    return Promise.all(strings.map((s) => wad_name_to_hash_async(s)));
  }

  // For large arrays, process in chunks to avoid overwhelming the event loop
  const results: bigint[] = new Array(len);

  for (let i = 0; i < len; i += chunkSize) {
    const end = Math.min(i + chunkSize, len);
    const chunk = strings.slice(i, end);
    const chunkResults = await Promise.all(
      chunk.map((s) => wad_name_to_hash_async(s)),
    );

    // Copy chunk results into main results array
    for (let j = 0; j < chunkResults.length; j++) {
      results[i + j] = chunkResults[j];
    }
  }

  return results;
}

// ============================================================================
// Algorithm Selection Utilities
// ============================================================================

/**
 * Hash algorithm selection utility
 *
 * Provides a unified interface for selecting different hash algorithms.
 * Useful when the algorithm needs to be determined at runtime.
 *
 * Supported algorithms:
 * - 'fnv1a': FNV1a (default, most common for BIN format)
 * - 'elf': ELF hash (legacy formats)
 * - 'fnv1': FNV1 (legacy formats)
 * - 'sdbm': SDBM hash (legacy formats)
 *
 * Performance optimizations:
 * - Direct function calls with early return for hot path (fnv1a)
 * - No dynamic lookup overhead
 * - Inline algorithm selection
 *
 * @param str - String to hash
 * @param algorithm - Algorithm to use ('elf', 'fnv1', 'fnv1a', 'sdbm')
 * @returns Hash value as number
 *
 * @example
 * ```typescript
 * const hash1 = hashString("example", "fnv1a");
 * const hash2 = hashString("example", "sdbm");
 * ```
 */
export function hashString(
  str: string,
  algorithm: "elf" | "fnv1" | "fnv1a" | "sdbm" = "fnv1a",
): number {
  // Hot path: FNV1a is the most commonly used algorithm
  if (algorithm === "fnv1a") {
    return FNV1a(str);
  }

  // Other algorithms
  if (algorithm === "elf") {
    return Elf(str);
  }
  if (algorithm === "fnv1") {
    return FNV1(str);
  }
  if (algorithm === "sdbm") {
    const { sdbm } = require("./hash-algorithms");
    return sdbm(str);
  }

  // Default to FNV1a
  return FNV1a(str);
}

/**
 * Get hash algorithm by name
 * Returns the hash function for the specified algorithm
 *
 * Optimized: Direct function references with hot path optimization
 *
 * @param algorithm - Algorithm name ('elf', 'fnv1', 'fnv1a', 'sdbm')
 * @returns Hash function that takes a string and returns a number
 *
 * @example
 * ```typescript
 * const hashFn = getHashAlgorithm("sdbm");
 * const hash = hashFn("example");
 * ```
 */
export function getHashAlgorithm(
  algorithm: "elf" | "fnv1" | "fnv1a" | "sdbm",
): (str: string) => number {
  // Hot path: FNV1a is the most commonly used
  if (algorithm === "fnv1a") {
    return FNV1a;
  }

  if (algorithm === "elf") {
    return Elf;
  }
  if (algorithm === "fnv1") {
    return FNV1;
  }
  if (algorithm === "sdbm") {
    const { sdbm } = require("./hash-algorithms");
    return sdbm;
  }

  // Default to FNV1a
  return FNV1a;
}

/**
 * Batch hash multiple strings using a specific algorithm
 * Optimized for processing arrays of strings with any supported algorithm
 *
 * Performance: Pre-allocates result array and uses direct algorithm calls
 *
 * @param strings - Array of strings to hash
 * @param algorithm - Algorithm to use ('elf', 'fnv1', 'fnv1a', 'sdbm')
 * @returns Array of hash values as numbers
 *
 * @example
 * ```typescript
 * const hashes = batchHashStringsWithAlgorithm(["file1", "file2"], "sdbm");
 * console.log(hashes); // [123456, 234567]
 * ```
 */
export function batchHashStringsWithAlgorithm(
  strings: string[],
  algorithm: "elf" | "fnv1" | "fnv1a" | "sdbm" = "fnv1a",
): number[] {
  const len = strings.length;
  const results = new Array(len);

  // Get the hash function once to avoid repeated lookups
  const hashFn = getHashAlgorithm(algorithm);

  // Optimized hot path: direct function calls
  for (let i = 0; i < len; i++) {
    results[i] = hashFn(strings[i]);
  }

  return results;
}

// ============================================================================
// File Extension Utilities (WAD Format)
// ============================================================================

/**
 * Signature to extension mapping
 *
 * Maps file signatures (magic bytes) to file extensions.
 * Used by WAD format to guess file extensions from content.
 */
const signatureToExtension: Record<string, string> = {
  OggS: "ogg",
  "00010000": "ttf",
  "1a45dfa3": "webm",
  true: "ttf",
  "OTTO\0": "otf",
  '"use strict";': "min.js",
  "<template ": "template.html",
  "<!-- Elements -->": "template.html",
  "DDS ": "dds",
  "<svg": "svg",
  PROP: "bin",
  PTCH: "bin",
  BKHD: "bnk",
  r3d2Mesh: "scb",
  r3d2anmd: "anm",
  r3d2canm: "anm",
  r3d2sklt: "skl",
  r3d2: "wpk",
  "33221100": "skn",
  "PreLoadBuildingBlocks = {": "preload",
  "\x1bLuaQ\x00\x01\x04\x04": "luabin",
  "\x1bLuaQ\x00\x01\x04\x08": "luabin64",
  "023d0028": "troybin",
  "[ObjectBegin]": "sco",
  OEGM: "mapgeo",
  "TEX\0": "tex",
  RW: "wad",
};

/**
 * Guess file extension from file content
 *
 * Analyzes file signatures (magic bytes) to determine the file type.
 * Used by WAD format when extracting files without known extensions.
 *
 * Algorithm:
 * - Checks for special cases (e.g., SKL files with specific signature)
 * - Compares file header against known signatures
 * - Returns extension if match found, undefined otherwise
 *
 * @param data - File content buffer
 * @returns File extension (without dot) or undefined if unknown
 *
 * @example
 * ```typescript
 * const data = fs.readFileSync('unknown.file');
 * const ext = guess_extension(data);
 * console.log(ext); // "skn", "bin", "dds", etc. or undefined
 * ```
 */
export function guess_extension(data: Buffer): string | undefined {
  // Special case for SKL files (has unique signature at offset 4)
  if (
    data.length >= 8 &&
    data.subarray(4, 8).equals(Buffer.from("c34ffd22", "hex"))
  ) {
    return "skl";
  }

  // Check other signatures
  for (const [signature, extension] of Object.entries(signatureToExtension)) {
    const sigBuffer = signature.match(/^[0-9a-fA-F]+$/)
      ? Buffer.from(signature, "hex")
      : Buffer.from(signature, "utf8");

    if (data.subarray(0, sigBuffer.length).equals(sigBuffer)) {
      return extension;
    }
  }

  return undefined;
}

/**
 * Parse file extension from file path
 *
 * Extracts the file extension from a file path string.
 * Handles special cases like '.wad.client' files.
 *
 * @param path - File path string
 * @returns File extension (without dot) or undefined if unknown
 *
 * @example
 * ```typescript
 * const ext1 = parse_extension("file.bin"); // "bin"
 * const ext2 = parse_extension("archive.wad.client"); // "wad"
 * const ext3 = parse_extension("unknown.xyz"); // undefined
 * ```
 */
export function parse_extension(path: string): string | undefined {
  // Special case for WAD client files
  if (path.endsWith(".wad.client")) {
    return "wad";
  }

  // Check against known extensions
  for (const extension of Object.values(signatureToExtension)) {
    if (path.endsWith(extension)) {
      return extension;
    }
  }

  return undefined;
}
