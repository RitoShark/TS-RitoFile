import { describe, it, expect } from 'vitest';
import { WPK, WPKWem } from '../src/formats/wpk';

describe('WPK Python Compatibility', () => {
  it('should match Python __slots__ behavior for WPKWem', () => {
    const wem = new WPKWem();
    
    // Test that all __slots__ properties are accessible
    expect(wem.id).toBeUndefined();
    expect(wem.offset).toBeUndefined();
    expect(wem.size).toBeUndefined();
    
    // Test setting values
    wem.id = 12345;
    wem.offset = 1024;
    wem.size = 2048;
    
    expect(wem.id).toBe(12345);
    expect(wem.offset).toBe(1024);
    expect(wem.size).toBe(2048);
    
    // Test __json__ method
    const json = wem.__json__();
    expect(json).toEqual({
      id: 12345,
      offset: 1024,
      size: 2048
    });
  });

  it('should match Python __slots__ behavior for WPK', () => {
    const wpk = new WPK();
    
    // Test that all __slots__ properties are accessible
    expect(wpk.signature).toBeUndefined();
    expect(wpk.version).toBeUndefined();
    expect(wpk.wems).toBeUndefined();
    
    // Test setting values
    wpk.signature = 'r3d2';
    wpk.version = 1;
    wpk.wems = [new WPKWem(1, 100, 200)];
    
    expect(wpk.signature).toBe('r3d2');
    expect(wpk.version).toBe(1);
    expect(wpk.wems).toHaveLength(1);
    
    // Test __json__ method
    const json = wpk.__json__();
    expect(json).toEqual({
      signature: 'r3d2',
      version: 1,
      wems: [new WPKWem(1, 100, 200)]
    });
  });

  it('should handle stream method like Python', () => {
    const wpk = new WPK();
    
    // Test with raw = true (Python: raw == True)
    const stream1 = wpk.stream('test.wpk', 'wb', true);
    expect(stream1).toBeDefined();
    
    // Test with raw buffer
    const buffer = new ArrayBuffer(100);
    const stream2 = wpk.stream('test.wpk', 'rb', buffer);
    expect(stream2).toBeDefined();
    
    // Test without raw (Python: raw == None)
    const stream3 = wpk.stream('test.wpk', 'rb');
    expect(stream3).toBeDefined();
  });

  it('should handle error messages like Python', () => {
    const wpk = new WPK();
    
    // Create a buffer with wrong signature
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    view.setUint32(0, 0x12345678, true); // Wrong signature
    
    expect(() => {
      wpk.read('test.wpk', buffer);
    }).toThrow('pyRitoFile: Failed: Read WPK test.wpk: Wrong signature file:');
  });

  it('should handle WEM filtering like Python (remove offset 0)', () => {
    const wpk = new WPK();
    wpk.signature = 'r3d2';
    wpk.version = 1;
    
    // Create a mock WPK buffer with some WEMs having offset 0
    // This simulates the Python behavior where WEMs with offset 0 are filtered out
    const buffer = new ArrayBuffer(1024);
    const view = new DataView(buffer);
    let offset = 0;
    
    // Write signature 'r3d2'
    view.setUint8(offset++, 0x72); // 'r'
    view.setUint8(offset++, 0x33); // '3'
    view.setUint8(offset++, 0x64); // 'd'
    view.setUint8(offset++, 0x32); // '2'
    
    // Write version
    view.setUint32(offset, 1, true);
    offset += 4;
    
    // Write WEM count (3 WEMs)
    view.setUint32(offset, 3, true);
    offset += 4;
    
    // Write WEM offsets (one with 0, two with valid offsets)
    view.setUint32(offset, 0, true); // This WEM should be filtered out
    offset += 4;
    view.setUint32(offset, 100, true); // Valid WEM
    offset += 4;
    view.setUint32(offset, 200, true); // Valid WEM
    offset += 4;
    
    // Write WEM info at offset 100
    view.setUint32(100, 500, true); // data offset
    view.setUint32(104, 1024, true); // size
    view.setUint32(108, 9, true); // ID string length (number of characters, not bytes)
    // Write "12345.wem" with null separators (Python write_c_sep_0 format)
    const idStr = "12345.wem";
    let byteOffset = 112;
    for (let i = 0; i < idStr.length; i++) {
      view.setUint8(byteOffset++, idStr.charCodeAt(i));
      view.setUint8(byteOffset++, 0); // null separator
    }
    
    // Write WEM info at offset 200
    view.setUint32(200, 600, true); // data offset
    view.setUint32(204, 2048, true); // size
    view.setUint32(208, 9, true); // ID string length (number of characters, not bytes)
    // Write "67890.wem" with null separators (Python write_c_sep_0 format)
    const idStr2 = "67890.wem";
    byteOffset = 212;
    for (let i = 0; i < idStr2.length; i++) {
      view.setUint8(byteOffset++, idStr2.charCodeAt(i));
      view.setUint8(byteOffset++, 0); // null separator
    }
    
    wpk.read('test.wpk', buffer);
    
    // Should only have 2 WEMs (the one with offset 0 should be filtered out)
    expect(wpk.wems).toHaveLength(2);
    expect(wpk.wems![0].id).toBe(12345);
    expect(wpk.wems![1].id).toBe(67890);
  });

  it('should handle write operations with snake_case variable names like Python', () => {
    const wpk = new WPK();
    wpk.signature = 'r3d2';
    wpk.version = 1;
    wpk.wems = [
      new WPKWem(11111, 0, 0),
      new WPKWem(22222, 0, 0)
    ];

    const wem_datas = [
      new Uint8Array([0x01, 0x02, 0x03]),
      new Uint8Array([0x04, 0x05, 0x06, 0x07])
    ];

    // Test that the method accepts snake_case parameter name
    const result = wpk.write('test.wpk', wem_datas, true);
    expect(result).toBeDefined();
    expect(result).toBeInstanceOf(ArrayBuffer);
    
    // Verify the written data can be read back
    const wpk2 = new WPK();
    wpk2.read('test.wpk', result as ArrayBuffer);
    
    expect(wpk2.signature).toBe('r3d2');
    expect(wpk2.version).toBe(1);
    expect(wpk2.wems).toHaveLength(2);
    expect(wpk2.wems![0].id).toBe(11111);
    expect(wpk2.wems![1].id).toBe(22222);
  });
});