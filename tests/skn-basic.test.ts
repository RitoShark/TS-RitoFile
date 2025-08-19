import { describe, it, expect } from 'vitest';
import { SKN, SKNVertex, SKNSubmesh, SKNVertexType, sknVertexTypeToJSON } from '../src/formats/skn';
import { Vector, BoundingBox, BoundingSphere } from '../src/structs';

describe('SKN Format', () => {
  it('should create SKN instance with correct initial state', () => {
    const skn = new SKN();
    
    expect(skn.submeshes).toEqual([]);
    expect(skn.indices).toEqual([]);
    expect(skn.vertices).toEqual([]);
    expect(skn.signature).toBeUndefined();
    expect(skn.version).toBeUndefined();
  });

  it('should serialize SKNVertexType enum correctly', () => {
    expect(sknVertexTypeToJSON(SKNVertexType.BASIC)).toBe('BASIC');
    expect(sknVertexTypeToJSON(SKNVertexType.COLOR)).toBe('COLOR');
    expect(sknVertexTypeToJSON(SKNVertexType.TANGENT)).toBe('TANGENT');
  });

  it('should create SKNVertex with correct toJSON', () => {
    const vertex = new SKNVertex();
    vertex.position = new Vector(1, 2, 3);
    vertex.normal = new Vector(0, 1, 0);
    vertex.uv = new Vector(0.5, 0.5);
    vertex.influences = [0, 1, 2, 3];
    vertex.weights = [0.5, 0.3, 0.2, 0.0];

    const json = vertex.toJSON();
    expect(json.position).toEqual(vertex.position);
    expect(json.normal).toEqual(vertex.normal);
    expect(json.uv).toEqual(vertex.uv);
    expect(json.influences).toEqual(vertex.influences);
    expect(json.weights).toEqual(vertex.weights);
    expect(json.color).toBeUndefined();
    expect(json.tangent).toBeUndefined();
  });

  it('should create SKNSubmesh with correct toJSON', () => {
    const submesh = new SKNSubmesh();
    submesh.name = 'TestSubmesh';
    submesh.bin_hash = '12345678';
    submesh.vertex_start = 0;
    submesh.vertex_count = 10;
    submesh.index_start = 0;
    submesh.index_count = 30;

    const json = submesh.toJSON();
    expect(json.name).toBe('TestSubmesh');
    expect(json.bin_hash).toBe('12345678');
    expect(json.vertex_start).toBe(0);
    expect(json.vertex_count).toBe(10);
    expect(json.index_start).toBe(0);
    expect(json.index_count).toBe(30);
  });

  it('should serialize SKN with vertex_type enum correctly', () => {
    const skn = new SKN();
    skn.signature = '112233';
    skn.version = 4.1;
    skn.vertex_type = SKNVertexType.TANGENT;
    skn.vertex_size = 48;
    skn.bounding_box = new BoundingBox(new Vector(-1, -1, -1), new Vector(1, 1, 1));
    skn.bounding_sphere = new BoundingSphere(new Vector(0, 0, 0), 1.0);

    const json = skn.toJSON();
    expect(json.signature).toBe('112233');
    expect(json.version).toBe(4.1);
    expect(json.vertex_type).toBe('TANGENT'); // Should be serialized as string
    expect(json.vertex_size).toBe(48);
    expect(json.bounding_box).toEqual(skn.bounding_box);
    expect(json.bounding_sphere).toEqual(skn.bounding_sphere);
  });

  it('should handle stream method with raw data', () => {
    const skn = new SKN();
    const buffer = new ArrayBuffer(100);
    
    const stream = skn.stream('test.skn', 'rb', buffer);
    expect(stream).toBeDefined();
  });

  it('should handle stream method with boolean flag', () => {
    const skn = new SKN();
    
    const stream = skn.stream('test.skn', 'wb', true);
    expect(stream).toBeDefined();
  });

  it('should throw error for file operations without raw data', () => {
    const skn = new SKN();
    
    expect(() => {
      skn.stream('test.skn', 'rb');
    }).toThrow('File operations require raw data in browser context');
  });
});