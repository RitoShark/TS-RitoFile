// SKN file format handler - matches Python skn.py exactly
import { Vector, BoundingBox, BoundingSphere } from '../structs';
import { BinStream } from '../stream';
import { bin_hash } from '../hash';
import { WrongSignatureFileError, UnsupportedFileVersionError, FileOperationError } from '../errors';

/**
 * Enum representing different vertex types in SKN files - matches Python SKNVertexType exactly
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
 * Represents a single Vertex - matches Python SKNVertex exactly
 * 
 * Fields:
 * --------
 *     `Optionals`:\n
 *         Based in :class:`SKN` Vertex_Type.\n
 *         `color`: A tuple, that represents an (RGBA), vertex_type in (SKNVertexType.COLOR, SKNVertexType.TANGENT).\n
 *         `tangent`: :class:`Vector`, vertex_type == SKNVertexType.TANGENT.\n
 *
 *     `Persistents between every vertex type`:\n
 *         `position`: :class:`Vector`, local XYZ position.\n
 *         `normal`: :class:`Vector`, normals of the vertex.
 *         `influences`: A tuple, representing each unique bone id that has influence in the vertex.\n
 *         `weights`: A tuple, representing how much weight the certain bone id has in the vertex.\n
 *         # Example of reading influences and weights:\n
 *         # Assume influence (102, 55, 0, 0), and weights (0.65, 0.35, 0, 0).\n
 *         # The joint with ID of 102 have an weight of 0.65 in the vertex.\n
 *         # The joint with ID of 55 have an weight of 0.35 in the vertex.\n
 *         # Both has to be with lenght 4, since league only allows max 4 influences in a bound skin mesh.\n
 *
 * Methods:
 * -------
 *     `__json__()`: Returns a dict of every fields. (field: value of the field)
 */
export class SKNVertex {
  // __slots__ equivalent - matches Python exactly
  position?: Vector;
  influences?: [number, number, number, number];
  weights?: [number, number, number, number];
  normal?: Vector;
  uv?: Vector;
  color?: [number, number, number, number];
  tangent?: Vector;

  constructor() {
    this.position = undefined;
    this.influences = undefined;
    this.weights = undefined;
    this.normal = undefined;
    this.uv = undefined;
    this.color = undefined;
    this.tangent = undefined;
  }

  /**
   * Returns a dict of every fields - matches Python __json__ exactly
   */
  __json__(): Record<string, any> {
    const slots = ['position', 'influences', 'weights', 'normal', 'uv', 'color', 'tangent'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      const value = (this as any)[key];
      result[key] = value;
    }
    
    return result;
  }

  /**
   * JavaScript compatibility alias for __json__
   */
  toJSON(): Record<string, any> {
    return this.__json__();
  }
}

/**
 * Represents a single Submesh - matches Python SKNSubmesh exactly
 *
 * Fields:
 * --------
 *     `name`: String, name of the submesh.\n
 *     `bin_hash`: String, name of the submesh as FNV1a lowered hash.\n
 *     `vertex_start`: Integer, where the vertex start.\n
 *     `vertex_count`: Integer, amount of unique vertices.\n
 *     `index_start`: Integer, where the index starts.\n
 *     `index_count`: Integer, amount of unique indices.\n
 *
 * Methods:
 * -------
 *     `__json__()`: Returns a dict of every fields. (field: value of the field)
 */
export class SKNSubmesh {
  // __slots__ equivalent - matches Python exactly
  name?: string;
  bin_hash?: string;
  vertex_start?: number;
  vertex_count?: number;
  index_start?: number;
  index_count?: number;

  constructor() {
    this.name = undefined;
    this.bin_hash = undefined;
    this.vertex_start = undefined;
    this.vertex_count = undefined;
    this.index_start = undefined;
    this.index_count = undefined;
  }

  /**
   * Returns a dict of every fields - matches Python __json__ exactly
   */
  __json__(): Record<string, any> {
    const slots = ['name', 'bin_hash', 'vertex_start', 'vertex_count', 'index_start', 'index_count'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      const value = (this as any)[key];
      result[key] = value;
    }
    
    return result;
  }

  /**
   * JavaScript compatibility alias for __json__
   */
  toJSON(): Record<string, any> {
    return this.__json__();
  }
}

