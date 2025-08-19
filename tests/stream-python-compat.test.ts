import { describe, it, expect } from 'vitest';
import { BinStream } from '../src/stream';

describe('BinStream Python Compatibility', () => {
  describe('Python-style read methods', () => {
    it('should return tuple-like arrays for single values', () => {
      const buffer = new ArrayBuffer(16);
      const view = new DataView(buffer);
      view.setUint8(0, 42);
      view.setUint16(1, 1234, true);
      view.setUint32(3, 567890, true);
      
      const stream = new BinStream(buffer);
      
      // Test that Python-style methods return arrays
      const u8Result = stream.read_u8(1);
      expect(Array.isArray(u8Result)).toBe(true);
      expect(u8Result).toEqual([42]);
      
      const u16Result = stream.read_u16(1);
      expect(Array.isArray(u16Result)).toBe(true);
      expect(u16Result).toEqual([1234]);
      
      const u32Result = stream.read_u32(1);
      expect(Array.isArray(u32Result)).toBe(true);
      expect(u32Result).toEqual([567890]);
    });

    it('should handle string methods with tuple returns', () => {
      const buffer = new ArrayBuffer(32);
      const stream = new BinStream(buffer, true);
      
      // Write test string
      stream.write_s('hello');
      stream.writeU8(0); // null terminator
      stream.seek(0);
      
      // Test read_s returns tuple
      const sResult = stream.read_s(5);
      expect(Array.isArray(sResult)).toBe(true);
      expect(sResult).toEqual(['hello']);
      
      // Test read_c_until0 returns tuple
      const cResult = stream.read_c_until0();
      expect(Array.isArray(cResult)).toBe(true);
      expect(cResult[0]).toBe('');
    });

    it('should handle missing methods correctly', () => {
      const buffer = new ArrayBuffer(32);
      const stream = new BinStream(buffer, true);
      
      // Test read_ul and read_ull (RST format methods)
      stream.writeU32(12345);
      stream.writeU64(67890);
      stream.seek(0);
      
      const ulResult = stream.read_ul(1);
      expect(ulResult).toEqual([12345]);
      
      const ullResult = stream.read_ull(1);
      expect(ullResult).toEqual([67890]);
    });

    it('should handle padded string reading', () => {
      const buffer = new ArrayBuffer(16);
      const stream = new BinStream(buffer, true);
      
      // Write padded string: "test" + null bytes
      stream.write_s('test');
      stream.writeU8(0, 0, 0, 0); // padding
      stream.seek(0);
      
      const result = stream.read_s_padded(8);
      expect(result).toEqual(['test']);
    });
  });

  describe('Python-style utility methods', () => {
    it('should implement pad() correctly', () => {
      const buffer = new ArrayBuffer(16);
      const stream = new BinStream(buffer);
      
      expect(stream.tell()).toBe(0);
      stream.pad(5);
      expect(stream.tell()).toBe(5);
    });

    it('should implement end() correctly', () => {
      const buffer = new ArrayBuffer(16);
      const stream = new BinStream(buffer);
      
      stream.seek(8);
      expect(stream.end()).toBe(16);
      expect(stream.tell()).toBe(8); // Should return to original position
    });
  });

  describe('Python-style write methods', () => {
    it('should write data correctly', () => {
      const buffer = new ArrayBuffer(32);
      const stream = new BinStream(buffer, true);
      
      stream.write_u8(42);
      stream.write_u16(1234);
      stream.write_u32(567890);
      
      stream.seek(0);
      expect(stream.readU8()).toBe(42);
      expect(stream.readU16()).toBe(1234);
      expect(stream.readU32()).toBe(567890);
    });

    it('should write strings correctly', () => {
      const buffer = new ArrayBuffer(32);
      const stream = new BinStream(buffer, true);
      
      stream.write_s('hello');
      stream.write_s_padded('test', 8);
      
      stream.seek(0);
      expect(stream.readString(5)).toBe('hello');
      expect(stream.readString(8, 'ascii', true)).toBe('test');
    });
  });
});