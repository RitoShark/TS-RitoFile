/**
 * Additional hash algorithms for League of Legends file formats
 * Based on reference implementations from LeagueToolkit and RustyLeague
 */

/**
 * SDBM hash algorithm
 * Simple, effective hash function used in some legacy formats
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
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    hash = c + (hash << 6) + (hash << 16) - hash;
  }
  return hash >>> 0; // Convert to unsigned 32-bit integer
}

/**
 * Case-insensitive xxHash64 wrapper
 * Converts string to lowercase before hashing
 * Uses the xxhash-wasm library for accurate xxHash64 implementation
 * 
 * Note: Requires initXXHash() to be called first
 * 
 * @param str - String to hash (will be converted to lowercase)
 * @returns 64-bit unsigned integer hash as bigint
 * 
 * @example
 * ```typescript
 * import { initXXHash } from './hash-utils';
 * 
 * await initXXHash();
 * const hash = hashStringLC("MyString");
 * console.log(hash); // Same as hashStringLC("mystring")
 * ```
 */
export function hashStringLC(str: string): bigint {
  if (!(global as any).__xxhashInstance) {
    throw new Error('xxhash-wasm not initialized. Call initXXHash() first or use hashStringLCAsync()');
  }
  
  const h = (global as any).__xxhashInstance;
  const input = Buffer.from(str.toLowerCase(), 'utf8');
  return h.h64Raw(input);
}

/**
 * Case-insensitive xxHash64 wrapper (async version)
 * Converts string to lowercase before hashing
 * Auto-initializes xxhash-wasm if needed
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
  // Lazy initialization
  if (!(global as any).__xxhashInstance) {
    if (!(global as any).__xxhashInitPromise) {
      const xxhash = require('xxhash-wasm');
      (global as any).__xxhashInitPromise = xxhash();
    }
    (global as any).__xxhashInstance = await (global as any).__xxhashInitPromise;
  }
  
  const h = (global as any).__xxhashInstance;
  const input = Buffer.from(str.toLowerCase(), 'utf8');
  return h.h64Raw(input);
}
