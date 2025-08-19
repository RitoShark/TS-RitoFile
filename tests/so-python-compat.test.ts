import { describe, it, expect } from 'vitest';
import { SO, SOFlag, soFlagToJSON } from '../src/formats/so';
import { Vector, BoundingBox } from '../src/structs';

describe('SO Python Compatibility', () => {
  it('should match Python __slots__ properties exactly', () => {
    const so = new SO();
    
    // Check all Python __slots__ properties exist
    const expectedSlots = [
      'signature', 'version', 'flags', 'name',
      'central', 'pivot', 'bounding_box', 'material', 'vertex_type',
      'indices', 'positions', 'uvs', 'colors'
    ];
    
    for (const slot of expectedSlots) {
      expect(so).toHaveProperty(slot);
    }
  });

  it('should serialize __json__ method matching Python exactly', () => {
    const so = new SO();
    so.signature = '[ObjectBegin]';
    so.version = 3.2;
    so.flags = SOFlag.HasVcp;
    so.name = 'TestObject';
    so.central = new Vector(1.0, 2.0, 3.0);
    so.pivot = new Vector(0.5, 1.5, 2.5);
    so.material = 'TestMaterial';
    so.vertex_type = 1;
    so.indices = [0, 1, 2];
    so.positions = [new Vector(0, 0, 0)];
    so.uvs = [new Vector(0, 0)];
    so.colors = [[255, 255, 255, 255]];

    const json = so.__json__();
    
    // Verify all slots are included in JSON
    expect(json).toHaveProperty('signature', '[ObjectBegin]');
    expect(json).toHaveProperty('version', 3.2);
    expect(json).toHaveProperty('flags', SOFlag.HasVcp);
    expect(json).toHaveProperty('name', 'TestObject');
    expect(json).toHaveProperty('central');
    expect(json).toHaveProperty('pivot');
    expect(json).toHaveProperty('bounding_box');
    expect(json).toHaveProperty('material', 'TestMaterial');
    expect(json).toHaveProperty('vertex_type', 1);
    expect(json).toHaveProperty('indices');
    expect(json).toHaveProperty('positions');
    expect(json).toHaveProperty('uvs');
    expect(json).toHaveProperty('colors');
  });

  it('should handle SOFlag enum like Python IntEnum', () => {
    expect(SOFlag.HasVcp).toBe(1);
    expect(SOFlag.HasLocalOriginLocatorAndPivot).toBe(2);
    
    // Test JSON serialization
    expect(soFlagToJSON(SOFlag.HasVcp)).toBe('HasVcp');
    expect(soFlagToJSON(SOFlag.HasLocalOriginLocatorAndPivot)).toBe('HasLocalOriginLocatorAndPivot');
  });

  it('should handle SCO parsing exactly like Python', () => {
    const scoContent = `[ObjectBegin]
Name= TestMesh
CentralPoint= 1.2345 2.3456 3.4567
PivotPoint= 0.1234 1.2345 2.3456
Verts= 3
0.0000 0.0000 0.0000
1.0000 0.0000 0.0000
0.5000 1.0000 0.0000
Faces= 1
3     0     1     2	        Material1	0.000000000000 0.000000000000 1.000000000000 0.000000000000 0.500000000000 1.000000000000
[ObjectEnd]`;

    const so = new SO();
    const buffer = new TextEncoder().encode(scoContent);
    so.read_sco('test.sco', buffer.buffer);

    expect(so.signature).toBe('[ObjectBegin]');
    expect(so.name).toBe('TestMesh');
    expect(so.central?.x).toBeCloseTo(1.2345, 4);
    expect(so.central?.y).toBeCloseTo(2.3456, 4);
    expect(so.central?.z).toBeCloseTo(3.4567, 4);
    expect(so.pivot?.x).toBeCloseTo(0.1234, 4);
    expect(so.pivot?.y).toBeCloseTo(1.2345, 4);
    expect(so.pivot?.z).toBeCloseTo(2.3456, 4);
    expect(so.positions).toHaveLength(3);
    expect(so.indices).toEqual([0, 1, 2]);
    expect(so.material).toBe('Material1');
    expect(so.uvs).toHaveLength(3);
  });

  it('should write SCO format exactly like Python', () => {
    const so = new SO();
    so.signature = '[ObjectBegin]';
    so.name = 'TestMesh';
    so.central = new Vector(1.2345, 2.3456, 3.4567);
    so.pivot = new Vector(0.1234, 1.2345, 2.3456);
    so.material = 'Material1';
    so.positions = [
      new Vector(0, 0, 0),
      new Vector(1, 0, 0),
      new Vector(0.5, 1, 0)
    ];
    so.indices = [0, 1, 2];
    so.uvs = [
      new Vector(0, 0),
      new Vector(1, 0),
      new Vector(0.5, 1)
    ];

    const result = so.write_sco('test.sco', true);
    
    expect(result).toContain('[ObjectBegin]');
    expect(result).toContain('Name= TestMesh');
    expect(result).toContain('CentralPoint= 1.2345 2.3456 3.4567');
    expect(result).toContain('PivotPoint= 0.1234 1.2345 2.3456');
    expect(result).toContain('Verts= 3');
    expect(result).toContain('Faces= 1');
    expect(result).toContain('Material1');
    expect(result).toContain('[ObjectEnd]');
  });

  it('should handle SCB binary format like Python', () => {
    const so = new SO();
    so.signature = 'r3d2Mesh';
    so.version = 3.2;
    so.name = 'TestMesh';
    so.flags = SOFlag.HasVcp;
    so.vertex_type = 0;
    so.central = new Vector(1, 2, 3);
    so.positions = [
      new Vector(0, 0, 0),
      new Vector(1, 1, 1),
      new Vector(2, 2, 2)
    ];
    so.indices = [0, 1, 2];
    so.material = 'TestMaterial';
    so.uvs = [
      new Vector(0, 0),
      new Vector(1, 0),
      new Vector(1, 1)
    ];

    // Test write
    const buffer = so.write_scb('test.scb', true) as ArrayBuffer;
    expect(buffer).toBeInstanceOf(ArrayBuffer);
    expect(buffer.byteLength).toBeGreaterThan(0);

    // Test read
    const so2 = new SO();
    so2.read_scb('test.scb', buffer);
    
    expect(so2.signature).toBe('r3d2Mesh');
    expect(so2.version).toBe(3.2);
    expect(so2.flags).toBe(SOFlag.HasVcp);
    expect(so2.positions).toHaveLength(3);
    expect(so2.indices).toEqual([0, 1, 2]);
    expect(so2.material).toBe('TestMaterial');
    expect(so2.central?.x).toBe(1);
    expect(so2.central?.y).toBe(2);
    expect(so2.central?.z).toBe(3);
  });

  it('should handle error cases like Python', () => {
    const so = new SO();
    
    // Test wrong SCO signature
    const badScoContent = `[WrongSignature]
Name= Test`;
    const buffer = new TextEncoder().encode(badScoContent);
    
    expect(() => {
      so.read_sco('test.sco', buffer.buffer);
    }).toThrow('pyRitoFile: Failed: Read SCO test.sco: Wrong file signature: [WrongSignature]');

    // Test wrong SCB signature
    const badScbBuffer = new ArrayBuffer(16);
    const view = new DataView(badScbBuffer);
    // Write wrong signature
    const wrongSig = new TextEncoder().encode('wrongsig');
    for (let i = 0; i < wrongSig.length; i++) {
      view.setUint8(i, wrongSig[i]);
    }
    
    expect(() => {
      so.read_scb('test.scb', badScbBuffer);
    }).toThrow('pyRitoFile: Failed: Read SCB test.scb: Wrong file signature: wrongsig');
  });
});