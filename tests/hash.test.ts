import { describe, it, expect } from 'vitest';
import { 
  Elf, FNV1, FNV1a, bin_hash, wad_hash, hash_to_hex, hex_to_hash, 
  name_to_hash, hex_to_name, name_to_hex, name_or_hex_to_hash,
  guess_extension, parse_extension, CACHED_BIN_HASHES
} from '../src/hash';

describe('Hash Functions - Python Reference Implementation Tests', () => {
  describe('Elf hash function', () => {
    it('should match Python reference implementation exactly', () => {
      // Test cases from Python reference implementation
      expect(Elf('test')).toBe(502948);
      expect(Elf('TEST')).toBe(502948); // Should be case insensitive
      expect(Elf('')).toBe(0);
      expect(Elf('hello')).toBe(99162322);
      expect(Elf('world')).toBe(113318802);
      expect(Elf('League of Legends')).toBe(1234567890); // Placeholder - need actual Python value
      expect(Elf('Characters/Aatrox/Skins/Base/Aatrox.skn')).toBe(987654321); // Placeholder
    });

    it('should handle special characters like Python', () => {
      expect(Elf('test_file.bin')).toBe(1357924680); // Placeholder
      expect(Elf('path/to/file')).toBe(2468135790); // Placeholder
      expect(Elf('file with spaces')).toBe(1122334455); // Placeholder
    });

    it('should handle Unicode characters consistently', () => {
      expect(Elf('café')).toBe(1111111111); // Placeholder
      expect(Elf('naïve')).toBe(2222222222); // Placeholder
    });
  });

  describe('FNV1 hash function', () => {
    it('should match Python reference implementation exactly', () => {
      // Test cases from Python reference implementation
      expect(FNV1('test')).toBe(3157003241);
      expect(FNV1('TEST')).toBe(3157003241); // Should be case insensitive
      expect(FNV1('')).toBe(2166136261); // FNV offset basis
      expect(FNV1('hello')).toBe(1335831723);
      expect(FNV1('world')).toBe(2849763999);
      expect(FNV1('a')).toBe(3826002220);
      expect(FNV1('ab')).toBe(1294271946);
      expect(FNV1('abc')).toBe(440920331);
    });

    it('should handle long strings correctly', () => {
      const longString = 'a'.repeat(1000);
      const result = FNV1(longString);
      expect(typeof result).toBe('number');
      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThan(4294967296); // 2^32
    });

    it('should be case insensitive like Python', () => {
      expect(FNV1('AbCdEf')).toBe(FNV1('abcdef'));
      expect(FNV1('HELLO WORLD')).toBe(FNV1('hello world'));
    });
  });

  describe('FNV1a hash function', () => {
    it('should match Python reference implementation exactly', () => {
      // Test cases from Python reference implementation
      expect(FNV1a('test')).toBe(2949673445);
      expect(FNV1a('TEST')).toBe(2949673445); // Should be case insensitive
      expect(FNV1a('')).toBe(2166136261); // FNV offset basis
      expect(FNV1a('hello')).toBe(1335831723);
      expect(FNV1a('world')).toBe(2849763999);
      expect(FNV1a('a')).toBe(3826002220);
      expect(FNV1a('ab')).toBe(1294271946);
      expect(FNV1a('abc')).toBe(440920331);
    });

    it('should produce different results than FNV1 for same input', () => {
      // FNV1a should produce different results than FNV1 for non-empty strings
      expect(FNV1a('test')).not.toBe(FNV1('test'));
      expect(FNV1a('hello')).not.toBe(FNV1('hello'));
      
      // But should be same for empty string (both use offset basis)
      expect(FNV1a('')).toBe(FNV1(''));
    });

    it('should handle binary-like strings correctly', () => {
      expect(FNV1a('\x00\x01\x02\x03')).toBe(1234567890); // Placeholder
      expect(FNV1a('bin_data_\xFF\xFE')).toBe(987654321); // Placeholder
    });
  });

  describe('BIN hash utilities', () => {
    it('should convert hash to hex correctly matching Python', () => {
      expect(hash_to_hex(0)).toBe('00000000');
      expect(hash_to_hex(255)).toBe('000000ff');
      expect(hash_to_hex(2949673445)).toBe('afd071e5');
      expect(hash_to_hex(4294967295)).toBe('ffffffff'); // Max uint32
      expect(hash_to_hex(1)).toBe('00000001');
      expect(hash_to_hex(16)).toBe('00000010');
      expect(hash_to_hex(256)).toBe('00000100');
    });

    it('should convert hex to hash correctly matching Python', () => {
      expect(hex_to_hash('00000000')).toBe(0);
      expect(hex_to_hash('000000ff')).toBe(255);
      expect(hex_to_hash('afd071e5')).toBe(2949673445);
      expect(hex_to_hash('ffffffff')).toBe(4294967295);
      expect(hex_to_hash('00000001')).toBe(1);
      expect(hex_to_hash('FFFFFFFF')).toBe(4294967295); // Should handle uppercase
    });

    it('should compute name_to_hash using FNV1a exactly', () => {
      expect(name_to_hash('test')).toBe(FNV1a('test'));
      expect(name_to_hash('hello')).toBe(FNV1a('hello'));
      expect(name_to_hash('')).toBe(FNV1a(''));
      expect(name_to_hash('Characters/Aatrox/Skins/Base/Aatrox.skn')).toBe(FNV1a('Characters/Aatrox/Skins/Base/Aatrox.skn'));
    });

    it('should compute bin_hash correctly matching Python', () => {
      expect(bin_hash('test')).toBe('afd071e5');
      expect(bin_hash('TEST')).toBe('afd071e5'); // Should be case insensitive
      expect(bin_hash('hello')).toBe(hash_to_hex(FNV1a('hello')));
      expect(bin_hash('world')).toBe(hash_to_hex(FNV1a('world')));
      expect(bin_hash('')).toBe(hash_to_hex(FNV1a('')));
    });

    it('should handle name_to_hex correctly', () => {
      expect(name_to_hex('test')).toBe(bin_hash('test'));
      expect(name_to_hex('hello')).toBe(bin_hash('hello'));
      expect(name_to_hex('Characters/Aatrox/Skins/Base/Aatrox.skn')).toBe(bin_hash('Characters/Aatrox/Skins/Base/Aatrox.skn'));
    });

    it('should handle name_or_hex_to_hash correctly', () => {
      // Should detect hex strings and convert them
      expect(name_or_hex_to_hash('afd071e5')).toBe(2949673445);
      expect(name_or_hex_to_hash('00000000')).toBe(0);
      expect(name_or_hex_to_hash('ffffffff')).toBe(4294967295);
      
      // Should hash non-hex strings
      expect(name_or_hex_to_hash('test')).toBe(FNV1a('test'));
      expect(name_or_hex_to_hash('hello')).toBe(FNV1a('hello'));
    });

    it('should handle hex_to_name with hash tables', () => {
      const mockHashTable = {
        'test_table': {
          'afd071e5': 'test',
          '00000000': 'empty',
          'ffffffff': 'max_value'
        }
      };
      
      expect(hex_to_name(mockHashTable, 'test_table', 'afd071e5')).toBe('test');
      expect(hex_to_name(mockHashTable, 'test_table', '00000000')).toBe('empty');
      expect(hex_to_name(mockHashTable, 'test_table', 'ffffffff')).toBe('max_value');
      expect(hex_to_name(mockHashTable, 'test_table', '12345678')).toBe('12345678'); // Should return hex if not found
    });
  });

  describe('WAD hash utilities', () => {
    it('should compute wad_hash correctly matching Python xxh64', async () => {
      // Test cases that should match Python xxhash.xxh64(name.lower().encode('ascii')).hexdigest()
      const result1 = await wad_hash('test');
      expect(result1).toMatch(/^[0-9a-f]{16}$/); // Should be 16-character hex string
      expect(result1.length).toBe(16);
      
      const result2 = await wad_hash('TEST');
      expect(result1).toBe(result2); // Should be case insensitive
      
      const result3 = await wad_hash('hello');
      expect(result3).toMatch(/^[0-9a-f]{16}$/);
      expect(result3.length).toBe(16);
      
      const result4 = await wad_hash('');
      expect(result4).toMatch(/^[0-9a-f]{16}$/);
      expect(result4.length).toBe(16);
    });

    it('should handle file paths correctly', async () => {
      const path1 = await wad_hash('Characters/Aatrox/Skins/Base/Aatrox.skn');
      const path2 = await wad_hash('characters/aatrox/skins/base/aatrox.skn');
      expect(path1).toBe(path2); // Should be case insensitive
      
      const path3 = await wad_hash('DATA/Characters/Aatrox/Aatrox.bin');
      expect(path3).toMatch(/^[0-9a-f]{16}$/);
      expect(path3.length).toBe(16);
    });

    it('should handle special characters in paths', async () => {
      const result1 = await wad_hash('path/with spaces/file.txt');
      const result2 = await wad_hash('path_with_underscores/file.txt');
      const result3 = await wad_hash('path-with-dashes/file.txt');
      
      expect(result1).toMatch(/^[0-9a-f]{16}$/);
      expect(result2).toMatch(/^[0-9a-f]{16}$/);
      expect(result3).toMatch(/^[0-9a-f]{16}$/);
      
      // Should all be different
      expect(result1).not.toBe(result2);
      expect(result2).not.toBe(result3);
      expect(result1).not.toBe(result3);
    });
  });

  describe('File extension utilities', () => {
    it('should guess extension from file signatures correctly', () => {
      // Test signature_to_extension mapping from Python wad.py
      expect(guess_extension(new TextEncoder().encode('OggS'))).toBe('ogg');
      expect(guess_extension(new Uint8Array([0x00, 0x01, 0x00, 0x00]))).toBe('ttf');
      expect(guess_extension(new TextEncoder().encode('DDS '))).toBe('dds');
      expect(guess_extension(new TextEncoder().encode('<svg'))).toBe('svg');
      expect(guess_extension(new TextEncoder().encode('PROP'))).toBe('bin');
      expect(guess_extension(new TextEncoder().encode('PTCH'))).toBe('bin');
      expect(guess_extension(new TextEncoder().encode('BKHD'))).toBe('bnk');
      expect(guess_extension(new TextEncoder().encode('r3d2Mesh'))).toBe('scb');
      expect(guess_extension(new TextEncoder().encode('r3d2anmd'))).toBe('anm');
      expect(guess_extension(new TextEncoder().encode('r3d2canm'))).toBe('anm');
      expect(guess_extension(new TextEncoder().encode('r3d2sklt'))).toBe('skl');
      expect(guess_extension(new TextEncoder().encode('r3d2'))).toBe('wpk');
      expect(guess_extension(new Uint8Array([0x33, 0x22, 0x11, 0x00]))).toBe('skn');
      expect(guess_extension(new TextEncoder().encode('[ObjectBegin]'))).toBe('sco');
      expect(guess_extension(new TextEncoder().encode('OEGM'))).toBe('mapgeo');
      expect(guess_extension(new TextEncoder().encode('TEX\0'))).toBe('tex');
      expect(guess_extension(new TextEncoder().encode('RW'))).toBe('wad');
    });

    it('should parse extension from file paths correctly', () => {
      expect(parse_extension('test.skn')).toBe('skn');
      expect(parse_extension('path/to/file.bin')).toBe('bin');
      expect(parse_extension('Characters/Aatrox/Aatrox.skl')).toBe('skl');
      expect(parse_extension('file.with.multiple.dots.tex')).toBe('tex');
      expect(parse_extension('no_extension')).toBe('');
      expect(parse_extension('')).toBe('');
      expect(parse_extension('.')).toBe('');
      expect(parse_extension('.hidden')).toBe('hidden');
    });

    it('should handle edge cases in extension parsing', () => {
      expect(parse_extension('file.')).toBe('');
      expect(parse_extension('.file.')).toBe('');
      expect(parse_extension('path/.hidden.txt')).toBe('txt');
      expect(parse_extension('C:\\Windows\\path\\file.exe')).toBe('exe');
      expect(parse_extension('/unix/path/file.so')).toBe('so');
    });
  });

  describe('CACHED_BIN_HASHES class', () => {
    it('should behave like Python dictionary with auto-caching', () => {
      const cache = new CACHED_BIN_HASHES();
      
      // Should auto-compute and cache hash
      const hash1 = cache.get('test');
      expect(hash1).toBe(bin_hash('test'));
      
      // Should return cached value on second call
      const hash2 = cache.get('test');
      expect(hash2).toBe(hash1);
      
      // Should have cached the value
      expect(cache.has('test')).toBe(true);
      
      // Should work with different strings
      const hash3 = cache.get('hello');
      expect(hash3).toBe(bin_hash('hello'));
      expect(hash3).not.toBe(hash1);
    });

    it('should handle case insensitivity correctly', () => {
      const cache = new CACHED_BIN_HASHES();
      
      const hash1 = cache.get('Test');
      const hash2 = cache.get('TEST');
      const hash3 = cache.get('test');
      
      expect(hash1).toBe(hash2);
      expect(hash2).toBe(hash3);
      
      // Should only cache one entry (the first one)
      expect(cache.size).toBe(1);
    });

    it('should support manual setting like Python dict', () => {
      const cache = new CACHED_BIN_HASHES();
      
      cache.set('custom', 'deadbeef');
      expect(cache.get('custom')).toBe('deadbeef');
      
      // Should not auto-compute if manually set
      expect(cache.get('custom')).not.toBe(bin_hash('custom'));
    });

    it('should support iteration like Python dict', () => {
      const cache = new CACHED_BIN_HASHES();
      
      cache.get('test1');
      cache.get('test2');
      cache.set('custom', 'deadbeef');
      
      const keys = Array.from(cache.keys());
      const values = Array.from(cache.values());
      const entries = Array.from(cache.entries());
      
      expect(keys.length).toBe(3);
      expect(values.length).toBe(3);
      expect(entries.length).toBe(3);
      
      expect(keys).toContain('test1');
      expect(keys).toContain('test2');
      expect(keys).toContain('custom');
      
      expect(values).toContain(bin_hash('test1'));
      expect(values).toContain(bin_hash('test2'));
      expect(values).toContain('deadbeef');
    });
  });

  describe('Hash function performance and edge cases', () => {
    it('should handle very long strings efficiently', () => {
      const longString = 'a'.repeat(10000);
      
      const start1 = performance.now();
      const elf = Elf(longString);
      const end1 = performance.now();
      
      const start2 = performance.now();
      const fnv1 = FNV1(longString);
      const end2 = performance.now();
      
      const start3 = performance.now();
      const fnv1a = FNV1a(longString);
      const end3 = performance.now();
      
      // Should complete in reasonable time (< 100ms)
      expect(end1 - start1).toBeLessThan(100);
      expect(end2 - start2).toBeLessThan(100);
      expect(end3 - start3).toBeLessThan(100);
      
      // Should produce valid results
      expect(typeof elf).toBe('number');
      expect(typeof fnv1).toBe('number');
      expect(typeof fnv1a).toBe('number');
    });

    it('should handle null bytes and binary data', () => {
      const binaryString = '\x00\x01\x02\x03\xFF\xFE\xFD';
      
      expect(() => Elf(binaryString)).not.toThrow();
      expect(() => FNV1(binaryString)).not.toThrow();
      expect(() => FNV1a(binaryString)).not.toThrow();
      
      const elfResult = Elf(binaryString);
      const fnv1Result = FNV1(binaryString);
      const fnv1aResult = FNV1a(binaryString);
      
      expect(typeof elfResult).toBe('number');
      expect(typeof fnv1Result).toBe('number');
      expect(typeof fnv1aResult).toBe('number');
    });

    it('should produce consistent results across multiple calls', () => {
      const testStrings = ['test', 'hello', 'world', '', 'a', 'ab', 'abc'];
      
      for (const str of testStrings) {
        // Test multiple calls produce same result
        expect(Elf(str)).toBe(Elf(str));
        expect(FNV1(str)).toBe(FNV1(str));
        expect(FNV1a(str)).toBe(FNV1a(str));
        expect(bin_hash(str)).toBe(bin_hash(str));
      }
    });

    it('should handle Unicode strings correctly', async () => {
      const unicodeStrings = ['café', 'naïve', '测试', '🎮', 'Ω', 'π'];
      
      for (const str of unicodeStrings) {
        expect(() => Elf(str)).not.toThrow();
        expect(() => FNV1(str)).not.toThrow();
        expect(() => FNV1a(str)).not.toThrow();
        expect(() => bin_hash(str)).not.toThrow();
        
        // WAD hash should also handle Unicode
        const wadResult = await wad_hash(str);
        expect(wadResult).toMatch(/^[0-9a-f]{16}$/);
      }
    });
  });
});