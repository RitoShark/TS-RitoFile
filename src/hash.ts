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
  const bytes = Array.from(new TextEncoder().encode(s)).map(b => b >= 65 && b <= 90 ? b + 32 : b);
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
  const bytes = Array.from(new TextEncoder().encode(s)).map(b => b >= 65 && b <= 90 ? b + 32 : b);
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

// Synchronous versions for backward compatibility (using a simple fallback)
// These should be replaced with async versions in actual usage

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
 * CACHED_BIN_HASHES utility class
 * 
 * A dictionary-like caching mechanism for hash computations that uses JavaScript Proxy
 * to automatically compute and cache hash values on first access. This provides
 * significant performance improvements when repeatedly looking up the same hash values.
 * 
 * @example
 * ```typescript
 * const cache = new CACHED_BIN_HASHES();
 * 
 * // First access computes and caches the hash
 * const hash1 = cache['myFileName']; // Computes binHash('myFileName')
 * 
 * // Subsequent accesses return cached value
 * const hash2 = cache['myFileName']; // Returns cached value, no computation
 * 
 * // Works with any string key
 * const hash3 = cache['anotherFile']; // Computes binHash('anotherFile')
 * ```
 */
export class CACHED_BIN_HASHES {
  private cache: Map<string, string> = new Map();

  /**
   * Creates a new CACHED_BIN_HASHES instance with automatic caching behavior
   * 
   * The constructor returns a Proxy that intercepts property access to provide
   * dictionary-like behavior with automatic hash computation and caching.
   */
  constructor() {
    // Return a Proxy to intercept property access and provide dictionary-like behavior
    return new Proxy(this, {
      /**
       * Intercepts property get operations to provide automatic hash computation and caching
       * @param target The CACHED_BIN_HASHES instance
       * @param prop The property being accessed
       * @returns The cached hash value or computed hash value for string properties
       */
      get(target, prop: string | symbol): any {
        // First check if this is a method or property on the target object
        if (prop in target || typeof prop === 'symbol') {
          return Reflect.get(target, prop);
        }
        
        // Handle string properties as hash keys only if they're not methods
        if (typeof prop === 'string') {
          // Check if we have a cached value
          if (!target.cache.has(prop)) {
            // Compute and cache the hash value using bin_hash
            const hashValue = bin_hash(prop);
            target.cache.set(prop, hashValue);
          }
          return target.cache.get(prop);
        }
        
        // For anything else, use default behavior
        return Reflect.get(target, prop);
      },

      /**
       * Intercepts property set operations to allow manual cache updates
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
        
        // Handle string properties as hash keys
        if (typeof prop === 'string') {
          target.cache.set(prop, value);
          return true;
        }
        
        // For non-string properties, use default behavior
        return Reflect.set(target, prop, value);
      },

      /**
       * Intercepts 'in' operator and hasOwnProperty checks
       * @param target The CACHED_BIN_HASHES instance
       * @param prop The property being checked
       * @returns True if the property exists in the cache or on the object
       */
      has(target, prop: string | symbol): boolean {
        // Check if it's a method or property on the target first
        if (Reflect.has(target, prop)) {
          return true;
        }
        
        if (typeof prop === 'string') {
          return target.cache.has(prop);
        }
        return false;
      },

      /**
       * Intercepts Object.keys() and similar operations
       * @param target The CACHED_BIN_HASHES instance
       * @returns Array of cached keys
       */
      ownKeys(target): ArrayLike<string | symbol> {
        // Combine object keys with cached keys
        const objectKeys = Reflect.ownKeys(target);
        const cacheKeys = Array.from(target.cache.keys());
        return [...objectKeys, ...cacheKeys];
      },

      /**
       * Intercepts property descriptor requests
       * @param target The CACHED_BIN_HASHES instance
       * @param prop The property being described
       * @returns Property descriptor or undefined
       */
      getOwnPropertyDescriptor(target, prop: string | symbol): PropertyDescriptor | undefined {
        // Check if it's a property on the target first
        const targetDescriptor = Reflect.getOwnPropertyDescriptor(target, prop);
        if (targetDescriptor) {
          return targetDescriptor;
        }
        
        if (typeof prop === 'string' && target.cache.has(prop)) {
          return {
            enumerable: true,
            configurable: true,
            value: target.cache.get(prop)
          };
        }
        return undefined;
      }
    });
  }

  /**
   * Gets all cached keys
   * @returns Array of all cached string keys
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Gets all cached values
   * @returns Array of all cached hash values
   */
  values(): string[] {
    return Array.from(this.cache.values());
  }

  /**
   * Gets all cached entries as key-value pairs
   * @returns Array of [key, value] tuples
   */
  entries(): [string, string][] {
    return Array.from(this.cache.entries());
  }

  /**
   * Gets the number of cached entries
   * @returns Number of cached hash values
   */
  get size(): number {
    return this.cache.size;
  }

  /**
   * Clears all cached entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Checks if a key exists in the cache
   * @param key The key to check
   * @returns True if the key exists in the cache
   */
  has(key: string): boolean {
    return this.cache.has(key);
  }

  /**
   * Manually sets a hash value in the cache
   * @param key The key to set
   * @param value The hash value to cache
   */
  set(key: string, value: string): void {
    this.cache.set(key, value);
  }

  /**
   * Gets a hash value from the cache, computing it if necessary
   * @param key The key to get
   * @returns The cached or computed hash value
   */
  get(key: string): string {
    if (!this.cache.has(key)) {
      this.cache.set(key, bin_hash(key));
    }
    return this.cache.get(key)!;
  }

  /**
   * Deletes a key from the cache
   * @param key The key to delete
   * @returns True if the key was deleted, false if it didn't exist
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Iterates over cached entries
   * @returns Iterator for [key, value] pairs
   */
  [Symbol.iterator](): Iterator<[string, string]> {
    return this.cache[Symbol.iterator]();
  }

  /**
   * Returns a string representation of the cache
   * @returns String representation showing cached entries
   */
  toString(): string {
    const entries = Array.from(this.cache.entries())
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ');
    return `CACHED_BIN_HASHES { ${entries} }`;
  }

  /**
   * Returns a JSON representation of the cache
   * @returns Plain object with all cached key-value pairs
   */
  toJSON(): Record<string, string> {
    return Object.fromEntries(this.cache.entries());
  }
}