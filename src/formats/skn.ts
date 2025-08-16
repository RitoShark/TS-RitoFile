// SKN file format handler
import { Vector, BoundingBox, BoundingSphere } from '../structs';
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError } from '../errors';

/**
 * Enum representing different vertex types in SKN files
 */
export enum SKNVertexType {
  BASIC = 0,
  COLOR = 1,
  TANGENT = 2
}

/**
 * Represents a vertex in an SKN file with various optional properties
 * depending on the vertex type
 */
export class SKNVertex {
  position?: Vector;
  influences?: [number, number, number, number];
  weights?: [number, number, number, number];
  normal?: Vector;
  uv?: Vector;
  color?: [number, number, number, number];
  tangent?: Vector;

  constructor() {
    // Properties are initialized as needed based on vertex type
  }

  /**
   * Converts the vertex to a JSON representation
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    
    if (this.position !== undefined) {
      result.position = this.position.toJSON();
    }
    if (this.influences !== undefined) {
      result.influences = Array.from(this.influences);
    }
    if (this.weights !== undefined) {
      result.weights = Array.from(this.weights);
    }
    if (this.normal !== undefined) {
      result.normal = this.normal.toJSON();
    }
    if (this.uv !== undefined) {
      result.uv = this.uv.toJSON();
    }
    if (this.color !== undefined) {
      result.color = Array.from(this.color);
    }
    if (this.tangent !== undefined) {
      result.tangent = this.tangent.toJSON();
    }
    
    return result;
  }
}

/**
 * Represents a submesh within an SKN file
 */
export class SKNSubmesh {
  name?: string;
  binHash?: string;
  vertexStart?: number;
  vertexCount?: number;
  indexStart?: number;
  indexCount?: number;

  constructor() {
    // Properties are initialized when reading from file
  }

  /**
   * Converts the submesh to a JSON representation
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    
    if (this.name !== undefined) {
      result.name = this.name;
    }
    if (this.binHash !== undefined) {
      result.binHash = this.binHash;
    }
    if (this.vertexStart !== undefined) {
      result.vertexStart = this.vertexStart;
    }
    if (this.vertexCount !== undefined) {
      result.vertexCount = this.vertexCount;
    }
    if (this.indexStart !== undefined) {
      result.indexStart = this.indexStart;
    }
    if (this.indexCount !== undefined) {
      result.indexCount = this.indexCount;
    }
    
    return result;
  }
}

/**
 * Represents a Simple Skin Mesh (3D File) from League of Legends
 */
export class SKN {
  signature?: string;
  version?: number;
  flags?: number;
  boundingBox?: BoundingBox;
  boundingSphere?: BoundingSphere;
  vertexType?: SKNVertexType;
  vertexSize?: number;
  submeshes: SKNSubmesh[] = [];
  indices: number[] = [];
  vertices: SKNVertex[] = [];

  constructor() {
    // Properties are initialized when reading from file
  }

