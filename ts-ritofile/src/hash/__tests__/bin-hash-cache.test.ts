/**
 * Tests for BIN Hash Cache
 */

import { BINHashCache, binHashCache, fnv1a_fast } from '../bin-hash-cache';
import { FNV1a } from '../hash-utils';

describe('fnv1a_fast', () => {
  it('should produce identical results to original FNV1a', () => {
    const testCases = [
      'test',
      'SomePropertyName',
      'mHP5Regen',
      'Characters/Ashe/Skins/Base',
      'EMPTY_STRING_HASH',
      'a',
      'A', // Should be same as 'a' (case insensitive)
      'VeryLongPropertyNameWithManyCharacters123456789',
      '12345',
      'special!@#$%characters'
    ];
    
    for (const input of testCases) {
      const original = FNV1a(input);
      const optimized = fnv1a_fast(input);
      expect(optimized).toBe(original);
    }
  });
  
  it('should handle empty string', () => {
    const original = FNV1a('');
    const optimized = fnv1a_fast('');
    expect(optimized).toBe(original);
  });
  
  it('should be case insensitive', () => {
    expect(fnv1a_fast('Test')).toBe(fnv1a_fast('test'));
    expect(fnv1a_fast('TEST')).toBe(fnv1a_fast('test'));
    expect(fnv1a_fast('TeSt')).toBe(fnv1a_fast('test'));
  });
});