/**
 * Represents a Simple Skin Mesh (3D File) from League of Legends - matches Python SKN exactly
 *
 * Fields:
 * -------
 *     Optionals for version with major being 4 (4.0, 4.1, ...):\n
 *         `bounding_box`: A :class:`BoundingBox` that represents the local bounding box, it has: min_vec, max_vec; while min and max together creates a Cube.\n
 *         `bounding_sphere`: A :class:`BoundingSphere` that represents the local bounding sphere, it has: point, radius; while point and radius together creates a Sphere.\n
 *         `flags`: Integer that represents the flags.\n
 *         `vertex_type`: :class:`SKNVertexType` that represents the vertex type.\n
 *         `vertex_size`: Integer that represents the vertex size.\n
 *     
 *     Persistents between every version:
 *         `signature`: A string that contains the hex value of the SKN signature.\n
 *         `version`: A float that represents the version (major.minor).\n
 *         `submeshes`: A list of :class:`SKNSubmesh`.\n
 *         `vertices`: A list of :class:`SKNVertex`.\n
 *         `indices`: A list of integers that represents every 3 vertice index thats connects to a triangle,
 *             example: (0, 5, 4, ...) vertex 0, 5, 4 connects together to make a triangle.\n
 * 
 * Methods:
 * -------
 *     `read()`: Used to read any supported SKN file, it fills the fields of the instance.\n
 *     `__json__()`: Returns a dict of every fields. (field: value of the field).\n
 *     `stream()`: Used to manually write / read SKN files.
 */
export class SKN {
  // __slots__ equivalent - matches Python exactly
  signature?: string;
  version?: number;
  flags?: number;
  bounding_box?: BoundingBox;
  bounding_sphere?: BoundingSphere;
  vertex_type?: SKNVertexType;
  vertex_size?: number;
  submeshes: SKNSubmesh[];
  indices: number[];
  vertices: SKNVertex[];

  constructor() {
    this.signature = undefined;
    this.version = undefined;
    this.flags = undefined;
    this.bounding_box = undefined;
    this.bounding_sphere = undefined;
    this.vertex_type = undefined;
    this.vertex_size = undefined;
    this.submeshes = [];
    this.indices = [];
    this.vertices = [];
  }

  /**
   * Creates a BinStream for file I/O operations - matches Python stream() method exactly
   * @param path - File path
   * @param mode - File mode ('rb' for read, 'wb' for write)
   * @param raw - Raw data or boolean flag
   * @returns BinStream instance
   */
  stream(path: string, mode: string, raw?: ArrayBuffer | Uint8Array | Buffer | boolean | null): BinStream {
    if (raw !== null && raw !== undefined) {
      if (raw === true) {
        // Return empty BinStream for writing - matches Python BytesIO()
        return new BinStream(undefined, true);
      } else {
        // Return BinStream with raw data - matches Python BytesIO(raw)
        return new BinStream(raw as ArrayBuffer | Uint8Array | Buffer);
      }
    }
    // For file operations, we'll need to handle this differently in browser vs Node.js
    // For now, throw an error as file operations require raw data in browser context
    throw new Error('File operations require raw data in browser context');
  }

