// SKL file format handler
import { Vector, Quaternion, Matrix4 } from '../structs';
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError } from '../errors';
import { Elf, FNV1a } from '../hash';

/**
 * BIN hash function using FNV1a - matches Python bin_hash function exactly
 * @param name Name to hash
 * @returns 8-character lowercase hex string
 */
export function bin_hash(name: string): string {
  return FNV1a(name).toString(16).padStart(8, '0');
}

/**
 * Represents one single joint.
 * 
 * Fields:
 * -------
 *     `id`: A integer that represents the id of the joint.
 *     `name`: A string that has the name of the joint.
 *     `bin_hash`: A string, name of the joint as FNV1a lowered hash.
 *     `parent`: A integer that points to the parent bone, -1 means world parent (not a child of any joint).
 *     `hash`: A integer that represents the hash from the current joint.
 *     `radius`: A float that represent the radius of the joint.
 *     `flags`: A integer that represents the flags of the current joint.
 * 
 *     (GuiSai note: I dont know 3D Stuff)
 *     Lets assume that local stands for the local matrix of the joint.
 *     And the ibind stands for the inverse bind pose matrix.
 *     `local_translate`: :class:`Vector`.
 *     `local_rotate`: :class:`Quaternion`.
 *     `local_scale`: :class:`Vector`.
 *     `ibind_translate`: :class:`Vector`.
 *     `ibind_rotate`: :class:`Quaternion`.
 *     `ibind_scale`: :class:`Vector`.
 */
export class SKLJoint {
  // __slots__ equivalent - matches Python exactly
  id?: number;
  name?: string;
  bin_hash?: string;
  parent?: number;
  hash?: number;
  radius?: number;
  flags?: number;
  local_translate?: Vector;
  local_rotate?: Quaternion;
  local_scale?: Vector;
  ibind_translate?: Vector;
  ibind_rotate?: Quaternion;
  ibind_scale?: Vector;

  constructor() {
    this.id = undefined;
    this.name = undefined;
    this.bin_hash = undefined;
    this.parent = undefined;
    this.hash = undefined;
    this.radius = undefined;
    this.flags = undefined;
    this.local_translate = undefined;
    this.local_rotate = undefined;
    this.local_scale = undefined;
    this.ibind_translate = undefined;
    this.ibind_rotate = undefined;
    this.ibind_scale = undefined;
  }