describe('BINHashCache', () => {
  let cache: BINHashCache;
  
  beforeEach(() => {
    cache = new BINHashCache();
  });
  
  describe('nameOrHexToHash', () => {
    it('should compute hash for property names', () => {
      const hash = cache.nameOrHexToHash('mHP5Regen');
      expect(hash).toBe(FNV1a('mHP5Regen'));
    });
    
    it('should parse hex strings', () => {
      const hash = cache.nameOrHexToHash('a1b2c3d4');
      expect(hash).toBe(0xa1b2c3d4);
    });
    
    it('should parse hex strings with uppercase', () => {
      const hash = cache.nameOrHexToHash('A1B2C3D4');
      expect(hash).toBe(0xa1b2c3d4);
    });
    
    it('should cache results', () => {
      const name = 'TestProperty';
      
      // First call - cache miss
      const hash1 = cache.nameOrHexToHash(name);
      const stats1 = cache.getStats();
      expect(stats1.nameToHashCalls).toBe(1);
      expect(stats1.nameToHashHits).toBe(0);
      expect(stats1.nameToHashMisses).toBe(1);
      
      // Second call - cache hit
      const hash2 = cache.nameOrHexToHash(name);
      const stats2 = cache.getStats();
      expect(hash2).toBe(hash1);
      expect(stats2.nameToHashCalls).toBe(2);
      expect(stats2.nameToHashHits).toBe(1);
      expect(stats2.nameToHashMisses).toBe(1);
      expect(stats2.nameToHashHitRate).toBe(50);
    });
    
    it('should handle multiple different values', () => {
      const values = ['prop1', 'prop2', 'prop3', 'a1b2c3d4'];
      const hashes = values.map(v => cache.nameOrHexToHash(v));
      
      // All should be different
      const uniqueHashes = new Set(hashes);
      expect(uniqueHashes.size).toBe(hashes.length);
      
      // Calling again should hit cache
      values.forEach(v => cache.nameOrHexToHash(v));
      const stats = cache.getStats();
      expect(stats.nameToHashCalls).toBe(8);
      expect(stats.nameToHashHits).toBe(4);
      expect(stats.nameToHashHitRate).toBe(50);
    });
  });
  
  describe('hashToHex', () => {
    it('should convert hash to hex string', () => {
      const hex = cache.hashToHex(0xa1b2c3d4);
      expect(hex).toBe('a1b2c3d4');
    });
    
    it('should pad with zeros', () => {
      const hex = cache.hashToHex(0x123);
      expect(hex).toBe('00000123');
    });
    
    it('should handle zero', () => {
      const hex = cache.hashToHex(0);
      expect(hex).toBe('00000000');
    });
    
    it('should cache results', () => {
      const hash = 0xa1b2c3d4;
      
      // First call - cache miss
      const hex1 = cache.hashToHex(hash);
      const stats1 = cache.getStats();
      expect(stats1.hashToHexCalls).toBe(1);
      expect(stats1.hashToHexHits).toBe(0);
      
      // Second call - cache hit
      const hex2 = cache.hashToHex(hash);
      const stats2 = cache.getStats();
      expect(hex2).toBe(hex1);
      expect(stats2.hashToHexCalls).toBe(2);
      expect(stats2.hashToHexHits).toBe(1);
      expect(stats2.hashToHexHitRate).toBe(50);
    });
  });
  
  describe('statistics', () => {
    it('should track cache statistics', () => {
      cache.nameOrHexToHash('prop1');
      cache.nameOrHexToHash('prop1'); // hit
      cache.nameOrHexToHash('prop2');
      cache.nameOrHexToHash('prop2'); // hit
      
      cache.hashToHex(123);
      cache.hashToHex(123); // hit
      cache.hashToHex(456);
      
      const stats = cache.getStats();
      expect(stats.nameToHashCalls).toBe(4);
      expect(stats.nameToHashHits).toBe(2);
      expect(stats.nameToHashMisses).toBe(2);
      expect(stats.nameToHashHitRate).toBe(50);
      
      expect(stats.hashToHexCalls).toBe(3);
      expect(stats.hashToHexHits).toBe(1);
      expect(stats.hashToHexMisses).toBe(2);
      expect(stats.hashToHexHitRate).toBeCloseTo(33.33, 1);
      
      expect(stats.cacheSize).toBe(4); // 2 name->hash + 2 hash->hex
    });
    
    it('should reset statistics', () => {
      cache.nameOrHexToHash('test');
      cache.hashToHex(123);
      
      cache.resetStats();
      
      const stats = cache.getStats();
      expect(stats.nameToHashCalls).toBe(0);
      expect(stats.nameToHashHits).toBe(0);
      expect(stats.hashToHexCalls).toBe(0);
      expect(stats.hashToHexHits).toBe(0);
      
      // Cache should still work
      cache.nameOrHexToHash('test'); // Should be cache hit
      const stats2 = cache.getStats();
      expect(stats2.nameToHashCalls).toBe(1);
      expect(stats2.nameToHashHits).toBe(1); // Still cached
    });
    
    it('should clear cache and statistics', () => {
      cache.nameOrHexToHash('test');
      cache.hashToHex(123);
      
      cache.clear();
      
      const stats = cache.getStats();
      expect(stats.nameToHashCalls).toBe(0);
      expect(stats.cacheSize).toBe(0);
      
      // Should recompute after clear
      cache.nameOrHexToHash('test');
      const stats2 = cache.getStats();
      expect(stats2.nameToHashCalls).toBe(1);
      expect(stats2.nameToHashHits).toBe(0); // Cache was cleared
    });
  });
  
  describe('global instance', () => {
    it('should provide global binHashCache instance', () => {
      expect(binHashCache).toBeInstanceOf(BINHashCache);
      
      // Should work like any other instance
      const hash = binHashCache.nameOrHexToHash('test');
      expect(hash).toBe(FNV1a('test'));
    });
  });
  
  describe('cache hit rate simulation', () => {
    it('should achieve >99% hit rate with repeated property names', () => {
      // Simulate reading a BIN file with 30,000 fields
      // Typical BIN files have ~100-200 unique property names
      const uniqueProperties = [
        'mHP5Regen', 'mMana', 'mAttackDamage', 'mArmor', 'mSpellBlock',
        'mAttackSpeed', 'mCritChance', 'mMovementSpeed', 'mHealthRegen',
        'mManaRegen', 'mAbilityPower', 'mCooldownReduction', 'mLifeSteal',
        'mSpellVamp', 'mTenacity', 'mGoldPer10', 'mExperience', 'mLevel'
      ];
      
      cache.resetStats();
      
      // Simulate 30,000 field reads with realistic distribution
      for (let i = 0; i < 30000; i++) {
        const prop = uniqueProperties[i % uniqueProperties.length];
        cache.nameOrHexToHash(prop);
      }
      
      const stats = cache.getStats();
      expect(stats.nameToHashCalls).toBe(30000);
      expect(stats.nameToHashHitRate).toBeGreaterThan(99.9);
      
      // Should have cached all unique properties
      expect(cache.size).toBeGreaterThanOrEqual(uniqueProperties.length);
    });
  });
});
