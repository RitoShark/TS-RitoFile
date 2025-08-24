import { BinStream } from '../stream/bin-stream';
import { Vector } from '../structures/vector';
import { BoundingBox } from '../structures/bounding-box';
import { BoundingSphere } from '../structures/bounding-sphere';
import { JsonSerializable } from '../core/json-encoder';
import { FNV1a, hash_to_hex } from '../hash/hash-utils';

function bin_hash(name: string): string {
  return hash_to_hex(FNV1a(name));
}

export enum SKNVertexType {
  BASIC = 0,
  COLOR = 1,
  TANGENT = 2
}

// Helper function to get enum name (equivalent to Python's __json__)
export function getSKNVertexTypeName(value: SKNVertexType): string {
  return Object.keys(SKNVertexType)[Object.values(SKNVertexType).indexOf(value)];
}

export class SKNVertex implements JsonSerializable {
  public position?: Vector;
  public influences?: [number, number, number, number];
  public weights?: [number, number, number, number];
  public normal?: Vector;
  public uv?: Vector;
  public color?: [number, number, number, number];
  public tangent?: Vector;

  toJSON(): any {
    return {
      position: this.position,
      influences: this.influences,
      weights: this.weights,
      normal: this.normal,
      uv: this.uv,
      color: this.color,
      tangent: this.tangent
    };
  }
}

export class SKNSubmesh implements JsonSerializable {
  public name?: string;
  public bin_hash?: string;
  public vertex_start?: number;
  public vertex_count?: number;
  public index_start?: number;
  public index_count?: number;

  toJSON(): any {
    return {
      name: this.name,
      bin_hash: this.bin_hash,
      vertex_start: this.vertex_start,
      vertex_count: this.vertex_count,
      index_start: this.index_start,
      index_count: this.index_count
    };
  }
}

export class SKN implements JsonSerializable {
  public signature?: string;
  public version?: number;
  public flags?: number;
  public bounding_box?: BoundingBox;
  public bounding_sphere?: BoundingSphere;
  public vertex_type?: SKNVertexType;
  public vertex_size?: number;
  public submeshes: SKNSubmesh[] = [];
  public indices: number[] = [];
  public vertices: SKNVertex[] = [];

  static fromFile(path: string): SKN {
    const skn = new SKN();
    skn.read(path);
    return skn;
  }

  static fromBuffer(buffer: Buffer): SKN {
    const skn = new SKN();
    skn.readFromBuffer(buffer);
    return skn;
  }

  read(path?: string, raw?: Buffer): void {
    let stream: BinStream;
    if (raw) {
      stream = new BinStream(raw);
    } else if (path) {
      stream = BinStream.fromFile(path);
    } else {
      throw new Error('Either path or raw buffer must be provided');
    }
    this.readFromStream(stream);
  }

  readFromBuffer(buffer: Buffer): void {
    const stream = new BinStream(buffer);
    this.readFromStream(stream);
  }

  private readFromStream(bs: BinStream): void {
    const signature = bs.readUInt32(1)[0];
    if (signature !== 0x00112233) {
      throw new Error(`Wrong SKN signature: 0x${signature.toString(16)}`);
    }
    this.signature = `0x${signature.toString(16)}`;

    const versionParts = bs.readUInt16(2);
    const major = versionParts[0];
    const minor = versionParts[1];
    this.version = parseFloat(`${major}.${minor}`);

    if (![0, 2, 4].includes(major) && minor !== 1) {
      throw new Error(`Unsupported SKN version: ${major}.${minor}`);
    }

    let indexCount: number;
    let vertexCount: number;

    if (major === 0) {
      // Version 0 doesn't have submesh data
      const counts = bs.readUInt32(2);
      indexCount = counts[0];
      vertexCount = counts[1];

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
      const submeshCount = bs.readUInt32(1)[0];
      this.submeshes = [];

      for (let i = 0; i < submeshCount; i++) {
        const submesh = new SKNSubmesh();
        submesh.name = bs.readStringPadded(64);
        submesh.bin_hash = bin_hash(submesh.name);
        const submeshData = bs.readUInt32(4);
        submesh.vertex_start = submeshData[0];
        submesh.vertex_count = submeshData[1];
        submesh.index_start = submeshData[2];
        submesh.index_count = submeshData[3];
        this.submeshes.push(submesh);
      }

      if (major === 4) {
        this.flags = bs.readUInt32(1)[0];
      }

      const counts = bs.readUInt32(2);
      indexCount = counts[0];
      vertexCount = counts[1];

      if (major === 4) {
        this.vertex_size = bs.readUInt32(1)[0];
        const vertexTypeValue = bs.readUInt32(1)[0];
        if (![0, 1, 2].includes(vertexTypeValue)) {
          throw new Error(`Invalid vertex type: ${vertexTypeValue}`);
        }
        this.vertex_type = vertexTypeValue as SKNVertexType;

        const minVec = bs.readVec3(1)[0];
        const maxVec = bs.readVec3(1)[0];
        this.bounding_box = new BoundingBox(minVec, maxVec);

        const sphereCenter = bs.readVec3(1)[0];
        const sphereRadius = bs.readFloat32(1)[0];
        this.bounding_sphere = new BoundingSphere(sphereCenter, sphereRadius);
      }
    }

    // Read indices
    if (indexCount % 3 !== 0) {
      throw new Error(`Bad indices data: ${indexCount}`);
    }

    const rawIndices = bs.readUInt16(indexCount);
    this.indices = [];

    // Filter out degenerate triangles
    for (let i = 0; i < rawIndices.length; i += 3) {
      const i0 = rawIndices[i];
      const i1 = rawIndices[i + 1];
      const i2 = rawIndices[i + 2];

      if (i0 !== i1 && i1 !== i2 && i2 !== i0) {
        this.indices.push(i0, i1, i2);
      }
    }

    // Read vertices
    this.vertices = [];

    for (let i = 0; i < vertexCount; i++) {
      const vertex = new SKNVertex();
      vertex.position = bs.readVec3(1)[0];
      vertex.influences = bs.readUInt8(4) as [number, number, number, number];
      vertex.weights = bs.readFloat32(4) as [number, number, number, number];
      vertex.normal = bs.readVec3(1)[0];
      vertex.uv = bs.readVec2(1)[0];

      if (this.vertex_type === SKNVertexType.COLOR || this.vertex_type === SKNVertexType.TANGENT) {
        vertex.color = bs.readUInt8(4) as [number, number, number, number];
        if (this.vertex_type === SKNVertexType.TANGENT) {
          vertex.tangent = bs.readVec4(1)[0];
        }
      }

      this.vertices.push(vertex);
    }
  }

