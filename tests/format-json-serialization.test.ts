import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { toJson, writeJson, PRFEncoder } from '../src/index';
import { SKL, SKLJoint } from '../src/formats/skl';
import { SKN, SKNVertex, SKNSubmesh, SKNVertexType } from '../src/formats/skn';
import { SO, SOFlag } from '../src/formats/so';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';
import * as fs from 'fs';
import * as path from 'path';

describe('Format Class JSON Serialization', () => {
  const testOutputDir = path.join(__dirname, 'output');

  beforeEach(() => {
    // Ensure test output directory exists
    if (!fs.existsSync(testOutputDir)) {
      fs.mkdirSync(testOutputDir, { recursive: true });
    }
  });

  afterEach(() => {
    // Clean up test files
    if (fs.existsSync(testOutputDir)) {
      try {
        const files = fs.readdirSync(testOutputDir);
        files.forEach(file => {
          const filePath = path.join(testOutputDir, file);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        });
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  });

  describe('SKL JSON Serialization', () => {
    it('should serialize SKL with joints correctly', () => {
      const skl = new SKL();
      skl.signature = '0x22FD4FC3';
      skl.version = 0;
      skl.fileSize = 1024;
      skl.flags = 0;
      skl.name = 'TestSkeleton';
      skl.asset = 'TestAsset';
      
      // Create a test joint
      const joint = new SKLJoint();
      joint.id = 0;
      joint.name = 'root';
      joint.binHash = 'deadbeef';
      joint.parent = -1;
      joint.hash = 12345;
      joint.radius = 1.5;
      joint.flags = 0;
      joint.localTranslate = new Vector(0, 0, 0);
      joint.localRotate = new Quaternion(0, 0, 0, 1);
      joint.localScale = new Vector(1, 1, 1);
      joint.ibindTranslate = new Vector(0, 0, 0);
      joint.ibindRotate = new Quaternion(0, 0, 0, 1);
      joint.ibindScale = new Vector(1, 1, 1);
      
      skl.joints = [joint];
      skl.influences = [0];

      const jsonData = PRFEncoder.encode(skl);
      
      expect(jsonData).toHaveProperty('signature', '0x22FD4FC3');
      expect(jsonData).toHaveProperty('version', 0);
      expect(jsonData).toHaveProperty('fileSize', 1024);
      expect(jsonData).toHaveProperty('name', 'TestSkeleton');
      expect(jsonData).toHaveProperty('asset', 'TestAsset');
      expect(jsonData).toHaveProperty('joints');
      expect(jsonData.joints).toHaveLength(1);
      expect(jsonData.joints[0]).toHaveProperty('name', 'root');
      expect(jsonData.joints[0]).toHaveProperty('localTranslate', [0, 0, 0]);
      expect(jsonData.joints[0]).toHaveProperty('localRotate', [0, 0, 0, 1]);
      expect(jsonData).toHaveProperty('influences', [0]);
    });

    it('should handle SKL with binary data in joints', () => {
      const skl = new SKL();
      const joint = new SKLJoint();
      joint.name = 'test_joint';
      joint.localTranslate = new Vector(1.5, 2.5, 3.5);
      
      skl.joints = [joint];

      const jsonString = toJson(skl);
      expect(jsonString).toBeDefined();
      
      const parsed = JSON.parse(jsonString!);
      expect(parsed.joints[0].localTranslate).toEqual([1.5, 2.5, 3.5]);
    });
  });

  describe('SKN JSON Serialization', () => {
    it('should serialize SKN with vertices and submeshes correctly', () => {
      const skn = new SKN();
      skn.signature = '0x00112233';
      skn.version = 4.1;
      skn.flags = 0;
      skn.vertexType = SKNVertexType.BASIC;
      skn.vertexSize = 32;
      
      // Create bounding box and sphere
      skn.boundingBox = new BoundingBox(
        new Vector(-1, -1, -1),
        new Vector(1, 1, 1)
      );
      skn.boundingSphere = new BoundingSphere(
        new Vector(0, 0, 0),
        1.0
      );
      
      // Create a submesh
      const submesh = new SKNSubmesh();
      submesh.name = 'TestSubmesh';
      submesh.binHash = 'abcd1234';
      submesh.vertexStart = 0;
      submesh.vertexCount = 1;
      submesh.indexStart = 0;
      submesh.indexCount = 3;
      skn.submeshes = [submesh];
      
      // Create a vertex
      const vertex = new SKNVertex();
      vertex.position = new Vector(0, 1, 0);
      vertex.influences = [0, 1, 2, 3];
      vertex.weights = [1.0, 0.0, 0.0, 0.0];
      vertex.normal = new Vector(0, 1, 0);
      vertex.uv = new Vector(0.5, 0.5);
      skn.vertices = [vertex];
      
      skn.indices = [0, 1, 2];

      const jsonData = PRFEncoder.encode(skn);
      
      expect(jsonData).toHaveProperty('signature', '0x00112233');
      expect(jsonData).toHaveProperty('version', 4.1);
      expect(jsonData).toHaveProperty('vertexType', 'BASIC');
      expect(jsonData).toHaveProperty('boundingBox');
      expect(jsonData.boundingBox).toHaveProperty('min', [-1, -1, -1]);
      expect(jsonData.boundingBox).toHaveProperty('max', [1, 1, 1]);
      expect(jsonData).toHaveProperty('boundingSphere');
      expect(jsonData.boundingSphere).toHaveProperty('point', [0, 0, 0]);
      expect(jsonData.boundingSphere).toHaveProperty('radius', 1.0);
      expect(jsonData).toHaveProperty('submeshes');
      expect(jsonData.submeshes).toHaveLength(1);
      expect(jsonData.submeshes[0]).toHaveProperty('name', 'TestSubmesh');
      expect(jsonData).toHaveProperty('vertices');
      expect(jsonData.vertices).toHaveLength(1);
      expect(jsonData.vertices[0]).toHaveProperty('position', [0, 1, 0]);
      expect(jsonData.vertices[0]).toHaveProperty('influences', [0, 1, 2, 3]);
      expect(jsonData.vertices[0]).toHaveProperty('weights', [1.0, 0.0, 0.0, 0.0]);
      expect(jsonData).toHaveProperty('indices', [0, 1, 2]);
    });

    it('should handle SKN with color and tangent vertex types', () => {
      const skn = new SKN();
      skn.vertexType = SKNVertexType.TANGENT;
      
      const vertex = new SKNVertex();
      vertex.position = new Vector(1, 2, 3);
      vertex.color = [255, 128, 64, 255];
      vertex.tangent = new Vector(1, 0, 0, 1);
      skn.vertices = [vertex];

      const jsonData = PRFEncoder.encode(skn);
      
      expect(jsonData.vertexType).toBe('TANGENT');
      expect(jsonData.vertices[0]).toHaveProperty('color', [255, 128, 64, 255]);
      expect(jsonData.vertices[0]).toHaveProperty('tangent', [1, 0, 0, 1]);
    });
  });

  describe('SO JSON Serialization', () => {
    it('should serialize SO with all properties correctly', () => {
      const so = new SO();
      so.signature = '[ObjectBegin]';
      so.version = 3.2;
      so.flags = SOFlag.HasVcp;
      so.name = 'TestObject';
      so.material = 'TestMaterial';
      so.vertexType = 1;
      
      so.central = new Vector(0, 0, 0);
      so.pivot = new Vector(1, 1, 1);
      so.boundingBox = new BoundingBox(
        new Vector(-2, -2, -2),
        new Vector(2, 2, 2)
      );
      
      so.positions = [
        new Vector(0, 0, 0),
        new Vector(1, 0, 0),
        new Vector(0, 1, 0)
      ];
      so.uvs = [
        new Vector(0, 0),
        new Vector(1, 0),
        new Vector(0.5, 1)
      ];
      so.indices = [0, 1, 2];
      so.colors = [[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255]];

      const jsonData = PRFEncoder.encode(so);
      
      expect(jsonData).toHaveProperty('signature', '[ObjectBegin]');
      expect(jsonData).toHaveProperty('version', 3.2);
      expect(jsonData).toHaveProperty('flags', SOFlag.HasVcp);
      expect(jsonData).toHaveProperty('name', 'TestObject');
      expect(jsonData).toHaveProperty('material', 'TestMaterial');
      expect(jsonData).toHaveProperty('central', [0, 0, 0]);
      expect(jsonData).toHaveProperty('pivot', [1, 1, 1]);
      expect(jsonData).toHaveProperty('boundingBox');
      expect(jsonData.boundingBox).toHaveProperty('min', [-2, -2, -2]);
      expect(jsonData.boundingBox).toHaveProperty('max', [2, 2, 2]);
      expect(jsonData).toHaveProperty('positions');
      expect(jsonData.positions).toHaveLength(3);
      expect(jsonData.positions[0]).toEqual([0, 0, 0]);
      expect(jsonData).toHaveProperty('uvs');
      expect(jsonData.uvs).toHaveLength(3);
      expect(jsonData.uvs[0]).toEqual([0, 0]);
      expect(jsonData).toHaveProperty('indices', [0, 1, 2]);
      expect(jsonData).toHaveProperty('colors');
      expect(jsonData.colors).toEqual([[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255]]);
    });
  });

  describe('toJson function', () => {
    it('should return JSON string for supported types', () => {
      const skl = new SKL();
      skl.signature = '0x22FD4FC3';
      skl.version = 0;
      
      const jsonString = toJson(skl);
      expect(jsonString).toBeDefined();
      expect(typeof jsonString).toBe('string');
      
      const parsed = JSON.parse(jsonString!);
      expect(parsed).toHaveProperty('signature', '0x22FD4FC3');
      expect(parsed).toHaveProperty('version', 0);
    });

    it('should return undefined for unsupported types', () => {
      const unsupportedObject = { test: 'value' };
      const result = toJson(unsupportedObject as any);
      expect(result).toBeUndefined();
    });

    it('should use 4-space indentation like Python json.dumps(indent=4)', () => {
      const skl = new SKL();
      skl.signature = '0x22FD4FC3';
      skl.joints = [];
      skl.influences = [];
      
      const jsonString = toJson(skl);
      expect(jsonString).toBeDefined();
      
      // Check for 4-space indentation
      const lines = jsonString!.split('\n');
      const indentedLines = lines.filter(line => line.startsWith('    '));
      expect(indentedLines.length).toBeGreaterThan(0);
      
      // Verify no 2-space indentation (which would indicate wrong formatting)
      const twoSpaceLines = lines.filter(line => line.match(/^  [^ ]/));
      expect(twoSpaceLines.length).toBe(0);
    });

    it('should handle all supported format types', () => {
      const formats = [
        new SKL(),
        new SKN(),
        new SO()
      ];

      formats.forEach(format => {
        const jsonString = toJson(format);
        expect(jsonString).toBeDefined();
        expect(typeof jsonString).toBe('string');
        
        // Should be valid JSON
        expect(() => JSON.parse(jsonString!)).not.toThrow();
      });
    });
  });

  describe('writeJson function', () => {
    it('should write JSON file for supported types', () => {
      const skl = new SKL();
      skl.signature = '0x22FD4FC3';
      skl.version = 0;
      skl.joints = [];
      skl.influences = [];
      
      const outputPath = path.join(testOutputDir, 'test_skl.json');
      
      expect(() => writeJson(outputPath, skl)).not.toThrow();
      expect(fs.existsSync(outputPath)).toBe(true);
      
      const content = fs.readFileSync(outputPath, 'utf8');
      const parsed = JSON.parse(content);
      
      expect(parsed).toHaveProperty('signature', '0x22FD4FC3');
      expect(parsed).toHaveProperty('version', 0);
      expect(parsed).toHaveProperty('joints', []);
      expect(parsed).toHaveProperty('influences', []);
    });

    it('should use 4-space indentation in written files', () => {
      const skn = new SKN();
      skn.signature = '0x00112233';
      skn.submeshes = [];
      skn.vertices = [];
      skn.indices = [];
      
      const outputPath = path.join(testOutputDir, 'test_skn.json');
      writeJson(outputPath, skn);
      
      const content = fs.readFileSync(outputPath, 'utf8');
      const lines = content.split('\n');
      
      // Check for 4-space indentation
      const indentedLines = lines.filter(line => line.startsWith('    '));
      expect(indentedLines.length).toBeGreaterThan(0);
    });

    it('should silently return for unsupported types', () => {
      const unsupportedObject = { test: 'value' };
      const outputPath = path.join(testOutputDir, 'unsupported.json');
      
      expect(() => writeJson(outputPath, unsupportedObject as any)).not.toThrow();
      expect(fs.existsSync(outputPath)).toBe(false);
    });

    it('should handle file write errors gracefully', () => {
      const skl = new SKL();
      const invalidPath = '/invalid/path/that/does/not/exist/test.json';
      
      expect(() => writeJson(invalidPath, skl)).toThrow('Failed to write JSON file');
    });
  });

  describe('Binary Data in JSON Serialization', () => {
    it('should encode binary data as hex strings consistently', () => {
      // Create an object with binary data
      const testObject = {
        name: 'test',
        binaryData: new Uint8Array([0x01, 0x23, 0xAB, 0xCD, 0xEF]),
        nestedObject: {
          moreBinary: new ArrayBuffer(4)
        }
      };
      
      // Fill the ArrayBuffer
      const view = new Uint8Array(testObject.nestedObject.moreBinary);
      view[0] = 0xDE;
      view[1] = 0xAD;
      view[2] = 0xBE;
      view[3] = 0xEF;

      const encoded = PRFEncoder.encode(testObject);
      
      expect(encoded.binaryData).toBe('01 23 AB CD EF');
      expect(encoded.nestedObject.moreBinary).toBe('DE AD BE EF');
    });

    it('should maintain consistency across multiple encodings', () => {
      const binaryData = new Uint8Array([0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88, 0x99, 0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF]);
      
      const encoded1 = PRFEncoder.encode(binaryData);
      const encoded2 = PRFEncoder.encode(binaryData);
      const encoded3 = PRFEncoder.encode(new Uint8Array(binaryData)); // Copy
      
      expect(encoded1).toBe(encoded2);
      expect(encoded2).toBe(encoded3);
      expect(encoded1).toBe('00 11 22 33 44 55 66 77 88 99 AA BB CC DD EE FF');
    });

    it('should handle mixed data types with binary data', () => {
      const complexObject = {
        id: 42,
        name: 'test_object',
        active: true,
        data: new Uint8Array([0xFF, 0x00, 0xFF]),
        metadata: {
          version: 1.0,
          checksum: new ArrayBuffer(2)
        },
        tags: ['tag1', 'tag2'],
        nullValue: null
      };
      
      // Fill the checksum buffer
      const checksumView = new Uint8Array(complexObject.metadata.checksum);
      checksumView[0] = 0xAB;
      checksumView[1] = 0xCD;

      const encoded = PRFEncoder.encode(complexObject);
      
      expect(encoded.id).toBe(42);
      expect(encoded.name).toBe('test_object');
      expect(encoded.active).toBe(true);
      expect(encoded.data).toBe('FF 00 FF');
      expect(encoded.metadata.version).toBe(1.0);
      expect(encoded.metadata.checksum).toBe('AB CD');
      expect(encoded.tags).toEqual(['tag1', 'tag2']);
      expect(encoded.nullValue).toBe(null);
    });
  });

  describe('JSON Format Compatibility', () => {
    it('should produce JSON that matches expected Python format structure', () => {
      const skl = new SKL();
      skl.signature = '0x22FD4FC3';
      skl.version = 0;
      skl.fileSize = 1024;
      skl.joints = [];
      skl.influences = [];
      
      const jsonString = toJson(skl);
      const parsed = JSON.parse(jsonString!);
      
      // Check that all expected fields are present
      expect(parsed).toHaveProperty('signature');
      expect(parsed).toHaveProperty('version');
      expect(parsed).toHaveProperty('fileSize');
      expect(parsed).toHaveProperty('joints');
      expect(parsed).toHaveProperty('influences');
      
      // Check that arrays are properly formatted
      expect(Array.isArray(parsed.joints)).toBe(true);
      expect(Array.isArray(parsed.influences)).toBe(true);
    });

    it('should handle undefined and null values correctly', () => {
      const skl = new SKL();
      skl.signature = '0x22FD4FC3';
      // Leave other fields undefined
      
      const encoded = PRFEncoder.encode(skl);
      
      // Only defined fields should be present
      expect(encoded).toHaveProperty('signature');
      expect(encoded).not.toHaveProperty('version');
      expect(encoded).not.toHaveProperty('fileSize');
      expect(encoded).toHaveProperty('joints', []); // Default empty array
      expect(encoded).toHaveProperty('influences', []); // Default empty array
    });

    it('should preserve numeric precision', () => {
      const vector = new Vector(1.123456789, 2.987654321, 3.555555555);
      const encoded = PRFEncoder.encode(vector);
      
      expect(encoded[0]).toBe(1.123456789);
      expect(encoded[1]).toBe(2.987654321);
      expect(encoded[2]).toBe(3.555555555);
    });
  });
});