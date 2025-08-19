import { describe, it, expect } from 'vitest';
import { RST } from '../src/formats/rst';

describe('RST Python Compatibility', () => {
  it('should handle round-trip read/write operations', async () => {
    const rst = new RST();
    
    // Set up test data
    rst.entries = {
      '12345': 'test_string_one',
      '67890': 'test_string_two',
      '11111': 'another_test'
    };
    rst.version = 5;
    rst.hash_bits = 38;
    
    // Write to buffer
    const buffer = await rst.write('', true) as ArrayBuffer;
    expect(buffer).toBeInstanceOf(ArrayBuffer);
    expect(buffer.byteLength).toBeGreaterThan(0);
    
    // Read back from buffer
    const rst2 = new RST();
    rst2.read('', buffer);
    
    // Verify data matches
    expect(rst2.version).toBe(5);
    expect(rst2.entries).toEqual(rst.entries);
  });

  it('should handle empty entries', async () => {
    const rst = new RST();
    rst.entries = {};
    
    const buffer = await rst.write('', true) as ArrayBuffer;
    
    const rst2 = new RST();
    rst2.read('', buffer);
    
    expect(rst2.entries).toEqual({});
    expect(rst2.count).toBe(0);
  });

  it('should handle single entry', async () => {
    const rst = new RST();
    rst.entries = { '42': 'single_test_string' };
    
    const buffer = await rst.write('', true) as ArrayBuffer;
    
    const rst2 = new RST();
    rst2.read('', buffer);
    
    expect(rst2.entries).toEqual({ '42': 'single_test_string' });
    expect(rst2.count).toBe(1);
  });

  it('should handle UTF-8 strings correctly', async () => {
    const rst = new RST();
    rst.entries = {
      '1': 'Hello 世界',
      '2': 'Test with émojis 🎮',
      '3': 'Русский текст'
    };
    
    const buffer = await rst.write('', true) as ArrayBuffer;
    
    const rst2 = new RST();
    rst2.read('', buffer);
    
    expect(rst2.entries).toEqual(rst.entries);
  });

  it('should handle hash values within range correctly', async () => {
    const rst = new RST();
    // Use hash values that fit within 38 bits (max value: 274877906943)
    rst.entries = {
      '274877906943': 'max_hash_test',
      '123456789': 'normal_hash_test'
    };
    
    const buffer = await rst.write('', true) as ArrayBuffer;
    
    const rst2 = new RST();
    rst2.read('', buffer);
    
    expect(rst2.entries).toEqual(rst.entries);
  });

  it('should match Python property naming conventions', () => {
    const rst = new RST();
    
    // Verify snake_case property names match Python __slots__
    expect(rst).toHaveProperty('entries');
    expect(rst).toHaveProperty('version');
    expect(rst).toHaveProperty('hash_bits');
    expect(rst).toHaveProperty('has_trenc');
    expect(rst).toHaveProperty('count');
    expect(rst).toHaveProperty('hashtable');
    
    // Verify methods match Python naming
    expect(typeof rst.__json__).toBe('function');
    expect(typeof rst.read_json).toBe('function');
    expect(typeof rst.write_json).toBe('function');
    expect(typeof rst.un_hash).toBe('function');
  });

  it('should handle stream method like Python', () => {
    const rst = new RST();
    
    // Test with raw=true (should return empty writable stream)
    const stream1 = rst.stream('', 'wb', true);
    expect(stream1).toBeDefined();
    
    // Test with raw buffer
    const buffer = new ArrayBuffer(100);
    const stream2 = rst.stream('', 'rb', buffer);
    expect(stream2).toBeDefined();
    
    // Test without raw (should throw in browser environment)
    expect(() => {
      rst.stream('test.rst', 'rb');
    }).toThrow('File operations not supported in browser environment');
  });
});