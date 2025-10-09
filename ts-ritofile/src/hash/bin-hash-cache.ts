/**
 * BIN Hash Cache - High-performance caching system for BIN format hash operations
 * 
 * This module provides optimized hash computation and caching for the BIN format,
 * targeting 99%+ cache hit rates for typical modding workflows with 30-40k fields.
 * 
 * Key optimizations:
 * - Fast FNV1a implementation using 32-bit math (no BigInt, no Buffer allocation)
 * - Bidirectional caching (name->hash and hash->hex)
 * - Cache statistics tracking for performance monitoring
 */

/**
 * Optimized FNV1a hash function for BIN format
 * 
 * This implementation is significantly faster than the original:
 * - Uses 32-bit integer math instead of BigInt
 * - Avoids Buffer allocation by processing string directly
 * - Uses bitwise operations for modulo (& 0xFFFFFFFF)
 * 
 * Produces identical results to the original FNV1a implementation.
 * 
 * @param s - Input string to hash (will be lowercased)
 * @returns 32-bit FNV1a hash as unsigned integer
 */
export function fnv1a_fast(s: string): number {
  let h = 0x811c9dc5; // FNV offset basis
  const lower = s.toLowerCase();
  
  for (let i = 0; i < lower.length; i++) {
    // XOR with byte value, then multiply by FNV prime
    h ^= lower.charCodeAt(i);
    // Multiply by FNV prime (0x01000193) and keep as 32-bit unsigned
    h = Math.imul(h, 0x01000193);
  }
  
  // Ensure unsigned 32-bit result
  return h >>> 0;
}

/**
 * Convert hash to 8-character hex string
 * @param hash - 32-bit hash value
 * @returns Zero-padded hex string (e.g., "a1b2c3d4")
 */
function hashToHex(hash: number): string {
  return hash.toString(16).padStart(8, '0');
}

/**
 * Convert hex string to hash value
 * @param hex - Hex string (e.g., "a1b2c3d4")
 * @returns 32-bit hash value
 */
function hexToHash(hex: string): number {
  return parseInt(hex, 16);
}

/**
 * Cache statistics for performance monitoring
 */
export interface BINHashCacheStats {
  /** Total number of nameOrHexToHash() calls */
  nameToHashCalls: number;
  /** Number of cache hits for nameOrHexToHash() */
  nameToHashHits: number;
  /** Number of cache misses for nameOrHexToHash() */
  nameToHashMisses: number;
  /** Cache hit rate as percentage (0-100) */
  nameToHashHitRate: number;
  
  /** Total number of hashToHex() calls */
  hashToHexCalls: number;
  /** Number of cache hits for hashToHex() */
  hashToHexHits: number;
  /** Number of cache misses for hashToHex() */
  hashToHexMisses: number;
  /** Cache hit rate as percentage (0-100) */
  hashToHexHitRate: number;
  
  /** Total cache size (number of entries) */
  cacheSize: number;
}

/**
 * High-performance bidirectional hash cache for BIN format
 * 
 * Provides O(1) cached lookups for:
 * - name/hex -> hash conversion
 * - hash -> hex conversion
 * 
 * Tracks cache statistics to verify >99% hit rates in production.
 */
export class BINHashCache {
  /** Cache for name/hex string -> hash number */
  private nameToHashCache: Map<string, number> = new Map();
  
  /** Cache for hash number -> hex string */
  private hashToHexCache: Map<number, string> = new Map();
  
  /** Statistics tracking */
  private stats = {
    nameToHashCalls: 0,
    nameToHashHits: 0,
    hashToHexCalls: 0,
    hashToHexHits: 0
  };
  
  /**
   * Convert name or hex string to hash value (with caching)
   * 
   * This method handles both:
   * - Named values: "SomePropertyName" -> compute FNV1a hash
   * - Hex values: "a1b2c3d4" -> parse as hex number
   * 
   * Results are cached for subsequent calls.
   * 
   * @param value - Property name or hex string
   * @returns 32-bit hash value
   */
  nameOrHexToHash(value: string): number {
    this.stats.nameToHashCalls++;
    
    // Check cache first
    if (this.nameToHashCache.has(value)) {
      this.stats.nameToHashHits++;
      return this.nameToHashCache.get(value)!;
    }
    
    // Cache miss - compute hash
    let hash: number;
    
    // Try parsing as hex first (8 hex chars = hash value)
    if (/^[0-9a-fA-F]{8}$/.test(value)) {
      hash = hexToHash(value);
    } else {
      // Not hex, compute FNV1a hash of name
      hash = fnv1a_fast(value);
    }
    
    // Store in cache
    this.nameToHashCache.set(value, hash);
    
    return hash;
  }
  
  /**
   * Convert hash value to hex string (with caching)
   * 
   * @param hash - 32-bit hash value
   * @returns 8-character hex string (e.g., "a1b2c3d4")
   */
  hashToHex(hash: number): string {
    this.stats.hashToHexCalls++;
    
    // Check cache first
    if (this.hashToHexCache.has(hash)) {
      this.stats.hashToHexHits++;
      return this.hashToHexCache.get(hash)!;
    }
    
    // Cache miss - convert to hex
    const hex = hashToHex(hash);
    
    // Store in cache
    this.hashToHexCache.set(hash, hex);
    
    return hex;
  }
  
  /**
   * Get current cache statistics
   * 
   * Use this to verify cache hit rates meet performance targets (>99%).
   * 
   * @returns Current cache statistics
   */
  getStats(): BINHashCacheStats {
    const nameToHashHitRate = this.stats.nameToHashCalls > 0
      ? (this.stats.nameToHashHits / this.stats.nameToHashCalls) * 100
      : 0;
    
    const hashToHexHitRate = this.stats.hashToHexCalls > 0
      ? (this.stats.hashToHexHits / this.stats.hashToHexCalls) * 100
      : 0;
    
    return {
      nameToHashCalls: this.stats.nameToHashCalls,
      nameToHashHits: this.stats.nameToHashHits,
      nameToHashMisses: this.stats.nameToHashCalls - this.stats.nameToHashHits,
      nameToHashHitRate,
      
      hashToHexCalls: this.stats.hashToHexCalls,
      hashToHexHits: this.stats.hashToHexHits,
      hashToHexMisses: this.stats.hashToHexCalls - this.stats.hashToHexHits,
      hashToHexHitRate,
      
      cacheSize: this.nameToHashCache.size + this.hashToHexCache.size
    };
  }
  
  /**
   * Reset cache statistics (useful for benchmarking)
   */
  resetStats(): void {
    this.stats.nameToHashCalls = 0;
    this.stats.nameToHashHits = 0;
    this.stats.hashToHexCalls = 0;
    this.stats.hashToHexHits = 0;
  }
  
  /**
   * Clear all cached data and statistics
   */
  clear(): void {
    this.nameToHashCache.clear();
    this.hashToHexCache.clear();
    this.resetStats();
  }
  
  /**
   * Get cache size (number of cached entries)
   */
  get size(): number {
    return this.nameToHashCache.size + this.hashToHexCache.size;
  }
}

/**
 * Global BIN hash cache instance
 * 
 * Use this singleton for all BIN format hash operations to maximize cache hit rates.
 * 
 * Example:
 * ```typescript
 * import { binHashCache } from './hash/bin-hash-cache';
 * 
 * const hash = binHashCache.nameOrHexToHash('SomeProperty');
 * const hex = binHashCache.hashToHex(hash);
 * ```
 */
export const binHashCache = new BINHashCache();