  /**
   * Initialize the fields of :class:`SKN` - matches Python read() method exactly
   *
   * Parameters
   * ------------
   * `path`: Optional[:class:`str`]
   *     File path to read the SKN using an existing file that should work in `open(path)`.\n
   * 
   * `raw`: Optional[:class:`bytes`]
   *     None (`Default value`): Recommended if reading from an file in local hard drive.
   *     bytes: Reads SKN information from a bytes object.\n
   *
   * Raises
   * --------
   * `WrongFileSignature.`\n
   * `UnsupportedFileVersion.`\n
   * `InvalidMethodUsage.`\n
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer | null): void {
    const bs = this.stream(path, 'rb', raw);
    
    // Read signature - matches Python exactly
    const [signature] = bs.read_u32();
    if (signature !== 0x00112233) {
      throw new WrongSignatureFileError('SKN', path, signature);
    }
    this.signature = signature.toString(16);

    // Read version - matches Python exactly
    const [major, minor] = bs.read_u16(2);
    this.version = parseFloat(`${major}.${minor}`);
    if (![0, 2, 4].includes(major) || minor !== 1) {
      throw new UnsupportedFileVersionError('SKN', path, `${major}.${minor}`);
    }

    let index_count: number;
    let vertex_count: number;

    if (major === 0) {
      // version 0 doesn't have submesh data - matches Python exactly
      [index_count, vertex_count] = bs.read_u32(2);

      const submesh = new SKNSubmesh();
      submesh.name = 'Base';
      submesh.bin_hash = bin_hash(submesh.name);
      submesh.vertex_start = 0;
      submesh.vertex_count = vertex_count;
      submesh.index_start = 0;
      submesh.index_count = index_count;
      this.submeshes = [submesh];
    } else {
      // read submeshes - matches Python exactly
      const [submesh_count] = bs.read_u32();
      this.submeshes = [];
      
      for (let i = 0; i < submesh_count; i++) {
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

      [index_count, vertex_count] = bs.read_u32(2);
      
      if (major === 4) {
        const [vertex_size] = bs.read_u32();
        this.vertex_size = vertex_size;
        const [vertex_type] = bs.read_u32();
        
        if (![0, 1, 2].includes(vertex_type)) {
          throw new FileOperationError('Read', 'SKN', path, `Invalid vertex_type: ${vertex_type}`);
        }
        
        this.vertex_type = vertex_type as SKNVertexType;
        
        const [min_vec] = bs.read_vec3();
        const [max_vec] = bs.read_vec3();
        this.bounding_box = new BoundingBox(min_vec, max_vec);
        
        const [sphere_point] = bs.read_vec3();
        const [sphere_radius] = bs.read_f32();
        this.bounding_sphere = new BoundingSphere(sphere_point, sphere_radius);
      }
    }

    if (index_count % 3 > 0) {
      throw new FileOperationError('Read', 'SKN', path, `Bad indices data: ${index_count}`);
    }

    // read unique indices - matches Python exactly
    const indices = bs.read_u16(index_count);
    this.indices = [];
    for (let i = 0; i < index_count; i += 3) {
      if (indices[i] === indices[i+1] || indices[i+1] === indices[i+2] || indices[i+2] === indices[i]) {
        continue;
      }
      this.indices.push(indices[i], indices[i+1], indices[i+2]);
    }

    // read vertices - matches Python exactly
    this.vertices = [];
    for (let i = 0; i < vertex_count; i++) {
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
   * Exports an bytes with :class:`SKN` infos - matches Python write() method exactly
   *
   * Parameters
   * ------------
   * `path`: Optional[:class:`str`]
   *     File path to write the SKN that should work in `open(path, 'wb')`.\n
   * 
   * `raw`: Optional[:class:`bytes`]
   *     None (`Default value`): Recommended if writing in local memory.
   *     bytes: Outputs the SKN information in an bytes object.\n
   */
  write(path: string, raw?: boolean | null): ArrayBuffer | null {
    const bs = this.stream(path, 'wb', raw === null ? true : raw);
    
    // magic, version - matches Python exactly
    bs.write_u32(0x00112233);
    if (this.version !== null && this.version !== undefined && this.version >= 4) {
      bs.write_u16(4, 1);
    } else {
      bs.write_u16(1, 1);
      this.version = 1.1;
    }
    
    // submesh - matches Python exactly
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
    
    if (this.version >= 4) {
      bs.write_u32(this.flags || 0);
    }
    
    // stuffs - matches Python exactly
    bs.write_u32(this.indices.length, this.vertices.length);
    if (this.version >= 4) {
      bs.write_u32(this.vertex_size || 0, (this.vertex_type as any)?.value || this.vertex_type || 0);
      // Python: bs.write_vec3(*self.bounding_box) - unpacks min_vec and max_vec
      bs.write_vec3(this.bounding_box!.min_vec);
      bs.write_vec3(this.bounding_box!.max_vec);
      // Python: bs.write_vec3(self.bounding_sphere[0]) and bs.write_f32(self.bounding_sphere[1])
      bs.write_vec3(this.bounding_sphere!.point);
      bs.write_f32(this.bounding_sphere!.radius);
    }
    
    // indices vertices - matches Python exactly
    bs.write_u16(...this.indices);
    for (const vertex of this.vertices) {
      bs.write_vec3(vertex.position!);
      bs.write_u8(...vertex.influences!);
      bs.write_f32(...vertex.weights!);
      bs.write_vec3(vertex.normal!);
      bs.write_vec2(vertex.uv!);
      if (this.vertex_type === SKNVertexType.COLOR || this.vertex_type === SKNVertexType.TANGENT) {
        bs.write_u8(...vertex.color!);
        if (this.vertex_type === SKNVertexType.TANGENT) {
          bs.write_vec4(vertex.tangent!);
        }
      }
    }

    return raw ? bs.getUsedBuffer() : null;
  }

  /**
   * Returns a dict of every fields - matches Python __json__ exactly
   */
  __json__(): Record<string, any> {
    const slots = ['signature', 'version', 'flags', 'bounding_box', 'bounding_sphere', 'vertex_type', 'vertex_size', 'submeshes', 'indices', 'vertices'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      const value = (this as any)[key];
      // Handle vertex_type enum serialization to match Python
      if (key === 'vertex_type' && typeof value === 'number') {
        result[key] = sknVertexTypeToJSON(value);
      } else {
        result[key] = value;
      }
    }
    
    return result;
  }

  /**
   * JavaScript compatibility alias for __json__
   */
  toJSON(): Record<string, any> {
    return this.__json__();
  }
}