  write(path?: string, raw?: boolean): Buffer | void {
    const buffer = this.writeToBuffer();
    
    if (raw) {
      return buffer;
    } else if (path) {
      const fs = require('fs');
      fs.writeFileSync(path, buffer);
    } else {
      throw new Error('Either path or raw=true must be provided');
    }
  }

  writeToBuffer(): Buffer {
    const buffer = Buffer.alloc(1024 * 1024); // Allocate large buffer
    const bs = new BinStream(buffer, true); // Make it writable

    // Write header
    bs.writeUInt32(0x00112233);
    
    if (this.version !== undefined && this.version >= 4) {
      bs.writeUInt16(4, 1);
    } else {
      bs.writeUInt16(1, 1);
      this.version = 1.1;
    }

    // Write submeshes
    bs.writeUInt32(this.submeshes.length);
    for (const submesh of this.submeshes) {
      bs.writeString((submesh.name || '').padEnd(64, '\0'));
      bs.writeUInt32(
        submesh.vertex_start || 0,
        submesh.vertex_count || 0,
        submesh.index_start || 0,
        submesh.index_count || 0
      );
    }

    if (this.version >= 4) {
      bs.writeUInt32(this.flags || 0);
    }

    // Write counts
    bs.writeUInt32(this.indices.length, this.vertices.length);

    if (this.version >= 4) {
      bs.writeUInt32(this.vertex_size || 0, this.vertex_type || 0);
      
      if (this.bounding_box) {
        bs.writeFloat32(
          this.bounding_box.min_vec.x, this.bounding_box.min_vec.y, this.bounding_box.min_vec.z!,
          this.bounding_box.max_vec.x, this.bounding_box.max_vec.y, this.bounding_box.max_vec.z!
        );
      } else {
        bs.writeFloat32(0, 0, 0, 0, 0, 0);
      }

      if (this.bounding_sphere) {
        bs.writeFloat32(
          this.bounding_sphere.point.x, this.bounding_sphere.point.y, this.bounding_sphere.point.z!,
          this.bounding_sphere.radius
        );
      } else {
        bs.writeFloat32(0, 0, 0, 0);
      }
    }

    // Write indices
    bs.writeUInt16(...this.indices);

    // Write vertices
    for (const vertex of this.vertices) {
      if (vertex.position) {
        bs.writeFloat32(vertex.position.x, vertex.position.y, vertex.position.z!);
      } else {
        bs.writeFloat32(0, 0, 0);
      }

      if (vertex.influences) {
        bs.writeUInt8(...vertex.influences);
      } else {
        bs.writeUInt8(0, 0, 0, 0);
      }

      if (vertex.weights) {
        bs.writeFloat32(...vertex.weights);
      } else {
        bs.writeFloat32(0, 0, 0, 0);
      }

      if (vertex.normal) {
        bs.writeFloat32(vertex.normal.x, vertex.normal.y, vertex.normal.z!);
      } else {
        bs.writeFloat32(0, 0, 0);
      }

      if (vertex.uv) {
        bs.writeFloat32(vertex.uv.x, vertex.uv.y);
      } else {
        bs.writeFloat32(0, 0);
      }

      if (this.vertex_type === SKNVertexType.COLOR || this.vertex_type === SKNVertexType.TANGENT) {
        if (vertex.color) {
          bs.writeUInt8(...vertex.color);
        } else {
          bs.writeUInt8(0, 0, 0, 0);
        }

        if (this.vertex_type === SKNVertexType.TANGENT) {
          if (vertex.tangent) {
            bs.writeFloat32(vertex.tangent.x, vertex.tangent.y, vertex.tangent.z!, vertex.tangent.w!);
          } else {
            bs.writeFloat32(0, 0, 0, 0);
          }
        }
      }
    }

    return buffer.subarray(0, bs.tell());
  }

  toJSON(): any {
    return {
      signature: this.signature,
      version: this.version,
      flags: this.flags,
      bounding_box: this.bounding_box,
      bounding_sphere: this.bounding_sphere,
      vertex_type: this.vertex_type,
      vertex_size: this.vertex_size,
      submeshes: this.submeshes,
      indices: this.indices,
      vertices: this.vertices
    };
  }
}