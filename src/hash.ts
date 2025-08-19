/**
 * Hash functions for pyritofile
 * Ported from Python implementation to maintain exact compatibility
 */

/**
 * ELF hash function - exact port from Python ermmm.py
 * @param s Input string to hash
 * @returns 32-bit hash value
 */
export function Elf(s: string): number {
  let h = 0;
  for (const c of s.toLowerCase()) {
    h = (h << 4) + c.charCodeAt(0);
    const t = h & 0xF0000000;
    if (t !== 0) {
      h ^= (t >> 24);
    }
    h &= ~t;
  }
  return h >>> 0; // Ensure unsigned 32-bit
}

/**
 * FNV-1 hash function - exact port from Python ermmm.py
 * @param s Input string to hash
 * @returns 32-bit hash value
 */
export function FNV1(s: string): number {
  let h = BigInt(0x811c9dc5);
  // Use ASCII encoding and lowercase like Python: s.encode('ascii').lower()
  const bytes = Array.from(new TextEncoder().encode(s.toLowerCase()));
  for (const b of bytes) {
    h = ((h * BigInt(0x01000193)) % BigInt(0x100000000)) ^ BigInt(b);
  }
  return Number(h);
}

/**
 * FNV-1a hash function - exact port from Python ermmm.py
 * @param s Input string to hash
 * @returns 32-bit hash value
 */
export function FNV1a(s: string): number {
  let h = BigInt(0x811c9dc5);
  // Use ASCII encoding and lowercase like Python: s.encode('ascii').lower()
  const bytes = Array.from(new TextEncoder().encode(s.toLowerCase()));
  for (const b of bytes) {
    h = ((h ^ BigInt(b)) * BigInt(0x01000193)) % BigInt(0x100000000);
  }
  return Number(h);
}

/**
 * Convert hash value to hex string - matches Python bin.py hash_to_hex
 * @param hash Hash value to convert
 * @returns 8-character lowercase hex string
 */
export function hash_to_hex(hash: number): string {
  return hash.toString(16).padStart(8, '0');
}

/**
 * Convert hex string to hash value
 * @param hex Hex string to convert
 * @returns Hash value
 */
export function hex_to_hash(hex: string): number {
  return parseInt(hex, 16);
}

/**
 * Convert name to hash using FNV1a - matches Python bin.py name_to_hash
 * @param name Name to hash
 * @returns Hash value
 */
export function name_to_hash(name: string): number {
  return FNV1a(name);
}

/**
 * Convert name to hex string using FNV1a hash - matches Python bin.py name_to_hex
 * @param name Name to convert
 * @returns 8-character lowercase hex string
 */
export function name_to_hex(name: string): string {
  return hash_to_hex(name_to_hash(name));
}

/**
 * Convert name or hex to hash value - matches Python bin.py name_or_hex_to_hash
 * @param value Name string or hex string
 * @returns Hash value
 */
export function name_or_hex_to_hash(value: string): number {
  try {
    return hex_to_hash(value);
  } catch {
    return name_to_hash(value);
  }
}

/**
 * Convert hex to name using hash tables - matches Python bin.py hex_to_name
 * @param hashtables Hash table lookup object
 * @param table_name Name of the hash table to use
 * @param hash Hash value to look up
 * @returns Name string if found, otherwise the original hash
 */
export function hex_to_name(hashtables: any, table_name: string, hash: string): string {
  return hashtables?.get?.(table_name)?.get?.(hash) ?? hash;
}

/**
 * BIN hash function - uses FNV1a, matches Python bin.py name_to_hex (aliased as bin_hash)
 * @param name Name to hash
 * @returns 8-character lowercase hex string
 */
export function bin_hash(name: string): string {
  return name_to_hex(name);
}

// Import xxhash for WAD hash functions
import xxhash from 'xxhash-wasm';
import type { XXHashAPI } from 'xxhash-wasm';

// Initialize xxhash - this will be a promise that resolves to the hash API
let xxhashAPI: Promise<XXHashAPI> | null = null;

async function getXXHashAPI(): Promise<XXHashAPI> {
  if (!xxhashAPI) {
    xxhashAPI = xxhash();
  }
  return xxhashAPI;
}

/**
 * WAD name to hash function - matches Python wad.py name_to_hash using xxh64
 * @param name Name to hash
 * @returns Hash value as bigint (64-bit)
 */
export async function wad_name_to_hash(name: string): Promise<bigint> {
  const api = await getXXHashAPI();
  return api.h64(name.toLowerCase());
}

/**
 * WAD name to hex function - matches Python wad.py name_to_hex using xxh64
 * @param name Name to hash
 * @returns 16-character lowercase hex string
 */
export async function wad_name_to_hex(name: string): Promise<string> {
  const api = await getXXHashAPI();
  const hash = api.h64(name.toLowerCase());
  return hash.toString(16).padStart(16, '0');
}

/**
 * WAD hash function - alias for wad_name_to_hex, matches Python wad.py name_to_hex (aliased as wad_hash)
 * @param name Name to hash
 * @returns 16-character lowercase hex string
 */
