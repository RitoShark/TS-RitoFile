import { describe, it, expect } from 'vitest';
import { MAPGEO, MAPGEOModel, MAPGEOVertex, MAPGEOSubmesh, MAPGEOVertexDescription, MAPGEOVertexElement, MAPGEOVertexElementName, MAPGEOVertexElementFormat, MAPGEOVertexUsage, MAPGEOLayer, MAPGEOQuality, MAPGEOHelper } from '../src/formats/mapgeo';
import { Vector, Matrix4 } from '../src/structs';

describe('MAPGEO Basic Tests', () => {
  it('should create MAPGEO instance with default values', () => {
    const mapgeo = new MAPGEO();
    expect(mapgeo.signature).toBeUndefined();
    expect(mapgeo.version).toBeUndefined();
    expect(mapgeo.models).toBeUndefined();
  });

  it('should create MAPGEO classes with proper __json__ methods', () => {
    const vertex = new MAPGEOVertex({ Position: new Vector(1, 2, 3) });
    expect(vertex.__json__()).toEqual({ Position: new Vector(1, 2, 3) });

    const submesh = new MAPGEOSubmesh('test', 123, 0, 100, 0, 50);
    const submeshJson = submesh.__json__();
    expect(submeshJson.name).toBe('test');
    expect(submeshJson.hash).toBe(123);
    expect(submeshJson.index_start).toBe(0);
    expect(submeshJson.index_count).toBe(100);
  });

  it('should create vertex elements with proper enum values', () => {
    const element = new MAPGEOVertexElement(MAPGEOVertexElementName.Position, MAPGEOVertexElementFormat.XYZ_Float32);
    expect(element.name).toBe(MAPGEOVertexElementName.Position);
    expect(element.format).toBe(MAPGEOVertexElementFormat.XYZ_Float32);
    expect(MAPGEOVertexElementName.Position).toBe(0);
    expect(MAPGEOVertexElementFormat.XYZ_Float32).toBe(2);
  });

  it('should create vertex description with elements', () => {
    const element = new MAPGEOVertexElement(MAPGEOVertexElementName.Position, MAPGEOVertexElementFormat.XYZ_Float32);
    const description = new MAPGEOVertexDescription(MAPGEOVertexUsage.Static, [element]);
    
    expect(description.usage).toBe(MAPGEOVertexUsage.Static);
    expect(description.elements).toHaveLength(1);
    expect(description.elements![0].name).toBe(MAPGEOVertexElementName.Position);
  });

  it('should create model with all properties', () => {
    const vertex = new MAPGEOVertex({ Position: new Vector(1, 2, 3) });
    const submesh = new MAPGEOSubmesh('test', 123, 0, 100, 0, 50);
    const matrix = new Matrix4(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    
    const model = new MAPGEOModel(
      'TestModel',
      1,
      0,
      [0],
      1,
      [vertex],
      0,
      3,
      [0, 1, 2],
      MAPGEOLayer.Layer1,
      MAPGEOQuality.High,
      false,
      false,
      undefined,
      undefined,
      undefined,
      0,
      [submesh],
      [new Vector(0, 0, 0), new Vector(1, 1, 1)],
      matrix
    );

    expect(model.name).toBe('TestModel');
    expect(model.vertices).toHaveLength(1);
    expect(model.submeshes).toHaveLength(1);
    expect(model.layer).toBe(MAPGEOLayer.Layer1);
    expect(model.quality).toBe(MAPGEOQuality.High);
  });

  it('should handle MAPGEO helper vertex format mapping', () => {
    expect(MAPGEOHelper.MGVertexFormatToPyValues).toBeDefined();
    
    // Check that the mapping contains expected formats
    const mapping = MAPGEOHelper.MGVertexFormatToPyValues;
    expect(mapping[MAPGEOVertexElementFormat.XYZ_Float32]).toEqual(['3f', 12, 3, Vector]);
    expect(mapping[MAPGEOVertexElementFormat.XY_Float32]).toEqual(['2f', 8, 2, Vector]);
  });

  it('should create stream with proper parameters', () => {
    const mapgeo = new MAPGEO();
    
    // Test with raw = true
    const stream1 = mapgeo.stream('test.mapgeo', 'wb', true);
    expect(stream1).toBeDefined();
    
    // Test with ArrayBuffer
    const buffer = new ArrayBuffer(100);
    const stream2 = mapgeo.stream('test.mapgeo', 'rb', buffer);
    expect(stream2).toBeDefined();
    
    // Test without raw
    const stream3 = mapgeo.stream('test.mapgeo', 'rb');
    expect(stream3).toBeDefined();
  });

  it('should handle enum flag operations', () => {
    // Test layer flags
    expect(MAPGEOLayer.Layer1).toBe(1);
    expect(MAPGEOLayer.Layer2).toBe(2);
    expect(MAPGEOLayer.Layer3).toBe(4);
    
    // Test quality flags
    expect(MAPGEOQuality.VeryLow).toBe(1);
    expect(MAPGEOQuality.Low).toBe(2);
    expect(MAPGEOQuality.Medium).toBe(4);
    expect(MAPGEOQuality.High).toBe(8);
    expect(MAPGEOQuality.VeryHigh).toBe(16);
  });
});