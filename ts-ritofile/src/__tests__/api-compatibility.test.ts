/**
 * Test API compatibility with Python pyritofile
 */

import * as pyritofile from '../index';

describe('API Compatibility with Python pyritofile', () => {
  test('should export all Python __init__.py classes', () => {
    // File format classes
    expect(pyritofile.SKL).toBeDefined();
    expect(pyritofile.SKLJoint).toBeDefined();
    expect(pyritofile.SKN).toBeDefined();
    expect(pyritofile.SKNVertex).toBeDefined();
    expect(pyritofile.SKNSubmesh).toBeDefined();
    expect(pyritofile.SO).toBeDefined();
    expect(pyritofile.SOFlag).toBeDefined();
    expect(pyritofile.ANM).toBeDefined();
    expect(pyritofile.ANMPose).toBeDefined();
    expect(pyritofile.ANMTrack).toBeDefined();
    expect(pyritofile.ANMErrorMetric).toBeDefined();
    expect(pyritofile.MAPGEO).toBeDefined();
    expect(pyritofile.BIN).toBeDefined();
    expect(pyritofile.BINEntry).toBeDefined();
    expect(pyritofile.BINPatch).toBeDefined();
    expect(pyritofile.BINField).toBeDefined();
    expect(pyritofile.BINType).toBeDefined();
    expect(pyritofile.BINHelper).toBeDefined();
    expect(pyritofile.BNK).toBeDefined();
    expect(pyritofile.BNKObjectType).toBeDefined();
    expect(pyritofile.WPK).toBeDefined();
    expect(pyritofile.TEX).toBeDefined();
    expect(pyritofile.TEXFormat).toBeDefined();
    expect(pyritofile.WAD).toBeDefined();
    expect(pyritofile.WADChunk).toBeDefined();
    expect(pyritofile.WADCompressionType).toBeDefined();
    expect(pyritofile.RST).toBeDefined();
  });

  test('should export all Python hash functions', () => {
    expect(pyritofile.Elf).toBeDefined();
    expect(pyritofile.FNV1).toBeDefined();
    expect(pyritofile.FNV1a).toBeDefined();
    expect(pyritofile.bin_hash).toBeDefined();
    expect(pyritofile.wad_hash).toBeDefined();
    expect(pyritofile.guess_extension).toBeDefined();
  });

  test('should export CACHED_BIN_HASHES', () => {
    expect(pyritofile.CACHED_BIN_HASHES).toBeDefined();
  });

  test('should export JSON encoder functions', () => {
    expect(pyritofile.PRFEncoder).toBeDefined();
    expect(pyritofile.write_json).toBeDefined();
    expect(pyritofile.to_json).toBeDefined();
  });

  test('should export all Python convenience functions', () => {
    // All read functions from Python __init__.py
    expect(pyritofile.read_skl).toBeDefined();
    expect(pyritofile.read_skn).toBeDefined();
    expect(pyritofile.read_sco).toBeDefined();
    expect(pyritofile.read_scb).toBeDefined();
    expect(pyritofile.read_anm).toBeDefined();
    expect(pyritofile.read_mapgeo).toBeDefined();
    expect(pyritofile.read_bin).toBeDefined();
    expect(pyritofile.read_bnk).toBeDefined();
    expect(pyritofile.read_wpk).toBeDefined();
    expect(pyritofile.read_tex).toBeDefined();
    expect(pyritofile.read_wad).toBeDefined();
    expect(pyritofile.read_rst).toBeDefined();

    // All write functions from Python __init__.py
    expect(pyritofile.write_skl).toBeDefined();
    expect(pyritofile.write_skn).toBeDefined();
    expect(pyritofile.write_sco).toBeDefined();
    expect(pyritofile.write_scb).toBeDefined();
    expect(pyritofile.write_anm).toBeDefined();
    expect(pyritofile.write_mapgeo).toBeDefined();
    expect(pyritofile.write_bin).toBeDefined();
    expect(pyritofile.write_bnk).toBeDefined();
    expect(pyritofile.write_wpk).toBeDefined();
    expect(pyritofile.write_wad).toBeDefined();
    expect(pyritofile.write_rst).toBeDefined();
  });

  test('should have correct version', () => {
    expect(pyritofile.__version__).toBe('0.2.4');
  });

  test('convenience functions should have correct signatures', () => {
    // Test that functions exist and are callable
    expect(typeof pyritofile.read_skl).toBe('function');
    expect(typeof pyritofile.write_skl).toBe('function');
    expect(typeof pyritofile.read_bin).toBe('function');
    expect(typeof pyritofile.write_bin).toBe('function');
    expect(typeof pyritofile.read_wad).toBe('function');
    expect(typeof pyritofile.write_wad).toBe('function');
  });

  test('hash functions should produce expected output types', () => {
    // bin_hash should return 8-character hex string
    const binHashResult = pyritofile.bin_hash('test');
    expect(typeof binHashResult).toBe('string');
    expect(binHashResult).toMatch(/^[0-9a-f]{8}$/);

    // wad_hash should return 16-character hex string
    const wadHashResult = pyritofile.wad_hash('test');
    expect(typeof wadHashResult).toBe('string');
    expect(wadHashResult).toMatch(/^[0-9a-f]{16}$/);

    // FNV functions should return numbers
    expect(typeof pyritofile.FNV1('test')).toBe('number');
    expect(typeof pyritofile.FNV1a('test')).toBe('number');
    expect(typeof pyritofile.Elf('test')).toBe('number');
  });

  test('CACHED_BIN_HASHES should behave like Python dict', () => {
    const cache = new pyritofile.CACHED_BIN_HASHES();
    
    // Should compute hash for new key
    const hash1 = cache.get('new_key');
    expect(typeof hash1).toBe('string');
    expect(hash1).toMatch(/^[0-9a-f]{8}$/);
    
    // Should return same hash for same key
    const hash2 = cache.get('new_key');
    expect(hash2).toBe(hash1);
    
    // Should have keys() method
    expect(typeof cache.keys).toBe('function');
    
    // Should have has() method
    expect(typeof cache.has).toBe('function');
    expect(cache.has('new_key')).toBe(true);
    expect(cache.has('nonexistent')).toBe(false);
  });
});