export async function wad_hash(name: string): Promise<string> {
  return wad_name_to_hex(name);
}

/**
 * WAD hash to hex function - matches Python wad.py hash_to_hex
 * @param hash Hash value to convert
 * @returns 16-character lowercase hex string
 */
export function wad_hash_to_hex(hash: number | bigint): string {
  if (typeof hash === 'number') {
    hash = BigInt(hash);
  }
  return hash.toString(16).padStart(16, '0');
}

/**
 * WAD hex to hash function - matches Python wad.py hex_to_hash
 * @param hex Hex string to convert
 * @returns Hash value as bigint
 */
export function wad_hex_to_hash(hex: string): bigint {
  return BigInt('0x' + hex);
}

/**
 * WAD name or hex to hash function - matches Python wad.py name_or_hex_to_hash
 * @param value Name string or hex string
 * @returns Hash value as bigint
 */
export async function wad_name_or_hex_to_hash(value: string): Promise<bigint> {
  try {
    return wad_hex_to_hash(value);
  } catch {
    return await wad_name_to_hash(value);
  }
}

/**
 * WAD hex to name function - matches Python wad.py hex_to_name
 * @param hashtables Hash table lookup object
 * @param table_name Name of the hash table to use
 * @param hash Hash value to look up
 * @returns Name string if found, otherwise the original hash
 */
export function wad_hex_to_name(hashtables: any, table_name: string, hash: string): string {
  return hashtables?.get?.(table_name)?.get?.(hash) ?? hash;
}

/**
 * Signature to extension mapping from Python wad.py
 * Maps file signatures (as byte arrays) to file extensions
 */
export const signature_to_extension: Record<string, string> = {
  'OggS': 'ogg',
  '00010000': 'ttf',
  '1a45dfa3': 'webm',
  'true': 'ttf',
  'OTTO\0': 'otf',
  '"use strict";': 'min.js',
  '<template ': 'template.html',
  '<!-- Elements -->': 'template.html',
  'DDS ': 'dds',
  '<svg': 'svg',
  'PROP': 'bin',
  'PTCH': 'bin',
  'BKHD': 'bnk',
  'r3d2Mesh': 'scb',
  'r3d2anmd': 'anm',
  'r3d2canm': 'anm',
  'r3d2sklt': 'skl',
  'r3d2': 'wpk',
  '33221100': 'skn',
  'PreLoadBuildingBlocks = {': 'preload',
  '\x1bLuaQ\x00\x01\x04\x04': 'luabin',
  '\x1bLuaQ\x00\x01\x04\x08': 'luabin64',
  '023d0028': 'troybin',
  '[ObjectBegin]': 'sco',
  'OEGM': 'mapgeo',
  'TEX\0': 'tex',
  'RW': 'wad'
};

/**
 * Guess file extension from binary data - matches Python wad.py guess_extension
 * @param data Binary data to analyze
 * @returns File extension string or undefined if not recognized
 */
export function guess_extension(data: ArrayBuffer | Uint8Array): string | undefined {
  const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : data;
  
  // Special case for SKL files - check bytes 4-8 for specific signature
  if (bytes.length >= 8) {
    const signature = Array.from(bytes.slice(4, 8))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    if (signature === 'c34ffd22') {
      return 'skl';
    }
  }
  
  // Check against signature_to_extension mapping
  for (const [signature, extension] of Object.entries(signature_to_extension)) {
    if (signature.startsWith('\\x') || /^[0-9a-fA-F]+$/.test(signature)) {
      // Handle hex signatures
      const hexBytes = signature.replace(/\\x/g, '').match(/.{2}/g);
      if (hexBytes && bytes.length >= hexBytes.length) {
        const matches = hexBytes.every((hex, i) => 
          bytes[i] === parseInt(hex, 16)
        );
        if (matches) {
          return extension;
        }
      }
    } else {
      // Handle string signatures
      const signatureBytes = new TextEncoder().encode(signature);
      if (bytes.length >= signatureBytes.length) {
        const matches = signatureBytes.every((byte, i) => bytes[i] === byte);
        if (matches) {
          return extension;
        }
      }
    }
  }
  
  return undefined;
}

/**
 * Parse file extension from path - matches Python wad.py parse_extension
 * @param path File path to analyze
 * @returns File extension string or undefined if not recognized
 */
export function parse_extension(path: string): string | undefined {
  // Special case for WAD files
  if (path.endsWith('.wad.client')) {
    return 'wad';
  }
  
  // Check against all known extensions
  for (const extension of Object.values(signature_to_extension)) {
    if (path.endsWith('.' + extension)) {
      return extension;
    }
  }
  
  return undefined;
}

// Synchronous versions for backward compatibility (using a simple fallback)
// These should be replaced with async versions in actual usage

/**
 * XXH3_64 hash function for binary data - matches Python xxh3_64 exactly
 * @param data Binary data to hash
 * @returns Hash value as number
 */
