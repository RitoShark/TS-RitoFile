// SKN file format handler
import { Vector, BoundingBox, BoundingSphere } from '../structs';
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError, FileOperationError } from '../errors';
import { bin_hash } from '../hash';

/**
 * Enum representing different vertex types in SKN files
 */
export enum SKNVertexType {
  BASIC = 0,
  COLOR = 1,
  TANGENT = 2
}

/**
 * Helper function to get enum name for JSON serialization (matches Python __json__)
 */
export function sknVertexTypeToJSON(value: SKNVertexType): string {
  switch (value) {
    case SKNVertexType.BASIC: return 'BASIC';
    case SKNVertexType.COLOR: return 'COLOR';
    case SKNVertexType.TANGENT: return 'TANGENT';
    default: return 'BASIC';
  }
}



/**
 * Represents a vertex in an SKN file with various optional properties
 * depending on the vertex type
 */
export class SKNVertex {
  // __slots__ equivalent - define all possible properties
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
   * Converts the vertex to a JSON representation matching Python __json__
   */
  toJSON(): Record<string, any> {
    const slots = ['position', 'influences', 'weights', 'normal', 'uv', 'color', 'tangent'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      const value = (this as any)[key];
      if (value !== undefined) {
        result[key] = value;
      }
    }
    
    return result;
  }
}

/**
 * Represents a submesh within an SKN file
 */
export class SKNSubmesh {
  // __slots__ equivalent - define all possible properties
  name?: string;
  bin_hash?: string;
  vertex_start?: number;
  vertex_count?: number;
  index_start?: number;
  index_count?: number;

  constructor() {
    // Properties are initialized when reading from file
  }

  /**
   * Converts the submesh to a JSON representation matching Python __json__
   */
  toJSON(): Record<string, any> {
    const slots = ['name', 'bin_hash', 'vertex_start', 'vertex_count', 'index_start', 'index_count'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      const value = (this as any)[key];
      if (value !== undefined) {
        result[key] = value;
      }
    }
    
    return result;
  }
}

/**
 * Represents a Simple Skin Mesh (3D File) from League of Legends
 */
export class SKN {
  // __slots__ equivalent - define all possible properties
  signature?: string;
  version?: number;
  flags?: number;
  bounding_box?: BoundingBox;
  bounding_sphere?: BoundingSphere;
  vertex_type?: SKNVertexType;
  vertex_size?: number;
  submeshes: SKNSubmesh[] = [];
  indices: number[] = [];
  vertices: SKNVertex[] = [];

  constructor() {
    // Properties are initialized when reading from file
    this.submeshes = [];
    this.indices = [];
    this.vertices = [];
  }

  /**
   * Creates a BinStream for file I/O operations matching Python stream() method
   * @param path - File path
   * @param mode - File mode ('rb' for read, 'wb' for write)
   * @param raw - Raw data or boolean flag
   * @returns BinStream instance
   */
  stream(path: string, mode: string, raw?: ArrayBuffer | Uint8Array | Buffer | boolean | null): BinStream {
    if (raw !== null && raw !== undefined) {
      if (raw === true) {
        // Return empty BinStream for writing
        return new BinStream(undefined, true);
      } else if (raw instanceof ArrayBuffer || raw instanceof Uint8Array || (typeof Buffer !== 'undefined' && Buffer.isBuffer && Buffer.isBuffer(raw))) {
        // Return BinStream with raw data
        return new BinStream(raw);
      }
    }
    
    // For file operations, we'll need to handle this differently in browser vs Node.js
    // For now, throw an error as file operations require raw data in browser context
    throw new Error('File operations require raw data in browser context');
  }

