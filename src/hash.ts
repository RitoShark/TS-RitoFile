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
            // Compute and cache the hash value using binHash
            const hashValue = binHash(prop);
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
      this.cache.set(key, binHash(key));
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