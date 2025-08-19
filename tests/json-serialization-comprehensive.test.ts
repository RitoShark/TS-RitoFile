import { describe, it, expect } from 'vitest';
import { 
  SKN, SKL, BIN, WAD, TEX, ANM, SO, MAPGEO, BNK, WPK, RST,
  to_json, write_json, PRFEncoder, __version__
} from '../src/index';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';
import { SKNVertexType, SKNVertex, SKNSubmesh } from '../src/formats/skn';
import { TEXFormat } from '../src/formats/tex';
import { BINType } from '../src/formats/bin';

describe('JSON Serialization - Python PRFEncoder Compatibility Tests', () => {
  describe('PRFEncoder class behavior', () => {
    it('should handle basic data types like Python PRFEncoder', () => {
      // Test null/undefined
      expect(PRFEncoder.default(null)).toBe('null');
      expect(PRFEncoder.default(undefined)).toBe('null');
      
      // Test booleans
      expect(PRFEncoder.default(true)).toBe('true');
      expect(PRFEncoder.default(false)).toBe('false');
      
      // Test numbers
      expect(PRFEncoder.default(42)).toBe('42');
      expect(PRFEncoder.default(3.14159)).toBe('3.14159');
      expect(PRFEncoder.default(-123)).toBe('-123');
      expect(PRFEncoder.default(0)).toBe('0');
      
      // Test strings
      expect(PRFEncoder.default('hello')).toBe('"hello"');
      expect(PRFEncoder.default('')).toBe('""');
      expect(PRFEncoder.default('test "quotes"')).toBe('"test \\"quotes\\""');
    });

    it('should handle arrays like Python PRFEncoder', () => {
      expect(PRFEncoder.default([])).toBe('[]');
      expect(PRFEncoder.default([1, 2, 3])).toBe('[1, 2, 3]');
      expect(PRFEncoder.default(['a', 'b', 'c'])).toBe('["a", "b", "c"]');
      expect(PRFEncoder.default([true, false, null])).toBe('[true, false, null]');
      
      // Test nested arrays
      expect(PRFEncoder.default([[1, 2], [3, 4]])).toBe('[[1, 2], [3, 4]]');
    });

    it('should handle objects like Python PRFEncoder', () => {
      expect(PRFEncoder.default({})).toBe('{}');
      expect(PRFEncoder.default({ a: 1, b: 2 })).toBe('{"a": 1, "b": 2}');
      expect(PRFEncoder.default({ name: 'test', value: true })).toBe('{"name": "test", "value": true}');
      
      // Test nested objects
      const nested = { outer: { inner: { value: 42 } } };
      expect(PRFEncoder.default(nested)).toBe('{"outer": {"inner": {"value": 42}}}');
    });

    it('should handle binary data as hex strings with spaces like Python', () => {
      // Test ArrayBuffer
      const buffer = new ArrayBuffer(4);
      const view = new Uint8Array(buffer);
      view[0] = 0xDE;
      view[1] = 0xAD;
      view[2] = 0xBE;
      view[3] = 0xEF;
      
      expect(PRFEncoder.default(buffer)).toBe('"DE AD BE EF"');
      
      // Test Uint8Array
      const uint8Array = new Uint8Array([0x12, 0x34, 0x56, 0x78]);
      expect(PRFEncoder.default(uint8Array)).toBe('"12 34 56 78"');
      
      // Test empty binary data
      const emptyBuffer = new ArrayBuffer(0);
      expect(PRFEncoder.default(emptyBuffer)).toBe('""');
      
      // Test single byte
      const singleByte = new Uint8Array([0xFF]);
      expect(PRFEncoder.default(singleByte)).toBe('"FF"');
    });

    it('should handle objects with toJSON method like Python __json__', () => {
      const objWithToJSON = {
        value: 42,
        toJSON: () => ({ serialized: true, value: 42 })
      };
      
      expect(PRFEncoder.default(objWithToJSON)).toBe('{"serialized": true, "value": 42}');
    });

    it('should handle BigInt values correctly', () => {
      expect(PRFEncoder.default(123n)).toBe('123');
      expect(PRFEncoder.default(-456n)).toBe('-456');
      expect(PRFEncoder.default(0n)).toBe('0');
      expect(PRFEncoder.default(9223372036854775807n)).toBe('9223372036854775807');
    });

    it('should handle special number values like Python', () => {
      expect(PRFEncoder.default(Infinity)).toBe('null'); // Python converts to None
      expect(PRFEncoder.default(-Infinity)).toBe('null');
      expect(PRFEncoder.default(NaN)).toBe('null');
    });

    it('should handle circular references gracefully', () => {
      const obj: any = { name: 'test' };
      obj.self = obj;
      
      // Should not throw, should handle gracefully
      expect(() => PRFEncoder.default(obj)).not.toThrow();
    });
  });

  describe('Mathematical structures JSON serialization', () => {
    it('should serialize Vector like Python __json__', () => {
      const vec2 = new Vector(1, 2);
      const vec3 = new Vector(1, 2, 3);
      const vec4 = new Vector(1, 2, 3, 4);
      
      expect(to_json(vec2)).toBe('[1, 2]');
      expect(to_json(vec3)).toBe('[1, 2, 3]');
      expect(to_json(vec4)).toBe('[1, 2, 3, 4]');
      
      // Test with decimal values
      const vecFloat = new Vector(1.5, 2.7, 3.14159);
      expect(to_json(vecFloat)).toBe('[1.5, 2.7, 3.14159]');
      
      // Test with negative values
      const vecNeg = new Vector(-1, -2, -3);
      expect(to_json(vecNeg)).toBe('[-1, -2, -3]');
    });

    it('should serialize Quaternion like Python __json__', () => {
      const quat = new Quaternion(0.1, 0.2, 0.3, 0.4);
      expect(to_json(quat)).toBe('[0.1, 0.2, 0.3, 0.4]');
      
      // Test identity quaternion
      const identity = new Quaternion(0, 0, 0, 1);
      expect(to_json(identity)).toBe('[0, 0, 0, 1]');
      
      // Test with high precision
      const precise = new Quaternion(0.123456789, 0.987654321, 0.555555555, 0.777777777);
      expect(to_json(precise)).toBe('[0.123456789, 0.987654321, 0.555555555, 0.777777777]');
    });

    it('should serialize Matrix4 like Python __json__', () => {
      const identity = new Matrix4();
      expect(to_json(identity)).toBe('[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]');
      
      const custom = new Matrix4(
        1, 2, 3, 4,
        5, 6, 7, 8,
        9, 10, 11, 12,
        13, 14, 15, 16
      );
      expect(to_json(custom)).toBe('[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]');
    });

    it('should serialize BoundingBox like Python __json__', () => {
      const min = new Vector(0, 0, 0);
      const max = new Vector(1, 1, 1);
      const bbox = new BoundingBox(min, max);
      
      const json = to_json(bbox);
      const parsed = JSON.parse(json);
      
      expect(parsed).toHaveProperty('min_vec', [0, 0, 0]);
      expect(parsed).toHaveProperty('max_vec', [1, 1, 1]);
      
      // Test with decimal values
      const min2 = new Vector(1.5, 2.7, 3.14159);
      const max2 = new Vector(4.2, 5.8, 6.28318);
      const bbox2 = new BoundingBox(min2, max2);
      
      const json2 = to_json(bbox2);
      const parsed2 = JSON.parse(json2);
      
      expect(parsed2.min_vec).toEqual([1.5, 2.7, 3.14159]);
      expect(parsed2.max_vec).toEqual([4.2, 5.8, 6.28318]);
    });

    it('should serialize BoundingSphere like Python __json__', () => {
      const point = new Vector(1, 2, 3);
      const sphere = new BoundingSphere(point, 5.0);
      
      const json = to_json(sphere);
      const parsed = JSON.parse(json);
      
      expect(parsed).toHaveProperty('point', [1, 2, 3]);
      expect(parsed).toHaveProperty('radius', 5.0);
    });
  });

  describe('File format JSON serialization', () => {
    it('should serialize SKN format like Python __json__', () => {
      const skn = new SKN();
      skn.signature = '112233';
      skn.version = 4.1;
      skn.vertex_type = SKNVertexType.BASIC;
      skn.vertex_size = 32;
      skn.bounding_box = new BoundingBox(new Vector(-1, -1, -1), new Vector(1, 1, 1));
      skn.bounding_sphere = new BoundingSphere(new Vector(0, 0, 0), 1.732);
      
      const vertex = new SKNVertex();
      vertex.position = new Vector(0, 0, 0);
      vertex.normal = new Vector(0, 1, 0);
      vertex.uv = new Vector(0.5, 0.5);
      vertex.influences = [0, 1, 2, 3];
      vertex.weights = [1.0, 0.0, 0.0, 0.0];
      
      skn.vertices = [vertex];
      skn.indices = [0, 1, 2];
      
      const submesh = new SKNSubmesh();
      submesh.name = 'TestSubmesh';
      submesh.bin_hash = 'afd071e5';
      submesh.vertex_start = 0;
      submesh.vertex_count = 1;
      submesh.index_start = 0;
      submesh.index_count = 3;
      skn.submeshes = [submesh];
      
      const json = to_json(skn);
      const parsed = JSON.parse(json);
      
      // Test snake_case property names
      expect(parsed).toHaveProperty('signature', '112233');
      expect(parsed).toHaveProperty('version', 4.1);
      expect(parsed).toHaveProperty('vertex_type', 'BASIC');
      expect(parsed).toHaveProperty('vertex_size', 32);
      expect(parsed).toHaveProperty('bounding_box');
      expect(parsed).toHaveProperty('bounding_sphere');
      expect(parsed).toHaveProperty('vertices');
      expect(parsed).toHaveProperty('indices');
      expect(parsed).toHaveProperty('submeshes');
      
      // Test enum serialization
      expect(parsed.vertex_type).toBe('BASIC');
      
      // Test array serialization
      expect(parsed.indices).toEqual([0, 1, 2]);
      expect(parsed.vertices).toHaveLength(1);
      expect(parsed.submeshes).toHaveLength(1);
      
      // Test nested object serialization
      expect(parsed.bounding_box).toHaveProperty('min_vec', [-1, -1, -1]);
      expect(parsed.bounding_box).toHaveProperty('max_vec', [1, 1, 1]);
      expect(parsed.bounding_sphere).toHaveProperty('point', [0, 0, 0]);
      expect(parsed.bounding_sphere).toHaveProperty('radius', 1.732);
      
      // Test vertex serialization
      expect(parsed.vertices[0]).toHaveProperty('position', [0, 0, 0]);
      expect(parsed.vertices[0]).toHaveProperty('normal', [0, 1, 0]);
      expect(parsed.vertices[0]).toHaveProperty('uv', [0.5, 0.5]);
      expect(parsed.vertices[0]).toHaveProperty('influences', [0, 1, 2, 3]);
      expect(parsed.vertices[0]).toHaveProperty('weights', [1.0, 0.0, 0.0, 0.0]);
      
      // Test submesh serialization
      expect(parsed.submeshes[0]).toHaveProperty('name', 'TestSubmesh');
      expect(parsed.submeshes[0]).toHaveProperty('bin_hash', 'afd071e5');
      expect(parsed.submeshes[0]).toHaveProperty('vertex_start', 0);
      expect(parsed.submeshes[0]).toHaveProperty('vertex_count', 1);
      expect(parsed.submeshes[0]).toHaveProperty('index_start', 0);
      expect(parsed.submeshes[0]).toHaveProperty('index_count', 3);
    });

    it('should serialize TEX format like Python __json__', () => {
      const tex = new TEX();
      tex.signature = 0x00584554;
      tex.width = 256;
      tex.height = 256;
      tex.format = TEXFormat.DXT1;
      tex.unknown1 = 1;
      tex.unknown2 = 0;
      tex.mipmaps = false;
      
      // Create test texture data
      const testData = new ArrayBuffer(16);
      const view = new Uint8Array(testData);
      for (let i = 0; i < 16; i++) {
        view[i] = i;
      }
      tex.data = [testData];
      
      const json = to_json(tex);
      const parsed = JSON.parse(json);
      
      expect(parsed).toHaveProperty('signature', 0x00584554);
      expect(parsed).toHaveProperty('width', 256);
      expect(parsed).toHaveProperty('height', 256);
      expect(parsed).toHaveProperty('format', 'DXT1');
      expect(parsed).toHaveProperty('unknown1', 1);
      expect(parsed).toHaveProperty('unknown2', 0);
      expect(parsed).toHaveProperty('mipmaps', false);
      expect(parsed).toHaveProperty('data');
      
      // Test binary data serialization as hex strings with spaces
      expect(Array.isArray(parsed.data)).toBe(true);
      expect(parsed.data).toHaveLength(1);
      expect(typeof parsed.data[0]).toBe('string');
      expect(parsed.data[0]).toBe('00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F');
    });

    it('should serialize BIN format like Python __json__', () => {
      const bin = new BIN();
      bin.signature = 'PROP';
      bin.version = 3;
      bin.is_patch = false;
      bin.links = ['link1', 'link2'];
      bin.entries = [];
      bin.patches = [];
      
      const json = to_json(bin);
      const parsed = JSON.parse(json);
      
      expect(parsed).toHaveProperty('signature', 'PROP');
      expect(parsed).toHaveProperty('version', 3);
      expect(parsed).toHaveProperty('is_patch', false);
      expect(parsed).toHaveProperty('links', ['link1', 'link2']);
      expect(parsed).toHaveProperty('entries', []);
      expect(parsed).toHaveProperty('patches', []);
    });

    it('should handle enum serialization correctly', () => {
      // Test SKNVertexType enum
      const skn = new SKN();
      skn.vertex_type = SKNVertexType.TANGENT;
      
      const json = to_json(skn);
      const parsed = JSON.parse(json);
      expect(parsed.vertex_type).toBe('TANGENT');
      
      // Test TEXFormat enum
      const tex = new TEX();
      tex.format = TEXFormat.DXT5;
      
      const json2 = to_json(tex);
      const parsed2 = JSON.parse(json2);
      expect(parsed2.format).toBe('DXT5');
      
      // Test BINType enum (if used in serialization)
      expect(BINType[BINType.String]).toBe('String');
      expect(BINType[BINType.Hash]).toBe('Hash');
      expect(BINType[BINType.List]).toBe('List');
    });

    it('should handle undefined/null properties correctly', () => {
      const skn = new SKN();
      // Don't set any properties, they should be undefined
      
      const json = to_json(skn);
      const parsed = JSON.parse(json);
      
      // Undefined properties should not appear in JSON (like Python None)
      // or should appear as null
      expect('signature' in parsed).toBe(false);
      expect('version' in parsed).toBe(false);
      expect('vertex_type' in parsed).toBe(false);
      
      // Arrays should be empty, not undefined
      expect(parsed.vertices).toEqual([]);
      expect(parsed.indices).toEqual([]);
      expect(parsed.submeshes).toEqual([]);
    });

    it('should handle nested object serialization correctly', () => {
      const skn = new SKN();
      skn.bounding_box = new BoundingBox(
        new Vector(1.1, 2.2, 3.3),
        new Vector(4.4, 5.5, 6.6)
      );
      skn.bounding_sphere = new BoundingSphere(
        new Vector(7.7, 8.8, 9.9),
        10.1
      );
      
      const json = to_json(skn);
      const parsed = JSON.parse(json);
      
      expect(parsed.bounding_box.min_vec).toEqual([1.1, 2.2, 3.3]);
      expect(parsed.bounding_box.max_vec).toEqual([4.4, 5.5, 6.6]);
      expect(parsed.bounding_sphere.point).toEqual([7.7, 8.8, 9.9]);
      expect(parsed.bounding_sphere.radius).toBe(10.1);
    });
  });

  describe('write_json function behavior', () => {
    it('should behave like Python write_json function', () => {
      const skn = new SKN();
      skn.signature = '112233';
      skn.version = 4.1;
      
      // Should return JSON string when no path provided
      const jsonStr = write_json(skn);
      expect(typeof jsonStr).toBe('string');
      
      const parsed = JSON.parse(jsonStr);
      expect(parsed.signature).toBe('112233');
      expect(parsed.version).toBe(4.1);
      
      // Should handle path parameter (in browser context, should return string)
      const jsonStr2 = write_json(skn, 'test.json');
      expect(typeof jsonStr2).toBe('string');
      expect(jsonStr2).toBe(jsonStr);
    });

    it('should handle raw parameter correctly', () => {
      const skn = new SKN();
      skn.signature = '112233';
      
      // Should work with raw=true
      const jsonStr1 = write_json(skn, undefined, true);
      expect(typeof jsonStr1).toBe('string');
      
      // Should work with raw=false
      const jsonStr2 = write_json(skn, undefined, false);
      expect(typeof jsonStr2).toBe('string');
      
      // Results should be identical for simple objects
      expect(jsonStr1).toBe(jsonStr2);
    });
  });

  describe('JSON formatting and whitespace', () => {
    it('should format JSON without unnecessary whitespace like Python', () => {
      const simple = { a: 1, b: 2, c: [1, 2, 3] };
      const json = PRFEncoder.default(simple);
      
      // Should be compact, no extra spaces
      expect(json).toBe('{"a": 1, "b": 2, "c": [1, 2, 3]}');
      expect(json).not.toContain('\n');
      expect(json).not.toContain('  '); // No double spaces
    });

    it('should handle string escaping like Python', () => {
      const obj = {
        quote: 'He said "Hello"',
        backslash: 'Path\\to\\file',
        newline: 'Line 1\nLine 2',
        tab: 'Col1\tCol2',
        unicode: 'Café ☕'
      };
      
      const json = PRFEncoder.default(obj);
      const parsed = JSON.parse(json);
      
      expect(parsed.quote).toBe('He said "Hello"');
      expect(parsed.backslash).toBe('Path\\to\\file');
      expect(parsed.newline).toBe('Line 1\nLine 2');
      expect(parsed.tab).toBe('Col1\tCol2');
      expect(parsed.unicode).toBe('Café ☕');
    });

    it('should handle property ordering consistently', () => {
      const obj = { z: 1, a: 2, m: 3 };
      const json1 = PRFEncoder.default(obj);
      const json2 = PRFEncoder.default(obj);
      
      // Should be consistent across calls
      expect(json1).toBe(json2);
      
      // Should maintain insertion order (modern JS behavior)
      expect(json1).toBe('{"z": 1, "a": 2, "m": 3}');
    });
  });

  describe('Performance and edge cases', () => {
    it('should handle large objects efficiently', () => {
      const largeArray = new Array(1000).fill(0).map((_, i) => ({
        id: i,
        name: `item_${i}`,
        value: i * 0.1,
        active: i % 2 === 0
      }));
      
      const start = performance.now();
      const json = PRFEncoder.default(largeArray);
      const end = performance.now();
      
      expect(end - start).toBeLessThan(1000); // Should complete in less than 1 second
      expect(typeof json).toBe('string');
      expect(json.length).toBeGreaterThan(10000); // Should be substantial
      
      // Should be valid JSON
      expect(() => JSON.parse(json)).not.toThrow();
    });

    it('should handle deeply nested objects', () => {
      let nested: any = { value: 'deep' };
      for (let i = 0; i < 100; i++) {
        nested = { level: i, child: nested };
      }
      
      expect(() => PRFEncoder.default(nested)).not.toThrow();
      const json = PRFEncoder.default(nested);
      expect(typeof json).toBe('string');
      expect(() => JSON.parse(json)).not.toThrow();
    });

    it('should handle binary data of various sizes', () => {
      const sizes = [0, 1, 16, 256, 1024, 4096];
      
      for (const size of sizes) {
        const buffer = new ArrayBuffer(size);
        const view = new Uint8Array(buffer);
        for (let i = 0; i < size; i++) {
          view[i] = i % 256;
        }
        
        const json = PRFEncoder.default(buffer);
        expect(typeof json).toBe('string');
        
        if (size === 0) {
          expect(json).toBe('""');
        } else {
          expect(json).toMatch(/^"[0-9A-F ]*"$/);
          // Should have correct number of hex pairs
          const hexContent = json.slice(1, -1); // Remove quotes
          if (size > 0) {
            const hexPairs = hexContent.split(' ').length;
            expect(hexPairs).toBe(size);
          }
        }
      }
    });

    it('should maintain consistency across multiple serializations', () => {
      const skn = new SKN();
      skn.signature = '112233';
      skn.version = 4.1;
      skn.vertex_type = SKNVertexType.BASIC;
      
      const vertex = new SKNVertex();
      vertex.position = new Vector(1, 2, 3);
      vertex.normal = new Vector(0, 1, 0);
      skn.vertices = [vertex];
      
      // Serialize multiple times
      const json1 = to_json(skn);
      const json2 = to_json(skn);
      const json3 = to_json(skn);
      
      expect(json1).toBe(json2);
      expect(json2).toBe(json3);
      
      // All should be valid JSON
      expect(() => JSON.parse(json1!)).not.toThrow();
      expect(() => JSON.parse(json2!)).not.toThrow();
      expect(() => JSON.parse(json3!)).not.toThrow();
    });
  });
});