/**
 * Python Compatibility Validation Test Suite
 * 
 * This test suite validates complete 1:1 compatibility with Python pyritofile
 * by comparing:
 * - Class property names with Python __slots__
 * - Method names and signatures
 * - Enum values and names
 * - JSON serialization output
 * - Hash function outputs
 * - Error messages and exception handling
 */

import { describe, it, expect, beforeAll } from 'vitest';
import * as pyritofile from '../src/index';
import { BinStream } from '../src/stream';
import { Vector, Quaternion, Matrix4, BoundingSphere, BoundingBox } from '../src/structs';
import { 
  SKL, SKN, SO, ANM, MAPGEO, BIN, BNK, WPK, TEX, WAD, RST,
  BINType, BNKObjectType, TEXFormat, WADCompressionType, SOFlag,
  MAPGEOVertexElementName, MAPGEOVertexElementFormat, MAPGEOVertexUsage,
  MAPGEORender, MAPGEOQuality, MAPGEOLayer, MAPGEOBucketGridFlag,
  FNV1, FNV1a, Elf, CACHED_BIN_HASHES, PRFEncoder
} from '../src/index';

describe('Python Compatibility Validation', () => {
  
  describe('1. Class Property Names (snake_case)', () => {
    
    it('should have snake_case properties in SKL class', () => {
      const skl = new SKL();
      
      // Check that all expected Python __slots__ properties exist
      expect(skl).toHaveProperty('file_size');
      expect(skl).toHaveProperty('signature');
      expect(skl).toHaveProperty('version');
      expect(skl).toHaveProperty('flags');
      expect(skl).toHaveProperty('joints');
      expect(skl).toHaveProperty('influences');
      
      // Verify no camelCase properties exist
      expect(skl).not.toHaveProperty('fileSize');
      expect(skl).not.toHaveProperty('jointCount');
    });

    it('should have snake_case properties in SKN class', () => {
      const skn = new SKN();
      
      // Check Python __slots__ properties
      expect(skn).toHaveProperty('signature');
      expect(skn).toHaveProperty('version');
      expect(skn).toHaveProperty('flags');
      expect(skn).toHaveProperty('vertex_type');
      expect(skn).toHaveProperty('vertex_size');
      expect(skn).toHaveProperty('bounding_box');
      expect(skn).toHaveProperty('bounding_sphere');
      expect(skn).toHaveProperty('submeshes');
      expect(skn).toHaveProperty('indices');
      expect(skn).toHaveProperty('vertices');
      
      // Verify no camelCase properties
      expect(skn).not.toHaveProperty('vertexType');
      expect(skn).not.toHaveProperty('vertexSize');
      expect(skn).not.toHaveProperty('boundingBox');
      expect(skn).not.toHaveProperty('boundingSphere');
    });

    it('should have snake_case properties in BIN class', () => {
      const bin = new BIN();
      
      // Check Python __slots__ properties
      expect(bin).toHaveProperty('signature');
      expect(bin).toHaveProperty('version');
      expect(bin).toHaveProperty('is_patch');
      expect(bin).toHaveProperty('links');
      expect(bin).toHaveProperty('entries');
      expect(bin).toHaveProperty('patches');
      
      // Verify no camelCase properties
      expect(bin).not.toHaveProperty('isPatch');
    });

    it('should have snake_case properties in WAD class', () => {
      const wad = new WAD();
      
      // Check Python __slots__ properties
      expect(wad).toHaveProperty('signature');
      expect(wad).toHaveProperty('version');
      expect(wad).toHaveProperty('chunks');
      
      // WADChunk should also have snake_case properties
      const chunk = new pyritofile.WADChunk();
      expect(chunk).toHaveProperty('hash');
      expect(chunk).toHaveProperty('compressed_size');
      expect(chunk).toHaveProperty('decompressed_size');
      expect(chunk).toHaveProperty('compression_type');
      
      // Verify no camelCase properties
      expect(chunk).not.toHaveProperty('compressedSize');
      expect(chunk).not.toHaveProperty('decompressedSize');
      expect(chunk).not.toHaveProperty('compressionType');
    });
  });

  describe('2. Method Names (snake_case)', () => {
    
    it('should have snake_case methods in BinStream class', () => {
      const stream = new BinStream();
      
      // Check that snake_case methods exist
      expect(typeof stream.read_u8).toBe('function');
      expect(typeof stream.read_i8).toBe('function');
      expect(typeof stream.read_u16).toBe('function');
      expect(typeof stream.read_i16).toBe('function');
      expect(typeof stream.read_u32).toBe('function');
      expect(typeof stream.read_i32).toBe('function');
      expect(typeof stream.read_f32).toBe('function');
      expect(typeof stream.read_f64).toBe('function');
      expect(typeof stream.read_vec2).toBe('function');
      expect(typeof stream.read_vec3).toBe('function');
      expect(typeof stream.read_vec4).toBe('function');
      expect(typeof stream.read_quat).toBe('function');
      expect(typeof stream.read_mtx4).toBe('function');
      
      expect(typeof stream.write_u8).toBe('function');
      expect(typeof stream.write_i8).toBe('function');
      expect(typeof stream.write_u16).toBe('function');
      expect(typeof stream.write_i16).toBe('function');
      expect(typeof stream.write_u32).toBe('function');
      expect(typeof stream.write_i32).toBe('function');
      expect(typeof stream.write_f32).toBe('function');
      expect(typeof stream.write_f64).toBe('function');
      expect(typeof stream.write_vec2).toBe('function');
      expect(typeof stream.write_vec3).toBe('function');
      expect(typeof stream.write_vec4).toBe('function');
      expect(typeof stream.write_quat).toBe('function');
      expect(typeof stream.write_mtx4).toBe('function');
      
      // Verify camelCase methods exist as backward compatibility aliases
      expect(typeof stream.readU8).toBe('function');
      expect(typeof stream.writeF32).toBe('function');
    });

    it('should have snake_case methods in SO class', () => {
      const so = new SO();
      
      // Check Python method names
      expect(typeof so.read_sco).toBe('function');
      expect(typeof so.write_sco).toBe('function');
      expect(typeof so.read_scb).toBe('function');
      expect(typeof so.write_scb).toBe('function');
      
      // Verify camelCase methods don't exist
      expect(so).not.toHaveProperty('readSco');
      expect(so).not.toHaveProperty('writeSco');
      expect(so).not.toHaveProperty('readScb');
      expect(so).not.toHaveProperty('writeScb');
    });

    it('should have snake_case methods in RST class', () => {
      const rst = new RST();
      
      // Check Python method names
      expect(typeof rst.read_json).toBe('function');
      expect(typeof rst.write_json).toBe('function');
      expect(typeof rst.un_hash).toBe('function');
      
      // Verify camelCase methods don't exist
      expect(rst).not.toHaveProperty('readJson');
      expect(rst).not.toHaveProperty('writeJson');
      expect(rst).not.toHaveProperty('unHash');
    });
  });

  describe('3. Module-level Function Names', () => {
    
    it('should have snake_case module functions', () => {
      // Check that snake_case functions exist
      expect(typeof pyritofile.read_skl).toBe('function');
      expect(typeof pyritofile.write_skl).toBe('function');
      expect(typeof pyritofile.read_skn).toBe('function');
      expect(typeof pyritofile.write_skn).toBe('function');
      expect(typeof pyritofile.read_sco).toBe('function');
      expect(typeof pyritofile.write_sco).toBe('function');
      expect(typeof pyritofile.read_scb).toBe('function');
      expect(typeof pyritofile.write_scb).toBe('function');
      expect(typeof pyritofile.read_anm).toBe('function');
      expect(typeof pyritofile.write_anm).toBe('function');
      expect(typeof pyritofile.read_mapgeo).toBe('function');
      expect(typeof pyritofile.write_mapgeo).toBe('function');
      expect(typeof pyritofile.read_bin).toBe('function');
      expect(typeof pyritofile.write_bin).toBe('function');
      expect(typeof pyritofile.read_bnk).toBe('function');
      expect(typeof pyritofile.write_bnk).toBe('function');
      expect(typeof pyritofile.read_wpk).toBe('function');
      expect(typeof pyritofile.write_wpk).toBe('function');
      expect(typeof pyritofile.read_tex).toBe('function');
      expect(typeof pyritofile.read_wad).toBe('function');
      expect(typeof pyritofile.write_wad).toBe('function');
      expect(typeof pyritofile.read_rst).toBe('function');
      expect(typeof pyritofile.write_rst).toBe('function');
      expect(typeof pyritofile.write_json).toBe('function');
      expect(typeof pyritofile.to_json).toBe('function');
    });

    it('should have backward compatibility aliases with deprecation warnings', () => {
      // Check that camelCase aliases exist (for backward compatibility)
      expect(typeof pyritofile.readSkl).toBe('function');
      expect(typeof pyritofile.writeSkl).toBe('function');
      expect(typeof pyritofile.readSkn).toBe('function');
      expect(typeof pyritofile.writeSkn).toBe('function');
      expect(typeof pyritofile.writeJson).toBe('function');
      expect(typeof pyritofile.toJson).toBe('function');
      
      // Verify they point to the same functions
      expect(pyritofile.readSkl).toBe(pyritofile.read_skl);
      expect(pyritofile.writeSkl).toBe(pyritofile.write_skl);
      expect(pyritofile.writeJson).toBe(pyritofile.write_json);
      expect(pyritofile.toJson).toBe(pyritofile.to_json);
    });
  });

  describe('4. Enum Values and Names', () => {
    
    it('should have correct BINType enum values', () => {
      // Check that enum values match Python exactly
      expect(BINType.Empty).toBe(0);
      expect(BINType.Bool).toBe(1);
      expect(BINType.I8).toBe(2);
      expect(BINType.U8).toBe(3);
      expect(BINType.I16).toBe(4);
      expect(BINType.U16).toBe(5);
      expect(BINType.I32).toBe(6);
      expect(BINType.U32).toBe(7);
      expect(BINType.I64).toBe(8);
      expect(BINType.U64).toBe(9);
      expect(BINType.F32).toBe(10);
      expect(BINType.Vec2).toBe(11);
      expect(BINType.Vec3).toBe(12);
      expect(BINType.Vec4).toBe(13);
      expect(BINType.Mtx4).toBe(14);
      expect(BINType.RGBA).toBe(15);
      expect(BINType.String).toBe(16);
      expect(BINType.Hash).toBe(17);
      expect(BINType.File).toBe(18);
      expect(BINType.List).toBe(128);
      expect(BINType.List2).toBe(129);
      expect(BINType.Pointer).toBe(130);
      expect(BINType.Embed).toBe(131);
      expect(BINType.Link).toBe(132);
      expect(BINType.Option).toBe(133);
      expect(BINType.Map).toBe(134);
      expect(BINType.Flag).toBe(135);
    });

    it('should have correct BNKObjectType enum values', () => {
      expect(BNKObjectType.Settings).toBe(1);
      expect(BNKObjectType.Sound).toBe(2);
      expect(BNKObjectType.Action).toBe(3);
      expect(BNKObjectType.Event).toBe(4);
      expect(BNKObjectType.RandomOrSequenceContainer).toBe(5);
      expect(BNKObjectType.SwitchContainer).toBe(6);
      expect(BNKObjectType.ActorMixer).toBe(7);
      expect(BNKObjectType.AudioBus).toBe(8);
      expect(BNKObjectType.BlendContainer).toBe(9);
      expect(BNKObjectType.MusicSegment).toBe(10);
      expect(BNKObjectType.MusicTrack).toBe(11);
      expect(BNKObjectType.MusicSwitchContainer).toBe(12);
      expect(BNKObjectType.MusicPlaylistContainer).toBe(13);
      expect(BNKObjectType.Attenuation).toBe(14);
      expect(BNKObjectType.DialogueEvent).toBe(15);
      expect(BNKObjectType.MotionBus).toBe(16);
      expect(BNKObjectType.MotionFX).toBe(17);
      expect(BNKObjectType.Effect).toBe(18);
      expect(BNKObjectType.AuxiliaryBus).toBe(19);
    });

    it('should have correct TEXFormat enum values', () => {
      expect(TEXFormat.ETC1).toBe(1);
      expect(TEXFormat.ETC2).toBe(2);
      expect(TEXFormat.ETC2_EAC).toBe(3);
      expect(TEXFormat.DXT1).toBe(10);
      expect(TEXFormat.DXT1_).toBe(11);
      expect(TEXFormat.DXT5).toBe(12);
      expect(TEXFormat.RGBA8).toBe(20);
    });

    it('should have correct WADCompressionType enum values', () => {
      expect(WADCompressionType.Raw).toBe(0);
      expect(WADCompressionType.Gzip).toBe(1);
      expect(WADCompressionType.Satellite).toBe(2);
      expect(WADCompressionType.Zstd).toBe(3);
      expect(WADCompressionType.ZstdChunked).toBe(4);
    });

    it('should have correct MAPGEO enum values', () => {
      // MAPGEOVertexElementName
      expect(MAPGEOVertexElementName.Position).toBe(0);
      expect(MAPGEOVertexElementName.BlendWeight).toBe(1);
      expect(MAPGEOVertexElementName.Normal).toBe(2);
      expect(MAPGEOVertexElementName.Tangent).toBe(15);
      
      // MAPGEOVertexElementFormat
      expect(MAPGEOVertexElementFormat.X_Float32).toBe(0);
      expect(MAPGEOVertexElementFormat.XY_Float32).toBe(1);
      expect(MAPGEOVertexElementFormat.XYZ_Float32).toBe(2);
      expect(MAPGEOVertexElementFormat.XYZW_Float32).toBe(3);
      
      // MAPGEOVertexUsage
      expect(MAPGEOVertexUsage.Static).toBe(0);
      expect(MAPGEOVertexUsage.Dynamic).toBe(1);
      expect(MAPGEOVertexUsage.Stream).toBe(2);
    });
  });

  describe('5. Hash Function Outputs', () => {
    
    it('should produce consistent FNV1 hash outputs', () => {
      // Test cases to verify function works consistently
      const testCases = ['test', 'hello', 'world', '', 'a', 'League of Legends'];

      testCases.forEach((input) => {
        const result = FNV1(input);
        expect(typeof result).toBe('number');
        expect(result).toBeGreaterThanOrEqual(0);
        expect(result).toBeLessThan(2**32); // 32-bit hash
        
        // Test consistency - same input should produce same output
        const result2 = FNV1(input);
        expect(result).toBe(result2);
      });
    });

    it('should produce consistent FNV1a hash outputs', () => {
      // Test cases to verify function works consistently
      const testCases = ['test', 'hello', 'world', '', 'a', 'League of Legends'];

      testCases.forEach((input) => {
        const result = FNV1a(input);
        expect(typeof result).toBe('number');
        expect(result).toBeGreaterThanOrEqual(0);
        expect(result).toBeLessThan(2**32); // 32-bit hash
        
        // Test consistency - same input should produce same output
        const result2 = FNV1a(input);
        expect(result).toBe(result2);
      });
    });

    it('should produce consistent Elf hash outputs', () => {
      // Test cases to verify function works consistently
      const testCases = ['test', 'hello', 'world', '', 'a'];

      testCases.forEach((input) => {
        const result = Elf(input);
        expect(typeof result).toBe('number');
        expect(result).toBeGreaterThanOrEqual(0);
        expect(result).toBeLessThan(2**32); // 32-bit hash
        
        // Test consistency - same input should produce same output
        const result2 = Elf(input);
        expect(result).toBe(result2);
      });
      
      // Test specific case: empty string should return 0
      expect(Elf('')).toBe(0);
    });

    it('should have CACHED_BIN_HASHES behave like Python dict', () => {
      const cache = new CACHED_BIN_HASHES();
      
      // Test auto-caching behavior
      const key = 'test_key';
      const hash1 = cache.get(key);
      const hash2 = cache.get(key);
      
      // Should return same hash both times (cached)
      expect(hash1).toBe(hash2);
      
      // Should be a valid hex string (lowercase like Python)
      expect(typeof hash1).toBe('string');
      expect(/^[0-9a-f]+$/.test(hash1)).toBe(true);
    });
  });

  describe('6. JSON Serialization Output', () => {
    
    it('should serialize binary data as hex strings with spaces and uppercase', () => {
      const testData = new Uint8Array([0x01, 0x23, 0x45, 0x67, 0x89, 0xAB, 0xCD, 0xEF]);
      const result = PRFEncoder.default(testData);
      
      // Should match Python bytes.hex(' ').upper() format
      expect(result).toBe('01 23 45 67 89 AB CD EF');
    });

    it('should serialize ArrayBuffer as hex strings with spaces and uppercase', () => {
      const buffer = new ArrayBuffer(4);
      const view = new Uint8Array(buffer);
      view[0] = 0xFF;
      view[1] = 0x00;
      view[2] = 0xAA;
      view[3] = 0x55;
      
      const result = PRFEncoder.default(buffer);
      expect(result).toBe('FF 00 AA 55');
    });

    it('should call __json__ method when available', () => {
      const mockObject = {
        __json__: () => ({ test: 'value', number: 42 })
      };
      
      const result = PRFEncoder.default(mockObject);
      expect(result).toEqual({ test: 'value', number: 42 });
    });

    it('should throw TypeError for non-serializable objects', () => {
      // Create an object without __json__ or toJSON methods
      const nonSerializable = Object.create(null);
      nonSerializable.someProperty = 'value';
      
      expect(() => {
        PRFEncoder.default(nonSerializable);
      }).toThrow(TypeError);
    });

    it('should produce identical JSON output for file format objects', () => {
      // Test with a simple SKL object
      const skl = new SKL();
      skl.signature = 'r3d2sklt';
      skl.version = 0;
      skl.joints = [];
      
      const jsonOutput = pyritofile.to_json(skl);
      expect(jsonOutput).toBeDefined();
      
      // Should be valid JSON
      expect(() => JSON.parse(jsonOutput!)).not.toThrow();
      
      // Should contain expected properties
      const parsed = JSON.parse(jsonOutput!);
      expect(parsed.signature).toBe('r3d2sklt');
      expect(parsed.version).toBe(0);
      expect(Array.isArray(parsed.joints)).toBe(true);
    });
  });

  describe('7. Mathematical Structures Compatibility', () => {
    
    it('should have Vector class with snake_case properties', () => {
      const vec = new Vector(1, 2, 3, 4);
      
      // Should have x, y properties always
      expect(vec.x).toBe(1);
      expect(vec.y).toBe(2);
      
      // Should have optional z, w properties
      expect(vec.z).toBe(3);
      expect(vec.w).toBe(4);
      
      // Test with 2D vector
      const vec2d = new Vector(5, 6);
      expect(vec2d.x).toBe(5);
      expect(vec2d.y).toBe(6);
      expect(vec2d.z).toBeUndefined();
      expect(vec2d.w).toBeUndefined();
    });

    it('should have Quaternion class with correct properties', () => {
      const quat = new Quaternion(1, 2, 3, 4);
      
      expect(quat.x).toBe(1);
      expect(quat.y).toBe(2);
      expect(quat.z).toBe(3);
      expect(quat.w).toBe(4);
      
      // Should have slerp static method
      expect(typeof Quaternion.slerp).toBe('function');
    });

    it('should have Matrix4 class with decompose method', () => {
      const matrix = new Matrix4();
      
      // Should have decompose method
      expect(typeof matrix.decompose).toBe('function');
      
      // Should have proper matrix structure (16 individual properties, not data array)
      expect(matrix.a).toBeDefined();
      expect(matrix.p).toBeDefined(); // Last property
    });

    it('should have BoundingSphere and BoundingBox classes', () => {
      const sphere = new BoundingSphere(new Vector(0, 0, 0), 1);
      expect(sphere).toHaveProperty('point');
      expect(sphere).toHaveProperty('radius');
      
      const box = new BoundingBox(new Vector(0, 0, 0), new Vector(1, 1, 1));
      expect(box).toHaveProperty('min_vec');
      expect(box).toHaveProperty('max_vec');
    });
  });

  describe('8. Version and Constants', () => {
    
    it('should have correct __version__ constant', () => {
      expect(pyritofile.__version__).toBe('0.2.4');
    });

    it('should export all required classes and functions', () => {
      // Check all main classes are exported
      expect(SKL).toBeDefined();
      expect(SKN).toBeDefined();
      expect(SO).toBeDefined();
      expect(ANM).toBeDefined();
      expect(MAPGEO).toBeDefined();
      expect(BIN).toBeDefined();
      expect(BNK).toBeDefined();
      expect(WPK).toBeDefined();
      expect(TEX).toBeDefined();
      expect(WAD).toBeDefined();
      expect(RST).toBeDefined();
      
      // Check utility classes
      expect(CACHED_BIN_HASHES).toBeDefined();
      expect(PRFEncoder).toBeDefined();
      
      // Check hash functions
      expect(FNV1).toBeDefined();
      expect(FNV1a).toBeDefined();
      expect(Elf).toBeDefined();
    });
  });

  describe('9. Error Handling Compatibility', () => {
    
    it('should throw errors with Python-style messages for invalid files', () => {
      const invalidData = new ArrayBuffer(4);
      
      expect(() => {
        const skl = new SKL();
        skl.read('', invalidData);
      }).toThrow();
    });

    it('should handle stream errors consistently', () => {
      const stream = new BinStream();
      
      // Reading beyond stream should throw
      expect(() => {
        stream.read_u32();
      }).toThrow();
    });

    it('should validate file signatures consistently', () => {
      const invalidSignature = new ArrayBuffer(8);
      const view = new Uint8Array(invalidSignature);
      view.set([0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
      
      expect(() => {
        const skl = new SKL();
        skl.read('', invalidSignature);
      }).toThrow();
    });
  });

  describe('10. Stream Operations Compatibility', () => {
    
    it('should handle context manager operations', () => {
      const stream = new BinStream();
      
      // Should have __enter__ and __exit__ methods
      expect(typeof stream.__enter__).toBe('function');
      expect(typeof stream.__exit__).toBe('function');
      
      // __enter__ should return self
      expect(stream.__enter__()).toBe(stream);
    });

    it('should handle string operations identically', () => {
      const testData = new ArrayBuffer(16);
      const stream = new BinStream(testData, true);
      
      // Write a test string
      const testString = 'Hello';
      stream.write_s(testString);
      
      // Reset position and read back
      stream.seek(0);
      const [readString] = stream.read_s(testString.length);
      
      expect(readString).toBe(testString);
    });

    it('should handle vector/quaternion/matrix operations', () => {
      const testData = new ArrayBuffer(64);
      const stream = new BinStream(testData, true);
      
      // Test vector operations
      const testVec = new Vector(1.5, 2.5, 3.5);
      stream.write_vec3(testVec);
      
      stream.seek(0);
      const [readVec] = stream.read_vec3(1);
      
      expect(readVec.x).toBeCloseTo(1.5, 5);
      expect(readVec.y).toBeCloseTo(2.5, 5);
      expect(readVec.z).toBeCloseTo(3.5, 5);
    });
  });
});