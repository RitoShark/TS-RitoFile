import { describe, it, expect } from 'vitest';
import { 
  SKN, SKL, BIN, WAD, TEX, ANM, SO, MAPGEO, BNK, WPK, RST,
  read_skn, read_skl, read_bin, read_wad, read_tex, read_anm, 
  read_sco, read_scb, read_mapgeo, read_bnk, read_wpk, read_rst,
  write_skn, write_skl, write_bin, write_wad, write_anm,
  write_sco, write_scb, write_mapgeo, write_bnk, write_wpk, write_rst,
  to_json, write_json, __version__, CACHED_BIN_HASHES
} from '../src/index';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';
import { BinStream } from '../src/stream';
import { SKNVertexType, SKNVertex, SKNSubmesh } from '../src/formats/skn';
import { 
  WrongFileSignatureError, UnsupportedFileVersionError, InvalidMethodUsageError
} from '../src/errors';

describe('API Compatibility Tests', () => {
  describe('Method Signature Compatibility', () => {
    describe('BinStream Python-style methods', () => {
      it('should have all Python-equivalent read methods', () => {
        const buffer = new ArrayBuffer(64);
        const stream = new BinStream(buffer);
        
        // Test that all Python-style methods exist and have correct signatures
        expect(typeof stream.read_u8).toBe('function');
        expect(typeof stream.read_i8).toBe('function');
        expect(typeof stream.read_u16).toBe('function');
        expect(typeof stream.read_i16).toBe('function');
        expect(typeof stream.read_u32).toBe('function');
        expect(typeof stream.read_i32).toBe('function');
        expect(typeof stream.read_u64).toBe('function');
        expect(typeof stream.read_i64).toBe('function');
        expect(typeof stream.read_f32).toBe('function');
        expect(typeof stream.read_f64).toBe('function');
        
        // Vector/matrix methods
        expect(typeof stream.read_vec2).toBe('function');
        expect(typeof stream.read_vec3).toBe('function');
        expect(typeof stream.read_vec4).toBe('function');
        expect(typeof stream.read_quat).toBe('function');
        expect(typeof stream.read_mtx4).toBe('function');
        
        // String methods
        expect(typeof stream.read_s).toBe('function');
        expect(typeof stream.read_s_padded).toBe('function');
        expect(typeof stream.read_s_sized16).toBe('function');
        expect(typeof stream.read_s_sized32).toBe('function');
        expect(typeof stream.read_c_until0).toBe('function');
        expect(typeof stream.read_c_sep_0).toBe('function');
        
        // RST format methods
        expect(typeof stream.read_ul).toBe('function');
        expect(typeof stream.read_ull).toBe('function');
        
        // Utility methods
        expect(typeof stream.pad).toBe('function');
        expect(typeof stream.end).toBe('function');
      });

      it('should have all Python-equivalent write methods', () => {
        const buffer = new ArrayBuffer(64);
        const stream = new BinStream(buffer, true);
        
        expect(typeof stream.write_u8).toBe('function');
        expect(typeof stream.write_i8).toBe('function');
        expect(typeof stream.write_u16).toBe('function');
        expect(typeof stream.write_i16).toBe('function');
        expect(typeof stream.write_u32).toBe('function');
        expect(typeof stream.write_i32).toBe('function');
        expect(typeof stream.write_u64).toBe('function');
        expect(typeof stream.write_i64).toBe('function');
        expect(typeof stream.write_f32).toBe('function');
        expect(typeof stream.write_f64).toBe('function');
        
        // Vector/matrix methods
        expect(typeof stream.write_vec2).toBe('function');
        expect(typeof stream.write_vec3).toBe('function');
        expect(typeof stream.write_vec4).toBe('function');
        expect(typeof stream.write_quat).toBe('function');
        expect(typeof stream.write_mtx4).toBe('function');
        
        // String methods
        expect(typeof stream.write_s).toBe('function');
        expect(typeof stream.write_s_padded).toBe('function');
        expect(typeof stream.write_s_sized16).toBe('function');
        expect(typeof stream.write_s_sized32).toBe('function');
      });

      it('should return Python-style tuple arrays for single values', () => {
        const buffer = new ArrayBuffer(64);
        const view = new DataView(buffer);
        view.setUint8(0, 42);
        view.setUint16(1, 1234, true);
        view.setFloat32(3, 3.14159, true);
        
        const stream = new BinStream(buffer);
        
        // Single value reads should return arrays (Python tuple equivalent)
        const u8Result = stream.read_u8(1);
        expect(Array.isArray(u8Result)).toBe(true);
        expect(u8Result).toEqual([42]);
        
        const u16Result = stream.read_u16(1);
        expect(Array.isArray(u16Result)).toBe(true);
        expect(u16Result).toEqual([1234]);
        
        const f32Result = stream.read_f32(1);
        expect(Array.isArray(f32Result)).toBe(true);
        expect(f32Result[0]).toBeCloseTo(3.14159, 5);
      });

      it('should handle count parameter correctly', () => {
        const buffer = new ArrayBuffer(64);
        const stream = new BinStream(buffer, true);
        
        // Write test data
        stream.write_u8(1, 2, 3, 4);
        stream.seek(0);
        
        // Test default count = 1
        const single = stream.read_u8();
        expect(single).toEqual([1]);
        
        // Test explicit count
        const multiple = stream.read_u8(3);
        expect(multiple).toEqual([2, 3, 4]);
      });
    });

    describe('Format Class Method Signatures', () => {
      it('should have Python-equivalent SKN methods', () => {
        const skn = new SKN();
        
        expect(typeof skn.read).toBe('function');
        expect(typeof skn.write).toBe('function');
        expect(typeof skn.stream).toBe('function');
        expect(typeof skn.toJSON).toBe('function');
        
        // Test stream method signature
        const buffer = new ArrayBuffer(100);
        const stream = skn.stream('test.skn', 'rb', buffer);
        expect(stream).toBeDefined();
      });

      it('should have Python-equivalent TEX methods', () => {
        const tex = new TEX();
        
        expect(typeof tex.read).toBe('function');
        expect(typeof tex.write).toBe('function');
        expect(typeof tex.stream).toBe('function');
        expect(typeof tex.toJSON).toBe('function');
      });

      it('should have Python-equivalent BIN methods', () => {
        const bin = new BIN();
        
        expect(typeof bin.read).toBe('function');
        expect(typeof bin.write).toBe('function');
        expect(typeof bin.stream).toBe('function');
        expect(typeof bin.toJSON).toBe('function');
        expect(typeof bin.un_hash).toBe('function');
      });

      it('should have Python-equivalent WAD methods', () => {
        const wad = new WAD();
        
        expect(typeof wad.read).toBe('function');
        expect(typeof wad.write).toBe('function');
        expect(typeof wad.stream).toBe('function');
        expect(typeof wad.toJSON).toBe('function');
        expect(typeof wad.un_hash).toBe('function');
      });
    });

    describe('Module-level Function Signatures', () => {
      it('should have all Python-equivalent read functions', () => {
        expect(typeof read_skn).toBe('function');
        expect(typeof read_skl).toBe('function');
        expect(typeof read_bin).toBe('function');
        expect(typeof read_wad).toBe('function');
        expect(typeof read_tex).toBe('function');
        expect(typeof read_anm).toBe('function');
        expect(typeof read_sco).toBe('function');
        expect(typeof read_scb).toBe('function');
        expect(typeof read_mapgeo).toBe('function');
        expect(typeof read_bnk).toBe('function');
        expect(typeof read_wpk).toBe('function');
        expect(typeof read_rst).toBe('function');
      });

      it('should have all Python-equivalent write functions', () => {
        expect(typeof write_skn).toBe('function');
        expect(typeof write_skl).toBe('function');
        expect(typeof write_bin).toBe('function');
        expect(typeof write_wad).toBe('function');
        // Note: Python doesn't have write_tex, so we don't test it
        expect(typeof write_anm).toBe('function');
        expect(typeof write_sco).toBe('function');
        expect(typeof write_scb).toBe('function');
        expect(typeof write_mapgeo).toBe('function');
        expect(typeof write_bnk).toBe('function');
        expect(typeof write_wpk).toBe('function');
        expect(typeof write_rst).toBe('function');
      });

      it('should have Python-equivalent JSON functions', () => {
        expect(typeof to_json).toBe('function');
        expect(typeof write_json).toBe('function');
      });
    });
  });

  describe('Property Name Compatibility', () => {
    it('should use snake_case properties in SKN classes', () => {
      const skn = new SKN();
      const submesh = new SKNSubmesh();
      const vertex = new SKNVertex();
      
      // Set properties to test they exist
      skn.vertex_type = SKNVertexType.BASIC;
      skn.vertex_size = 32;
      skn.bounding_box = new BoundingBox(new Vector(0, 0, 0), new Vector(1, 1, 1));
      skn.bounding_sphere = new BoundingSphere(new Vector(0, 0, 0), 1.0);
      
      submesh.bin_hash = 'test';
      submesh.vertex_start = 0;
      submesh.vertex_count = 10;
      submesh.index_start = 0;
      submesh.index_count = 30;
      
      // SKN properties should exist after setting
      expect('vertex_type' in skn).toBe(true);
      expect('vertex_size' in skn).toBe(true);
      expect('bounding_box' in skn).toBe(true);
      expect('bounding_sphere' in skn).toBe(true);
      
      // SKNSubmesh properties should exist after setting
      expect('bin_hash' in submesh).toBe(true);
      expect('vertex_start' in submesh).toBe(true);
      expect('vertex_count' in submesh).toBe(true);
      expect('index_start' in submesh).toBe(true);
      expect('index_count' in submesh).toBe(true);
      
      // Verify no camelCase properties exist
      expect('vertexType' in skn).toBe(false);
      expect('vertexSize' in skn).toBe(false);
      expect('boundingBox' in skn).toBe(false);
      expect('boundingSphere' in skn).toBe(false);
      expect('binHash' in submesh).toBe(false);
      expect('vertexStart' in submesh).toBe(false);
    });

    it('should use snake_case properties in BoundingBox and BoundingSphere', () => {
      const bbox = new BoundingBox(new Vector(0, 0, 0), new Vector(1, 1, 1));
      const sphere = new BoundingSphere(new Vector(0, 0, 0), 1.0);
      
      expect('min_vec' in bbox).toBe(true);
      expect('max_vec' in bbox).toBe(true);
      expect('minVec' in bbox).toBe(false);
      expect('maxVec' in bbox).toBe(false);
      
      expect('point' in sphere).toBe(true);
      expect('radius' in sphere).toBe(true);
    });
  });

  describe('Error Message Compatibility', () => {
    it('should throw Python-equivalent error types', () => {
      expect(WrongFileSignatureError).toBeDefined();
      expect(UnsupportedFileVersionError).toBeDefined();
      expect(InvalidMethodUsageError).toBeDefined();
      
      // Test error inheritance
      const wrongSigError = new WrongFileSignatureError('SKN', 'test.skn', 0x12345678);
      const unsupportedVersionError = new UnsupportedFileVersionError('SKN', 'test.skn', 999);
      const invalidMethodError = new InvalidMethodUsageError('Test message');
      
      expect(wrongSigError instanceof Error).toBe(true);
      expect(unsupportedVersionError instanceof Error).toBe(true);
      expect(invalidMethodError instanceof Error).toBe(true);
    });

    it('should format error messages like Python', () => {
      const error = new WrongFileSignatureError('SKN', 'test.skn', 0x12345678);
      expect(error.message).toContain('pyRitoFile: Failed: Read SKN test.skn: Wrong file signature: 0x12345678');
    });

    it('should handle file operation errors correctly', () => {
      const skn = new SKN();
      
      expect(() => {
        skn.stream('test.skn', 'rb'); // No raw data provided
      }).toThrow('File operations require raw data in browser context');
    });
  });

  describe('Mathematical Precision Compatibility', () => {
    it('should maintain Vector precision matching Python', () => {
      const vec1 = new Vector(1.0, 2.0, 3.0);
      const vec2 = new Vector(4.0, 5.0, 6.0);
      
      const lerp = Vector.lerp(vec1, vec2, 0.5);
      
      // Should match Python mathematical precision
      expect(lerp.x).toBeCloseTo(2.5, 10);
      expect(lerp.y).toBeCloseTo(3.5, 10);
      expect(lerp.z).toBeCloseTo(4.5, 10);
      
      // Test edge cases
      expect(Vector.lerp(vec1, vec2, 0.001)).toBe(vec1);
      expect(Vector.lerp(vec1, vec2, 0.999)).toBe(vec2);
    });

    it('should maintain Quaternion precision matching Python', () => {
      const quat1 = new Quaternion(0, 0, 0, 1);
      const quat2 = new Quaternion(0, 0, 0.7071067811865476, 0.7071067811865476);
      
      const slerp = Quaternion.slerp(quat1, quat2, 0.5);
      
      // Should match Python slerp implementation precision
      expect(slerp.w).toBeCloseTo(0.9238795325112867, 10);
      expect(slerp.z).toBeCloseTo(0.3826834323650898, 10);
      expect(slerp.x).toBeCloseTo(0, 10);
      expect(slerp.y).toBeCloseTo(0, 10);
    });

    it('should maintain Matrix4 precision matching Python', () => {
      const mat = new Matrix4();
      const [translate, rotate, scale] = mat.decompose();
      
      // Identity matrix decomposition should match Python exactly
      expect(translate.x).toBeCloseTo(0, 10);
      expect(translate.y).toBeCloseTo(0, 10);
      expect(translate.z).toBeCloseTo(0, 10);
      
      expect(scale.x).toBeCloseTo(1, 10);
      expect(scale.y).toBeCloseTo(1, 10);
      expect(scale.z).toBeCloseTo(1, 10);
      
      expect(rotate.w).toBeCloseTo(1, 10);
      expect(rotate.x).toBeCloseTo(0, 10);
      expect(rotate.y).toBeCloseTo(0, 10);
      expect(rotate.z).toBeCloseTo(0, 10);
    });

    it('should handle Matrix4 getItem/setItem like Python __getitem__/__setitem__', () => {
      const mat = new Matrix4();
      
      // Test getItem
      expect(mat.getItem(0)).toBe(1); // m00
      expect(mat.getItem(5)).toBe(1); // m11
      expect(mat.getItem(10)).toBe(1); // m22
      expect(mat.getItem(15)).toBe(1); // m33
      
      // Test setItem
      mat.setItem(0, 5);
      expect(mat.getItem(0)).toBe(5);
      
      mat.setItem(15, 10);
      expect(mat.getItem(15)).toBe(10);
    });
  });

  describe('Type System Compatibility', () => {
    it('should have Python-equivalent enum values', () => {
      // Test SKNVertexType enum
      expect(SKNVertexType.BASIC).toBe(0);
      expect(SKNVertexType.COLOR).toBe(1);
      expect(SKNVertexType.TANGENT).toBe(2);
      
      // Test enum serialization
      const skn = new SKN();
      skn.vertex_type = SKNVertexType.TANGENT;
      const json = skn.toJSON();
      expect(json.vertex_type).toBe('TANGENT');
    });

    it('should handle optional properties correctly', () => {
      const skn = new SKN();
      
      // Properties should be undefined initially (matching Python None)
      expect(skn.signature).toBeUndefined();
      expect(skn.version).toBeUndefined();
      expect(skn.bounding_box).toBeUndefined();
      expect(skn.bounding_sphere).toBeUndefined();
    });

    it('should handle array properties correctly', () => {
      const skn = new SKN();
      
      // Arrays should be initialized as empty arrays
      expect(Array.isArray(skn.vertices)).toBe(true);
      expect(Array.isArray(skn.indices)).toBe(true);
      expect(Array.isArray(skn.submeshes)).toBe(true);
      
      expect(skn.vertices.length).toBe(0);
      expect(skn.indices.length).toBe(0);
      expect(skn.submeshes.length).toBe(0);
    });
  });

  describe('Module Structure Compatibility', () => {
    it('should export __version__ constant', () => {
      expect(__version__).toBeDefined();
      expect(typeof __version__).toBe('string');
      expect(__version__).toMatch(/^\d+\.\d+\.\d+/); // Semantic version format
    });

    it('should export CACHED_BIN_HASHES', () => {
      expect(CACHED_BIN_HASHES).toBeDefined();
      expect(typeof CACHED_BIN_HASHES).toBe('function'); // It's a class constructor
      
      // Should be able to create instances that behave like a dictionary
      const cache = new CACHED_BIN_HASHES();
      expect(typeof cache).toBe('object');
      expect(typeof cache.get).toBe('function');
      expect(typeof cache.set).toBe('function');
      expect(typeof cache.has).toBe('function');
    });

    it('should export all format classes', () => {
      expect(SKN).toBeDefined();
      expect(SKL).toBeDefined();
      expect(BIN).toBeDefined();
      expect(WAD).toBeDefined();
      expect(TEX).toBeDefined();
      expect(ANM).toBeDefined();
      expect(SO).toBeDefined();
      expect(MAPGEO).toBeDefined();
      expect(BNK).toBeDefined();
      expect(WPK).toBeDefined();
      expect(RST).toBeDefined();
    });

    it('should export all mathematical structures', () => {
      expect(Vector).toBeDefined();
      expect(Quaternion).toBeDefined();
      expect(Matrix4).toBeDefined();
      expect(BoundingBox).toBeDefined();
      expect(BoundingSphere).toBeDefined();
    });

    it('should export BinStream', () => {
      expect(BinStream).toBeDefined();
    });
  });

  describe('Iteration Behavior Compatibility', () => {
    it('should iterate Vector like Python __iter__', () => {
      const vec2 = new Vector(1, 2);
      const vec3 = new Vector(1, 2, 3);
      const vec4 = new Vector(1, 2, 3, 4);
      
      expect([...vec2]).toEqual([1, 2]);
      expect([...vec3]).toEqual([1, 2, 3]);
      expect([...vec4]).toEqual([1, 2, 3, 4]);
    });

    it('should iterate Quaternion like Python __iter__', () => {
      const quat = new Quaternion(1, 2, 3, 4);
      expect([...quat]).toEqual([1, 2, 3, 4]);
    });

    it('should iterate Matrix4 like Python __iter__', () => {
      const mat = new Matrix4(
        1, 2, 3, 4,
        5, 6, 7, 8,
        9, 10, 11, 12,
        13, 14, 15, 16
      );
      
      expect([...mat]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    });
  });
});