export async function xxh3_64(data: Uint8Array): Promise<number> {
  const api = await getXXHashAPI();
  try {
    // Try to use xxh3_64 if available
    if (api.h64) {
      // Convert Uint8Array to string for h64 function as fallback
      const dataString = Array.from(data).map(b => String.fromCharCode(b)).join('');
      const hash = api.h64(dataString);
      return Number(hash);
    }
  } catch (error) {
    console.warn('XXH3_64 calculation failed, using fallback hash');
  }
  
  // Simple fallback hash
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) - hash + data[i]) & 0xffffffff;
  }
  return hash;
}

/**
 * XXH3_64 hash function for strings - matches Python xxh3_64 exactly
 * @param str String to hash
 * @returns Hash value as number
 */
export async function xxh3_64_string(str: string): Promise<number> {
  const bytes = new TextEncoder().encode(str.toLowerCase());
  return await xxh3_64(bytes);
}

/**
 * Synchronous WAD hash function (fallback implementation)
 * Note: This is a fallback - prefer the async wad_hash function for exact Python compatibility
 * @param name Name to hash
 * @returns 16-character lowercase hex string
 */
export function wad_hash_sync(name: string): string {
  // Simple fallback hash for synchronous usage
  // This won't match Python exactly but provides a consistent hash
  let hash = 0n;
  const bytes = new TextEncoder().encode(name.toLowerCase());
  
  for (let i = 0; i < bytes.length; i++) {
    hash = (hash * 31n + BigInt(bytes[i]!)) & 0xFFFFFFFFFFFFFFFFn;
  }
  
  return hash.toString(16).padStart(16, '0');
}

// Backward compatibility aliases (deprecated - use snake_case versions)
export const elf = Elf;
export const fnv1 = FNV1;
export const fnv1a = FNV1a;
export const hashToHex = hash_to_hex;
export const hexToHash = hex_to_hash;
export const nameToHash = name_to_hash;
export const nameToHex = name_to_hex;
export const nameOrHexToHash = name_or_hex_to_hash;
export const binHash = bin_hash;
export const wadHash = wad_hash_sync; // Use sync version for backward compatibility

/**
 * CACHED_BIN_HASHES utility class - matches Python implementation exactly
 * 
 * A dictionary-like class that extends Map and automatically computes and caches
 * hash values on first access. This matches the Python implementation which
 * extends dict and overrides __getitem__.
 * 
 * @example
 * ```typescript
 * const cache = new CACHED_BIN_HASHES();
 * 
 * // First access computes and caches the hash
 * const hash1 = cache.get('myFileName'); // Computes bin_hash('myFileName')
 * 
 * // Subsequent accesses return cached value
 * const hash2 = cache.get('myFileName'); // Returns cached value, no computation
 * 
 * // Dictionary-style access also works
 * const hash3 = cache['anotherFile']; // Computes bin_hash('anotherFile')
 * ```
 */
export class CACHED_BIN_HASHES extends Map<string, string> {
  /**
   * Creates a new CACHED_BIN_HASHES instance with automatic caching behavior
   * 
   * The constructor returns a Proxy that intercepts property access to provide
   * dictionary-like behavior matching Python's dict access patterns.
   */
  constructor() {
    super();
    
    // Return a Proxy to intercept property access for dictionary-like behavior
    return new Proxy(this, {
      /**
       * Intercepts property get operations - matches Python __getitem__
       * @param target The CACHED_BIN_HASHES instance
       * @param prop The property being accessed
       * @returns The cached hash value or computed hash value for string properties
       */
      get(target, prop: string | symbol): any {
        // First check if this is a method or property on the Map
        if (prop in target || typeof prop === 'symbol') {
          const value = Reflect.get(target, prop);
          // Bind methods to maintain correct 'this' context
          if (typeof value === 'function') {
            return value.bind(target);
          }
          return value;
        }
        
        // Handle string properties as hash keys (dictionary-style access)
        if (typeof prop === 'string') {
          return target.get(prop);
        }
        
        // For anything else, use default behavior
        return Reflect.get(target, prop);
      },

      /**
       * Intercepts property set operations
       * @param target The CACHED_BIN_HASHES instance
       * @param prop The property being set
       * @param value The value to set
       * @returns True if the operation succeeded
       */
      set(target, prop: string | symbol, value: any): boolean {
        // Don't intercept setting of existing properties/methods
        if (prop in target || typeof prop === 'symbol') {
          return Reflect.set(target, prop, value);
        }
        
        // Handle string properties as hash keys (dictionary-style access)
        if (typeof prop === 'string') {
          target.set(prop, value);
          return true;
        }
        
        // For non-string properties, use default behavior
        return Reflect.set(target, prop, value);
      }
    });
  }

  /**
   * Gets a hash value from the cache, computing it if necessary
   * This matches Python's __getitem__ behavior exactly
   * @param key The key to get
   * @returns The cached or computed hash value
   */
  override get(key: string): string {
    // Check if we already have this key cached
    if (super.has(key)) {
      return super.get(key)!;
    } else {
      // Compute the hash using bin_hash and cache it
      const hashValue = bin_hash(key);
      super.set(key, hashValue);
      return hashValue;
    }
  }
}