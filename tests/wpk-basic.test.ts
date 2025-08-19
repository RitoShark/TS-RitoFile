import { describe, it, expect } from 'vitest';
import { WPK, WPKWem } from '../src/formats/wpk';

describe('WPK Format', () => {
  it('should create WPKWem with correct properties', () => {
    const wem = new WPKWem(123, 456, 789);
    
    expect(wem.id).toBe(123);
    expect(wem.offset).toBe(456);
    expect(wem.size).toBe(789);
    
    const json = wem.__json__();
    expect(json).toEqual({
      id: 123,
      offset: 456,
      size: 789
    });
  });

  it('should create WPK with correct properties', () => {
    const wems = [new WPKWem(1, 100, 200), new WPKWem(2, 300, 400)];
    const wpk = new WPK('r3d2', 1, wems);
    
    expect(wpk.signature).toBe('r3d2');
    expect(wpk.version).toBe(1);
    expect(wpk.wems).toEqual(wems);
    
    const json = wpk.__json__();
    expect(json).toEqual({
      signature: 'r3d2',
      version: 1,
      wems: wems
    });
  });

  it('should create stream correctly', () => {
    const wpk = new WPK();
    
    // Test with raw = true
    const stream1 = wpk.stream('test.wpk', 'wb', true);
    expect(stream1).toBeDefined();
    
    // Test with raw buffer
    const buffer = new ArrayBuffer(100);
    const stream2 = wpk.stream('test.wpk', 'rb', buffer);
    expect(stream2).toBeDefined();
    
    // Test without raw
    const stream3 = wpk.stream('test.wpk', 'rb');
    expect(stream3).toBeDefined();
  });

  it('should handle basic read/write operations', () => {
    // Create a simple WPK structure
    const wpk = new WPK();
    wpk.signature = 'r3d2';
    wpk.version = 1;
    wpk.wems = [
      new WPKWem(12345, 0, 0), // offset and size will be set during write
      new WPKWem(67890, 0, 0)
    ];

    // Create some dummy WEM data
    const wemData1 = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    const wemData2 = new Uint8Array([0x05, 0x06, 0x07, 0x08, 0x09]);
    const wemDatas = [wemData1, wemData2];

    // Write WPK
    const buffer = wpk.write('test.wpk', wemDatas, true) as ArrayBuffer;
    expect(buffer).toBeDefined();
    expect(buffer.byteLength).toBeGreaterThan(0);

    // Read WPK back
    const wpk2 = new WPK();
    wpk2.read('test.wpk', buffer);

    expect(wpk2.signature).toBe('r3d2');
    expect(wpk2.version).toBe(1);
    expect(wpk2.wems).toBeDefined();
    expect(wpk2.wems!.length).toBe(2);
    expect(wpk2.wems![0].id).toBe(12345);
    expect(wpk2.wems![1].id).toBe(67890);
  });
});