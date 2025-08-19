import { describe, it, expect } from 'vitest';
import { SO, SOFlag } from '../src/formats/so';
import { Vector, BoundingBox } from '../src/structs';

describe('SO Format', () => {
  it('should create SO instance with correct properties', () => {
    const so = new SO();
    expect(so.signature).toBeUndefined();
    expect(so.version).toBeUndefined();
    expect(so.flags).toBeUndefined();
    expect(so.name).toBeUndefined();
    expect(so.central).toBeUndefined();
    expect(so.pivot).toBeUndefined();
    expect(so.bounding_box).toBeUndefined();
    expect(so.material).toBeUndefined();
    expect(so.vertex_type).toBeUndefined();
    expect(so.indices).toEqual([]);
    expect(so.positions).toEqual([]);
    expect(so.uvs).toEqual([]);
    expect(so.colors).toBeUndefined();
  });

  it('should serialize to JSON matching Python __json__', () => {
    const so = new SO();
    so.signature = '[ObjectBegin]';
    so.name = 'TestObject';
    so.central = new Vector(1.0, 2.0, 3.0);
    so.pivot = new Vector(0.5, 1.5, 2.5);
    so.material = 'TestMaterial';
    so.indices = [0, 1, 2];
    so.positions = [new Vector(0, 0, 0), new Vector(1, 1, 1), new Vector(2, 2, 2)];
    so.uvs = [new Vector(0, 0), new Vector(1, 0), new Vector(1, 1)];

    const json = so.__json__();
    expect(json.signature).toBe('[ObjectBegin]');
    expect(json.name).toBe('TestObject');
    expect(json.central).toEqual(so.central);
    expect(json.pivot).toEqual(so.pivot);
    expect(json.material).toBe('TestMaterial');
    expect(json.indices).toEqual([0, 1, 2]);
    expect(json.positions).toEqual(so.positions);
    expect(json.uvs).toEqual(so.uvs);
  });

  it('should handle SCO format read/write operations', () => {
    const scoData = `[ObjectBegin]
Name= TestObject
CentralPoint= 1.0000 2.0000 3.0000
PivotPoint= 0.5000 1.5000 2.5000
Verts= 3
0.0000 0.0000 0.0000
1.0000 1.0000 1.0000
2.0000 2.0000 2.0000
Faces= 1
3     0     1     2	        TestMaterial	0.000000000000 0.000000000000 1.000000000000 0.000000000000 1.000000000000 1.000000000000
[ObjectEnd]`;

    const so = new SO();
    const buffer = new TextEncoder().encode(scoData);
    so.read_sco('test.sco', buffer.buffer);

    expect(so.signature).toBe('[ObjectBegin]');
    expect(so.name).toBe('TestObject');
    expect(so.central?.x).toBe(1.0);
    expect(so.central?.y).toBe(2.0);
    expect(so.central?.z).toBe(3.0);
    expect(so.pivot?.x).toBe(0.5);
    expect(so.pivot?.y).toBe(1.5);
    expect(so.pivot?.z).toBe(2.5);
    expect(so.positions).toHaveLength(3);
    expect(so.indices).toEqual([0, 1, 2]);
    expect(so.material).toBe('TestMaterial');
    expect(so.uvs).toHaveLength(3);

    // Test write
    const written = so.write_sco('test.sco', true);
    expect(written).toContain('[ObjectBegin]');
    expect(written).toContain('Name= TestObject');
    expect(written).toContain('CentralPoint= 1.0000 2.0000 3.0000');
    expect(written).toContain('[ObjectEnd]');
  });

  it('should handle SOFlag enum correctly', () => {
    expect(SOFlag.HasVcp).toBe(1);
    expect(SOFlag.HasLocalOriginLocatorAndPivot).toBe(2);
  });

  it('should handle SCB format basic operations', () => {
    const so = new SO();
    so.signature = 'r3d2Mesh';
    so.version = 3.2;
    so.name = 'TestMesh';
    so.flags = SOFlag.HasVcp;
    so.vertex_type = 0;
    so.central = new Vector(1, 2, 3);
    so.positions = [new Vector(0, 0, 0), new Vector(1, 1, 1), new Vector(2, 2, 2)];
    so.indices = [0, 1, 2];
    so.material = 'TestMaterial';
    so.uvs = [new Vector(0, 0), new Vector(1, 0), new Vector(1, 1)];

    // Test write SCB
    const buffer = so.write_scb('test.scb', true) as ArrayBuffer;
    expect(buffer).toBeInstanceOf(ArrayBuffer);
    expect(buffer.byteLength).toBeGreaterThan(0);

    // Test read SCB
    const so2 = new SO();
    so2.read_scb('test.scb', buffer);
    expect(so2.signature).toBe('r3d2Mesh');
    expect(so2.version).toBe(3.2);
    expect(so2.flags).toBe(SOFlag.HasVcp);
    expect(so2.positions).toHaveLength(3);
    expect(so2.indices).toEqual([0, 1, 2]);
    expect(so2.material).toBe('TestMaterial');
  });
});