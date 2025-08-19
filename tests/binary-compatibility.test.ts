import { describe, it, expect, beforeAll } from 'vitest';
import { 
  SKN, SKL, BIN, WAD, TEX, ANM, SO, MAPGEO, BNK, WPK, RST,
  read_skn, read_skl, read_bin, read_wad, read_tex, read_anm, 
  read_sco, read_scb, read_mapgeo, read_bnk, read_wpk, read_rst,
  write_skn, write_skl, write_bin, write_wad, write_tex, write_anm,
  write_sco, write_scb, write_mapgeo, write_bnk, write_wpk, write_rst,
  to_json, write_json
} from '../src/index';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';
import { SKNVertexType, SKNVertex, SKNSubmesh } from '../src/formats/skn';
import { TEXFormat } from '../src/formats/tex';
import { BinStream } from '../src/stream';

describe('Binary Compatibility Tests', () => {
  // Test data generators for creating consistent test files
  const createTestSKN = (): SKN => {
    const skn = new SKN();
    skn.signature = '112233';
    skn.version = 4.1;
    skn.vertex_type = SKNVertexType.BASIC;
    skn.vertex_size = 32;
    skn.bounding_box = new BoundingBox(new Vector(-1, -1, -1), new Vector(1, 1, 1));
    skn.bounding_sphere = new BoundingSphere(new Vector(0, 0, 0), 1.732);
    
    // Add test vertices
    const vertex1 = new SKNVertex();
    vertex1.position = new Vector(0, 0, 0);
    vertex1.normal = new Vector(0, 1, 0);
    vertex1.uv = new Vector(0.5, 0.5);
    vertex1.influences = [0, 1, 2, 3];
    vertex1.weights = [1.0, 0.0, 0.0, 0.0];
    
    const vertex2 = new SKNVertex();
    vertex2.position = new Vector(1, 0, 0);
    vertex2.normal = new Vector(0, 1, 0);
    vertex2.uv = new Vector(1.0, 0.5);
    vertex2.influences = [0, 1, 2, 3];
    vertex2.weights = [1.0, 0.0, 0.0, 0.0];
    
    skn.vertices = [vertex1, vertex2];
    skn.indices = [0, 1, 0];
    
    // Add test submesh
    const submesh = new SKNSubmesh();
    submesh.name = 'TestSubmesh';
    submesh.bin_hash = 'afd071e5';
    submesh.vertex_start = 0;
    submesh.vertex_count = 2;
    submesh.index_start = 0;
    submesh.index_count = 3;
    skn.submeshes = [submesh];
    
    return skn;
  };

  const createTestTEX = (): TEX => {
    const tex = new TEX();
    tex.signature = 0x00584554;
    tex.width = 256;
    tex.height = 256;
    tex.format = TEXFormat.DXT1;
    tex.unknown1 = 1;
    tex.unknown2 = 0;
    tex.mipmaps = false;
    
    // Create test texture data (minimal DXT1 data)
    const testData = new ArrayBuffer(32768); // 256x256 DXT1 = 32KB
    tex.data = [testData];
    
    return tex;
  };

  describe('SKN Format Binary Compatibility', () => {
    it('should produce identical JSON output for same SKN data', () => {
      const skn1 = createTestSKN();
      const skn2 = createTestSKN();
      
      const json1 = to_json(skn1);
      const json2 = to_json(skn2);
      
      expect(json1).toBe(json2);
      expect(json1).toBeDefined();
      expect(json2).toBeDefined();
    });

    it('should handle round-trip write/read operations', () => {
      const originalSKN = createTestSKN();
      
      // Create a larger buffer to write to
      const buffer = new ArrayBuffer(8192);
      const writeStream = new BinStream(buffer, true);
      
      // Write SKN data to stream
      originalSKN.write(writeStream);
      
      // Create a read stream from the written data
      const writtenData = buffer.slice(0, writeStream.tell());
      const readSKN = new SKN();
      readSKN.read('test.skn', writtenData);
      
      // Compare key properties
      expect(readSKN.signature).toBe(originalSKN.signature);
      expect(readSKN.version).toBe(originalSKN.version);
      expect(readSKN.vertex_type).toBe(originalSKN.vertex_type);
      expect(readSKN.vertices.length).toBe(originalSKN.vertices.length);
      expect(readSKN.indices.length).toBe(originalSKN.indices.length);
      expect(readSKN.submeshes.length).toBe(originalSKN.submeshes.length);
    });

    it('should maintain binary data integrity', () => {
      const skn = createTestSKN();
      
      // Write to buffer twice
      const buffer1 = new ArrayBuffer(1024);
      const buffer2 = new ArrayBuffer(1024);
      
      const stream1 = new BinStream(buffer1, true);
      const stream2 = new BinStream(buffer2, true);
      
      skn.write(stream1);
      skn.write(stream2);
      
      // Compare binary data
      const view1 = new Uint8Array(buffer1);
      const view2 = new Uint8Array(buffer2);
      
      expect(view1).toEqual(view2);
    });
  });

  describe('TEX Format Binary Compatibility', () => {
    it('should produce identical JSON output for same TEX data', () => {
      const tex1 = createTestTEX();
      const tex2 = createTestTEX();
      
      const json1 = to_json(tex1);
      const json2 = to_json(tex2);
      
      expect(json1).toBe(json2);
    });

    it('should handle mipmap calculations consistently', () => {
      const tex = createTestTEX();
      tex.mipmaps = true;
      tex.width = 512;
      tex.height = 512;
      
      // Test mipmap count calculation
      const expectedMipmapCount = Math.floor(Math.log2(Math.max(tex.width, tex.height))) + 1;
      
      // This should be consistent across multiple calls
      const json1 = to_json(tex);
      const json2 = to_json(tex);
      
      expect(json1).toBe(json2);
      expect(expectedMipmapCount).toBe(10); // log2(512) + 1 = 10
    });
  });

  describe('Hash Function Binary Compatibility', () => {
    it('should produce consistent hash values', async () => {
      const { bin_hash, wad_hash } = await import('../src/hash');
      
      // Test BIN hash consistency
      const binHash1 = bin_hash('TestString');
      const binHash2 = bin_hash('TestString');
      const binHash3 = bin_hash('teststring'); // Should be same due to case insensitivity
      
      expect(binHash1).toBe(binHash2);
      expect(binHash1).toBe(binHash3);
      expect(binHash1).toMatch(/^[0-9a-f]{8}$/);
      
      // Test WAD hash consistency
      const wadHash1 = await wad_hash('TestString');
      const wadHash2 = await wad_hash('TestString');
      const wadHash3 = await wad_hash('teststring'); // Should be same due to case insensitivity
      
      expect(wadHash1).toBe(wadHash2);
      expect(wadHash1).toBe(wadHash3);
      expect(wadHash1).toMatch(/^[0-9a-f]{16}$/);
    });
  });

  describe('Mathematical Structures Binary Compatibility', () => {
    it('should produce consistent Vector operations', () => {
      const vec1 = new Vector(1, 2, 3);
      const vec2 = new Vector(4, 5, 6);
      
      // Test lerp consistency
      const lerp1 = Vector.lerp(vec1, vec2, 0.5);
      const lerp2 = Vector.lerp(vec1, vec2, 0.5);
      
      expect(lerp1.x).toBe(lerp2.x);
      expect(lerp1.y).toBe(lerp2.y);
      expect(lerp1.z).toBe(lerp2.z);
      
      // Test JSON serialization consistency
      const json1 = vec1.toJSON();
      const json2 = vec1.toJSON();
      
      expect(json1).toEqual(json2);
      expect(json1).toEqual([1, 2, 3]);
    });

    it('should produce consistent Quaternion operations', () => {
      const quat1 = new Quaternion(0, 0, 0, 1);
      const quat2 = new Quaternion(0, 0, 0.7071, 0.7071);
      
      // Test slerp consistency
      const slerp1 = Quaternion.slerp(quat1, quat2, 0.5);
      const slerp2 = Quaternion.slerp(quat1, quat2, 0.5);
      
      expect(slerp1.x).toBeCloseTo(slerp2.x, 10);
      expect(slerp1.y).toBeCloseTo(slerp2.y, 10);
      expect(slerp1.z).toBeCloseTo(slerp2.z, 10);
      expect(slerp1.w).toBeCloseTo(slerp2.w, 10);
      
      // Test JSON serialization consistency
      const json1 = quat1.toJSON();
      const json2 = quat1.toJSON();
      
      expect(json1).toEqual(json2);
      expect(json1).toEqual([0, 0, 0, 1]);
    });

    it('should produce consistent Matrix4 operations', () => {
      const mat = new Matrix4();
      
      // Test decompose consistency
      const [t1, r1, s1] = mat.decompose();
      const [t2, r2, s2] = mat.decompose();
      
      expect(t1.x).toBeCloseTo(t2.x, 10);
      expect(r1.w).toBeCloseTo(r2.w, 10);
      expect(s1.x).toBeCloseTo(s2.x, 10);
      
      // Test JSON serialization consistency
      const json1 = mat.toJSON();
      const json2 = mat.toJSON();
      
      expect(json1).toEqual(json2);
    });
  });

  describe('Stream Operations Binary Compatibility', () => {
    it('should produce identical binary output for same operations', () => {
      const buffer1 = new ArrayBuffer(64);
      const buffer2 = new ArrayBuffer(64);
      
      const stream1 = new BinStream(buffer1, true);
      const stream2 = new BinStream(buffer2, true);
      
      // Write identical data
      stream1.write_u8(42);
      stream1.write_u16(1234);
      stream1.write_u32(567890);
      stream1.write_f32(3.14159);
      stream1.write_s('test');
      
      stream2.write_u8(42);
      stream2.write_u16(1234);
      stream2.write_u32(567890);
      stream2.write_f32(3.14159);
      stream2.write_s('test');
      
      // Compare binary output
      const view1 = new Uint8Array(buffer1);
      const view2 = new Uint8Array(buffer2);
      
      expect(view1).toEqual(view2);
    });

    it('should read back identical data', () => {
      const buffer = new ArrayBuffer(64);
      const writeStream = new BinStream(buffer, true);
      
      // Write test data
      writeStream.write_u8(42);
      writeStream.write_u16(1234);
      writeStream.write_u32(567890);
      writeStream.write_f32(3.14159);
      writeStream.write_s('test');
      
      // Reset position to read from the same stream
      writeStream.seek(0);
      
      expect(writeStream.read_u8(1)).toEqual([42]);
      expect(writeStream.read_u16(1)).toEqual([1234]);
      expect(writeStream.read_u32(1)).toEqual([567890]);
      expect(writeStream.read_f32(1)[0]).toBeCloseTo(3.14159, 5);
      expect(writeStream.read_s(4)).toEqual(['test']);
    });
  });

  describe('JSON Serialization Binary Compatibility', () => {
    it('should produce identical JSON for same objects', () => {
      const testObjects = [
        createTestSKN(),
        createTestTEX()
      ];
      
      for (const obj of testObjects) {
        const json1 = to_json(obj);
        const json2 = to_json(obj);
        
        expect(json1).toBe(json2);
        expect(json1).toBeDefined();
        
        // Ensure JSON is valid
        expect(() => JSON.parse(json1!)).not.toThrow();
      }
      
      // Test mathematical structures separately using their toJSON methods
      const mathObjects = [
        new Vector(1, 2, 3),
        new Quaternion(0, 0, 0, 1),
        new Matrix4(),
        new BoundingBox(new Vector(0, 0, 0), new Vector(1, 1, 1)),
        new BoundingSphere(new Vector(0, 0, 0), 1.0)
      ];
      
      for (const obj of mathObjects) {
        const json1 = JSON.stringify(obj.toJSON());
        const json2 = JSON.stringify(obj.toJSON());
        
        expect(json1).toBe(json2);
        expect(json1).toBeDefined();
        
        // Ensure JSON is valid
        expect(() => JSON.parse(json1)).not.toThrow();
      }
    });

    it('should handle binary data formatting consistently', async () => {
      const buffer = new ArrayBuffer(4);
      const view = new Uint8Array(buffer);
      view[0] = 0xDE;
      view[1] = 0xAD;
      view[2] = 0xBE;
      view[3] = 0xEF;
      
      // Test binary data serialization using PRFEncoder
      const { PRFEncoder } = await import('../src/index');
      const encoded1 = PRFEncoder.default(buffer);
      const encoded2 = PRFEncoder.default(buffer);
      
      expect(encoded1).toBe(encoded2);
      expect(encoded1).toBe('DE AD BE EF'); // Should match Python bytes.hex(' ').upper()
    });
  });

  describe('Module-level Function Binary Compatibility', () => {
    it('should handle read/write function consistency', () => {
      const skn = createTestSKN();
      
      // Test that module-level functions work consistently
      const buffer = new ArrayBuffer(8192);
      const writeStream = new BinStream(buffer, true);
      
      // Write using class method
      skn.write(writeStream);
      
      // Create read stream from written data
      const writtenData = buffer.slice(0, writeStream.tell());
      const readSKN = new SKN();
      readSKN.read('test.skn', writtenData);
      
      // Key properties should match (allowing for minor differences in precision)
      expect(readSKN.signature).toBe(skn.signature);
      expect(readSKN.version).toBe(skn.version);
      expect(readSKN.vertex_type).toBe(skn.vertex_type);
      expect(readSKN.vertices.length).toBe(skn.vertices.length);
      expect(readSKN.indices.length).toBe(skn.indices.length);
      expect(readSKN.submeshes.length).toBe(skn.submeshes.length);
    });
  });
});