  /**
   * JSON serialization method matching Python __json__ exactly
   * @returns Dictionary of all fields
   */
  __json__(): Record<string, any> {
    const slots = [
      'id', 'name', 'bin_hash', 'parent', 'hash', 'radius', 'flags',
      'local_translate', 'local_rotate', 'local_scale',
      'ibind_translate', 'ibind_rotate', 'ibind_scale'
    ];

    const result: Record<string, any> = {};
    for (const key of slots) {
      const value = (this as any)[key];
      if (value !== undefined) {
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

/**
 * Represents a Skeleton from League of Legends, use .read() to get the fields initialized.
 * 
 * Fields:
 * -------
 *     `Unique from new SKL`:
 *         `flags`: Integer that represents the flags.
 *         `name`: String that represents the name.
 *         `asset`: String that represents the asset.
 * 
 *     `Persistents`:
 *         `signature`: A string that contains the hex value of the SKL signature.
 *         `version`: A integer that represents the version.
 *         `file_size`: A integer that represents the file size.
 *         `joints`: A list of :class:`SKLJoint`.
 *         `influences`: A tuple of integer that represents each unique bound joint id.
 *         Note: not every joint is inside influences, because not every joint have skin bound, for example vfx bones.
 * 
 * Methods:
 * -------
 *     `read()`: Used to read any supported SKL file, it fills the fields of the instance.
 *     `write()`: Used to write the current instance.
 *     `stream()`: Used to manually write / read SKL files.
 *     `__json__()`: Returns a dict of every fields. (field: value of the field).
 */
export class SKL {
  // __slots__ equivalent - matches Python exactly
  file_size?: number;
  signature?: string;
  version?: number;
  flags?: number;
  name?: string;
  asset?: string;
  joints: SKLJoint[];
  influences: number[];

  constructor() {
    this.file_size = undefined;
    this.signature = undefined;
    this.version = undefined;
    this.flags = undefined;
    this.name = undefined;
    this.asset = undefined;
    this.joints = [];
    this.influences = [];
  }

  /**
   * JSON serialization method matching Python __json__ exactly
   * @returns Dictionary of all fields
   */
  __json__(): Record<string, any> {
    const slots = [
      'file_size', 'signature', 'version', 'flags',
      'name', 'asset', 'joints', 'influences'
    ];

    const result: Record<string, any> = {};
    for (const key of slots) {
      const value = (this as any)[key];
      if (value !== undefined) {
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

  /**
   * Stream method for manual read/write operations - matches Python exactly
   * @param path File path
   * @param mode File mode ('rb' for read, 'wb' for write)
   * @param raw Raw data (ArrayBuffer/Uint8Array/Buffer) or boolean true for empty writable stream
   * @returns BinStream instance
   */
  stream(path: string, mode: string, raw?: ArrayBuffer | Uint8Array | Buffer | boolean): BinStream {
    if (raw !== undefined && raw !== null) {
      if (raw === true) {  // the bool True value
        return new BinStream(undefined, true);
      } else {
        return new BinStream(raw as ArrayBuffer | Uint8Array | Buffer, mode === 'wb');
      }
    }

    // In browser environment, we can't open files directly
    // This would need to be handled by the calling code
    throw new Error('File system access not available in browser environment. Use raw parameter instead.');
  }

  /**
   * Reads an SKL file and initializes all fields - matches Python exactly
   * @param path File path (used for error messages)
   * @param raw Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    const bs = this.stream(path, 'rb', raw);

    try {
      // read signature first to check legacy or not
      bs.pad(4);
      const [signature] = bs.read_u32();
      bs.seek(0);

      if (signature === 0x22FD4FC3) {
        // new skl data
        const [file_size, signature_value, version] = bs.read_u32(3);
        this.file_size = file_size;
        this.signature = `0x${signature_value.toString(16)}`;
        this.version = version;

        if (this.version !== 0) {
          throw new UnsupportedFileVersionError('SKL', path, this.version);
        }

        // unknown
        const [flags] = bs.read_u16();
        this.flags = flags;

        // counts
        const [joint_count] = bs.read_u16();
        const [influence_count] = bs.read_u32();

        // offsets
        const [joints_offset, , influences_offset, name_offset, asset_offset] = bs.read_i32(6);

        // pad empty
        bs.pad(20);

        // read joints
        if (joints_offset > 0 && joint_count > 0) {
          bs.seek(joints_offset);
          this.joints = [];
          for (let i = 0; i < joint_count; i++) {
            this.joints.push(new SKLJoint());
          }

          for (const joint of this.joints) {
            const [joint_flags] = bs.read_u16();
            joint.flags = joint_flags;

            const [id, parent] = bs.read_i16(2);
            joint.id = id;
            joint.parent = parent;

            bs.pad(2);  // pad

            const [hash] = bs.read_u32();
            joint.hash = hash;

            const [radius] = bs.read_f32();
            joint.radius = radius;

            const [local_translate] = bs.read_vec3();
            joint.local_translate = local_translate;

            const [local_scale] = bs.read_vec3();
            joint.local_scale = local_scale;

            const [local_rotate] = bs.read_quat();
            joint.local_rotate = local_rotate;

            const [ibind_translate] = bs.read_vec3();
            joint.ibind_translate = ibind_translate;

            const [ibind_scale] = bs.read_vec3();
            joint.ibind_scale = ibind_scale;

            const [ibind_rotate] = bs.read_quat();
            joint.ibind_rotate = ibind_rotate;

            // name
            const [joint_name_offset] = bs.read_i32();
            const return_offset = bs.tell();
            bs.seek(return_offset - 4 + joint_name_offset);
            const [name] = bs.read_c_until0();
            joint.name = name;
            joint.bin_hash = bin_hash(joint.name);
            bs.seek(return_offset);
          }
        }

        // read influences
        if (influences_offset > 0 && influence_count > 0) {
          bs.seek(influences_offset);
          this.influences = bs.read_u16(influence_count);
        }

        // name and asset string
        if (name_offset > 0) {
          bs.seek(name_offset);
          const [name] = bs.read_c_until0();
          this.name = name;
        }
        if (asset_offset > 0) {
          bs.seek(asset_offset);
          const [asset] = bs.read_c_until0();
          this.asset = asset;
        }
      } else {
        const [signature_str] = bs.read_s(8);
        this.signature = signature_str;
        if (this.signature !== 'r3d2sklt') {
          throw new WrongFileSignatureError('SKL', path, this.signature);
        }

        const [version] = bs.read_u32();
        this.version = version;
        if (![1, 2].includes(this.version)) {
          throw new UnsupportedFileVersionError('SKL', path, this.version);
        }

        // skeleton id
        const [skeleton_id] = bs.read_u32();

        const [joint_count] = bs.read_u32();
        this.joints = [];
        for (let i = 0; i < joint_count; i++) {
          this.joints.push(new SKLJoint());
        }

        const old_matrices: (Matrix4 | null)[] = new Array(joint_count).fill(null);

        for (let joint_id = 0; joint_id < joint_count; joint_id++) {
          const joint = this.joints[joint_id]!;
          const [name] = bs.read_s_padded(32);
          joint.name = name;
          joint.bin_hash = bin_hash(joint.name);
          joint.id = joint_id;
          joint.hash = Elf(joint.name);

          const [parent] = bs.read_i32();
          joint.parent = parent;

          const [radius] = bs.read_f32();
          joint.radius = radius;

          const floats = new Array(16).fill(0.0);
          for (let c = 0; c < 3; c++) {
            for (let r = 0; r < 4; r++) {
              const [f] = bs.read_f32();
              floats[r * 4 + c] = f;
            }
          }
          floats[15] = 1.0;
          old_matrices[joint_id] = new Matrix4(...floats);
        }

        // old matrix to local translation, ibind rotation
        for (let joint_id = 0; joint_id < this.joints.length; joint_id++) {
          const joint = this.joints[joint_id]!;
          let local: Matrix4;

          if (joint.parent === -1) {
            local = old_matrices[joint_id]!;
          } else {
            const parent_matrix = old_matrices[joint.parent!];
            local = old_matrices[joint_id]!.__mul__(parent_matrix!.inverse());
          }

          [joint.local_translate, joint.local_rotate, joint.local_scale] = local.decompose();

          const ibind = old_matrices[joint_id]!.inverse();
          [joint.ibind_translate, joint.ibind_rotate, joint.ibind_scale] = ibind.decompose();
        }

        // read influences
        if (this.version === 1) {
          this.influences = Array.from({ length: joint_count }, (_, i) => i);
        }

        if (this.version === 2) {
          const [influence_count] = bs.read_u32();
          this.influences = bs.read_u32(influence_count);
        }
      }
    } finally {
      bs.__exit__();
    }
  }

  /**
   * Writes the SKL data to binary format - matches Python exactly
   * @param path File path (used for error messages)
   * @param raw If provided, returns ArrayBuffer; otherwise returns void
   * @returns ArrayBuffer if raw is provided, void otherwise
   */
  write(path: string, raw?: boolean): ArrayBuffer | void {
    const bs = this.stream(path, 'wb', raw);

    try {
      // file size, magic, version
      bs.write_u32(0, 0x22FD4FC3, 0);

      const joint_count = this.joints.length;
      bs.write_u16(0);  // flags
      bs.write_u16(joint_count);
      bs.write_u32(joint_count);

      const joints_offset = 64;
      const joint_indices_offset = joints_offset + joint_count * 100;
      const influences_offset = joint_indices_offset + joint_count * 8;
      const joint_names_offset = influences_offset + joint_count * 2;

      bs.write_i32(
        joints_offset,
        joint_indices_offset,
        influences_offset,
        0,  // name offset
        0,  // asset offset
        joint_names_offset
      );

      bs.write_u32(0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF);

      const joint_offset: number[] = new Array(joint_count);
      bs.seek(joint_names_offset);
      for (let i = 0; i < joint_count; i++) {
        joint_offset[i] = bs.tell();
        bs.write_s(this.joints[i]!.name || '');
        bs.write_b(false); // null terminator
      }

      bs.seek(joints_offset);
      for (let joint_id = 0; joint_id < joint_count; joint_id++) {
        const joint = this.joints[joint_id]!;
        bs.write_u16(0, joint_id);  // flags + id
        bs.write_i16(joint.parent !== undefined ? joint.parent : -1);  // -1, cant be uint
        bs.write_u16(0);  // pad
        bs.write_u32(joint.hash || 0);
        bs.write_f32(joint.radius || 0.0);

        // local
        bs.write_vec3(joint.local_translate || new Vector(0, 0, 0));
        bs.write_vec3(joint.local_scale || new Vector(1, 1, 1));
        bs.write_quat(joint.local_rotate || new Quaternion(0, 0, 0, 1));

        // inversed bind
        bs.write_vec3(joint.ibind_translate || new Vector(0, 0, 0));
        bs.write_vec3(joint.ibind_scale || new Vector(1, 1, 1));
        bs.write_quat(joint.ibind_rotate || new Quaternion(0, 0, 0, 1));

        bs.write_u32(joint_offset[joint_id]! - bs.tell());
      }

      // influences
      bs.seek(influences_offset);
      const influence_values: number[] = [];
      for (let i = 0; i < joint_count; i++) {
        influence_values.push(i);
      }
      bs.write_u16(...influence_values);

      // joint indices
      bs.seek(joint_indices_offset);
      for (let i = 0; i < joint_count; i++) {
        bs.write_u16(i);
        bs.write_u16(0);  // pad
        bs.write_u32(this.joints[i]!.hash || 0);
      }

      // file size
      bs.seek(0);
      bs.write_u32(bs.end());

      if (raw) {
        return bs.raw();
      }
      return undefined;
    } finally {
      bs.__exit__();
    }
  }
}