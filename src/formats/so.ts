import { BinStream } from '../stream';
import { Vector, BoundingBox } from '../structs';

export enum SOFlag {
  HasVcp = 1,
  HasLocalOriginLocatorAndPivot = 2
}

export class SO {
  // Optional for SCO
  pivot?: Vector;
  
  // Optional for SCB
  flags?: SOFlag;
  version?: number;
  vertexType?: number;
  boundingBox?: BoundingBox;
  colors?: number[][];
  
  // Shared properties
  signature?: string;
  material?: string;
  name?: string;
  indices: number[] = [];
  positions: Vector[] = [];
  central?: Vector;
  uvs: Vector[] = [];

  constructor(
    signature?: string,
    version?: number,
    flags?: SOFlag,
    name?: string,
    central?: Vector,
    pivot?: Vector,
    boundingBox?: BoundingBox,
    material?: string,
    vertexType?: number,
    indices: number[] = [],
    positions: Vector[] = [],
    uvs: Vector[] = [],
    colors?: number[][]
  ) {
    this.signature = signature;
    this.version = version;
    this.flags = flags;
    this.name = name;
    this.central = central;
    this.pivot = pivot;
    this.boundingBox = boundingBox;
    this.material = material;
    this.vertexType = vertexType;
    this.indices = indices;
    this.positions = positions;
    this.uvs = uvs;
    this.colors = colors;
  }

  toJSON(): Record<string, any> {
    return {
      signature: this.signature,
      version: this.version,
      flags: this.flags,
      name: this.name,
      central: this.central?.toJSON(),
      pivot: this.pivot?.toJSON(),
      boundingBox: this.boundingBox?.toJSON(),
      material: this.material,
      vertexType: this.vertexType,
      indices: this.indices,
      positions: this.positions.map(p => p.toJSON()),
      uvs: this.uvs.map(uv => uv.toJSON()),
      colors: this.colors
    };
  }

  /**
   * Read SCO file format (text-based)
   * @param path - File path (unused when raw is provided)
   * @param raw - Raw string data or ArrayBuffer to parse
   */
  readSCO(path?: string, raw?: string | ArrayBuffer): void {
    if (!raw && !path) {
      throw new Error('Either path or raw data must be provided');
    }

    let content: string;
    if (raw) {
      if (typeof raw === 'string') {
        content = raw;
      } else {
        // Convert ArrayBuffer to string (assuming UTF-8 encoding)
        content = new TextDecoder('utf-8').decode(raw);
      }
    } else {
      // In a real implementation, you would read from file system
      // For now, we'll assume raw data is always provided in tests
      throw new Error('File system reading not implemented - use raw parameter');
    }

    const lines = content.split('\n').map(line => line.replace('\r', ''));
    
    this.signature = lines[0];
    if (this.signature !== '[ObjectBegin]') {
      throw new Error(`Wrong file signature: ${this.signature}`);
    }

    let index = 1;
    this.indices = [];
    this.positions = [];
    this.uvs = [];

    while (index < lines.length) {
      const line = lines[index].trim();
      if (!line) {
        index++;
        continue;
      }

      const parts = line.split(/\s+/);
      if (parts.length === 0) {
        index++;
        continue;
      }

      if (parts[0] === 'Name=') {
        this.name = parts[1];
      } else if (parts[0] === 'CentralPoint=') {
        this.central = new Vector(
          parseFloat(parts[1]),
          parseFloat(parts[2]),
          parseFloat(parts[3])
        );
      } else if (parts[0] === 'PivotPoint=') {
        this.pivot = new Vector(
          parseFloat(parts[1]),
          parseFloat(parts[2]),
          parseFloat(parts[3])
        );
      } else if (parts[0] === 'Verts=') {
        const vertexCount = parseInt(parts[1]);
        for (let i = index + 1; i < index + 1 + vertexCount; i++) {
          const vertexParts = lines[i].trim().split(/\s+/);
          this.positions.push(new Vector(
            parseFloat(vertexParts[0]),
            parseFloat(vertexParts[1]),
            parseFloat(vertexParts[2])
          ));
        }
        index = index + vertexCount;
      } else if (parts[0] === 'Faces=') {
        const faceCount = parseInt(parts[1]);
        for (let i = index + 1; i < index + 1 + faceCount; i++) {
          const faceParts = lines[i].replace(/\t/g, ' ').trim().split(/\s+/);
          
          // Skip bad faces
          const face = [parseInt(faceParts[1]), parseInt(faceParts[2]), parseInt(faceParts[3])];
          if (face[0] === face[1] || face[1] === face[2] || face[2] === face[0]) {
            continue;
          }
          
          this.indices.push(...face);
          this.material = faceParts[4];

          // UV coordinates: u v, u v, u v
          this.uvs.push(new Vector(parseFloat(faceParts[5]), parseFloat(faceParts[6])));
          this.uvs.push(new Vector(parseFloat(faceParts[7]), parseFloat(faceParts[8])));
          this.uvs.push(new Vector(parseFloat(faceParts[9]), parseFloat(faceParts[10])));
        }
        index = index + faceCount;
      }
      
      index++;
    }
  }

