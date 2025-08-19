import { BinStream } from '../stream';
import { Vector, BoundingBox } from '../structs';
import { WrongFileSignatureError, UnsupportedFileVersionError } from '../errors';

export enum SOFlag {
  HasVcp = 1,
  HasLocalOriginLocatorAndPivot = 2
}

// Helper function to convert SOFlag to JSON string matching Python behavior
export function soFlagToJSON(flag: SOFlag): string {
  switch (flag) {
    case SOFlag.HasVcp:
      return 'HasVcp';
    case SOFlag.HasLocalOriginLocatorAndPivot:
      return 'HasLocalOriginLocatorAndPivot';
    default:
      return String(flag);
  }
}

/**
 * Represents either a SCO or an SCB.
 * 
 * Fields:
 * --------
 *     `Optionals for SCO`:
 *         `pivot`: Vector that represents the pivot of the SCO, because them does not store bones.
 *     
 *     `Optionals for SCB`:
 *         `flags`: A SOFlag.
 *         `version`: A float.
 *         `vertex_type`: A integer that represents the vertex type.
 *         `bounding_box`: BoundingBox that has a min and max vectors.
 *         `colors`: A list of RGBA values, only created if the SCB vertex_type >= 1.
 * 
 *     `Shared`:
 *         `material`: A string that represents the material name from the SO.
 *         `name`: A string that represents the name of the SO.
 *         `indices`: A list of integers that contains the vertices indices.
 *         `positions`: A list of vertices Vector.
 *         `central`: A Vector.
 * 
 * Methods:
 * -------
 *     `read_sco()`: Used to read any supported SCO file, it fills the fields of the instance.
 *     `read_scb()`: Used to read any supported SCB file, it fills the fields of the instance.
 *     `stream_sco()`: Used to manually write / read SCO files.
 *     `stream_scb()`: Used to manually write / read SCB files.
 *     `__json__()`: Returns a dict of every fields. {field: value of the field}.
 */
export class SO {
  // Python __slots__ equivalent properties using snake_case
  signature?: string;
  version?: number;
  flags?: SOFlag;
  name?: string;
  central?: Vector;
  pivot?: Vector;
  bounding_box?: BoundingBox;
  material?: string;
  vertex_type?: number;
  indices: number[] = [];
  positions: Vector[] = [];
  uvs: Vector[] = [];
  colors?: number[][];

  constructor(
    signature?: string,
    version?: number,
    flags?: number,
    name?: string,
    central?: Vector,
    pivot?: Vector,
    bounding_box?: BoundingBox,
    material?: string,
    vertex_type?: number,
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
    this.bounding_box = bounding_box;
    this.material = material;
    this.vertex_type = vertex_type;
    this.indices = indices;
    this.positions = positions;
    this.uvs = uvs;
    this.colors = colors;
  }

  __json__(): Record<string, any> {
    const slots = [
      'signature', 'version', 'flags', 'name',
      'central', 'pivot', 'bounding_box', 'material', 'vertex_type',
      'indices', 'positions', 'uvs', 'colors'
    ];
    const result: Record<string, any> = {};
    for (const key of slots) {
      result[key] = (this as any)[key];
    }
    return result;
  }

