import { describe, it, expect } from 'vitest';
import { RST } from '../src/formats/rst';

describe('RST Format', () => {
  it('should create RST instance with default values', () => {
    const rst = new RST();
    
    expect(rst.entries).toEqual({});
    expect(rst.version).toBe(5);
    expect(rst.hash_bits).toBe(38);
    expect(rst.has_trenc).toBe(false);
    expect(rst.count).toBe(0);
    expect(rst.hashtable).toEqual({});
  });

  it('should create RST instance with custom values', () => {
    const entries = { '123': 'test_string' };
    const hashtable = { '123': 'test_hash' };
    
    const rst = new RST(entries, 5, 38, true, 1, hashtable);
    
    expect(rst.entries).toEqual(entries);
    expect(rst.version).toBe(5);
    expect(rst.hash_bits).toBe(38);
    expect(rst.has_trenc).toBe(true);
    expect(rst.count).toBe(1);
    expect(rst.hashtable).toEqual(hashtable);
  });

  it('should serialize to JSON correctly', () => {
    const rst = new RST({ '123': 'test' }, 5, 38, true, 1, { '123': 'hash' });
    const json = rst.__json__();
    
    expect(json).toEqual({
      entries: { '123': 'test' },
      version: 5,
      hash_bits: 38,
      has_trenc: true,
      count: 1,
      hashtable: { '123': 'hash' }
    });
  });

  it('should handle JSON read/write operations', () => {
    const rst = new RST();
    const testEntries = { '123': 'test_string', '456': 'another_string' };
    
    // Test read_json
    rst.read_json('', JSON.stringify(testEntries));
    expect(rst.entries).toEqual(testEntries);
    
    // Test write_json
    const jsonResult = rst.write_json('', true);
    expect(typeof jsonResult).toBe('string');
    expect(JSON.parse(jsonResult as string)).toEqual(testEntries);
  });

  it('should handle un_hash operation', () => {
    const rst = new RST();
    rst.entries = { '123': 'test_string', '456': 'another_string' };
    rst.hashtable = { '123': 'mapped_name' };
    
    rst.un_hash();
    
    expect(rst.entries).toEqual({
      'mapped_name': 'test_string',
      '456': 'another_string'
    });
  });

  it('should throw error for invalid magic signature', () => {
    const rst = new RST();
    
    // Create buffer with invalid magic
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    view.setUint8(0, 0x58); // 'X'
    view.setUint8(1, 0x58); // 'X'
    view.setUint8(2, 0x58); // 'X'
    view.setUint8(3, 5);    // version
    
    expect(() => {
      rst.read('test.rst', buffer);
    }).toThrow('pyRitoFile: invalid magic for RST file "XXX"');
  });

  it('should throw error for unsupported version', () => {
    const rst = new RST();
    
    // Create buffer with invalid version
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    view.setUint8(0, 0x52); // 'R'
    view.setUint8(1, 0x53); // 'S'
    view.setUint8(2, 0x54); // 'T'
    view.setUint8(3, 6);    // unsupported version
    
    expect(() => {
      rst.read('test.rst', buffer);
    }).toThrow('pyRitoFile: unsupported RST version "6"');
  });
});