  /**
   * Write SCO file format (text-based)
   * @param path - File path (unused when raw is true)
   * @param raw - If true, return ArrayBuffer data instead of writing to file
   * @returns ArrayBuffer if raw is true, undefined otherwise
   */
  writeSCO(path?: string, raw?: boolean): ArrayBuffer | void {
    let output = '';
    
    output += '[ObjectBegin]\n';
    output += `Name= ${this.name}\n`;
    
    if (this.central) {
      output += `CentralPoint= ${this.central.x.toFixed(4)} ${this.central.y.toFixed(4)} ${this.central.z!.toFixed(4)}\n`;
    }
    
    if (this.pivot) {
      output += `PivotPoint= ${this.pivot.x.toFixed(4)} ${this.pivot.y.toFixed(4)} ${this.pivot.z!.toFixed(4)}\n`;
    }
    
    output += `Verts= ${this.positions.length}\n`;
    for (const position of this.positions) {
      output += `${position.x.toFixed(4)} ${position.y.toFixed(4)} ${position.z!.toFixed(4)}\n`;
    }
    
    const faceCount = this.indices.length / 3;
    output += `Faces= ${faceCount}\n`;
    for (let i = 0; i < faceCount; i++) {
      const index = i * 3;
      output += '3\t';
      output += ` ${this.indices[index].toString().padStart(5)}`;
      output += ` ${this.indices[index + 1].toString().padStart(5)}`;
      output += ` ${this.indices[index + 2].toString().padStart(5)}`;
      output += `\t${this.material!.padStart(20)}\t`;
      output += `${this.uvs[index].x.toFixed(12)} ${this.uvs[index].y.toFixed(12)} `;
      output += `${this.uvs[index + 1].x.toFixed(12)} ${this.uvs[index + 1].y.toFixed(12)} `;
      output += `${this.uvs[index + 2].x.toFixed(12)} ${this.uvs[index + 2].y.toFixed(12)}\n`;
    }
    output += '[ObjectEnd]';
    
    if (raw) {
      // Convert string to ArrayBuffer
      return new TextEncoder().encode(output).buffer;
    }
    
    // In a real implementation, you would write to file system
    throw new Error('File system writing not implemented - use raw parameter');
  }

  /**
   * Read SCB file format (binary)
   * @param path - File path (unused when raw is provided)
   * @param raw - Raw binary data to parse
   */
  readSCB(path?: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    if (!raw && !path) {
      throw new Error('Either path or raw data must be provided');
    }

    if (!raw) {
      // In a real implementation, you would read from file system
      throw new Error('File system reading not implemented - use raw parameter');
    }

    const bs = new BinStream(raw);
    
    this.signature = bs.readString(8, 'ascii') as string;
    if (this.signature !== 'r3d2Mesh') {
      throw new Error(`Wrong file signature: ${this.signature}`);
    }

    const [major, minor] = bs.readU16(2) as number[];
    this.version = parseFloat(`${major}.${minor}`);
    if (major !== 3 && major !== 2 && minor !== 1) {
      throw new Error(`Unsupported file version: ${major}.${minor}`);
    }

    this.name = bs.readString(128, 'ascii', true).replace(/\0/g, '');
    const [vertexCount, faceCount, flagsValue] = bs.readU32(3) as number[];
    this.flags = flagsValue as SOFlag;

    // Bounding box
    const minVec = bs.readVec3() as Vector;
    const maxVec = bs.readVec3() as Vector;
    this.boundingBox = new BoundingBox(minVec, maxVec);

    if (major === 3 && minor === 2) {
      this.vertexType = bs.readU32() as number;
    }

    this.positions = bs.readVec3(vertexCount) as Vector[];
    
    if (this.vertexType !== undefined && this.vertexType >= 1) {
      this.colors = [];
      for (let i = 0; i < vertexCount; i++) {
        this.colors.push(bs.readU8(4) as number[]);
      }
    }

    this.central = bs.readVec3() as Vector;
    this.indices = [];
    this.uvs = [];
    
    for (let i = 0; i < faceCount; i++) {
      const face = bs.readU32(3) as number[];
      
      // Skip bad faces
      if (face[0] === face[1] || face[1] === face[2] || face[2] === face[0]) {
        continue;
      }
      
      this.indices.push(...face);
      this.material = bs.readString(64, 'ascii', true).replace(/\0/g, '');
      
      const uvs = bs.readF32(6) as number[];
      
      // u u u, v v v format
      this.uvs.push(new Vector(uvs[0], uvs[3]));
      this.uvs.push(new Vector(uvs[1], uvs[4]));
      this.uvs.push(new Vector(uvs[2], uvs[5]));
    }
  }

