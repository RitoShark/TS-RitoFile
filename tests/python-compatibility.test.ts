import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PRFEncoder, toJson, writeJson } from '../src/index';
import { SKL, SKLJoint } from '../src/formats/skl';
import { SKN, SKNVertex, SKNSubmesh, SKNVertexType } from '../src/formats/skn';
import { SO } from '../src/formats/so';
import { Vector, Quaternion, Matrix4 } from '../src/structs';
import * as fs from 'fs';
import * as path from 'path';

describe('Python Compatibility Tests', () => {
  const testOutputDir = path.join(__dirname, 'output');

  beforeEach(() => {
    if (!fs.existsSync(testOutputDir)) {
      fs.mkdirSync(testOutputDir, { recursive: true });
    }
  });

  afterEach(() => {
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

  describe('Binary Data Encoding Compatibility', () => {
    it('should match Python bytes.hex() format exactly', () => {
      // Test cases that match Python behavior:
      // bytes([0x01, 0x23, 0xab, 0xcd]).hex(' ').upper() -> '01 23 AB CD'
      
      const testCases = [
        {
          name: 'mixed case bytes',
          input: new Uint8Array([0x01, 0x23, 0xab, 0xcd]),
          expected: '01 23 AB CD'
        },
        {
          name: 'all zeros',
          input: new Uint8Array([0x00, 0x00, 0x00, 0x00]),
          expected: '00 00 00 00'
        },
        {
          name: 'all ones',
          input: new Uint8Array([0xff, 0xff, 0xff, 0xff]),
          expected: 'FF FF FF FF'
        },
        {
          name: 'single byte',
          input: new Uint8Array([0x0a]),
          expected: '0A'
        },
        {
          name: 'empty array',
          input: new Uint8Array([]),
          expected: ''
        },
        {
          name: 'sequential bytes',
          input: new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f]),
          expected: '00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F'
        }
      ];

      testCases.forEach(({ name, input, expected }) => {
        const encoded = PRFEncoder.encode(input);
        expect(encoded).toBe(expected);
      });
    });

    it('should handle ArrayBuffer the same as Uint8Array', () => {
      const uint8Array = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF]);
      const arrayBuffer = uint8Array.buffer.slice(uint8Array.byteOffset, uint8Array.byteOffset + uint8Array.byteLength);
      
      const encodedUint8 = PRFEncoder.encode(uint8Array);
      const encodedBuffer = PRFEncoder.encode(arrayBuffer);
      
      expect(encodedUint8).toBe(encodedBuffer);
      expect(encodedUint8).toBe('DE AD BE EF');
    });

    it('should handle typed arrays with different element sizes', () => {
      // Test Int16Array (little-endian)
      const int16Array = new Int16Array([0x0123, 0xABCD]);
      const encoded16 = PRFEncoder.encode(int16Array);
      expect(encoded16).toBe('23 01 CD AB'); // Little-endian byte order

      // Test Float32Array
      const float32Array = new Float32Array([1.0, -1.0]);
      const encoded32 = PRFEncoder.encode(float32Array);
      // 1.0 = 0x3F800000, -1.0 = 0xBF800000 in IEEE 754 (little-endian)
      expect(encoded32).toBe('00 00 80 3F 00 00 80 BF');
    });
  });

  describe('JSON Structure Compatibility', () => {
    it('should produce JSON with Python-compatible structure for SKL', () => {
      const skl = new SKL();
      skl.signature = '0x22FD4FC3';
      skl.version = 0;
      skl.fileSize = 1024;
      skl.flags = 0;
      skl.name = 'TestSkeleton';
      skl.asset = 'TestAsset';
      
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

      const jsonString = toJson(skl);
      expect(jsonString).toBeDefined();
      
      const parsed = JSON.parse(jsonString!);
      
      // Verify structure matches expected Python output
      expect(parsed).toHaveProperty('signature', '0x22FD4FC3');
      expect(parsed).toHaveProperty('version', 0);
      expect(parsed).toHaveProperty('fileSize', 1024);
      expect(parsed).toHaveProperty('flags', 0);
      expect(parsed).toHaveProperty('name', 'TestSkeleton');
      expect(parsed).toHaveProperty('asset', 'TestAsset');
      expect(parsed).toHaveProperty('joints');
      expect(parsed.joints).toHaveLength(1);
      expect(parsed.joints[0]).toHaveProperty('id', 0);
      expect(parsed.joints[0]).toHaveProperty('name', 'root');
      expect(parsed.joints[0]).toHaveProperty('binHash', 'deadbeef');
      expect(parsed.joints[0]).toHaveProperty('parent', -1);
      expect(parsed.joints[0]).toHaveProperty('hash', 12345);
      expect(parsed.joints[0]).toHaveProperty('radius', 1.5);
      expect(parsed.joints[0]).toHaveProperty('flags', 0);
      expect(parsed.joints[0]).toHaveProperty('localTranslate', [0, 0, 0]);
      expect(parsed.joints[0]).toHaveProperty('localRotate', [0, 0, 0, 1]);
      expect(parsed.joints[0]).toHaveProperty('localScale', [1, 1, 1]);
      expect(parsed.joints[0]).toHaveProperty('ibindTranslate', [0, 0, 0]);
      expect(parsed.joints[0]).toHaveProperty('ibindRotate', [0, 0, 0, 1]);
      expect(parsed.joints[0]).toHaveProperty('ibindScale', [1, 1, 1]);
      expect(parsed).toHaveProperty('influences', [0]);
    });

    it('should produce JSON with Python-compatible structure for SKN', () => {
      const skn = new SKN();
      skn.signature = '0x00112233';
      skn.version = 4.1;
      skn.flags = 0;
      skn.vertexType = SKNVertexType.BASIC;
      skn.vertexSize = 32;
      
      const submesh = new SKNSubmesh();
      submesh.name = 'TestSubmesh';
      submesh.binHash = 'abcd1234';
      submesh.vertexStart = 0;
      submesh.vertexCount = 1;
      submesh.indexStart = 0;
      submesh.indexCount = 3;
      skn.submeshes = [submesh];
      
      const vertex = new SKNVertex();
      vertex.position = new Vector(0, 1, 0);
      vertex.influences = [0, 1, 2, 3];
      vertex.weights = [1.0, 0.0, 0.0, 0.0];
      vertex.normal = new Vector(0, 1, 0);
      vertex.uv = new Vector(0.5, 0.5);
      skn.vertices = [vertex];
      
      skn.indices = [0, 1, 2];

      const jsonString = toJson(skn);
      expect(jsonString).toBeDefined();
      
      const parsed = JSON.parse(jsonString!);
      
      // Verify structure matches expected Python output
      expect(parsed).toHaveProperty('signature', '0x00112233');
      expect(parsed).toHaveProperty('version', 4.1);
      expect(parsed).toHaveProperty('flags', 0);
      expect(parsed).toHaveProperty('vertexType', 'BASIC');
      expect(parsed).toHaveProperty('vertexSize', 32);
      expect(parsed).toHaveProperty('submeshes');
      expect(parsed.submeshes).toHaveLength(1);
      expect(parsed.submeshes[0]).toHaveProperty('name', 'TestSubmesh');
      expect(parsed.submeshes[0]).toHaveProperty('binHash', 'abcd1234');
      expect(parsed).toHaveProperty('vertices');
      expect(parsed.vertices).toHaveLength(1);
      expect(parsed.vertices[0]).toHaveProperty('position', [0, 1, 0]);
      expect(parsed.vertices[0]).toHaveProperty('influences', [0, 1, 2, 3]);
      expect(parsed.vertices[0]).toHaveProperty('weights', [1.0, 0.0, 0.0, 0.0]);
      expect(parsed.vertices[0]).toHaveProperty('normal', [0, 1, 0]);
      expect(parsed.vertices[0]).toHaveProperty('uv', [0.5, 0.5]);
      expect(parsed).toHaveProperty('indices', [0, 1, 2]);
    });
  });

  describe('JSON Formatting Compatibility', () => {
    it('should use 4-space indentation like Python json.dumps(indent=4)', () => {
      const testObject = {
        level1: {
          level2: {
            level3: {
              value: 'test',
              array: [1, 2, 3],
              binary: new Uint8Array([0x01, 0x02, 0x03])
            }
          }
        }
      };

      const jsonString = JSON.stringify(PRFEncoder.encode(testObject), null, 4);
      const lines = jsonString.split('\n');
      
      // Check indentation levels
      expect(lines.some(line => line.startsWith('    "level1"'))).toBe(true); // 4 spaces
      expect(lines.some(line => line.startsWith('        "level2"'))).toBe(true); // 8 spaces
      expect(lines.some(line => line.startsWith('            "level3"'))).toBe(true); // 12 spaces
      expect(lines.some(line => line.startsWith('                "value"'))).toBe(true); // 16 spaces
      
      // Verify binary data is encoded correctly
      expect(jsonString).toContain('"binary": "01 02 03"');
    });

    it('should handle null values like Python json.dumps', () => {
      const testObject = {
        stringValue: 'test',
        numberValue: 42,
        booleanValue: true,
        nullValue: null,
        undefinedValue: undefined,
        arrayValue: [1, null, 'test'],
        objectValue: {
          nested: null
        }
      };

      const encoded = PRFEncoder.encode(testObject);
      const jsonString = JSON.stringify(encoded, null, 4);
      const parsed = JSON.parse(jsonString);
      
      expect(parsed.stringValue).toBe('test');
      expect(parsed.numberValue).toBe(42);
      expect(parsed.booleanValue).toBe(true);
      expect(parsed.nullValue).toBe(null);
      expect(parsed.undefinedValue).toBe(undefined);
      expect(parsed.arrayValue).toEqual([1, null, 'test']);
      expect(parsed.objectValue.nested).toBe(null);
    });
  });

  describe('File Output Compatibility', () => {
    it('should write JSON files with Python-compatible format', () => {
      const skl = new SKL();
      skl.signature = '0x22FD4FC3';
      skl.version = 0;
      skl.joints = [];
      skl.influences = [];
      
      const outputPath = path.join(testOutputDir, 'python_compat_test.json');
      writeJson(outputPath, skl);
      
      expect(fs.existsSync(outputPath)).toBe(true);
      
      const content = fs.readFileSync(outputPath, 'utf8');
      const lines = content.split('\n');
      
      // Check that it starts and ends correctly
      expect(lines[0]).toBe('{');
      expect(lines[lines.length - 1]).toBe('}');
      
      // Check 4-space indentation
      const indentedLines = lines.filter(line => line.startsWith('    '));
      expect(indentedLines.length).toBeGreaterThan(0);
      
      // Verify it's valid JSON
      const parsed = JSON.parse(content);
      expect(parsed).toHaveProperty('signature', '0x22FD4FC3');
      expect(parsed).toHaveProperty('version', 0);
      expect(parsed).toHaveProperty('joints', []);
      expect(parsed).toHaveProperty('influences', []);
    });

    it('should handle complex objects with binary data in files', () => {
      const complexObject = {
        metadata: {
          name: 'test_file',
          version: 1.0,
          checksum: new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF])
        },
        data: {
          vertices: [
            { position: [1.0, 2.0, 3.0], color: new Uint8Array([255, 128, 64, 255]) },
            { position: [4.0, 5.0, 6.0], color: new Uint8Array([128, 255, 32, 255]) }
          ],
          indices: [0, 1, 2, 3, 4, 5],
          binaryBlob: new ArrayBuffer(8)
        }
      };
      
      // Fill the binary blob
      const view = new Uint8Array(complexObject.data.binaryBlob);
      for (let i = 0; i < view.length; i++) {
        view[i] = i * 16;
      }

      const encoded = PRFEncoder.encode(complexObject);
      const jsonString = JSON.stringify(encoded, null, 4);
      
      // Write to file
      const outputPath = path.join(testOutputDir, 'complex_binary_test.json');
      fs.writeFileSync(outputPath, jsonString, 'utf8');
      
      // Read back and verify
      const readContent = fs.readFileSync(outputPath, 'utf8');
      const parsed = JSON.parse(readContent);
      
      expect(parsed.metadata.checksum).toBe('DE AD BE EF');
      expect(parsed.data.vertices[0].color).toBe('FF 80 40 FF');
      expect(parsed.data.vertices[1].color).toBe('80 FF 20 FF');
      expect(parsed.data.binaryBlob).toBe('00 10 20 30 40 50 60 70');
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle circular references by throwing an error', () => {
      const obj: any = { name: 'test' };
      obj.self = obj; // Create circular reference
      
      // PRFEncoder should detect circular references and throw an error
      // This is expected behavior to prevent infinite recursion
      expect(() => PRFEncoder.encode(obj)).toThrow();
    });

    it('should handle very large binary data', () => {
      const largeData = new Uint8Array(10000);
      for (let i = 0; i < largeData.length; i++) {
        largeData[i] = i % 256;
      }

      const start = Date.now();
      const encoded = PRFEncoder.encode(largeData);
      const end = Date.now();

      expect(typeof encoded).toBe('string');
      expect(encoded.split(' ')).toHaveLength(10000);
      expect(end - start).toBeLessThan(1000); // Should complete in under 1 second
    });

    it('should handle mixed nested structures', () => {
      const complexStructure = {
        arrays: [
          [1, 2, 3],
          ['a', 'b', 'c'],
          [new Uint8Array([0x01, 0x02]), new Uint8Array([0x03, 0x04])]
        ],
        objects: {
          nested: {
            deeper: {
              binary: new ArrayBuffer(4),
              numbers: [1.1, 2.2, 3.3]
            }
          }
        },
        mixed: [
          { id: 1, data: new Uint8Array([0xFF]) },
          { id: 2, data: new Uint8Array([0x00]) }
        ]
      };

      // Fill the ArrayBuffer
      const view = new Uint8Array(complexStructure.objects.nested.deeper.binary);
      view[0] = 0xAA;
      view[1] = 0xBB;
      view[2] = 0xCC;
      view[3] = 0xDD;

      const encoded = PRFEncoder.encode(complexStructure);
      
      expect(encoded.arrays[2][0]).toBe('01 02');
      expect(encoded.arrays[2][1]).toBe('03 04');
      expect(encoded.objects.nested.deeper.binary).toBe('AA BB CC DD');
      expect(encoded.mixed[0].data).toBe('FF');
      expect(encoded.mixed[1].data).toBe('00');
    });
  });
});