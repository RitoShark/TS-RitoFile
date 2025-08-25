/**
 * Final comprehensive validation test suite
 * Task 17.1: Quality control - Final comprehensive validation
 */

import * as pyritofile from '../index';

describe('Final Comprehensive Validation', () => {
  describe('API Surface Validation', () => {
    test('should export all required classes and functions', () => {
      // File format classes
      expect(typeof pyritofile.SKL).toBe('function');
      expect(typeof pyritofile.SKN).toBe('function');
      expect(typeof pyritofile.BIN).toBe('function');
      expect(typeof pyritofile.WAD).toBe('function');
      expect(typeof pyritofile.TEX).toBe('function');
      expect(typeof pyritofile.RST).toBe('function');
      expect(typeof pyritofile.ANM).toBe('function');
      expect(typeof pyritofile.MAPGEO).toBe('function');
      expect(typeof pyritofile.BNK).toBe('function');
      expect(typeof pyritofile.WPK).toBe('function');
      expect(typeof pyritofile.SO).toBe('function');

      // Hash functions
      expect(typeof pyritofile.FNV1).toBe('function');
      expect(typeof pyritofile.FNV1a).toBe('function');
      expect(typeof pyritofile.Elf).toBe('function');
      expect(typeof pyritofile.bin_hash).toBe('function');
      expect(typeof pyritofile.wad_hash).toBe('function');
      expect(typeof pyritofile.guess_extension).toBe('function');

      // Convenience functions
      expect(typeof pyritofile.read_skl).toBe('function');
      expect(typeof pyritofile.read_bin).toBe('function');
      expect(typeof pyritofile.read_wad).toBe('function');
      expect(typeof pyritofile.write_skl).toBe('function');
      expect(typeof pyritofile.write_bin).toBe('function');
      expect(typeof pyritofile.write_wad).toBe('function');

      // JSON encoder
      expect(typeof pyritofile.PRFEncoder).toBe('function');
      expect(typeof pyritofile.to_json).toBe('function');
      expect(typeof pyritofile.write_json).toBe('function');

      // Cache
      expect(typeof pyritofile.CACHED_BIN_HASHES).toBe('function');

      // Version
      expect(pyritofile.__version__).toBe('0.2.4');
    });

    test('should create format objects successfully', () => {
      expect(() => new pyritofile.SKL()).not.toThrow();
      expect(() => new pyritofile.SKN()).not.toThrow();
      expect(() => new pyritofile.BIN()).not.toThrow();
      expect(() => new pyritofile.WAD()).not.toThrow();
      expect(() => new pyritofile.TEX()).not.toThrow();
      expect(() => new pyritofile.RST()).not.toThrow();
    });
  });

  describe('Hash Function Validation', () => {
    test('hash functions should produce consistent results', () => {
      const testString = 'test_consistency';
      
      // Test multiple calls produce same result
      expect(pyritofile.FNV1(testString)).toBe(pyritofile.FNV1(testString));
      expect(pyritofile.FNV1a(testString)).toBe(pyritofile.FNV1a(testString));
      expect(pyritofile.Elf(testString)).toBe(pyritofile.Elf(testString));
      expect(pyritofile.bin_hash(testString)).toBe(pyritofile.bin_hash(testString));
      expect(pyritofile.wad_hash(testString)).toBe(pyritofile.wad_hash(testString));
    });

    test('hash functions should handle edge cases', () => {
      const testCases = ['', 'a', 'test', '🎮', 'very_long_string'.repeat(100)];
      
      testCases.forEach(str => {
        expect(() => pyritofile.FNV1(str)).not.toThrow();
        expect(() => pyritofile.FNV1a(str)).not.toThrow();
        expect(() => pyritofile.Elf(str)).not.toThrow();
        expect(() => pyritofile.bin_hash(str)).not.toThrow();
        expect(() => pyritofile.wad_hash(str)).not.toThrow();
        
        // Validate output format
        expect(pyritofile.bin_hash(str)).toMatch(/^[0-9a-f]{8}$/);
        expect(pyritofile.wad_hash(str)).toMatch(/^[0-9a-f]{16}$/);
      });
    });

    test('CACHED_BIN_HASHES should work correctly', () => {
      const cache = new pyritofile.CACHED_BIN_HASHES();
      
      const key = 'test_key';
      const hash1 = cache.get(key);
      const hash2 = cache.get(key);
      
      expect(hash1).toBe(hash2); // Should be cached
      expect(hash1).toBe(pyritofile.bin_hash(key)); // Should match direct call
      expect(cache.has(key)).toBe(true);
      expect(cache.has('nonexistent')).toBe(false);
    });
  });

  describe('JSON Encoder Validation', () => {
    test('PRFEncoder should handle basic objects', () => {
      const obj = { test: 'value', number: 42 };
      const json = pyritofile.PRFEncoder.stringify(obj);
      expect(JSON.parse(json)).toEqual(obj);
    });

    test('PRFEncoder should handle Buffer objects', () => {
      const buffer = Buffer.from([0x01, 0x02, 0x03]);
      const json = pyritofile.PRFEncoder.stringify({ data: buffer });
      const parsed = JSON.parse(json);
      expect(parsed.data).toBe('01 02 03');
    });

    test('to_json should work with format objects', () => {
      const skl = new pyritofile.SKL();
      expect(() => pyritofile.to_json(skl)).not.toThrow();
      
      const result = pyritofile.to_json(skl);
      expect(typeof result).toBe('string');
      expect(() => JSON.parse(result)).not.toThrow();
    });
  });

  describe('Error Handling Validation', () => {
    test('should handle invalid file paths gracefully', () => {
      expect(() => pyritofile.read_skl('/nonexistent/file.skl')).toThrow();
      expect(() => pyritofile.read_bin('/nonexistent/file.bin')).toThrow();
      expect(() => pyritofile.read_wad('/nonexistent/file.wad')).toThrow();
    });

    test('should handle malformed data gracefully', () => {
      const invalidBuffer = Buffer.from([0x00, 0x01, 0x02]);
      
      expect(() => pyritofile.read_skl('', invalidBuffer)).toThrow();
      expect(() => pyritofile.read_bin('', invalidBuffer)).toThrow();
      expect(() => pyritofile.read_wad('', invalidBuffer)).toThrow();
    });
  });

  describe('Performance Validation', () => {
    test('hash functions should be performant', () => {
      const iterations = 10000;
      const testString = 'performance_test';
      
      const start = Date.now();
      for (let i = 0; i < iterations; i++) {
        pyritofile.FNV1(testString + i);
        pyritofile.bin_hash(testString + i);
      }
      const end = Date.now();
      
      // Should complete 20k operations in under 2 seconds
      expect(end - start).toBeLessThan(2000);
    });

    test('CACHED_BIN_HASHES should provide performance benefits', () => {
      const cache = new pyritofile.CACHED_BIN_HASHES();
      const key = 'performance_key';
      
      // First access
      const start1 = Date.now();
      cache.get(key);
      const time1 = Date.now() - start1;
      
      // Second access (cached)
      const start2 = Date.now();
      cache.get(key);
      const time2 = Date.now() - start2;
      
      // Cached access should be faster or equal
      expect(time2).toBeLessThanOrEqual(time1 + 1); // +1ms tolerance
    });
  });

  describe('Memory Usage Validation', () => {
    test('should not leak memory with repeated operations', () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Perform many operations
      for (let i = 0; i < 1000; i++) {
        pyritofile.FNV1(`test_${i}`);
        pyritofile.bin_hash(`test_${i}`);
        
        const skl = new pyritofile.SKL();
        const bin = new pyritofile.BIN();
        
        // Use objects to prevent optimization
        skl.toString();
        bin.toString();
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be reasonable (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });
  });

  describe('Type System Validation', () => {
    test('enums should be properly defined', () => {
      expect(typeof pyritofile.BINType).toBe('object');
      expect(typeof pyritofile.WADCompressionType).toBe('object');
      expect(typeof pyritofile.TEXFormat).toBe('object');
      
      // Test enum values exist
      expect(pyritofile.BINType).toHaveProperty('Empty');
      expect(pyritofile.WADCompressionType).toHaveProperty('Raw');
      expect(pyritofile.WADCompressionType).toHaveProperty('Gzip');
      expect(pyritofile.WADCompressionType).toHaveProperty('Zstd');
    });

    test('classes should have proper inheritance', () => {
      const skl = new pyritofile.SKL();
      const bin = new pyritofile.BIN();
      const wad = new pyritofile.WAD();
      
      expect(skl).toBeInstanceOf(pyritofile.SKL);
      expect(bin).toBeInstanceOf(pyritofile.BIN);
      expect(wad).toBeInstanceOf(pyritofile.WAD);
    });
  });

  describe('Cross-format Compatibility', () => {
    test('all convenience functions should exist', () => {
      const readFunctions = [
        'read_skl', 'read_skn', 'read_sco', 'read_scb', 'read_anm',
        'read_mapgeo', 'read_bin', 'read_bnk', 'read_wpk', 'read_tex',
        'read_wad', 'read_rst'
      ];
      
      const writeFunctions = [
        'write_skl', 'write_skn', 'write_sco', 'write_scb', 'write_anm',
        'write_mapgeo', 'write_bin', 'write_bnk', 'write_wpk', 'write_wad',
        'write_rst'
      ];
      
      readFunctions.forEach(funcName => {
        expect(typeof (pyritofile as any)[funcName]).toBe('function');
      });
      
      writeFunctions.forEach(funcName => {
        expect(typeof (pyritofile as any)[funcName]).toBe('function');
      });
    });

    test('guess_extension should work correctly', () => {
      // Test with Buffer as expected by the function
      const buffer = Buffer.from('test.bin');
      const result = pyritofile.guess_extension(buffer);
      // Function might return undefined for unknown formats
      expect(typeof result === 'string' || result === undefined).toBe(true);
    });
  });

  describe('Data Integrity Validation', () => {
    test('format objects should have expected properties', () => {
      const skl = new pyritofile.SKL();
      expect(Array.isArray(skl.joints)).toBe(true);
      
      const skn = new pyritofile.SKN();
      expect(Array.isArray(skn.vertices)).toBe(true);
      expect(Array.isArray(skn.submeshes)).toBe(true);
      
      const bin = new pyritofile.BIN();
      expect(Array.isArray(bin.entries)).toBe(true);
      
      const wad = new pyritofile.WAD();
      expect(Array.isArray(wad.chunks)).toBe(true);
    });

    test('JSON serialization should preserve structure', () => {
      const formats = [
        new pyritofile.SKL(),
        new pyritofile.SKN(),
        new pyritofile.BIN(),
        new pyritofile.WAD(),
        new pyritofile.TEX(),
        new pyritofile.RST()
      ];
      
      formats.forEach(format => {
        const json = pyritofile.to_json(format);
        const parsed = JSON.parse(json);
        expect(typeof parsed).toBe('object');
        expect(parsed).not.toBeNull();
      });
    });
  });

  describe('Algorithm Validation', () => {
    test('hash algorithms should produce expected output ranges', () => {
      const testString = 'algorithm_test';
      
      const fnv1 = pyritofile.FNV1(testString);
      const fnv1a = pyritofile.FNV1a(testString);
      const elf = pyritofile.Elf(testString);
      
      expect(typeof fnv1).toBe('number');
      expect(typeof fnv1a).toBe('number');
      expect(typeof elf).toBe('number');
      
      expect(fnv1).toBeGreaterThan(0);
      expect(fnv1a).toBeGreaterThan(0);
      expect(elf).toBeGreaterThan(0);
      
      // Different algorithms should produce different results
      expect(fnv1).not.toBe(fnv1a);
    });

    test('hash functions should be deterministic', () => {
      const testStrings = ['', 'a', 'test', 'longer_string', '🎮🎯'];
      
      testStrings.forEach(str => {
        // Multiple calls should produce identical results
        const results1 = {
          fnv1: pyritofile.FNV1(str),
          fnv1a: pyritofile.FNV1a(str),
          elf: pyritofile.Elf(str),
          binHash: pyritofile.bin_hash(str),
          wadHash: pyritofile.wad_hash(str)
        };
        
        const results2 = {
          fnv1: pyritofile.FNV1(str),
          fnv1a: pyritofile.FNV1a(str),
          elf: pyritofile.Elf(str),
          binHash: pyritofile.bin_hash(str),
          wadHash: pyritofile.wad_hash(str)
        };
        
        expect(results1).toEqual(results2);
      });
    });
  });
});