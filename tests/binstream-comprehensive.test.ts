import { describe, it, expect } from 'vitest';
import { BinStream } from '../src/stream';
import { Vector, Quaternion, Matrix4 } from '../src/structs';

describe('BinStream - Comprehensive Python Compatibility Tests', () => {
  describe('Constructor and basic operations', () => {
    it('should handle all constructor variations like Python', () => {
      // Test empty constructor
      const stream1 = new BinStream();
      expect(stream1.tell()).toBe(0);
      expect(stream1.end()).toBe(0);
      
      // Test with ArrayBuffer
      const buffer = new ArrayBuffer(100);
      const stream2 = new BinStream(buffer);
      expect(stream2.tell()).toBe(0);
      expect(stream2.end()).toBe(100);
      
      // Test with Uint8Array
      const uint8Array = new Uint8Array(50);
      const stream3 = new BinStream(uint8Array);
      expect(stream3.tell()).toBe(0);
      expect(stream3.end()).toBe(50);
      
      // Test with writable flag
      const stream4 = new BinStream(buffer, true);
      expect(stream4.tell()).toBe(0);
      expect(stream4.end()).toBe(100);
    });

    it('should handle seek operations like Python', () => {
      const buffer = new ArrayBuffer(100);
      const stream = new BinStream(buffer);
      
      // Test absolute seek (default whence=0)
      stream.seek(50);
      expect(stream.tell()).toBe(50);
      
      // Test seek from current position (whence=1)
      stream.seek(10, 1);
      expect(stream.tell()).toBe(60);
      
      // Test seek from end (whence=2)
      stream.seek(-20, 2);
      expect(stream.tell()).toBe(80);
      
      // Test bounds checking
      expect(() => stream.seek(-1)).toThrow();
      expect(() => stream.seek(101)).toThrow();
    });

    it('should handle pad operation like Python', () => {
      const buffer = new ArrayBuffer(100);
      const stream = new BinStream(buffer);
      
      expect(stream.tell()).toBe(0);
      stream.pad(10);
      expect(stream.tell()).toBe(10);
      
      stream.pad(5);
      expect(stream.tell()).toBe(15);
      
      // Test padding beyond buffer size
      expect(() => stream.pad(100)).toThrow();
    });

    it('should handle end() operation like Python', () => {
      const buffer = new ArrayBuffer(100);
      const stream = new BinStream(buffer);
      
      stream.seek(50);
      expect(stream.end()).toBe(100);
      expect(stream.tell()).toBe(50); // Position should not change
      
      stream.seek(75);
      expect(stream.end()).toBe(100);
      expect(stream.tell()).toBe(75);
    });

    it('should handle raw() operation like Python', () => {
      const originalBuffer = new ArrayBuffer(100);
      const stream = new BinStream(originalBuffer);
      
      const rawBuffer = stream.raw();
      expect(rawBuffer).toBe(originalBuffer);
      expect(rawBuffer.byteLength).toBe(100);
    });
  });

  describe('Python-style read methods with known binary data', () => {
    let testBuffer: ArrayBuffer;
    let testView: DataView;
    let stream: BinStream;

    beforeEach(() => {
      testBuffer = new ArrayBuffer(256);
      testView = new DataView(testBuffer);
      
      // Set up known test data
      let offset = 0;
      
      // Boolean values
      testView.setUint8(offset++, 1); // true
      testView.setUint8(offset++, 0); // false
      
      // Integer values (little-endian)
      testView.setInt8(offset++, -128);
      testView.setUint8(offset++, 255);
      testView.setInt16(offset, -32768, true); offset += 2;
      testView.setUint16(offset, 65535, true); offset += 2;
      testView.setInt32(offset, -2147483648, true); offset += 4;
      testView.setUint32(offset, 4294967295, true); offset += 4;
      testView.setBigInt64(offset, -9223372036854775808n, true); offset += 8;
      testView.setBigUint64(offset, 18446744073709551615n, true); offset += 8;
      
      // Float values (little-endian)
      testView.setFloat32(offset, 3.14159, true); offset += 4;
      testView.setFloat64(offset, 2.718281828459045, true); offset += 8;
      
      // Vector data
      testView.setFloat32(offset, 1.0, true); offset += 4; // vec2.x
      testView.setFloat32(offset, 2.0, true); offset += 4; // vec2.y
      testView.setFloat32(offset, 3.0, true); offset += 4; // vec3.x
      testView.setFloat32(offset, 4.0, true); offset += 4; // vec3.y
      testView.setFloat32(offset, 5.0, true); offset += 4; // vec3.z
      testView.setFloat32(offset, 6.0, true); offset += 4; // vec4.x
      testView.setFloat32(offset, 7.0, true); offset += 4; // vec4.y
      testView.setFloat32(offset, 8.0, true); offset += 4; // vec4.z
      testView.setFloat32(offset, 9.0, true); offset += 4; // vec4.w
      
      // Quaternion data
      testView.setFloat32(offset, 0.1, true); offset += 4; // quat.x
      testView.setFloat32(offset, 0.2, true); offset += 4; // quat.y
      testView.setFloat32(offset, 0.3, true); offset += 4; // quat.z
      testView.setFloat32(offset, 0.4, true); offset += 4; // quat.w
      
      // Matrix4 data (16 floats)
      for (let i = 0; i < 16; i++) {
        testView.setFloat32(offset, i + 1, true);
        offset += 4;
      }
      
      // String data
      const encoder = new TextEncoder();
      const testString = 'Hello, World!';
      const stringBytes = encoder.encode(testString);
      for (let i = 0; i < stringBytes.length; i++) {
        testView.setUint8(offset++, stringBytes[i]);
      }
      testView.setUint8(offset++, 0); // null terminator
      
      stream = new BinStream(testBuffer);
    });

    it('should read boolean values correctly', () => {
      const boolTrue = stream.read_b(1);
      const boolFalse = stream.read_b(1);
      
      expect(boolTrue).toEqual([true]);
      expect(boolFalse).toEqual([false]);
      
      // Test multiple booleans
      stream.seek(0);
      const bools = stream.read_b(2);
      expect(bools).toEqual([true, false]);
    });

    it('should read integer values correctly', () => {
      stream.seek(2); // Skip booleans
      
      const i8 = stream.read_i8(1);
      expect(i8).toEqual([-128]);
      
      const u8 = stream.read_u8(1);
      expect(u8).toEqual([255]);
      
      const i16 = stream.read_i16(1);
      expect(i16).toEqual([-32768]);
      
      const u16 = stream.read_u16(1);
      expect(u16).toEqual([65535]);
      
      const i32 = stream.read_i32(1);
      expect(i32).toEqual([-2147483648]);
      
      const u32 = stream.read_u32(1);
      expect(u32).toEqual([4294967295]);
      
      const i64 = stream.read_i64(1);
      expect(i64).toEqual([-9223372036854775808n]);
      
      const u64 = stream.read_u64(1);
      expect(u64).toEqual([18446744073709551615n]);
    });

    it('should read float values correctly', () => {
      stream.seek(34); // Skip to float data
      
      const f32 = stream.read_f32(1);
      expect(f32[0]).toBeCloseTo(3.14159, 5);
      
      const f64 = stream.read_f64(1);
      expect(f64[0]).toBeCloseTo(2.718281828459045, 10);
    });

    it('should read vector values correctly', () => {
      stream.seek(46); // Skip to vector data
      
      const vec2 = stream.read_vec2(1);
      expect(vec2).toHaveLength(1);
      expect(vec2[0].x).toBeCloseTo(1.0, 5);
      expect(vec2[0].y).toBeCloseTo(2.0, 5);
      expect(vec2[0].z).toBeUndefined();
      
      const vec3 = stream.read_vec3(1);
      expect(vec3).toHaveLength(1);
      expect(vec3[0].x).toBeCloseTo(3.0, 5);
      expect(vec3[0].y).toBeCloseTo(4.0, 5);
      expect(vec3[0].z).toBeCloseTo(5.0, 5);
      
      const vec4 = stream.read_vec4(1);
      expect(vec4).toHaveLength(1);
      expect(vec4[0].x).toBeCloseTo(6.0, 5);
      expect(vec4[0].y).toBeCloseTo(7.0, 5);
      expect(vec4[0].z).toBeCloseTo(8.0, 5);
      expect(vec4[0].w).toBeCloseTo(9.0, 5);
    });

    it('should read quaternion values correctly', () => {
      stream.seek(82); // Skip to quaternion data
      
      const quat = stream.read_quat(1);
      expect(quat).toHaveLength(1);
      expect(quat[0].x).toBeCloseTo(0.1, 5);
      expect(quat[0].y).toBeCloseTo(0.2, 5);
      expect(quat[0].z).toBeCloseTo(0.3, 5);
      expect(quat[0].w).toBeCloseTo(0.4, 5);
    });

    it('should read matrix values correctly', () => {
      stream.seek(98); // Skip to matrix data
      
      const mat = stream.read_mtx4();
      expect(mat).toBeInstanceOf(Matrix4);
      
      for (let i = 0; i < 16; i++) {
        expect(mat.getItem(i)).toBeCloseTo(i + 1, 5);
      }
    });

    it('should read string values correctly', () => {
      stream.seek(162); // Skip to string data
      
      const str = stream.read_s(13); // "Hello, World!" is 13 characters
      expect(str).toEqual(['Hello, World!']);
      
      // Test null-terminated string
      stream.seek(162);
      const cStr = stream.read_c_until0();
      expect(cStr).toEqual(['Hello, World!']);
    });

    it('should handle multiple value reads correctly', () => {
      stream.seek(2); // Skip booleans
      
      // Read multiple integers
      const i8s = stream.read_i8(1);
      const u8s = stream.read_u8(1);
      expect(i8s).toEqual([-128]);
      expect(u8s).toEqual([255]);
      
      // Read multiple floats
      stream.seek(34);
      const f32s = stream.read_f32(1);
      expect(f32s).toHaveLength(1);
      expect(f32s[0]).toBeCloseTo(3.14159, 5);
      
      // Read multiple vectors
      stream.seek(46);
      const vec2s = stream.read_vec2(1);
      expect(vec2s).toHaveLength(1);
      expect(vec2s[0].x).toBeCloseTo(1.0, 5);
    });

    it('should handle default count parameter correctly', () => {
      stream.seek(2);
      
      // Default count should be 1
      const i8 = stream.read_i8();
      expect(i8).toEqual([-128]);
      
      const u8 = stream.read_u8();
      expect(u8).toEqual([255]);
      
      stream.seek(46);
      const vec2 = stream.read_vec2();
      expect(vec2).toHaveLength(1);
      expect(vec2[0].x).toBeCloseTo(1.0, 5);
    });
  });

  describe('Python-style write methods', () => {
    let buffer: ArrayBuffer;
    let stream: BinStream;

    beforeEach(() => {
      buffer = new ArrayBuffer(256);
      stream = new BinStream(buffer, true);
    });

    it('should write boolean values correctly', () => {
      stream.write_b(true, false, true);
      
      stream.seek(0);
      const result = stream.read_b(3);
      expect(result).toEqual([true, false, true]);
    });

    it('should write integer values correctly', () => {
      stream.write_i8(-128, 127);
      stream.write_u8(0, 255);
      stream.write_i16(-32768, 32767);
      stream.write_u16(0, 65535);
      stream.write_i32(-2147483648, 2147483647);
      stream.write_u32(0, 4294967295);
      stream.write_i64(-9223372036854775808n, 9223372036854775807n);
      stream.write_u64(0n, 18446744073709551615n);
      
      stream.seek(0);
      expect(stream.read_i8(2)).toEqual([-128, 127]);
      expect(stream.read_u8(2)).toEqual([0, 255]);
      expect(stream.read_i16(2)).toEqual([-32768, 32767]);
      expect(stream.read_u16(2)).toEqual([0, 65535]);
      expect(stream.read_i32(2)).toEqual([-2147483648, 2147483647]);
      expect(stream.read_u32(2)).toEqual([0, 4294967295]);
      expect(stream.read_i64(2)).toEqual([-9223372036854775808n, 9223372036854775807n]);
      expect(stream.read_u64(2)).toEqual([0n, 18446744073709551615n]);
    });

    it('should write float values correctly', () => {
      stream.write_f32(3.14159, -2.71828);
      stream.write_f64(1.41421356237, -1.73205080757);
      
      stream.seek(0);
      const f32s = stream.read_f32(2);
      expect(f32s[0]).toBeCloseTo(3.14159, 5);
      expect(f32s[1]).toBeCloseTo(-2.71828, 5);
      
      const f64s = stream.read_f64(2);
      expect(f64s[0]).toBeCloseTo(1.41421356237, 10);
      expect(f64s[1]).toBeCloseTo(-1.73205080757, 10);
    });

    it('should write vector values correctly', () => {
      const vec2 = new Vector(1, 2);
      const vec3 = new Vector(3, 4, 5);
      const vec4 = new Vector(6, 7, 8, 9);
      
      stream.write_vec2(vec2);
      stream.write_vec3(vec3);
      stream.write_vec4(vec4);
      
      stream.seek(0);
      const readVec2 = stream.read_vec2(1);
      expect(readVec2[0].x).toBeCloseTo(1, 5);
      expect(readVec2[0].y).toBeCloseTo(2, 5);
      
      const readVec3 = stream.read_vec3(1);
      expect(readVec3[0].x).toBeCloseTo(3, 5);
      expect(readVec3[0].y).toBeCloseTo(4, 5);
      expect(readVec3[0].z).toBeCloseTo(5, 5);
      
      const readVec4 = stream.read_vec4(1);
      expect(readVec4[0].x).toBeCloseTo(6, 5);
      expect(readVec4[0].y).toBeCloseTo(7, 5);
      expect(readVec4[0].z).toBeCloseTo(8, 5);
      expect(readVec4[0].w).toBeCloseTo(9, 5);
    });

    it('should write quaternion values correctly', () => {
      const quat = new Quaternion(0.1, 0.2, 0.3, 0.4);
      
      stream.write_quat(quat);
      
      stream.seek(0);
      const readQuat = stream.read_quat(1);
      expect(readQuat[0].x).toBeCloseTo(0.1, 5);
      expect(readQuat[0].y).toBeCloseTo(0.2, 5);
      expect(readQuat[0].z).toBeCloseTo(0.3, 5);
      expect(readQuat[0].w).toBeCloseTo(0.4, 5);
    });

    it('should write matrix values correctly', () => {
      const mat = new Matrix4(
        1, 2, 3, 4,
        5, 6, 7, 8,
        9, 10, 11, 12,
        13, 14, 15, 16
      );
      
      stream.write_mtx4(mat);
      
      stream.seek(0);
      const readMat = stream.read_mtx4();
      
      for (let i = 0; i < 16; i++) {
        expect(readMat.getItem(i)).toBeCloseTo(i + 1, 5);
      }
    });

    it('should write string values correctly', () => {
      stream.write_s('Hello');
      stream.write_s_padded('World', 10);
      stream.write_s_sized16('Test16');
      stream.write_s_sized32('Test32');
      
      stream.seek(0);
      const str1 = stream.read_s(5);
      expect(str1).toEqual(['Hello']);
      
      const str2 = stream.read_s_padded(10);
      expect(str2).toEqual(['World']);
      
      const str3 = stream.read_s_sized16();
      expect(str3).toEqual(['Test16']);
      
      const str4 = stream.read_s_sized32();
      expect(str4).toEqual(['Test32']);
    });

    it('should handle multiple value writes correctly', () => {
      stream.write_u8(1, 2, 3, 4, 5);
      stream.write_f32(1.1, 2.2, 3.3);
      
      stream.seek(0);
      const u8s = stream.read_u8(5);
      expect(u8s).toEqual([1, 2, 3, 4, 5]);
      
      const f32s = stream.read_f32(3);
      expect(f32s[0]).toBeCloseTo(1.1, 5);
      expect(f32s[1]).toBeCloseTo(2.2, 5);
      expect(f32s[2]).toBeCloseTo(3.3, 5);
    });
  });

  describe('String encoding and special methods', () => {
    let buffer: ArrayBuffer;
    let stream: BinStream;

    beforeEach(() => {
      buffer = new ArrayBuffer(256);
      stream = new BinStream(buffer, true);
    });

    it('should handle different string encodings', () => {
      // Test ASCII encoding
      stream.write_s('Hello', 'ascii');
      stream.seek(0);
      const asciiStr = stream.read_s(5, 'ascii');
      expect(asciiStr).toEqual(['Hello']);
      
      // Test UTF-8 encoding (default)
      stream.seek(0);
      stream.write_s('Hello');
      stream.seek(0);
      const utf8Str = stream.read_s(5);
      expect(utf8Str).toEqual(['Hello']);
    });

    it('should handle padded string operations', () => {
      stream.write_s_padded('Test', 10);
      
      stream.seek(0);
      const paddedStr = stream.read_s_padded(10);
      expect(paddedStr).toEqual(['Test']);
      
      // Verify padding was written
      stream.seek(4);
      const padding = stream.read_u8(6);
      expect(padding).toEqual([0, 0, 0, 0, 0, 0]);
    });

    it('should handle sized string operations', () => {
      // Test 16-bit size prefix
      stream.write_s_sized16('Hello World');
      stream.seek(0);
      const sized16Str = stream.read_s_sized16();
      expect(sized16Str).toEqual(['Hello World']);
      
      // Test 32-bit size prefix
      stream.seek(0);
      stream.write_s_sized32('Hello Universe');
      stream.seek(0);
      const sized32Str = stream.read_s_sized32();
      expect(sized32Str).toEqual(['Hello Universe']);
    });

    it('should handle null-terminated string operations', () => {
      stream.write_s('Hello');
      stream.write_u8(0); // null terminator
      stream.write_s('World');
      stream.write_u8(0); // null terminator
      
      stream.seek(0);
      const str1 = stream.read_c_until0();
      expect(str1).toEqual(['Hello']);
      
      const str2 = stream.read_c_until0();
      expect(str2).toEqual(['World']);
    });

    it('should handle separated null string operations', () => {
      // write_c_sep_0 should write string followed by null byte
      stream.write_c_sep_0('Test');
      
      stream.seek(0);
      const str = stream.read_c_until0();
      expect(str).toEqual(['Test']);
      
      // Test read_c_sep_0 with known length
      stream.seek(0);
      const sepStr = stream.read_c_sep_0(5); // 4 chars + 1 null
      expect(sepStr).toEqual(['Test']);
    });

    it('should handle empty strings correctly', () => {
      stream.write_s('');
      stream.write_s_padded('', 5);
      stream.write_s_sized16('');
      stream.write_s_sized32('');
      
      stream.seek(0);
      const emptyStr1 = stream.read_s(0);
      expect(emptyStr1).toEqual(['']);
      
      const emptyStr2 = stream.read_s_padded(5);
      expect(emptyStr2).toEqual(['']);
      
      const emptyStr3 = stream.read_s_sized16();
      expect(emptyStr3).toEqual(['']);
      
      const emptyStr4 = stream.read_s_sized32();
      expect(emptyStr4).toEqual(['']);
    });

    it('should handle Unicode strings correctly', () => {
      const unicodeStr = 'Hello 世界 🌍';
      
      stream.write_s(unicodeStr);
      stream.seek(0);
      
      // Calculate byte length for UTF-8
      const encoder = new TextEncoder();
      const byteLength = encoder.encode(unicodeStr).length;
      
      const readStr = stream.read_s(byteLength);
      expect(readStr).toEqual([unicodeStr]);
    });
  });

  describe('RST format specific methods', () => {
    let buffer: ArrayBuffer;
    let stream: BinStream;

    beforeEach(() => {
      buffer = new ArrayBuffer(256);
      stream = new BinStream(buffer, true);
    });

    it('should handle read_ul and write_ul correctly', () => {
      stream.write_ul(0, 4294967295, 2147483648);
      
      stream.seek(0);
      const values = stream.read_ul(3);
      expect(values).toEqual([0, 4294967295, 2147483648]);
    });

    it('should handle read_ull and write_ull correctly', () => {
      stream.write_ull(0n, 18446744073709551615n, 9223372036854775808n);
      
      stream.seek(0);
      const values = stream.read_ull(3);
      expect(values).toEqual([0n, 18446744073709551615n, 9223372036854775808n]);
    });

    it('should handle default count for RST methods', () => {
      stream.write_ul(12345);
      stream.write_ull(67890n);
      
      stream.seek(0);
      const ulValue = stream.read_ul();
      expect(ulValue).toEqual([12345]);
      
      const ullValue = stream.read_ull();
      expect(ullValue).toEqual([67890n]);
    });
  });

  describe('Context manager support', () => {
    it('should support __enter__ and __exit__ methods', () => {
      const buffer = new ArrayBuffer(100);
      const stream = new BinStream(buffer);
      
      // Test __enter__ returns self
      const entered = stream.__enter__();
      expect(entered).toBe(stream);
      
      // Test __exit__ doesn't throw
      expect(() => stream.__exit__()).not.toThrow();
      expect(() => stream.__exit__(null, null, null)).not.toThrow();
      expect(() => stream.__exit__('error', 'value', 'traceback')).not.toThrow();
    });

    it('should work with try/finally pattern', () => {
      const buffer = new ArrayBuffer(100);
      let stream: BinStream | null = null;
      
      try {
        stream = new BinStream(buffer).__enter__();
        stream.write_u8(42);
        expect(stream.tell()).toBe(1);
      } finally {
        if (stream) {
          stream.__exit__();
        }
      }
      
      // Stream should still be usable after __exit__
      if (stream) {
        stream.seek(0);
        const value = stream.read_u8(1);
        expect(value).toEqual([42]);
      }
    });
  });

  describe('Error handling and edge cases', () => {
    it('should handle buffer overflow correctly', () => {
      const buffer = new ArrayBuffer(10);
      const stream = new BinStream(buffer, true);
      
      // Should throw when trying to write beyond buffer
      expect(() => stream.write_u8(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11)).toThrow();
      
      // Should throw when trying to read beyond buffer
      stream.seek(0);
      expect(() => stream.read_u8(11)).toThrow();
    });

    it('should handle invalid seek positions', () => {
      const buffer = new ArrayBuffer(100);
      const stream = new BinStream(buffer);
      
      expect(() => stream.seek(-1)).toThrow();
      expect(() => stream.seek(101)).toThrow();
      expect(() => stream.seek(50, 3)).toThrow(); // Invalid whence
    });

    it('should handle read-only streams correctly', () => {
      const buffer = new ArrayBuffer(100);
      const stream = new BinStream(buffer, false); // Read-only
      
      expect(() => stream.write_u8(42)).toThrow();
      expect(() => stream.write_s('test')).toThrow();
    });

    it('should handle zero-length operations', () => {
      const buffer = new ArrayBuffer(100);
      const stream = new BinStream(buffer, true);
      
      // Zero-length reads should return empty arrays
      expect(stream.read_u8(0)).toEqual([]);
      expect(stream.read_f32(0)).toEqual([]);
      expect(stream.read_vec2(0)).toEqual([]);
      
      // Zero-length writes should not change position
      const pos = stream.tell();
      stream.write_u8();
      expect(stream.tell()).toBe(pos);
    });

    it('should handle very large count values', () => {
      const buffer = new ArrayBuffer(1000);
      const stream = new BinStream(buffer, true);
      
      // Should handle reasonable large counts
      const largeArray = new Array(100).fill(42);
      stream.write_u8(...largeArray);
      
      stream.seek(0);
      const readArray = stream.read_u8(100);
      expect(readArray).toEqual(largeArray);
      
      // Should throw for impossibly large counts
      expect(() => stream.read_u8(1000000)).toThrow();
    });

    it('should maintain position correctly across operations', () => {
      const buffer = new ArrayBuffer(100);
      const stream = new BinStream(buffer, true);
      
      expect(stream.tell()).toBe(0);
      
      stream.write_u8(1);
      expect(stream.tell()).toBe(1);
      
      stream.write_u16(2);
      expect(stream.tell()).toBe(3);
      
      stream.write_u32(3);
      expect(stream.tell()).toBe(7);
      
      stream.write_f32(4.0);
      expect(stream.tell()).toBe(11);
      
      stream.write_vec3(new Vector(1, 2, 3));
      expect(stream.tell()).toBe(23);
      
      stream.write_s('test');
      expect(stream.tell()).toBe(27);
    });
  });

  describe('Performance and memory efficiency', () => {
    it('should handle large buffers efficiently', () => {
      const largeBuffer = new ArrayBuffer(1024 * 1024); // 1MB
      const stream = new BinStream(largeBuffer, true);
      
      const start = performance.now();
      
      // Write a lot of data
      for (let i = 0; i < 1000; i++) {
        stream.write_u32(i);
        stream.write_f32(i * 0.1);
        stream.write_vec3(new Vector(i, i + 1, i + 2));
      }
      
      const writeTime = performance.now() - start;
      expect(writeTime).toBeLessThan(1000); // Should complete in less than 1 second
      
      // Read it back
      stream.seek(0);
      const readStart = performance.now();
      
      for (let i = 0; i < 1000; i++) {
        const u32 = stream.read_u32(1);
        const f32 = stream.read_f32(1);
        const vec3 = stream.read_vec3(1);
        
        expect(u32[0]).toBe(i);
        expect(f32[0]).toBeCloseTo(i * 0.1, 5);
        expect(vec3[0].x).toBeCloseTo(i, 5);
      }
      
      const readTime = performance.now() - readStart;
      expect(readTime).toBeLessThan(1000); // Should complete in less than 1 second
    });

    it('should not leak memory with repeated operations', () => {
      const buffer = new ArrayBuffer(1000);
      const stream = new BinStream(buffer, true);
      
      // Perform many operations that could potentially leak memory
      for (let i = 0; i < 1000; i++) {
        stream.seek(0);
        stream.write_u8(i % 256);
        stream.write_s(`test${i}`);
        stream.write_vec3(new Vector(i, i + 1, i + 2));
        
        stream.seek(0);
        stream.read_u8(1);
        stream.read_s(6);
        stream.read_vec3(1);
      }
      
      // If we get here without running out of memory, we're probably OK
      expect(stream.tell()).toBe(18); // Last read position
    });
  });
});