  /**
   * Reads an SKN file and initializes all fields
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    if (!raw) {
      throw new Error('Raw data is required for reading SKN files');
    }

    const bs = new BinStream(raw);
    
    // Read signature
    const signature = bs.readU32() as number;
    if (signature !== 0x00112233) {
      throw new WrongFileSignatureError(0x00112233, signature);
    }
    this.signature = `0x${signature.toString(16).toUpperCase().padStart(8, '0')}`;

    // Read version
    const [major, minor] = bs.readU16(2) as number[];
    this.version = parseFloat(`${major}.${minor}`);
    
    if (![0, 1, 2, 4].includes(major) || minor !== 1) {
      throw new UnsupportedFileVersionError(`${major}.${minor}`);
    }

    let indexCount: number;
    let vertexCount: number;

    if (major === 0) {
      // Version 0 doesn't have submesh data
      [indexCount, vertexCount] = bs.readU32(2) as number[];

      const submesh = new SKNSubmesh();
      submesh.name = 'Base';
      submesh.binHash = this.binHash(submesh.name);
      submesh.vertexStart = 0;
      submesh.vertexCount = vertexCount;
      submesh.indexStart = 0;
      submesh.indexCount = indexCount;
      this.submeshes = [submesh];
    } else {
      // Read submeshes
      const submeshCount = bs.readU32() as number;
      this.submeshes = [];
      
      for (let i = 0; i < submeshCount; i++) {
        const submesh = new SKNSubmesh();
        submesh.name = bs.readString(64, 'utf-8', true);
        submesh.binHash = this.binHash(submesh.name);
        [submesh.vertexStart, submesh.vertexCount, submesh.indexStart, submesh.indexCount] = bs.readU32(4) as number[];
        this.submeshes.push(submesh);
      }

      if (major === 4) {
        this.flags = bs.readU32() as number;
      }

      [indexCount, vertexCount] = bs.readU32(2) as number[];
      
      if (major === 4) {
        this.vertexSize = bs.readU32() as number;
        const vertexTypeValue = bs.readU32() as number;
        
        if (![0, 1, 2].includes(vertexTypeValue)) {
          throw new Error(`Invalid vertex_type: ${vertexTypeValue}`);
        }
        
        this.vertexType = vertexTypeValue as SKNVertexType;
        
        const minVec = bs.readVec3() as Vector;
        const maxVec = bs.readVec3() as Vector;
        this.boundingBox = new BoundingBox(minVec, maxVec);
        
        const spherePoint = bs.readVec3() as Vector;
        const sphereRadius = bs.readF32() as number;
        this.boundingSphere = new BoundingSphere(spherePoint, sphereRadius);
      }
    }

    if (indexCount % 3 > 0) {
      throw new Error(`Bad indices data: ${indexCount}`);
    }

    // Read indices and filter out degenerate triangles
    const rawIndices = bs.readU16(indexCount) as number[];
    this.indices = [];
    
    for (let i = 0; i < indexCount; i += 3) {
      const i0 = rawIndices[i];
      const i1 = rawIndices[i + 1];
      const i2 = rawIndices[i + 2];
      
      // Skip degenerate triangles (where any two indices are the same)
      if (i0 === i1 || i1 === i2 || i2 === i0) {
        continue;
      }
      
      this.indices.push(i0, i1, i2);
    }

    // Read vertices
    this.vertices = [];
    for (let i = 0; i < vertexCount; i++) {
      const vertex = new SKNVertex();
      
      vertex.position = bs.readVec3() as Vector;
      vertex.influences = bs.readU8(4) as [number, number, number, number];
      vertex.weights = bs.readF32(4) as [number, number, number, number];
      vertex.normal = bs.readVec3() as Vector;
      vertex.uv = bs.readVec2() as Vector;
      
      if (this.vertexType === SKNVertexType.COLOR || this.vertexType === SKNVertexType.TANGENT) {
        vertex.color = bs.readU8(4) as [number, number, number, number];
        
        if (this.vertexType === SKNVertexType.TANGENT) {
          vertex.tangent = bs.readVec4() as Vector;
        }
      }
      
      this.vertices.push(vertex);
    }
  }

  /**
   * Writes the SKN data to binary format
   * @param path - File path (used for error messages)
   * @param raw - If true, returns ArrayBuffer; if false, returns void
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): ArrayBuffer | void {
    const bs = new BinStream(undefined, true);
    
    // Write signature
    bs.writeU32(0x00112233);
    
    // Write version - match Python logic exactly
    const version = this.version;
    if (version !== undefined && version >= 4) {
      bs.writeU16(4, 1);
    } else {
      bs.writeU16(1, 1);
      // Set version to 1.1 if not already set (matching Python behavior)
      if (this.version === undefined) {
        (this as any).version = 1.1;
      }
    }
    
    // Write submeshes
    bs.writeU32(this.submeshes.length);
    for (const submesh of this.submeshes) {
      bs.writeString(submesh.name || '', 64, 'utf-8', 0);
      bs.writeU32(
        submesh.vertexStart || 0,
        submesh.vertexCount || 0,
        submesh.indexStart || 0,
        submesh.indexCount || 0
      );
    }
    
    // Write flags only for version >= 4
    if (version !== undefined && version >= 4) {
      bs.writeU32(this.flags || 0);
    }
    
    // Write counts
    bs.writeU32(this.indices.length, this.vertices.length);
    
    // Write version 4 specific data
    if (version !== undefined && version >= 4) {
      // Write vertex size and type
      const vertexType = this.vertexType !== undefined ? this.vertexType : SKNVertexType.BASIC;
      bs.writeU32(this.vertexSize || 32, vertexType);
      
      // Write bounding box - match Python format exactly
      if (this.boundingBox) {
        bs.writeVec3(this.boundingBox.minVec);
        bs.writeVec3(this.boundingBox.maxVec);
      } else {
        // Default bounding box
        bs.writeVec3(new Vector(-1, -1, -1));
        bs.writeVec3(new Vector(1, 1, 1));
      }
      
      // Write bounding sphere - match Python format exactly
      if (this.boundingSphere) {
        bs.writeVec3(this.boundingSphere.point);
        bs.writeF32(this.boundingSphere.radius);
      } else {
        // Default bounding sphere
        bs.writeVec3(new Vector(0, 0, 0));
        bs.writeF32(1.0);
      }
    }
    
    // Write indices
    bs.writeU16(...this.indices);
    
    // Write vertices
    const vertexType = this.vertexType !== undefined ? this.vertexType : SKNVertexType.BASIC;
    for (const vertex of this.vertices) {
      // Position
      bs.writeVec3(vertex.position || new Vector(0, 0, 0));
      
      // Influences (bone indices)
      const influences = vertex.influences || [0, 0, 0, 0];
      bs.writeU8(...influences);
      
      // Weights
      const weights = vertex.weights || [1.0, 0.0, 0.0, 0.0];
      bs.writeF32(...weights);
      
      // Normal
      bs.writeVec3(vertex.normal || new Vector(0, 1, 0));
      
      // UV coordinates
      bs.writeVec2(vertex.uv || new Vector(0.5, 0.5));
      
      // Color and tangent for COLOR and TANGENT vertex types
      if (vertexType === SKNVertexType.COLOR || vertexType === SKNVertexType.TANGENT) {
        const color = vertex.color || [255, 255, 255, 255];
        bs.writeU8(...color);
        
        if (vertexType === SKNVertexType.TANGENT) {
          bs.writeVec4(vertex.tangent || new Vector(1, 0, 0, 1));
        }
      }
    }
    
    if (raw) {
      return bs.getUsedBuffer();
    }
    
    return undefined;
  }

  /**
   * Converts the SKN to a JSON representation
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    
    if (this.signature !== undefined) result.signature = this.signature;
    if (this.version !== undefined) result.version = this.version;
    if (this.flags !== undefined) result.flags = this.flags;
    if (this.boundingBox !== undefined) result.boundingBox = this.boundingBox.toJSON();
    if (this.boundingSphere !== undefined) result.boundingSphere = this.boundingSphere.toJSON();
    if (this.vertexType !== undefined) result.vertexType = SKNVertexType[this.vertexType];
    if (this.vertexSize !== undefined) result.vertexSize = this.vertexSize;
    
    result.submeshes = this.submeshes.map(submesh => submesh.toJSON());
    result.indices = [...this.indices];
    result.vertices = this.vertices.map(vertex => vertex.toJSON());
    
    return result;
  }

  /**
   * Computes FNV1a hash for a string (used for bin_hash)
   * @param name - String to hash
   * @returns Hex string representation of hash
   */
  private binHash(name: string): string {
    // FNV1a hash implementation
    let hash = 0x811c9dc5; // FNV offset basis
    const fnvPrime = 0x01000193; // FNV prime
    
    for (let i = 0; i < name.length; i++) {
      hash ^= name.toLowerCase().charCodeAt(i);
      hash = Math.imul(hash, fnvPrime);
    }
    
    return (hash >>> 0).toString(16).padStart(8, '0');
  }
}