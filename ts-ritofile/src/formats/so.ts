import * as fs from 'fs';
import { JsonSerializable } from '../core/json-encoder';
import { Vector } from '../structures/vector';
import { BoundingBox } from '../structures/bounding-box';
import { BinStream } from '../stream/bin-stream';

export enum SOFlag {
  HasVcp = 1,
  HasLocalOriginLocatorAndPivot = 2
}

// Helper function to serialize SOFlag to JSON (matching Python's __json__)
export function soFlagToJSON(flag: SOFlag): string {
  return SOFlag[flag];
}

export class SOError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SOError';
  }
}

export class SO implements JsonSerializable {
  public signature?: string;
  public version?: number;
  public flags?: SOFlag;
  public name?: string;
  public central?: Vector;
  public pivot?: Vector;
  public bounding_box?: [Vector, Vector];
  public material?: string;
  public vertex_type?: number;
  public indices: number[] = [];
  public positions: Vector[] = [];
  public uvs: Vector[] = [];
  public colors: number[][] = [];

  constructor(
    signature?: string,
    version?: number,
    flags?: number,
    name?: string,
    central?: Vector,
    pivot?: Vector,
    bounding_box?: [Vector, Vector],
    material?: string,
    vertex_type?: number,
    indices: number[] = [],
    positions: Vector[] = [],
    uvs: Vector[] = [],
    colors: number[][] = []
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

  private stream(path: string, mode: string, raw?: Buffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return BinStream.create();
      } else {
        return BinStream.fromBuffer(raw as Buffer);
      }
    }
    return BinStream.fromFile(path, mode);
  }

  private stream_sco(path: string, mode: string, raw?: Buffer | boolean): string {
    if (raw !== undefined) {
      if (raw === true) {
        return '';
      } else {
        return (raw as Buffer).toString('ascii');
      }
    }
    return fs.readFileSync(path, 'ascii');
  }

  private stream_scb(path: string, mode: string, raw?: Buffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return BinStream.create();
      } else {
        return BinStream.fromBuffer(raw as Buffer);
      }
    }
    return BinStream.fromFile(path, mode);
  }

  read_sco(path?: string, raw?: Buffer): void {
    const content = raw ? raw.toString('ascii') : fs.readFileSync(path!, 'ascii');
    const lines = content.split('\n').map(line => line.replace('\r', ''));

    this.signature = lines[0];
    if (this.signature !== '[ObjectBegin]') {
      throw new SOError(`pyRitoFile: Failed: Read SCO ${path || 'buffer'}: Wrong file signature: ${this.signature}`);
    }

    let index = 1; // skip magic
    const len1234 = lines.length;
    this.indices = [];
    this.positions = [];
    this.uvs = [];

    while (index < len1234) {
      const inp = lines[index].split(/\s+/).filter(s => s.length > 0);
      if (inp.length === 0) {
        index++;
        continue;
      }

      if (inp[0] === 'Name=') {
        this.name = inp[1];
      } else if (inp[0] === 'CentralPoint=') {
        this.central = new Vector(
          parseFloat(inp[1]),
          parseFloat(inp[2]),
          parseFloat(inp[3])
        );
      } else if (inp[0] === 'PivotPoint=') {
        this.pivot = new Vector(
          parseFloat(inp[1]),
          parseFloat(inp[2]),
          parseFloat(inp[3])
        );
      } else if (inp[0] === 'Verts=') {
        const vertex_count = parseInt(inp[1]);
        let i;
        for (i = index + 1; i < index + 1 + vertex_count && i < lines.length; i++) {
          const inp2 = lines[i].split(/\s+/).filter(s => s.length > 0);
          this.positions.push(new Vector(
            parseFloat(inp2[0]),
            parseFloat(inp2[1]),
            parseFloat(inp2[2])
          ));
        }
        index = i;
        continue;
      } else if (inp[0] === 'Faces=') {
        const face_count = parseInt(inp[1]);
        let i;
        for (i = index + 1; i < index + 1 + face_count && i < lines.length; i++) {
          const inp2 = lines[i].replace(/\t/g, ' ').split(/\s+/).filter(s => s.length > 0);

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
        index = i;
        continue;
      }

      index++;
    }
  }

  write_sco(path?: string, raw?: boolean): string | void {
    let content = '';
    content += '[ObjectBegin]\n'; // magic
    content += `Name= ${this.name}\n`; // name
    // central
    content += `CentralPoint= ${this.central!.x.toFixed(4)} ${this.central!.y.toFixed(4)} ${this.central!.z!.toFixed(4)}\n`;
    // pivot
    if (this.pivot) {
      content += `PivotPoint= ${this.pivot.x.toFixed(4)} ${this.pivot.y.toFixed(4)} ${this.pivot.z!.toFixed(4)}\n`;
    }
    // positions
    content += `Verts= ${this.positions.length}\n`;
    for (const position of this.positions) {
      content += `${position.x.toFixed(4)} ${position.y.toFixed(4)} ${position.z!.toFixed(4)}\n`;
    }
    // faces
    const face_count = Math.floor(this.indices.length / 3);
    content += `Faces= ${face_count}\n`;
    for (let i = 0; i < face_count; i++) {
      const index = i * 3;
      content += '3\t';
      content += ` ${this.indices[index].toString().padStart(5)}`;
      content += ` ${this.indices[index + 1].toString().padStart(5)}`;
      content += ` ${this.indices[index + 2].toString().padStart(5)}`;
      content += `\t${this.material!.padStart(20)}\t`;
      content += `${this.uvs[index].x.toFixed(12)} ${this.uvs[index].y.toFixed(12)} `;
      content += `${this.uvs[index + 1].x.toFixed(12)} ${this.uvs[index + 1].y.toFixed(12)} `;
      content += `${this.uvs[index + 2].x.toFixed(12)} ${this.uvs[index + 2].y.toFixed(12)}\n`;
    }
    content += '[ObjectEnd]';

    if (raw) {
      return content;
    } else {
      fs.writeFileSync(path!, content, 'ascii');
    }
  }

  read_scb(path?: string, raw?: Buffer): void {
    const bs = raw ? BinStream.fromBuffer(raw) : BinStream.fromFile(path!, 'rb');

    this.signature = bs.read_s(8)[0];
    if (this.signature !== 'r3d2Mesh') {
      throw new SOError(`pyRitoFile: Failed: Read SCB ${path || 'buffer'}: Wrong file signature: ${this.signature}`);
    }

    const [major, minor] = bs.read_u16(2);
    this.version = parseFloat(`${major}.${minor}`);
    if (major !== 3 && major !== 2 && minor !== 1) {
      throw new SOError(`pyRitoFile: Failed: Read SCB ${path || 'buffer'}: Unsupported file version: ${major}.${minor}`);
    }

    this.name = bs.read_s_padded(128)[0];
    const [vertex_count, face_count, flags] = bs.read_u32(3);
    this.flags = flags as SOFlag;

    // bounding box
    const min_vec = bs.read_vec3()[0];
    const max_vec = bs.read_vec3()[0];
    this.bounding_box = [min_vec, max_vec];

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

  write_scb(path?: string, raw?: boolean): Buffer | void {
    const getBoundingBox = (): [Vector, Vector] => {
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

    const bs = BinStream.create();

    // signature, version
    bs.write_s('r3d2Mesh');
    bs.write_u16(3, 2);
    // name but nothing is fine
    bs.write_s_padded('', 128);
    // position count, face count, flags
    const face_count = Math.floor(this.indices.length / 3);
    bs.write_u32(this.positions.length, face_count, (this.flags as number) || 0);
    const [min_vec, max_vec] = getBoundingBox();
    bs.write_vec3(min_vec, max_vec); // bounding box
    bs.write_u32(0); // vertex color
    // positions
    bs.write_vec3(...this.positions);
    // central
    bs.write_vec3(this.central!);
    // faces
    for (let i = 0; i < face_count; i++) {
      const index = i * 3;
      bs.write_u32(
        this.indices[index],
        this.indices[index + 1],
        this.indices[index + 2]
      );

      bs.write_s_padded(this.material!, 64);
      // u u u, v v v
      bs.write_f32(
        this.uvs[index].x, this.uvs[index + 1].x, this.uvs[index + 2].x,
        this.uvs[index].y, this.uvs[index + 1].y, this.uvs[index + 2].y
      );
    }

    if (raw) {
      return bs.getBuffer();
    } else {
      fs.writeFileSync(path!, bs.getBuffer());
    }
  }

  __json__(): any {
    return {
      signature: this.signature,
      version: this.version,
      flags: this.flags !== undefined ? soFlagToJSON(this.flags) : undefined,
      name: this.name,
      central: this.central,
      pivot: this.pivot,
      bounding_box: this.bounding_box,
      material: this.material,
      vertex_type: this.vertex_type,
      indices: this.indices,
      positions: this.positions,
      uvs: this.uvs,
      colors: this.colors
    };
  }

  toJSON(): any {
    return this.__json__();
  }
}