  /**
   * Reads an SKN file and initializes all fields
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer | null): void {
    const bs = this.stream(path, 'rb', raw);
    
    // Read signature
    const [signature] = bs.read_u32();
    if (signature !== 0x00112233) {
      throw new WrongFileSignatureError('SKN', path, signature);
    }
    this.signature = signature.toString(16);

    // Read version
    const [major, minor] = bs.read_u16(2);
    this.version = parseFloat(`${major}.${minor}`);
    
    if (![0, 2, 4].includes(major) || minor !== 1) {
      throw new UnsupportedFileVersionError('SKN', path, `${major}.${minor}`);
    }

    let indexCount: number;
    let vertexCount: number;

    if (major === 0) {
      // Version 0 doesn't have submesh data
      [indexCount, vertexCount] = bs.read_u32(2);

      const submesh = new SKNSubmesh();
      submesh.name = 'Base';
      submesh.bin_hash = bin_hash(submesh.name);
      submesh.vertex_start = 0;
      submesh.vertex_count = vertexCount;
      submesh.index_start = 0;
      submesh.index_count = indexCount;
      this.submeshes = [submesh];
    } else {
      // Read submeshes
      const [submeshCount] = bs.read_u32();
      this.submeshes = [];
      
      for (let i = 0; i < submeshCount; i++) {
        const submesh = new SKNSubmesh();
        const [name] = bs.read_s_padded(64);
        submesh.name = name;
        submesh.bin_hash = bin_hash(submesh.name);
        [submesh.vertex_start, submesh.vertex_count, submesh.index_start, submesh.index_count] = bs.read_u32(4);
        this.submeshes.push(submesh);
      }

      if (major === 4) {
        const [flags] = bs.read_u32();
        this.flags = flags;
      }

      [indexCount, vertexCount] = bs.read_u32(2);
      
      if (major === 4) {
        const [vertex_size] = bs.read_u32();
        this.vertex_size = vertex_size;
        const [vertex_type] = bs.read_u32();
        
        if (![0, 1, 2].includes(vertex_type)) {
          throw new FileOperationError('Read', 'SKN', path, `Invalid vertex_type: ${vertex_type}`);
        }
        
        this.vertex_type = vertex_type as SKNVertexType;
        
        const [minVec] = bs.read_vec3();
        const [maxVec] = bs.read_vec3();
        this.bounding_box = new BoundingBox(minVec, maxVec);
        
        const [spherePoint] = bs.read_vec3();
        const [sphereRadius] = bs.read_f32();
        this.bounding_sphere = new BoundingSphere(spherePoint, sphereRadius);
      }
    }

    if (indexCount % 3 > 0) {
      throw new FileOperationError('Read', 'SKN', path, `Bad indices data: ${indexCount}`);
    }

    // Read indices and filter out degenerate triangles
    const rawIndices = bs.read_u16(indexCount);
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
      
      const [position] = bs.read_vec3();
      vertex.position = position;
      vertex.influences = bs.read_u8(4) as [number, number, number, number];
      vertex.weights = bs.read_f32(4) as [number, number, number, number];
      const [normal] = bs.read_vec3();
      vertex.normal = normal;
      const [uv] = bs.read_vec2();
      vertex.uv = uv;
      
      if (this.vertex_type === SKNVertexType.COLOR || this.vertex_type === SKNVertexType.TANGENT) {
        vertex.color = bs.read_u8(4) as [number, number, number, number];
        
        if (this.vertex_type === SKNVertexType.TANGENT) {
          const [tangent] = bs.read_vec4();
          vertex.tangent = tangent;
        }
      }
      
      this.vertices.push(vertex);
    }
  }

  /**
   * Writes the SKN data to binary format
   * @param path - File path (used for error messages)
   * @param raw - If null/undefined, writes to file; if true, returns ArrayBuffer
   * @returns ArrayBuffer if raw is true, null otherwise
   */
  write(path: string, raw?: boolean | null): ArrayBuffer | null {
    const bs = this.stream(path, 'wb', true);
    
    // Write signature
    bs.write_u32(0x00112233);
    
    // Write version - match Python logic exactly
    if (this.version !== null && this.version !== undefined && this.version >= 4) {
      bs.write_u16(4, 1);
    } else {
      bs.write_u16(1, 1);
      this.version = 1.1;
    }
    
    // Write submeshes
    bs.write_u32(this.submeshes.length);
    for (const submesh of this.submeshes) {
      bs.write_s_padded(submesh.name || '', 64);
      bs.write_u32(
        submesh.vertex_start || 0,
        submesh.vertex_count || 0,
        submesh.index_start || 0,
        submesh.index_count || 0
      );
    }
    
    // Write flags only for version >= 4
    if (this.version >= 4) {
      bs.write_u32(this.flags || 0);
    }
    
    // Write counts
    bs.write_u32(this.indices.length, this.vertices.length);
    
    // Write version 4 specific data
    if (this.version >= 4) {
      // Write vertex size and type
      const vertexType = this.vertex_type !== undefined ? this.vertex_type : SKNVertexType.BASIC;
      bs.write_u32(this.vertex_size || 32, vertexType);
      
      // Write bounding box - match Python format exactly
      // Python: bs.write_vec3(*self.bounding_box) unpacks min_vec and max_vec
      bs.write_vec3(this.bounding_box!.min_vec);
      bs.write_vec3(this.bounding_box!.max_vec);
      
      // Write bounding sphere - match Python format exactly
      // Python: bs.write_vec3(self.bounding_sphere[0]) and bs.write_f32(self.bounding_sphere[1])
      bs.write_vec3(this.bounding_sphere!.point);
      bs.write_f32(this.bounding_sphere!.radius);
    }
    
    // Write indices
    bs.write_u16(...this.indices);
    
    // Write vertices
    const vertexType = this.vertex_type !== undefined ? this.vertex_type : SKNVertexType.BASIC;
    for (const vertex of this.vertices) {
      // Position
      bs.write_vec3(vertex.position!);
      
      // Influences (bone indices)
      bs.write_u8(...vertex.influences!);
      
      // Weights
      bs.write_f32(...vertex.weights!);
      
      // Normal
      bs.write_vec3(vertex.normal!);
      
      // UV coordinates
      bs.write_vec2(vertex.uv!);
      
      // Color and tangent for COLOR and TANGENT vertex types
      if (vertexType === SKNVertexType.COLOR || vertexType === SKNVertexType.TANGENT) {
        bs.write_u8(...vertex.color!);
        
        if (vertexType === SKNVertexType.TANGENT) {
          bs.write_vec4(vertex.tangent!);
        }
      }
    }
    
    return raw ? bs.getUsedBuffer() : null;
  }

  /**
   * Converts the SKN to a JSON representation matching Python __json__
   */
  toJSON(): Record<string, any> {
    const slots = ['signature', 'version', 'flags', 'bounding_box', 'bounding_sphere', 'vertex_type', 'vertex_size', 'submeshes', 'indices', 'vertices'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      const value = (this as any)[key];
      if (value !== undefined) {
        // Handle vertex_type enum serialization to match Python
        if (key === 'vertex_type' && typeof value === 'number') {
          result[key] = sknVertexTypeToJSON(value);
        } else {
          result[key] = value;
        }
      }
    }
    
    return result;
  }

}