import { describe, it, expect } from 'vitest';
import { read_wpk, write_wpk, WPK, WPKWem } from '../src/index';

describe('WPK Convenience Functions', () => {
  it('should work with read_wpk and write_wpk functions', () => {
    // Create a WPK with some data
    const wpk = new WPK();
    wpk.signature = 'r3d2';
    wpk.version = 1;
    wpk.wems = [
      new WPKWem(12345, 0, 0),
      new WPKWem(67890, 0, 0)
    ];

    const wem_datas = [
      new Uint8Array([0x01, 0x02, 0x03, 0x04]),
      new Uint8Array([0x05, 0x06, 0x07, 0x08, 0x09])
    ];

    // Write using convenience function
    const buffer = wpk.write('test.wpk', wem_datas, true) as ArrayBuffer;
    expect(buffer).toBeDefined();

    // Read using convenience function
    const wpk2 = read_wpk('test.wpk', buffer);
    
    expect(wpk2.signature).toBe('r3d2');
    expect(wpk2.version).toBe(1);
    expect(wpk2.wems).toHaveLength(2);
    expect(wpk2.wems![0].id).toBe(12345);
    expect(wpk2.wems![1].id).toBe(67890);
  });

  it('should handle write_wpk convenience function', () => {
    const wpk = new WPK();
    wpk.signature = 'r3d2';
    wpk.version = 1;
    wpk.wems = [new WPKWem(99999, 0, 0)];

    const wem_datas = [new Uint8Array([0xAA, 0xBB, 0xCC])];

    // This should not throw an error
    expect(() => {
      write_wpk('test.wpk', wpk, wem_datas);
    }).not.toThrow();
  });
});