  /**
   * Write SCB file format (binary)
   * @param path - File path (unused when raw is true)
   * @param raw - If true, return ArrayBuffer instead of writing to file
   * @returns ArrayBuffer if raw is true, undefined otherwise
   */
  writeSCB(path?: string, raw?: boolean): ArrayBuffer | void {
    // Calculate bounding box
    const getBoundingBox = (): [Vector, Vector] => {
      const min = new Vector(Infinity, Infinity, Infinity);
      const max = new Vector(-Infinity, -Infinity, -Infinity);
      
      for (const position of this.positions) {
        if (min.x > position.x) min.x = position.x;
        if (min.y > position.y) min.y = position.y;
        if (min.z! > position.z!) min.z = position.z;
        if (max.x < position.x) max.x = position.x;
        if (max.y < position.y) max.y = position.y;
        if (max.z! < position.z!) max.z = position.z;
      }
      
      return [min, max];
    };

    const bs = new BinStream(undefined, true);
    
    // Signature and version
    bs.writeString('r3d2Mesh', 8, 'ascii');
    bs.writeU16(3, 2);
    
    // Name (padded to 128 bytes)
    bs.writeString('', 128, 'ascii');
    
    // Vertex count, face count, flags
    const faceCount = this.indices.length / 3;
    bs.writeU32(this.positions.length, faceCount, this.flags?.valueOf() || 0);
    
    // Bounding box
    const [minVec, maxVec] = getBoundingBox();
    bs.writeVec3(minVec, maxVec);
    
    // Vertex type
    bs.writeU32(0);
    
    // Positions
    bs.writeVec3(...this.positions);
    
    // Central point
    bs.writeVec3(this.central!);
    
    // Faces
    for (let i = 0; i < faceCount; i++) {
      const index = i * 3;
      bs.writeU32(
        this.indices[index],
        this.indices[index + 1],
        this.indices[index + 2]
      );
      
      bs.writeString(this.material!, 64, 'ascii');
      
      // UV coordinates in u u u, v v v format
      bs.writeF32(
        this.uvs[index].x, this.uvs[index + 1].x, this.uvs[index + 2].x,
        this.uvs[index].y, this.uvs[index + 1].y, this.uvs[index + 2].y
      );
    }
    
    if (raw) {
      return bs.getBuffer();
    }
    
    // In a real implementation, you would write to file system
    throw new Error('File system writing not implemented - use raw parameter');
  }

  /**
   * Read either SCO or SCB format based on file extension or content
   * @param path - File path
   * @param raw - Raw data (string for SCO, binary for SCB)
   */
  read(path: string, raw?: string | ArrayBuffer | Uint8Array | Buffer): void {
    if (raw) {
      if (typeof raw === 'string') {
        this.readSCO(path, raw);
      } else {
        this.readSCB(path, raw);
      }
    } else {
      // Determine format by file extension
      if (path.toLowerCase().endsWith('.sco')) {
        this.readSCO(path);
      } else if (path.toLowerCase().endsWith('.scb')) {
        this.readSCB(path);
      } else {
        throw new Error('Cannot determine file format from extension. Use readSCO or readSCB directly.');
      }
    }
  }

  /**
   * Write either SCO or SCB format based on file extension
   * @param path - File path
   * @param raw - If true, return data instead of writing to file
   * @returns Data if raw is true, undefined otherwise
   */
  write(path: string, raw?: boolean): string | ArrayBuffer | void {
    if (path.toLowerCase().endsWith('.sco')) {
      return this.writeSCO(path, raw);
    } else if (path.toLowerCase().endsWith('.scb')) {
      return this.writeSCB(path, raw);
    } else {
      throw new Error('Cannot determine file format from extension. Use writeSCO or writeSCB directly.');
    }
  }
}