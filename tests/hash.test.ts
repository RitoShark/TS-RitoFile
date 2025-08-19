import { describe, it, expect } from 'vitest';
import { Elf, FNV1, FNV1a, bin_hash, wad_hash, hash_to_hex, name_to_hash } from '../src/hash';

describe('Hash Functions', () => {
  describe('Elf hash function', () => {
    it('should compute Elf hash correctly', () => {
      expect(Elf('test')).toBe(502948);
      expect(Elf('TEST')).toBe(502948); // Should be case insensitive
      expect(Elf('')).toBe(0);
    });
  });

  describe('FNV1 hash function', () => {
    it('should compute FNV1 hash correctly', () => {
      expect(FNV1('test')).toBe(3157003241);
      expect(FNV1('TEST')).toBe(3157003241); // Should be case insensitive
      expect(FNV1('')).toBe(2166136261); // FNV offset basis
    });
  });

  describe('FNV1a hash function', () => {
    it('should compute FNV1a hash correctly', () => {
      expect(FNV1a('test')).toBe(2949673445);
      expect(FNV1a('TEST')).toBe(2949673445); // Should be case insensitive
      expect(FNV1a('')).toBe(2166136261); // FNV offset basis
    });
  });

  describe('BIN hash utilities', () => {
    it('should convert hash to hex correctly', () => {
      expect(hash_to_hex(0)).toBe('00000000');
      expect(hash_to_hex(255)).toBe('000000ff');
      expect(hash_to_hex(2949673445)).toBe('afd071e5');
    });

    it('should compute name_to_hash using FNV1a', () => {
      expect(name_to_hash('test')).toBe(FNV1a('test'));
    });

    it('should compute bin_hash correctly', () => {
      expect(bin_hash('test')).toBe('afd071e5');
      expect(bin_hash('TEST')).toBe('afd071e5'); // Should be case insensitive
    });
  });

  describe('WAD hash utilities', () => {
    it('should compute wad_hash correctly', async () => {
      const result = await wad_hash('test');
      expect(result).toMatch(/^[0-9a-f]{16}$/); // Should be 16-character hex string
      expect(result.length).toBe(16);
      
      // Should be case insensitive
      const result2 = await wad_hash('TEST');
      expect(result).toBe(result2);
    });

    it('should handle empty string', async () => {
      const result = await wad_hash('');
      expect(result).toMatch(/^[0-9a-f]{16}$/);
      expect(result.length).toBe(16);
    });
  });
});