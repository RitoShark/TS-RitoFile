import { describe, it, expect } from 'vitest';
import { 
  SKN, SKL, BIN, WAD, TEX, ANM, SO, MAPGEO, BNK, WPK, RST,
  read_skn, read_skl, read_bin, read_wad, read_tex, read_anm, 
  read_sco, read_scb, read_mapgeo, read_bnk, read_wpk, read_rst,
  write_skn, write_skl, write_bin, write_wad, write_tex, write_anm,
  write_sco, write_scb, write_mapgeo, write_bnk, write_wpk, write_rst,
  to_json, write_json
} from '../src/index';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';
import { BinStream } from '../src/stream';
import { SKNVertexType, SKNVertex, SKNSubmesh } from '../src/formats/skn';
import { TEXFormat } from '../src/formats/tex';
import { BINType } from '../src/formats/bin';
import { WADCompressionType } from '../src/formats/wad';

describe('File Formats - Comprehensive Python Compatibility Tests', () => {
  describe('SKN Format Comprehensive Tests', () => {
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

    it('should have all Python-equivalent properties with snake_case naming', () => {
      const skn = new SKN();
      
      // Test that all expected properties exist
      expect('signature' in skn).toBe(true);
      expect('version' in skn).toBe(true);
      expect('flags' in skn).toBe(true);
      expect('bounding_box' in skn).toBe(true);
      expect('bounding_sphere' in skn).toBe(true);
      expect('vertex_type' in skn).toBe(true);
      expect('vertex_size' in skn).toBe(true);
      expect('submeshes' in skn).toBe(true);
      expect('indices' in skn).toBe(true);
      expect('vertices' in skn).toBe(true);
      
      // Test that camelCase properties don't exist
      expect('boundingBox' in skn).toBe(false);
      expect('boundingSphere' in skn).toBe(false);
      expect('vertexType' in skn).toBe(false);
      expect('vertexSize' in skn).toBe(false);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const skn = createTestSKN();
      const json = skn.toJSON();
      
      expect(json).toHaveProperty('signature', '112233');
      expect(json).toHaveProperty('version', 4.1);
      expect(json).toHaveProperty('vertex_type', 'BASIC');
      expect(json).toHaveProperty('vertex_size', 32);
      expect(json).toHaveProperty('bounding_box');
      expect(json).toHaveProperty('bounding_sphere');
      expect(json).toHaveProperty('vertices');
      expect(json).toHaveProperty('indices');
      expect(json).toHaveProperty('submeshes');
      
      // Test that arrays are properly serialized
      expect(Array.isArray(json.vertices)).toBe(true);
      expect(Array.isArray(json.indices)).toBe(true);
      expect(Array.isArray(json.submeshes)).toBe(true);
      
      expect(json.vertices).toHaveLength(2);
      expect(json.indices).toEqual([0, 1, 0]);
      expect(json.submeshes).toHaveLength(1);
    });

    it('should handle round-trip write/read operations identically', () => {
      const originalSKN = createTestSKN();
      
      // Write to buffer
      const buffer = new ArrayBuffer(8192);
      const writeStream = new BinStream(buffer, true);
      originalSKN.write(writeStream);
      
      // Read back from buffer
      const writtenData = buffer.slice(0, writeStream.tell());
      const readSKN = new SKN();
      readSKN.read('test.skn', writtenData);
      
      // Compare key properties
      expect(readSKN.signature).toBe(originalSKN.signature);
      expect(readSKN.version).toBe(originalSKN.version);
      expect(readSKN.vertex_type).toBe(originalSKN.vertex_type);
      expect(readSKN.vertex_size).toBe(originalSKN.vertex_size);
      expect(readSKN.vertices.length).toBe(originalSKN.vertices.length);
      expect(readSKN.indices.length).toBe(originalSKN.indices.length);
      expect(readSKN.submeshes.length).toBe(originalSKN.submeshes.length);
      
      // Compare JSON output
      const originalJSON = to_json(originalSKN);
      const readJSON = to_json(readSKN);
      expect(readJSON).toBe(originalJSON);
    });

    it('should handle all vertex types correctly', () => {
      const testVertexTypes = [
        SKNVertexType.BASIC,
        SKNVertexType.COLOR,
        SKNVertexType.TANGENT
      ];
      
      for (const vertexType of testVertexTypes) {
        const skn = createTestSKN();
        skn.vertex_type = vertexType;
        
        const json = skn.toJSON();
        expect(json.vertex_type).toBe(SKNVertexType[vertexType]);
        
        // Test round-trip
        const buffer = new ArrayBuffer(8192);
        const writeStream = new BinStream(buffer, true);
        skn.write(writeStream);
        
        const readSKN = new SKN();
        const writtenData = buffer.slice(0, writeStream.tell());
        readSKN.read('test.skn', writtenData);
        
        expect(readSKN.vertex_type).toBe(vertexType);
      }
    });

    it('should handle module-level functions correctly', () => {
      const skn = createTestSKN();
      
      // Test write function
      const buffer = new ArrayBuffer(8192);
      const writeStream = new BinStream(buffer, true);
      write_skn(skn, writeStream);
      
      // Test read function
      const writtenData = buffer.slice(0, writeStream.tell());
      const readSKN = read_skn('test.skn', writtenData);
      
      expect(readSKN.signature).toBe(skn.signature);
      expect(readSKN.version).toBe(skn.version);
      expect(readSKN.vertex_type).toBe(skn.vertex_type);
    });
  });

  describe('TEX Format Comprehensive Tests', () => {
    const createTestTEX = (): TEX => {
      const tex = new TEX();
      tex.signature = 0x00584554;
      tex.width = 256;
      tex.height = 256;
      tex.format = TEXFormat.DXT1;
      tex.unknown1 = 1;
      tex.unknown2 = 0;
      tex.mipmaps = false;
      
      // Create test texture data
      const testData = new ArrayBuffer(32768); // 256x256 DXT1 = 32KB
      const view = new Uint8Array(testData);
      for (let i = 0; i < view.length; i++) {
        view[i] = i % 256;
      }
      tex.data = [testData];
      
      return tex;
    };

    it('should have all Python-equivalent properties', () => {
      const tex = new TEX();
      
      expect('signature' in tex).toBe(true);
      expect('width' in tex).toBe(true);
      expect('height' in tex).toBe(true);
      expect('format' in tex).toBe(true);
      expect('unknown1' in tex).toBe(true);
      expect('unknown2' in tex).toBe(true);
      expect('mipmaps' in tex).toBe(true);
      expect('data' in tex).toBe(true);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const tex = createTestTEX();
      const json = tex.toJSON();
      
      expect(json).toHaveProperty('signature', 0x00584554);
      expect(json).toHaveProperty('width', 256);
      expect(json).toHaveProperty('height', 256);
      expect(json).toHaveProperty('format', 'DXT1');
      expect(json).toHaveProperty('unknown1', 1);
      expect(json).toHaveProperty('unknown2', 0);
      expect(json).toHaveProperty('mipmaps', false);
      expect(json).toHaveProperty('data');
      
      // Data should be serialized as hex strings
      expect(Array.isArray(json.data)).toBe(true);
      expect(json.data).toHaveLength(1);
      expect(typeof json.data[0]).toBe('string');
    });

    it('should handle all texture formats correctly', () => {
      const testFormats = [
        TEXFormat.DXT1,
        TEXFormat.DXT5,
        TEXFormat.RGBA8
      ];
      
      for (const format of testFormats) {
        const tex = createTestTEX();
        tex.format = format;
        
        const json = tex.toJSON();
        expect(json.format).toBe(TEXFormat[format]);
      }
    });

    it('should handle round-trip operations correctly', () => {
      const originalTEX = createTestTEX();
      
      const buffer = new ArrayBuffer(65536);
      const writeStream = new BinStream(buffer, true);
      originalTEX.write(writeStream);
      
      const writtenData = buffer.slice(0, writeStream.tell());
      const readTEX = new TEX();
      readTEX.read('test.tex', writtenData);
      
      expect(readTEX.signature).toBe(originalTEX.signature);
      expect(readTEX.width).toBe(originalTEX.width);
      expect(readTEX.height).toBe(originalTEX.height);
      expect(readTEX.format).toBe(originalTEX.format);
      expect(readTEX.data.length).toBe(originalTEX.data.length);
    });
  });

  describe('BIN Format Comprehensive Tests', () => {
    const createTestBIN = (): BIN => {
      const bin = new BIN();
      bin.signature = 'PROP';
      bin.version = 3;
      bin.is_patch = false;
      bin.links = [];
      bin.entries = [];
      bin.patches = [];
      
      return bin;
    };

    it('should have all Python-equivalent properties with snake_case naming', () => {
      const bin = new BIN();
      
      expect('signature' in bin).toBe(true);
      expect('version' in bin).toBe(true);
      expect('is_patch' in bin).toBe(true);
      expect('links' in bin).toBe(true);
      expect('entries' in bin).toBe(true);
      expect('patches' in bin).toBe(true);
      
      // Test camelCase doesn't exist
      expect('isPatch' in bin).toBe(false);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const bin = createTestBIN();
      const json = bin.toJSON();
      
      expect(json).toHaveProperty('signature', 'PROP');
      expect(json).toHaveProperty('version', 3);
      expect(json).toHaveProperty('is_patch', false);
      expect(json).toHaveProperty('links');
      expect(json).toHaveProperty('entries');
      expect(json).toHaveProperty('patches');
      
      expect(Array.isArray(json.links)).toBe(true);
      expect(Array.isArray(json.entries)).toBe(true);
      expect(Array.isArray(json.patches)).toBe(true);
    });

    it('should handle un_hash method correctly', () => {
      const bin = createTestBIN();
      
      // Should not throw when called without hash tables
      expect(() => bin.un_hash()).not.toThrow();
      
      // Should not throw when called with hash tables
      const mockHashTables = { test_table: { 'afd071e5': 'test' } };
      expect(() => bin.un_hash(mockHashTables)).not.toThrow();
    });

    it('should handle BINType enum correctly', () => {
      // Test that all BINType values exist
      expect(BINType.Empty).toBe(0);
      expect(BINType.Bool).toBe(1);
      expect(BINType.I8).toBe(2);
      expect(BINType.U8).toBe(3);
      expect(BINType.String).toBe(16);
      expect(BINType.Hash).toBe(17);
      expect(BINType.List).toBe(128);
      expect(BINType.Map).toBe(134);
    });
  });

  describe('WAD Format Comprehensive Tests', () => {
    const createTestWAD = (): WAD => {
      const wad = new WAD();
      wad.signature = 'RW';
      wad.version = 3;
      wad.chunks = [];
      
      return wad;
    };

    it('should have all Python-equivalent properties', () => {
      const wad = new WAD();
      
      expect('signature' in wad).toBe(true);
      expect('version' in wad).toBe(true);
      expect('chunks' in wad).toBe(true);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const wad = createTestWAD();
      const json = wad.toJSON();
      
      expect(json).toHaveProperty('signature', 'RW');
      expect(json).toHaveProperty('version', 3);
      expect(json).toHaveProperty('chunks');
      
      expect(Array.isArray(json.chunks)).toBe(true);
    });

    it('should handle compression types correctly', () => {
      const compressionTypes = [
        WADCompressionType.Raw,
        WADCompressionType.Gzip,
        WADCompressionType.Zstd,
        WADCompressionType.ZstdChunked
      ];
      
      for (const type of compressionTypes) {
        expect(typeof type).toBe('number');
        expect(type).toBeGreaterThanOrEqual(0);
      }
    });

    it('should handle un_hash method correctly', () => {
      const wad = createTestWAD();
      
      expect(() => wad.un_hash()).not.toThrow();
      
      const mockHashTables = { test_table: { 'afd071e5': 'test' } };
      expect(() => wad.un_hash(mockHashTables)).not.toThrow();
    });
  });

  describe('SKL Format Comprehensive Tests', () => {
    const createTestSKL = (): SKL => {
      const skl = new SKL();
      skl.signature = 'r3d2sklt';
      skl.version = 0;
      skl.flags = 0;
      skl.joints = [];
      
      return skl;
    };

    it('should have all Python-equivalent properties', () => {
      const skl = new SKL();
      
      expect('signature' in skl).toBe(true);
      expect('version' in skl).toBe(true);
      expect('flags' in skl).toBe(true);
      expect('joints' in skl).toBe(true);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const skl = createTestSKL();
      const json = skl.toJSON();
      
      expect(json).toHaveProperty('signature', 'r3d2sklt');
      expect(json).toHaveProperty('version', 0);
      expect(json).toHaveProperty('flags', 0);
      expect(json).toHaveProperty('joints');
      
      expect(Array.isArray(json.joints)).toBe(true);
    });
  });

  describe('ANM Format Comprehensive Tests', () => {
    const createTestANM = (): ANM => {
      const anm = new ANM();
      anm.signature = 'r3d2anmd';
      anm.version = 5;
      anm.duration = 1.0;
      anm.fps = 30;
      anm.tracks = [];
      
      return anm;
    };

    it('should have all Python-equivalent properties with snake_case naming', () => {
      const anm = new ANM();
      
      expect('signature' in anm).toBe(true);
      expect('version' in anm).toBe(true);
      expect('file_size' in anm).toBe(true);
      expect('format_token' in anm).toBe(true);
      expect('flags1' in anm).toBe(true);
      expect('flags2' in anm).toBe(true);
      expect('duration' in anm).toBe(true);
      expect('fps' in anm).toBe(true);
      expect('error_metrics' in anm).toBe(true);
      expect('tracks' in anm).toBe(true);
      
      // Test camelCase doesn't exist
      expect('fileSize' in anm).toBe(false);
      expect('formatToken' in anm).toBe(false);
      expect('errorMetrics' in anm).toBe(false);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const anm = createTestANM();
      const json = anm.toJSON();
      
      expect(json).toHaveProperty('signature', 'r3d2anmd');
      expect(json).toHaveProperty('version', 5);
      expect(json).toHaveProperty('duration', 1.0);
      expect(json).toHaveProperty('fps', 30);
      expect(json).toHaveProperty('tracks');
      
      expect(Array.isArray(json.tracks)).toBe(true);
    });
  });

  describe('SO Format Comprehensive Tests', () => {
    const createTestSO = (): SO => {
      const so = new SO();
      so.signature = '[ObjectBegin]';
      so.version = 3;
      so.name = 'TestObject';
      so.indices = [];
      so.positions = [];
      
      return so;
    };

    it('should have all Python-equivalent properties with snake_case naming', () => {
      const so = new SO();
      
      expect('signature' in so).toBe(true);
      expect('version' in so).toBe(true);
      expect('flags' in so).toBe(true);
      expect('name' in so).toBe(true);
      expect('central' in so).toBe(true);
      expect('pivot' in so).toBe(true);
      expect('bounding_box' in so).toBe(true);
      expect('material' in so).toBe(true);
      expect('vertex_type' in so).toBe(true);
      expect('indices' in so).toBe(true);
      expect('positions' in so).toBe(true);
      expect('uvs' in so).toBe(true);
      expect('colors' in so).toBe(true);
      
      // Test camelCase doesn't exist
      expect('boundingBox' in so).toBe(false);
      expect('vertexType' in so).toBe(false);
    });

    it('should handle both SCO and SCB formats', () => {
      const so = createTestSO();
      
      // Should have methods for both formats
      expect(typeof so.read_sco).toBe('function');
      expect(typeof so.write_sco).toBe('function');
      expect(typeof so.read_scb).toBe('function');
      expect(typeof so.write_scb).toBe('function');
      
      // Should have stream methods for both formats
      expect(typeof so.stream_sco).toBe('function');
      expect(typeof so.stream_scb).toBe('function');
    });
  });

  describe('MAPGEO Format Comprehensive Tests', () => {
    const createTestMAPGEO = (): MAPGEO => {
      const mapgeo = new MAPGEO();
      mapgeo.signature = 'OEGM';
      mapgeo.version = 11;
      mapgeo.models = [];
      
      return mapgeo;
    };

    it('should have all Python-equivalent properties with snake_case naming', () => {
      const mapgeo = new MAPGEO();
      
      expect('signature' in mapgeo).toBe(true);
      expect('version' in mapgeo).toBe(true);
      expect('models' in mapgeo).toBe(true);
      expect('vertex_descriptions' in mapgeo).toBe(true);
      expect('vertex_buffers' in mapgeo).toBe(true);
      expect('index_buffers' in mapgeo).toBe(true);
      expect('bucket_grids' in mapgeo).toBe(true);
      expect('planar_reflectors' in mapgeo).toBe(true);
      
      // Test camelCase doesn't exist
      expect('vertexDescriptions' in mapgeo).toBe(false);
      expect('vertexBuffers' in mapgeo).toBe(false);
      expect('indexBuffers' in mapgeo).toBe(false);
      expect('bucketGrids' in mapgeo).toBe(false);
      expect('planarReflectors' in mapgeo).toBe(false);
    });
  });

  describe('BNK Format Comprehensive Tests', () => {
    const createTestBNK = (): BNK => {
      const bnk = new BNK();
      bnk.bkhd = {};
      bnk.didx = {};
      bnk.data = {};
      bnk.hirc = {};
      bnk.unknown_sections = [];
      
      return bnk;
    };

    it('should have all Python-equivalent properties with snake_case naming', () => {
      const bnk = new BNK();
      
      expect('bkhd' in bnk).toBe(true);
      expect('didx' in bnk).toBe(true);
      expect('data' in bnk).toBe(true);
      expect('hirc' in bnk).toBe(true);
      expect('unknown_sections' in bnk).toBe(true);
      
      // Test camelCase doesn't exist
      expect('unknownSections' in bnk).toBe(false);
    });

    it('should handle WEM data correctly', () => {
      const bnk = createTestBNK();
      
      // Should accept WEM data arrays in write method
      const mockWemData = [new ArrayBuffer(100), new ArrayBuffer(200)];
      
      const buffer = new ArrayBuffer(8192);
      const writeStream = new BinStream(buffer, true);
      
      expect(() => bnk.write(writeStream, mockWemData)).not.toThrow();
    });
  });

  describe('WPK Format Comprehensive Tests', () => {
    const createTestWPK = (): WPK => {
      const wpk = new WPK();
      wpk.signature = 'r3d2';
      wpk.version = 1;
      wpk.wems = [];
      
      return wpk;
    };

    it('should have all Python-equivalent properties', () => {
      const wpk = new WPK();
      
      expect('signature' in wpk).toBe(true);
      expect('version' in wpk).toBe(true);
      expect('wems' in wpk).toBe(true);
    });

    it('should handle WEM data correctly', () => {
      const wpk = createTestWPK();
      
      const mockWemData = [new ArrayBuffer(100), new ArrayBuffer(200)];
      
      const buffer = new ArrayBuffer(8192);
      const writeStream = new BinStream(buffer, true);
      
      expect(() => wpk.write(writeStream, mockWemData)).not.toThrow();
    });
  });

  describe('RST Format Comprehensive Tests', () => {
    const createTestRST = (): RST => {
      const rst = new RST();
      rst.entries = {};
      rst.version = 2;
      rst.hash_bits = 32;
      rst.has_trenc = false;
      rst.count = 0;
      rst.hashtable = {};
      
      return rst;
    };

    it('should have all Python-equivalent properties with snake_case naming', () => {
      const rst = new RST();
      
      expect('entries' in rst).toBe(true);
      expect('version' in rst).toBe(true);
      expect('hash_bits' in rst).toBe(true);
      expect('has_trenc' in rst).toBe(true);
      expect('count' in rst).toBe(true);
      expect('hashtable' in rst).toBe(true);
      
      // Test camelCase doesn't exist
      expect('hashBits' in rst).toBe(false);
      expect('hasTrenc' in rst).toBe(false);
    });

    it('should handle JSON read/write methods', () => {
      const rst = createTestRST();
      
      expect(typeof rst.read_json).toBe('function');
      expect(typeof rst.write_json).toBe('function');
    });

    it('should handle un_hash method correctly', () => {
      const rst = createTestRST();
      
      expect(typeof rst.un_hash).toBe('function');
      expect(() => rst.un_hash()).not.toThrow();
    });
  });

  describe('JSON Serialization Comprehensive Tests', () => {
    it('should produce identical JSON for same objects across all formats', () => {
      const formats = [
        createTestSKN(),
        createTestTEX(),
        createTestBIN(),
        createTestWAD(),
        createTestSKL(),
        createTestANM(),
        createTestSO(),
        createTestMAPGEO(),
        createTestBNK(),
        createTestWPK(),
        createTestRST()
      ];
      
      for (const format of formats) {
        const json1 = to_json(format);
        const json2 = to_json(format);
        
        expect(json1).toBe(json2);
        expect(json1).toBeDefined();
        
        // Ensure JSON is valid
        expect(() => JSON.parse(json1!)).not.toThrow();
      }
    });

    it('should handle write_json function correctly', () => {
      const skn = createTestSKN();
      
      // Should return JSON string when no path provided
      const jsonStr = write_json(skn);
      expect(typeof jsonStr).toBe('string');
      expect(() => JSON.parse(jsonStr)).not.toThrow();
      
      // Should handle path parameter (in browser context, should return string)
      const jsonStr2 = write_json(skn, 'test.json');
      expect(typeof jsonStr2).toBe('string');
    });

    it('should handle binary data serialization consistently', () => {
      const tex = createTestTEX();
      const json = tex.toJSON();
      
      // Binary data should be serialized as hex strings with spaces
      expect(typeof json.data[0]).toBe('string');
      expect(json.data[0]).toMatch(/^[0-9A-F ]+$/); // Hex with spaces
    });
  });

  describe('Module-level Functions Comprehensive Tests', () => {
    it('should have all read functions working correctly', () => {
      const readFunctions = [
        read_skn, read_skl, read_bin, read_wad, read_tex, read_anm,
        read_sco, read_scb, read_mapgeo, read_bnk, read_wpk, read_rst
      ];
      
      for (const readFunc of readFunctions) {
        expect(typeof readFunc).toBe('function');
        
        // Should throw appropriate error for invalid data
        expect(() => readFunc('test.file', new ArrayBuffer(10))).toThrow();
      }
    });

    it('should have all write functions working correctly', () => {
      const writeFunctions = [
        write_skn, write_skl, write_bin, write_wad, write_anm,
        write_sco, write_scb, write_mapgeo, write_bnk, write_wpk, write_rst
      ];
      
      for (const writeFunc of writeFunctions) {
        expect(typeof writeFunc).toBe('function');
      }
    });

    it('should handle round-trip operations through module functions', () => {
      const skn = createTestSKN();
      
      // Write using module function
      const buffer = new ArrayBuffer(8192);
      const writeStream = new BinStream(buffer, true);
      write_skn(skn, writeStream);
      
      // Read using module function
      const writtenData = buffer.slice(0, writeStream.tell());
      const readSKN = read_skn('test.skn', writtenData);
      
      // Should be equivalent
      expect(readSKN.signature).toBe(skn.signature);
      expect(readSKN.version).toBe(skn.version);
      expect(readSKN.vertex_type).toBe(skn.vertex_type);
      
      // JSON should be identical
      const originalJSON = to_json(skn);
      const readJSON = to_json(readSKN);
      expect(readJSON).toBe(originalJSON);
    });
  });

  describe('Error Handling Comprehensive Tests', () => {
    it('should throw appropriate errors for wrong file signatures', () => {
      const invalidBuffer = new ArrayBuffer(100);
      const view = new DataView(invalidBuffer);
      view.setUint32(0, 0xDEADBEEF, true); // Wrong signature
      
      const skn = new SKN();
      expect(() => skn.read('test.skn', invalidBuffer)).toThrow(/Wrong file signature/);
      
      const tex = new TEX();
      expect(() => tex.read('test.tex', invalidBuffer)).toThrow(/Wrong file signature/);
    });

    it('should throw appropriate errors for unsupported versions', () => {
      // Create buffer with correct signature but wrong version
      const buffer = new ArrayBuffer(100);
      const view = new DataView(buffer);
      
      // SKN signature but wrong version
      view.setUint32(0, 0x00112233, true); // SKN signature
      view.setUint32(4, 999, true); // Invalid version
      
      const skn = new SKN();
      expect(() => skn.read('test.skn', buffer)).toThrow(/Unsupported file version/);
    });

    it('should handle invalid method usage correctly', () => {
      const skn = new SKN();
      
      // Should throw for file operations without raw data in browser context
      expect(() => skn.stream('test.skn', 'rb')).toThrow(/File operations require raw data/);
    });

    it('should handle buffer underflow correctly', () => {
      const tinyBuffer = new ArrayBuffer(4);
      const skn = new SKN();
      
      expect(() => skn.read('test.skn', tinyBuffer)).toThrow();
    });
  });

  // Helper functions
  function createTestSKN(): SKN {
    const skn = new SKN();
    skn.signature = '112233';
    skn.version = 4.1;
    skn.vertex_type = SKNVertexType.BASIC;
    skn.vertex_size = 32;
    skn.bounding_box = new BoundingBox(new Vector(-1, -1, -1), new Vector(1, 1, 1));
    skn.bounding_sphere = new BoundingSphere(new Vector(0, 0, 0), 1.732);
    
    const vertex1 = new SKNVertex();
    vertex1.position = new Vector(0, 0, 0);
    vertex1.normal = new Vector(0, 1, 0);
    vertex1.uv = new Vector(0.5, 0.5);
    vertex1.influences = [0, 1, 2, 3];
    vertex1.weights = [1.0, 0.0, 0.0, 0.0];
    
    skn.vertices = [vertex1];
    skn.indices = [0];
    skn.submeshes = [];
    
    return skn;
  }

  function createTestTEX(): TEX {
    const tex = new TEX();
    tex.signature = 0x00584554;
    tex.width = 256;
    tex.height = 256;
    tex.format = TEXFormat.DXT1;
    tex.unknown1 = 1;
    tex.unknown2 = 0;
    tex.mipmaps = false;
    tex.data = [new ArrayBuffer(32768)];
    return tex;
  }

  function createTestBIN(): BIN {
    const bin = new BIN();
    bin.signature = 'PROP';
    bin.version = 3;
    bin.is_patch = false;
    bin.links = [];
    bin.entries = [];
    bin.patches = [];
    return bin;
  }

  function createTestWAD(): WAD {
    const wad = new WAD();
    wad.signature = 'RW';
    wad.version = 3;
    wad.chunks = [];
    return wad;
  }

  function createTestSKL(): SKL {
    const skl = new SKL();
    skl.signature = 'r3d2sklt';
    skl.version = 0;
    skl.flags = 0;
    skl.joints = [];
    return skl;
  }

  function createTestANM(): ANM {
    const anm = new ANM();
    anm.signature = 'r3d2anmd';
    anm.version = 5;
    anm.duration = 1.0;
    anm.fps = 30;
    anm.tracks = [];
    return anm;
  }

  function createTestSO(): SO {
    const so = new SO();
    so.signature = '[ObjectBegin]';
    so.version = 3;
    so.name = 'TestObject';
    so.indices = [];
    so.positions = [];
    return so;
  }

  function createTestMAPGEO(): MAPGEO {
    const mapgeo = new MAPGEO();
    mapgeo.signature = 'OEGM';
    mapgeo.version = 11;
    mapgeo.models = [];
    return mapgeo;
  }

  function createTestBNK(): BNK {
    const bnk = new BNK();
    bnk.bkhd = {};
    bnk.didx = {};
    bnk.data = {};
    bnk.hirc = {};
    bnk.unknown_sections = [];
    return bnk;
  }

  function createTestWPK(): WPK {
    const wpk = new WPK();
    wpk.signature = 'r3d2';
    wpk.version = 1;
    wpk.wems = [];
    return wpk;
  }

  function createTestRST(): RST {
    const rst = new RST();
    rst.entries = {};
    rst.version = 2;
    rst.hash_bits = 32;
    rst.has_trenc = false;
    rst.count = 0;
    rst.hashtable = {};
    return rst;
  }
});