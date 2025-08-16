import { describe, it, expect, beforeEach } from 'vitest';
import { PRFEncoder, writeJson, toJson, objectToJson } from '../src/index';
import { Vector, Quaternion, Matrix4 } from '../src/structs';
import * as fs from 'fs';
import * as path from 'path';

describe('JSON Serialization Compatibility', () => {
  const testOutputDir = path.join(__dirname, 'output');

  beforeEach(() => {
    // Ensure test output directory exists
    if (!fs.existsSync(testOutputDir)) {
      fs.mkdirSync(testOutputDir, { recursive: true });
    }
  });

  describe('PRFEncoder', () => {
    it('should encode null and undefined correctly', () => {
      expect(PRFEncoder.encode(null)).toBe(null);
      expect(PRFEncoder.encode(undefined)).toBe(undefined);
    });

    it('should encode primitive types correctly', () => {
      expect(PRFEncoder.encode(42)).toBe(42);
      expect(PRFEncoder.encode('hello')).toBe('hello');
      expect(PRFEncoder.encode(true)).toBe(true);
      expect(PRFEncoder.encode(false)).toBe(false);
    });

    it('should encode ArrayBuffer as hex string with spaces and uppercase', () => {
      const buffer = new ArrayBuffer(4);
      const view = new Uint8Array(buffer);
      view[0] = 0x01;
      view[1] = 0x23;
      view[2] = 0xAB;
      view[3] = 0xCD;

      const encoded = PRFEncoder.encode(buffer);
      expect(encoded).toBe('01 23 AB CD');
    });

    it('should encode Uint8Array as hex string with spaces and uppercase', () => {
      const array = new Uint8Array([0x01, 0x23, 0xAB, 0xCD]);
      const encoded = PRFEncoder.encode(array);
      expect(encoded).toBe('01 23 AB CD');
    });

    it('should encode other typed arrays as hex strings', () => {
      const int16Array = new Int16Array([0x0123, 0xABCD]);
      const encoded = PRFEncoder.encode(int16Array);
      // Little-endian encoding: 0x0123 -> 23 01, 0xABCD -> CD AB
      expect(encoded).toBe('23 01 CD AB');
    });

    it('should encode Float32Array as hex strings', () => {
      const floatArray = new Float32Array([1.0]);
      const encoded = PRFEncoder.encode(floatArray);
      // IEEE 754 single precision: 1.0 -> 0x3F800000 -> 00 00 80 3F (little-endian)
      expect(encoded).toBe('00 00 80 3F');
    });

    it('should encode arrays recursively', () => {
      const array = [1, 'test', new Uint8Array([0xFF, 0x00])];
      const encoded = PRFEncoder.encode(array);
      expect(encoded).toEqual([1, 'test', 'FF 00']);
    });

    it('should encode plain objects recursively', () => {
      const obj = {
        number: 42,
        string: 'test',
        binary: new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF]),
        nested: {
          value: 123
        }
      };

      const encoded = PRFEncoder.encode(obj);
      expect(encoded).toEqual({
        number: 42,
        string: 'test',
        binary: 'DE AD BE EF',
        nested: {
          value: 123
        }
      });
    });

    it('should handle objects with toJSON method', () => {
      const obj = {
        value: 42,
        binary: new Uint8Array([0x01, 0x02]),
        toJSON() {
          return {
            value: this.value,
            binaryData: this.binary
          };
        }
      };

      const encoded = PRFEncoder.encode(obj);
      expect(encoded).toEqual({
        value: 42,
        binaryData: '01 02'
      });
    });

    it('should handle empty binary data', () => {
      const emptyBuffer = new ArrayBuffer(0);
      const encoded = PRFEncoder.encode(emptyBuffer);
      expect(encoded).toBe('');

      const emptyArray = new Uint8Array(0);
      const encodedArray = PRFEncoder.encode(emptyArray);
      expect(encodedArray).toBe('');
    });

    it('should handle single byte correctly', () => {
      const singleByte = new Uint8Array([0x0A]);
      const encoded = PRFEncoder.encode(singleByte);
      expect(encoded).toBe('0A');
    });

    it('should pad single digit hex values with zero', () => {
      const array = new Uint8Array([0x01, 0x0A, 0xFF]);
      const encoded = PRFEncoder.encode(array);
      expect(encoded).toBe('01 0A FF');
    });
  });

  describe('Vector JSON Serialization', () => {
    it('should serialize Vector correctly', () => {
      const vector = new Vector(1.5, 2.5, 3.5);
      const encoded = PRFEncoder.encode(vector);
      
      // Vector toJSON method returns an array of values
      expect(encoded).toEqual([1.5, 2.5, 3.5]);
    });

    it('should handle Vector with undefined values', () => {
      const vector = new Vector(1.0, 2.0);
      const encoded = PRFEncoder.encode(vector);
      
      // Vector with undefined z should only include x and y
      expect(encoded).toEqual([1.0, 2.0]);
    });
  });

  describe('Quaternion JSON Serialization', () => {
    it('should serialize Quaternion correctly', () => {
      const quat = new Quaternion(0.0, 0.0, 0.0, 1.0);
      const encoded = PRFEncoder.encode(quat);
      
      // Quaternion toJSON method returns an array of values [x, y, z, w]
      expect(encoded).toEqual([0.0, 0.0, 0.0, 1.0]);
    });
  });

  describe('Matrix4 JSON Serialization', () => {
    it('should serialize Matrix4 correctly', () => {
      const matrix = new Matrix4(); // Constructor creates identity matrix by default
      const encoded = PRFEncoder.encode(matrix);
      
      // Matrix4 toJSON method returns an array of 16 values
      expect(Array.isArray(encoded)).toBe(true);
      expect(encoded).toHaveLength(16);
      // Identity matrix should have 1s on diagonal and 0s elsewhere
      expect(encoded).toEqual([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
      ]);
    });
  });

  describe('objectToJson function', () => {
    it('should convert objects to JSON string with proper formatting', () => {
      const obj = {
        name: 'test',
        data: new Uint8Array([0x01, 0x02, 0x03])
      };

      const jsonString = objectToJson(obj);
      const parsed = JSON.parse(jsonString);
      
      expect(parsed).toEqual({
        name: 'test',
        data: '01 02 03'
      });
      
      // Check formatting (should have 4-space indentation)
      expect(jsonString).toContain('    "name": "test"');
    });
  });

  describe('Binary Data Consistency', () => {
    it('should consistently encode the same binary data', () => {
      const testData = new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0A, 0x0B, 0x0C, 0x0D, 0x0E, 0x0F]);
      
      const encoded1 = PRFEncoder.encode(testData);
      const encoded2 = PRFEncoder.encode(testData);
      
      expect(encoded1).toBe(encoded2);
      expect(encoded1).toBe('00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F');
    });

    it('should handle large binary data efficiently', () => {
      const largeData = new Uint8Array(1000);
      for (let i = 0; i < largeData.length; i++) {
        largeData[i] = i % 256;
      }

      const start = Date.now();
      const encoded = PRFEncoder.encode(largeData);
      const end = Date.now();

      expect(typeof encoded).toBe('string');
      expect(encoded.split(' ')).toHaveLength(1000);
      expect(end - start).toBeLessThan(100); // Should complete in under 100ms
    });
  });

  describe('Python Compatibility Format', () => {
    it('should match Python bytes.hex() format with spaces and uppercase', () => {
      // Test cases that match Python behavior:
      // bytes([0x01, 0x23, 0xab, 0xcd]).hex(' ').upper() -> '01 23 AB CD'
      
      const testCases = [
        { input: [0x01, 0x23, 0xab, 0xcd], expected: '01 23 AB CD' },
        { input: [0x00, 0xff], expected: '00 FF' },
        { input: [0x10, 0x20, 0x30], expected: '10 20 30' },
        { input: [], expected: '' },
        { input: [0x0a], expected: '0A' }
      ];

      testCases.forEach(({ input, expected }) => {
        const uint8Array = new Uint8Array(input);
        const encoded = PRFEncoder.encode(uint8Array);
        expect(encoded).toBe(expected);
      });
    });

    it('should handle mixed case input consistently', () => {
      const data = new Uint8Array([0xaa, 0xbb, 0xcc, 0xdd]);
      const encoded = PRFEncoder.encode(data);
      expect(encoded).toBe('AA BB CC DD');
    });
  });

  describe('JSON Output Format', () => {
    it('should use 4-space indentation like Python json.dumps(indent=4)', () => {
      const obj = {
        level1: {
          level2: {
            value: 'test'
          }
        }
      };

      const jsonString = objectToJson(obj);
      
      // Check that nested objects use proper indentation (4-space)
      const lines = jsonString.split('\n');
      expect(lines.some(line => line.startsWith('    "level1"'))).toBe(true);
      expect(lines.some(line => line.startsWith('        "level2"'))).toBe(true);
      expect(lines.some(line => line.startsWith('            "value"'))).toBe(true);
    });

    it('should produce valid JSON that can be parsed', () => {
      const complexObj = {
        string: 'test',
        number: 42,
        boolean: true,
        null_value: null,
        array: [1, 2, 3],
        binary: new Uint8Array([0x01, 0x02, 0x03]),
        nested: {
          inner: 'value'
        }
      };

      const jsonString = objectToJson(complexObj);
      const parsed = JSON.parse(jsonString);
      
      expect(parsed.string).toBe('test');
      expect(parsed.number).toBe(42);
      expect(parsed.boolean).toBe(true);
      expect(parsed.null_value).toBe(null);
      expect(parsed.array).toEqual([1, 2, 3]);
      expect(parsed.binary).toBe('01 02 03');
      expect(parsed.nested.inner).toBe('value');
    });
  });
});