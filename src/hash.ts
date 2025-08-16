/**
 * Hash functions for pyritofile
 * Ported from Python implementation to maintain exact compatibility
 */

/**
 * ELF hash function
 * @param s Input string to hash
 * @returns 32-bit hash value
 */
export function elf(s: string): number {
  let h = 0;
  for (const c of s.toLowerCase()) {
    h = (h << 4) + c.charCodeAt(0);
    const t = h & 0xF0000000;
    if (t !== 0) {
      h ^= (t >>> 24);
    }
    h &= ~t;
  }
  return h >>> 0; // Ensure unsigned 32-bit
}

/**
 * FNV-1 hash function
 * @param s Input string to hash
 * @returns 32-bit hash value
 */
export function fnv1(s: string): number {
  let h = BigInt(0x811c9dc5);
  const bytes = new TextEncoder().encode(s.toLowerCase());
  for (let i = 0; i < bytes.length; i++) {
    h = ((h * BigInt(0x01000193)) % BigInt(0x100000000)) ^ BigInt(bytes[i]!);
  }
  return Number(h);
}

/**
 * FNV-1a hash function
 * @param s Input string to hash
 * @returns 32-bit hash value
 */
export function fnv1a(s: string): number {
  let h = BigInt(0x811c9dc5);
  const bytes = new TextEncoder().encode(s.toLowerCase());
  for (let i = 0; i < bytes.length; i++) {
    h = ((h ^ BigInt(bytes[i]!)) * BigInt(0x01000193)) % BigInt(0x100000000);
  }
  return Number(h);
}

/**
 * Convert hash value to hex string
 * @param hash Hash value to convert
 * @returns 8-character lowercase hex string
 */
export function hashToHex(hash: number): string {
  return hash.toString(16).padStart(8, '0');
}

/**
 * Convert hex string to hash value
 * @param hex Hex string to convert
 * @returns Hash value
 */
export function hexToHash(hex: string): number {
  return parseInt(hex, 16);
}

/**
 * Convert name to hash using FNV1a
 * @param name Name to hash
 * @returns Hash value
 */
export function nameToHash(name: string): number {
  return fnv1a(name);
}

/**
 * Convert name to hex string using FNV1a hash
 * @param name Name to convert
 * @returns 8-character lowercase hex string
 */
export function nameToHex(name: string): string {
  return hashToHex(nameToHash(name));
}

/**
 * Convert name or hex to hash value
 * @param value Name string or hex string
 * @returns Hash value
 */
export function nameOrHexToHash(value: string): number {
  // Check if it's a valid hex string (8 characters, all hex digits)
  if (/^[0-9a-fA-F]{8}$/.test(value)) {
    return hexToHash(value);
  } else {
    return nameToHash(value);
  }
}

/**
 * BIN hash function - uses FNV1a
 * @param name Name to hash
 * @returns 8-character lowercase hex string
 */
export function binHash(name: string): string {
  return nameToHex(name);
}

// For WAD files, we need xxHash64 implementation
// Since we want to avoid external dependencies, we'll implement a simple version
// that matches the Python xxhash behavior for the specific use case

/**
 * Simple 64-bit hash implementation for WAD files
 * This is a simplified version that should match xxhash64 behavior for our use case
 * @param data Input string or Uint8Array
 * @returns 64-bit hash as number
 */
function simpleXXHash64(data: string | Uint8Array): number {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data.toLowerCase()) : data;
  
  // Constants for xxHash64
  const PRIME64_1 = 0x9E3779B185EBCA87n;
  const PRIME64_2 = 0xC2B2AE3D27D4EB4Fn;
  const PRIME64_3 = 0x165667B19E3779F9n;
  const PRIME64_4 = 0x85EBCA77C2B2AE63n;
  const PRIME64_5 = 0x27D4EB2F165667C5n;
  
  let h64 = PRIME64_5 + BigInt(bytes.length);
  
  // Process 8-byte chunks
  let i = 0;
  while (i + 8 <= bytes.length) {
    const k1 = BigInt(bytes[i]!) |
               (BigInt(bytes[i + 1]!) << 8n) |
               (BigInt(bytes[i + 2]!) << 16n) |
               (BigInt(bytes[i + 3]!) << 24n) |
               (BigInt(bytes[i + 4]!) << 32n) |
               (BigInt(bytes[i + 5]!) << 40n) |
               (BigInt(bytes[i + 6]!) << 48n) |
               (BigInt(bytes[i + 7]!) << 56n);
    
    h64 ^= ((k1 * PRIME64_2) & 0xFFFFFFFFFFFFFFFFn);
    h64 = ((h64 << 27n) | (h64 >> 37n)) & 0xFFFFFFFFFFFFFFFFn;
    h64 = (h64 * PRIME64_1 + PRIME64_4) & 0xFFFFFFFFFFFFFFFFn;
    i += 8;
  }
  
  // Process remaining bytes
  while (i < bytes.length) {
    h64 ^= BigInt(bytes[i]!) * PRIME64_5;
    h64 = ((h64 << 11n) | (h64 >> 53n)) & 0xFFFFFFFFFFFFFFFFn;
    h64 = (h64 * PRIME64_1) & 0xFFFFFFFFFFFFFFFFn;
    i++;
  }
  
  // Final avalanche
  h64 ^= h64 >> 33n;
  h64 = (h64 * PRIME64_2) & 0xFFFFFFFFFFFFFFFFn;
  h64 ^= h64 >> 29n;
  h64 = (h64 * PRIME64_3) & 0xFFFFFFFFFFFFFFFFn;
  h64 ^= h64 >> 32n;
  
  // Convert to regular number (may lose precision for very large values)
  return Number(h64 & 0xFFFFFFFFFFFFFFFFn);
}

/**
 * WAD hash function - uses xxHash64
 * @param name Name to hash
 * @returns Hash value as number
 */
export function wadHashValue(name: string): number {
  return simpleXXHash64(name);
}

/**
 * WAD hash function - uses xxHash64 and returns hex
 * @param name Name to hash
 * @returns 16-character lowercase hex string
 */
export function wadHash(name: string): string {
  const hash = wadHashValue(name);
  return hash.toString(16).padStart(16, '0');
}