  stream(path: string, mode: string, raw?: ArrayBuffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {  // the bool True value
        return new BinStream(undefined, true);
      } else {
        return new BinStream(raw as ArrayBuffer);
      }
    }
    // In a real implementation, you would handle file system operations
    throw new Error('File system operations not implemented - use raw parameter');
  }

  stream_sco(path: string, mode: string, raw?: string | ArrayBuffer | boolean): { readlines?: () => string[], write?: (data: string) => void, getvalue?: () => string } {
    if (raw !== undefined) {
      if (raw === true) {  // the bool True value
        let content = '';
        return {
          write: (data: string) => { content += data; },
          getvalue: () => content
        };
      } else {
        const stringData = typeof raw === 'string' ? raw : new TextDecoder('ascii').decode(raw as ArrayBuffer);
        return {
          readlines: () => stringData.split('\n').map(line => line.replace('\r', ''))
        };
      }
    }
    // In a real implementation, you would handle file system operations
    throw new Error('File system operations not implemented - use raw parameter');
  }

  stream_scb(path: string, mode: string, raw?: ArrayBuffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {  // the bool True value
        return new BinStream(undefined, true);
      } else {
        return new BinStream(raw as ArrayBuffer);
      }
    }
    // In a real implementation, you would handle file system operations
    throw new Error('File system operations not implemented - use raw parameter');
  }

  /**
   * Initialize the fields of SO, using SCO.
   * 
   * Parameters
   * ------------
   * `path`: Optional[str]
   *     File path to read the SCO using an existing file that should work in `open(path)`.
   * 
   * `raw`: Optional[bytes]
   *     None (`Default value`): Recommended if reading from an file in local memory.
   *     bytes (`String encoded as ascii`): Reads SCO information from it.
   * 
   * Raises
   * --------
   * `WrongFileSignature.`
   * `InvalidMethodUsage.`
   */
  read_sco(path: string, raw?: ArrayBuffer): void {
    const f = this.stream_sco(path, 'r', raw);
    const lines = f.readlines!();
    const processedLines = lines.map(line => line.replace(/\n$/, ''));

    this.signature = processedLines[0];
    if (this.signature !== '[ObjectBegin]') {
      throw new WrongFileSignatureError(
        'SCO',
        path,
        this.signature
      );
    }

    let index = 1;  // skip magic
    const len1234 = processedLines.length;
    this.indices = [];
    this.positions = [];
    this.uvs = [];
    
    while (index < len1234) {
      const inp = processedLines[index].split(/\s+/);
      if (inp.length === 0) {  // cant split, definitely not voldemort
        index++;
        continue;
      }
      
      if (inp[0] === 'Name=') {
        this.name = inp[1];
      } else if (inp[0] === 'CentralPoint=') {
        this.central = new Vector(
          parseFloat(inp[1]), parseFloat(inp[2]), parseFloat(inp[3]));
      } else if (inp[0] === 'PivotPoint=') {
        this.pivot = new Vector(
          parseFloat(inp[1]), parseFloat(inp[2]), parseFloat(inp[3]));
      } else if (inp[0] === 'Verts=') {
        const vertex_count = parseInt(inp[1]);
        for (let i = index + 1; i < index + 1 + vertex_count; i++) {
          const inp2 = processedLines[i].split(/\s+/);
          this.positions.push(new Vector(
            parseFloat(inp2[0]), parseFloat(inp2[1]), parseFloat(inp2[2])));
        }
        index = index + vertex_count;
        continue;
      } else if (inp[0] === 'Faces=') {
        const face_count = parseInt(inp[1]);
        for (let i = index + 1; i < index + 1 + face_count; i++) {
          const inp2 = processedLines[i].replace(/\t/g, ' ').split(/\s+/);

          // skip bad faces
          const face = [parseInt(inp2[1]), parseInt(inp2[2]), parseInt(inp2[3])];
          if (face[0] === face[1] || face[1] === face[2] || face[2] === face[0]) {
            continue;
          }
          this.indices.push(...face);

          this.material = inp2[4];

          // u v, u v, u v
          this.uvs.push(new Vector(parseFloat(inp2[5]), parseFloat(inp2[6])));
          this.uvs.push(new Vector(parseFloat(inp2[7]), parseFloat(inp2[8])));
          this.uvs.push(new Vector(parseFloat(inp2[9]), parseFloat(inp2[10])));
        }
        index = index + face_count;
        continue;
      }

      index++;
    }
  }

  write_sco(path: string, raw?: boolean): string | undefined {
    const f = this.stream_sco(path, 'w', raw);
    
    f.write!('[ObjectBegin]\n');  // magic
    f.write!(`Name= ${this.name}\n`);  // name
    // central
    f.write!(
      `CentralPoint= ${this.central!.x.toFixed(4)} ${this.central!.y.toFixed(4)} ${this.central!.z!.toFixed(4)}\n`);
    // pivot
    if (this.pivot !== undefined) {
      f.write!(
        `PivotPoint= ${this.pivot.x.toFixed(4)} ${this.pivot.y.toFixed(4)} ${this.pivot.z!.toFixed(4)}\n`);
    }
    // positions
    f.write!(`Verts= ${this.positions.length}\n`);
    for (const position of this.positions) {
      f.write!(`${position.x.toFixed(4)} ${position.y.toFixed(4)} ${position.z!.toFixed(4)}\n`);
    }
    // faces
    const face_count = Math.floor(this.indices.length / 3);
    f.write!(`Faces= ${face_count}\n`);
    for (let i = 0; i < face_count; i++) {
      const index = i * 3;
      f.write!('3\t');
      f.write!(` ${this.indices[index].toString().padStart(5)}`);
      f.write!(` ${this.indices[index + 1].toString().padStart(5)}`);
      f.write!(` ${this.indices[index + 2].toString().padStart(5)}`);
      f.write!(`\t${this.material!.padStart(20)}\t`);
      f.write!(`${this.uvs[index].x.toFixed(12)} ${this.uvs[index].y.toFixed(12)} `);
      f.write!(`${this.uvs[index + 1].x.toFixed(12)} ${this.uvs[index + 1].y.toFixed(12)} `);
      f.write!(`${this.uvs[index + 2].x.toFixed(12)} ${this.uvs[index + 2].y.toFixed(12)}\n`);
    }
    f.write!('[ObjectEnd]');
    return raw ? f.getvalue!() : undefined;
  }

  /**
   * Initialize the fields of SO, using a SCB.
   * 
   * Parameters
   * ------------
   * `path`: Optional[str]
   *     File path to read the SCB using an existing file that should work in `open(path)`.
   * 
   * `raw`: Optional[bytes]
   *     None (`Default value`): Recommended if reading from an file in local memory.
   *     bytes: Reads SCB information from a bytes object.
   * 
   * Raises
   * --------
   * `WrongFileSignature.`
   * `UnsupportedFileVersion.`
   * `InvalidMethodUsage.`
   */
  read_scb(path: string, raw?: ArrayBuffer): void {
    const bs = this.stream_scb(path, 'rb', raw);
    
    this.signature = bs.read_s(8)[0];
    if (this.signature !== 'r3d2Mesh') {
      throw new WrongFileSignatureError(
        'SCB',
        path,
        this.signature
      );
    }

    const [major, minor] = bs.read_u16(2);
    this.version = parseFloat(`${major}.${minor}`);
    if (![3, 2].includes(major) && minor !== 1) {
      throw new UnsupportedFileVersionError(
        'SCB',
        path,
        `${major}.${minor}`
      );
    }

    this.name = bs.read_s_padded(128)[0];
    const [vertex_count, face_count, flags_value] = bs.read_u32(3);
    this.flags = flags_value as SOFlag;

    // bounding box
    this.bounding_box = [bs.read_vec3()[0], bs.read_vec3()[0]] as any;

    if (major === 3 && minor === 2) {
      this.vertex_type = bs.read_u32()[0];
    }

    this.positions = bs.read_vec3(vertex_count);
    if (this.vertex_type !== undefined) {
      if (this.vertex_type >= 1) {
        this.colors = [];
        for (let i = 0; i < vertex_count; i++) {
          this.colors.push(bs.read_u8(4));
        }
      }
    }

    this.central = bs.read_vec3()[0];
    this.indices = [];
    this.uvs = [];
    
    for (let i = 0; i < face_count; i++) {
      const face = bs.read_u32(3);
      if (face[0] === face[1] || face[1] === face[2] || face[2] === face[0]) {
        continue;
      }
      this.indices.push(...face);

      this.material = bs.read_s_padded(64)[0];

      const uvs = bs.read_f32(6);

      // u u u, v v v
      this.uvs.push(new Vector(uvs[0], uvs[3]));
      this.uvs.push(new Vector(uvs[1], uvs[4]));
      this.uvs.push(new Vector(uvs[2], uvs[5]));
    }
  }

  write_scb(path: string, raw?: boolean): ArrayBuffer | undefined {
    const get_bounding_box = (): [Vector, Vector] => {
      const min = new Vector(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
      const max = new Vector(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);
      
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

    const bs = this.stream_scb(path, 'wb', raw);
    
    // signature, version
    bs.write_s('r3d2Mesh');
    bs.write_u16(3, 2);
    // name but nothing is fine
    bs.write_s_padded('', 128);
    // position count, face count, flags
    const face_count = Math.floor(this.indices.length / 3);
    bs.write_u32(this.positions.length, face_count, this.flags!.valueOf());
    bs.write_vec3(...get_bounding_box()); // bounding box
    bs.write_u32(0); // vertex color
    // positions
    bs.write_vec3(...this.positions);
    // central
    bs.write_vec3(this.central!);
    // faces
    for (let i = 0; i < face_count; i++) {
      const index = i * 3;
      bs.write_u32(
        this.indices[index], this.indices[index + 1], this.indices[index + 2]);

      bs.write_s_padded(this.material!, 64);
      // u u u, v v v
      bs.write_f32(
        this.uvs[index].x, this.uvs[index + 1].x, this.uvs[index + 2].x,
        this.uvs[index].y, this.uvs[index + 1].y, this.uvs[index + 2].y
      );
    }
    
    return raw ? bs.raw() : undefined;
  }


}