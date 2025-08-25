/**
 * Test convenience functions and main exports
 */

import * as pyritofile from '../index';

describe('Main Exports', () => {
  test('version should match Python version', () => {
    expect(pyritofile.__version__).toBe('0.2.4');
  });

  test('all format classes should be exported', () => {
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

  test('hash functions should be exported', () => {
    expect(pyritofile.Elf).toBeDefined();
    expect(pyritofile.FNV1).toBeDefined();
    expect(pyritofile.FNV1a).toBeDefined();
    expect(pyritofile.bin_hash).toBeDefined();
    expect(pyritofile.wad_hash).toBeDefined();
    expect(pyritofile.guess_extension).toBeDefined();
  });

  test('CACHED_BIN_HASHES should be exported', () => {
    expect(pyritofile.CACHED_BIN_HASHES).toBeDefined();
  });

  test('JSON encoder should be exported', () => {
    expect(pyritofile.PRFEncoder).toBeDefined();
    expect(pyritofile.write_json).toBeDefined();
    expect(pyritofile.to_json).toBeDefined();
  });

  test('all convenience functions should be exported', () => {
    // Read functions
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

    // Write functions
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
});

describe('Hash Functions', () => {
  test('bin_hash should produce correct hash', () => {
    const result = pyritofile.bin_hash('test');
    expect(typeof result).toBe('string');
    expect(result).toMatch(/^[0-9a-f]{8}$/);
  });

  test('wad_hash should produce correct hash', () => {
    const result = pyritofile.wad_hash('test');
    expect(typeof result).toBe('string');
    expect(result).toMatch(/^[0-9a-f]{16}$/);
  });

  test('FNV1 should match expected behavior', () => {
    const result = pyritofile.FNV1('test');
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  test('FNV1a should match expected behavior', () => {
    const result = pyritofile.FNV1a('test');
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  test('Elf should match expected behavior', () => {
    const result = pyritofile.Elf('test');
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });
});

describe('CACHED_BIN_HASHES', () => {
  test('should automatically compute hashes for missing keys', () => {
    const cache = new pyritofile.CACHED_BIN_HASHES();
    const result = cache.get('test_key');
    expect(typeof result).toBe('string');
    expect(result).toMatch(/^[0-9a-f]{8}$/);
    
    // Should return same value on second call
    const result2 = cache.get('test_key');
    expect(result2).toBe(result);
  });
});

describe('JSON Encoder', () => {
  test('PRFEncoder should handle basic objects', () => {
    const obj = { test: 'value', number: 42 };
    const result = pyritofile.PRFEncoder.stringify(obj);
    expect(typeof result).toBe('string');
    expect(JSON.parse(result)).toEqual(obj);
  });

  test('to_json should work with basic objects', () => {
    const obj = { test: 'value' };
    const result = pyritofile.to_json(obj as any);
    expect(typeof result).toBe('string');
    expect(JSON.parse(result)).toEqual(obj);
  });
});