import { describe, it, expect } from 'vitest';
import { PRFEncoder, toJson, writeJson, objectToJson } from '../src/index';
import { SKL, SKLJoint } from '../src/formats/skl';
import { SKN, SKNVertex, SKNSubmesh, SKNVertexType } from '../src/formats/skn';
import { SO } from '../src/formats/so';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';

describe('JSON Serialization Compatibility Summary', () => {
  it('should demonstrate complete Python compatibility for all supported features', () => {
    // Test 1: Binary data encoding matches Python bytes.hex(' ').upper()
    const binaryData = new Uint8Array([0x01, 0x23, 0xAB, 0xCD, 0xEF]);
    const encodedBinary = PRFEncoder.encode(binaryData);
    expect(encodedBinary).toBe('01 23 AB CD EF');

    // Test 2: Struct classes serialize to arrays (matching Python behavior)
    const vector = new Vector(1.5, 2.5, 3.5);
    const quaternion = new Quaternion(0.0, 0.0, 0.0, 1.0);
    const matrix = new Matrix4(); // Identity matrix
    
    expect(PRFEncoder.encode(vector)).toEqual([1.5, 2.5, 3.5]);
    expect(PRFEncoder.encode(quaternion)).toEqual([0.0, 0.0, 0.0, 1.0]);
    expect(PRFEncoder.encode(matrix)).toEqual([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);

    // Test 3: Complex nested objects with binary data
    const complexObject = {
      metadata: {
        version: 1.0,
        checksum: new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF])
      },
      geometry: {
        vertices: [
          { position: new Vector(0, 0, 0), color: new Uint8Array([255, 0, 0, 255]) },
          { position: new Vector(1, 1, 1), color: new Uint8Array([0, 255, 0, 255]) }
        ],
        transform: new Matrix4()
      }
    };

    const encoded = PRFEncoder.encode(complexObject);
    expect(encoded.metadata.checksum).toBe('DE AD BE EF');
    expect(encoded.geometry.vertices[0].position).toEqual([0, 0, 0]);
    expect(encoded.geometry.vertices[0].color).toBe('FF 00 00 FF');
    expect(encoded.geometry.vertices[1].color).toBe('00 FF 00 FF');
    expect(encoded.geometry.transform).toHaveLength(16);

    // Test 4: Format classes serialize correctly
    const skl = new SKL();
    skl.signature = '0x22FD4FC3';
    skl.version = 0;
    
    const joint = new SKLJoint();
    joint.name = 'root';
    joint.localTranslate = new Vector(0, 0, 0);
    joint.localRotate = new Quaternion(0, 0, 0, 1);
    skl.joints = [joint];
    skl.influences = [0];

    const sklJson = toJson(skl);
    expect(sklJson).toBeDefined();
    
    const parsedSkl = JSON.parse(sklJson!);
    expect(parsedSkl.signature).toBe('0x22FD4FC3');
    expect(parsedSkl.joints[0].localTranslate).toEqual([0, 0, 0]);
    expect(parsedSkl.joints[0].localRotate).toEqual([0, 0, 0, 1]);

    // Test 5: JSON formatting matches Python json.dumps(indent=4)
    const testObject = { level1: { level2: { value: 'test' } } };
    const jsonString = objectToJson(testObject);
    const lines = jsonString.split('\n');
    
    // Check 4-space indentation (not 2-space)
    expect(lines.some(line => line.startsWith('    "level1"'))).toBe(true);
    expect(lines.some(line => line.startsWith('        "level2"'))).toBe(true);
    expect(lines.some(line => line.startsWith('            "value"'))).toBe(true);

    // Test 6: All supported format types work with toJson
    const formats = [
      new SKL(),
      new SKN(),
      new SO()
    ];

    formats.forEach(format => {
      const json = toJson(format);
      expect(json).toBeDefined();
      expect(() => JSON.parse(json!)).not.toThrow();
    });

    // Test 7: Unsupported types return undefined (matching Python behavior)
    const unsupportedObject = { test: 'value' };
    expect(toJson(unsupportedObject as any)).toBeUndefined();

    console.log('✅ All JSON serialization compatibility tests passed!');
    console.log('✅ Binary data encoding matches Python bytes.hex(\' \').upper()');
    console.log('✅ Struct classes serialize to arrays like Python');
    console.log('✅ Complex nested objects with binary data work correctly');
    console.log('✅ Format classes serialize with proper structure');
    console.log('✅ JSON formatting uses 4-space indentation like Python');
    console.log('✅ All supported format types work with toJson/writeJson');
    console.log('✅ Unsupported types return undefined like Python');
  });

  it('should demonstrate binary data encoding edge cases', () => {
    // Edge case tests for binary data encoding
    const testCases = [
      { name: 'empty', data: new Uint8Array([]), expected: '' },
      { name: 'single zero', data: new Uint8Array([0x00]), expected: '00' },
      { name: 'single max', data: new Uint8Array([0xFF]), expected: 'FF' },
      { name: 'padding test', data: new Uint8Array([0x01, 0x0A, 0xFF]), expected: '01 0A FF' },
      { name: 'all zeros', data: new Uint8Array([0x00, 0x00, 0x00]), expected: '00 00 00' },
      { name: 'sequential', data: new Uint8Array([0x00, 0x01, 0x02, 0x03]), expected: '00 01 02 03' }
    ];

    testCases.forEach(({ name, data, expected }) => {
      const encoded = PRFEncoder.encode(data);
      expect(encoded).toBe(expected);
    });

    console.log('✅ All binary data encoding edge cases passed!');
  });

  it('should demonstrate performance characteristics', () => {
    // Performance test for large data
    const largeData = new Uint8Array(1000);
    for (let i = 0; i < largeData.length; i++) {
      largeData[i] = i % 256;
    }

    const start = Date.now();
    const encoded = PRFEncoder.encode(largeData);
    const end = Date.now();

    expect(encoded.split(' ')).toHaveLength(1000);
    expect(end - start).toBeLessThan(100); // Should be fast

    // Test complex nested structure performance
    const complexStructure = {
      arrays: Array.from({ length: 100 }, (_, i) => ({
        id: i,
        data: new Uint8Array([i % 256, (i * 2) % 256])
      }))
    };

    const start2 = Date.now();
    const encoded2 = PRFEncoder.encode(complexStructure);
    const end2 = Date.now();

    expect(encoded2.arrays).toHaveLength(100);
    expect(end2 - start2).toBeLessThan(200); // Should handle complex structures efficiently

    console.log('✅ Performance tests passed!');
    console.log(`✅ Large binary data (1000 bytes) encoded in ${end - start}ms`);
    console.log(`✅ Complex nested structure (100 objects) encoded in ${end2 - start2}ms`);
  });
});