import { BinStream } from '../stream/bin-stream';
import { Vector } from '../structures/vector';
import { Quaternion } from '../structures/quaternion';
import { Matrix4 } from '../structures/matrix4';
import { JsonSerializable } from '../core/json-encoder';
import { Elf, FNV1a, bin_hash } from '../hash/hash-utils';

/**
 * Represents one single joint.
 * 
 * Fields:
 * - id: A integer that represents the id of the joint.
 * - name: A string that has the name of the joint.
 * - bin_hash: A string, name of the joint as FNV1a lowered hash.
 * - parent: A integer that points to the parent bone, -1 means world parent (not a child of any joint).
 * - hash: A integer that represents the hash from the current joint.
 * - radius: A float that represent the radius of the joint.
 * - flags: A integer that represents the flags of the current joint.
 * 
 * Local stands for the local matrix of the joint.
 * And the ibind stands for the inverse bind pose matrix.
 * - local_translate: Vector.
 * - local_rotate: Quaternion.
 * - local_scale: Vector.
 * - ibind_translate: Vector.
 * - ibind_rotate: Quaternion.
 * - ibind_scale: Vector.
 */
export class SKLJoint implements JsonSerializable {
  private _name?: string;
  public id?: number;
  public bin_hash?: string;
  public parent?: number;
  public hash?: number;
  public radius?: number;
  public flags?: number;
  public local_translate?: Vector;
  public local_rotate?: Quaternion;
  public local_scale?: Vector;
  public ibind_translate?: Vector;
  public ibind_rotate?: Quaternion;
  public ibind_scale?: Vector;

  constructor() {
    this.id = undefined;
    this._name = undefined;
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

  get name(): string | undefined {
    return this._name;
  }

  set name(value: string | undefined) {
    this._name = value;
    if (value) {
      this.bin_hash = bin_hash(value);
    } else {
      this.bin_hash = undefined;
    }
  }

  __json__(): any {
    return {
      id: this.id,
      name: this._name,
      bin_hash: this.bin_hash,
      parent: this.parent,
      hash: this.hash,
      radius: this.radius,
      flags: this.flags,
      local_translate: this.local_translate,
      local_rotate: this.local_rotate,
      local_scale: this.local_scale,
      ibind_translate: this.ibind_translate,
      ibind_rotate: this.ibind_rotate,
      ibind_scale: this.ibind_scale
    };
  }

  // Keep toJSON for standard JavaScript compatibility
  toJSON(): any {
    return this.__json__();
  }
}

/**
 * Represents a Skeleton from League of Legends, use .read() to get the fields initialized.
 * 
 * Fields:
 * Unique from new SKL:
 * - flags: Integer that represents the flags.
 * - name: String that represents the name.
 * - asset: String that represents the asset.
 * 
 * Persistents:
 * - signature: A string that contains the hex value of the SKL signature.
 * - version: A integer that represents the version.
 * - file_size: A integer that represents the file size.
 * - joints: A list of SKLJoint.
 * - influences: A tuple of integer that represents each unique bound joint id.
 *   Note: not every joint is inside influences, because not every joint have skin bound, for example vfx bones.
 * 
 * Methods:
 * - read(): Used to read any supported SKL file, it fills the fields of the instance.
 * - write(): Used to write the current instance.
 * - stream(): Used to manually write / read SKL files.
 * - __json__(): Returns a dict of every fields. (field: value of the field).
 */
export class SKL implements JsonSerializable {
  public file_size?: number;
  public signature?: string;
  public version?: number;
  public flags?: number;
  public name?: string;
  public asset?: string;
  public joints: SKLJoint[] = [];
  public influences: number[] = [];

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

  static fromFile(path: string): SKL {
    const skl = new SKL();
    skl.read(path);
    return skl;
  }

  static fromBuffer(buffer: Buffer): SKL {
    const skl = new SKL();
    skl.read(undefined, buffer);
    return skl;
  }

  /**
   * Used to manually write / read SKL files.
   */
  stream(path?: string, mode?: string, raw?: Buffer): BinStream {
    if (raw !== undefined) {
      if (raw === true as any) { // the bool True value
        return new BinStream(Buffer.alloc(0), true);
      } else {
        return new BinStream(raw, mode === 'wb');
      }
    }
    if (path) {
      return BinStream.fromFile(path, mode);
    }
    throw new Error('Either path or raw buffer must be provided');
  }

  /**
   * Used to read any supported SKL file, it fills the fields of the instance.
   */
  read(path?: string, raw?: Buffer): void {
    const bs = this.stream(path, 'rb', raw);
    
    // Read signature first to check if legacy or new format
    bs.seek(4);
    const signature = bs.readUInt32(1)[0];
    bs.seek(0);

    if (signature === 0x22FD4FC3) {
      this.readNewFormat(bs);
    } else {
      this.readLegacyFormat(bs);
    }
  }

  private readNewFormat(bs: BinStream): void {
    // New SKL data
    const header = bs.readUInt32(3);
    this.file_size = header[0];
    this.signature = `0x${header[1].toString(16)}`;
    this.version = header[2];

    if (this.version !== 0) {
      throw new Error(`pyRitoFile: Failed: Read SKL: Unsupported file version: ${this.version}`);
    }

    // unknown
    this.flags = bs.readUInt16(1)[0];
    // counts
    const jointCount = bs.readUInt16(1)[0];
    const influenceCount = bs.readUInt32(1)[0];
    // offsets
    const offsets = bs.readInt32(6);
    const [jointsOffset, , influencesOffset, nameOffset, assetOffset] = offsets;
    // pad empty
    bs.pad(20);

    // read joints
    if (jointsOffset > 0 && jointCount > 0) {
      bs.seek(jointsOffset);
      this.joints = [];
      
      for (let i = 0; i < jointCount; i++) {
        const joint = new SKLJoint();
        joint.flags = bs.readUInt16(1)[0];
        joint.id = bs.readUInt16(1)[0];
        joint.parent = bs.readInt16(1)[0];
        bs.pad(2); // pad
        joint.hash = bs.readUInt32(1)[0];
        joint.radius = bs.readFloat32(1)[0];
        joint.local_translate = bs.readVec3(1)[0];
        joint.local_scale = bs.readVec3(1)[0];
        joint.local_rotate = bs.readQuat(1)[0];

        joint.ibind_translate = bs.readVec3(1)[0];
        joint.ibind_scale = bs.readVec3(1)[0];
        joint.ibind_rotate = bs.readQuat(1)[0];
        
        // name
        const jointNameOffset = bs.readInt32(1)[0];
        const returnOffset = bs.tell();
        bs.seek(returnOffset - 4 + jointNameOffset);
        joint.name = bs.readCStringUntil0();
        joint.bin_hash = bin_hash(joint.name);
        bs.seek(returnOffset);

        this.joints.push(joint);
      }
    }

    // read influences
    if (influencesOffset > 0 && influenceCount > 0) {
      bs.seek(influencesOffset);
      this.influences = bs.readUInt16(influenceCount);
    }
    
    // name and asset string
    if (nameOffset > 0) {
      bs.seek(nameOffset);
      this.name = bs.readCStringUntil0();
    }
    if (assetOffset > 0) {
      bs.seek(assetOffset);
      this.asset = bs.readCStringUntil0();
    }
  }

  private readLegacyFormat(bs: BinStream): void {
    this.signature = bs.readString(8);
    if (this.signature !== 'r3d2sklt') {
      throw new Error(`pyRitoFile: Failed: Read SKL: Wrong file signature: ${this.signature}`);
    }

    this.version = bs.readUInt32(1)[0];
    if (![1, 2].includes(this.version)) {
      throw new Error(`pyRitoFile: Failed: Read SKL: Unsupported file version: ${this.version}`);
    }

    // skeleton id
    const skeletonId = bs.readUInt32(1)[0];

    const jointCount = bs.readUInt32(1)[0];
    this.joints = [];
    const oldMatrices: Matrix4[] = [];
    
    for (let jointId = 0; jointId < jointCount; jointId++) {
      const joint = new SKLJoint();
      joint.name = bs.readStringPadded(32);
      joint.bin_hash = bin_hash(joint.name);
      joint.id = jointId;
      joint.hash = Elf(joint.name);
      joint.parent = bs.readInt32(1)[0];
      joint.radius = bs.readFloat32(1)[0];
      
      const floats = new Array(16).fill(0.0);
      for (let c = 0; c < 3; c++) {
        for (let r = 0; r < 4; r++) {
          floats[r * 4 + c] = bs.readFloat32(1)[0];
        }
      }
      floats[15] = 1.0;
      oldMatrices[jointId] = new Matrix4(...floats);

      this.joints.push(joint);
    }

    // old matrix to local translation, ibind rotation
    for (let jointId = 0; jointId < this.joints.length; jointId++) {
      const joint = this.joints[jointId];
      const local = joint.parent === -1 
        ? oldMatrices[jointId] 
        : oldMatrices[jointId].multiply(oldMatrices[joint.parent!].inverse());
      
      const localDecomp = local.decompose();
      joint.local_translate = localDecomp.translate;
      joint.local_rotate = localDecomp.rotate;
      joint.local_scale = localDecomp.scale;

      const ibind = oldMatrices[jointId].inverse();
      const ibindDecomp = ibind.decompose();
      joint.ibind_translate = ibindDecomp.translate;
      joint.ibind_rotate = ibindDecomp.rotate;
      joint.ibind_scale = ibindDecomp.scale;
    }

    // read influences
    if (this.version === 1) {
      this.influences = Array.from({ length: jointCount }, (_, i) => i);
    }

    if (this.version === 2) {
      const influenceCount = bs.readUInt32(1)[0];
      this.influences = bs.readUInt32(influenceCount);
    }
  }

  /**
   * Used to write the current instance.
   */
  write(path?: string, raw?: Buffer): Buffer | void {
    const bs = this.stream(path, 'wb', raw);
    
    // file size, magic, version
    bs.writeUInt32(0, 0x22FD4FC3, 0);

    const jointCount = this.joints.length;
    bs.writeUInt16(0); // flags
    bs.writeUInt16(jointCount);
    bs.writeUInt32(jointCount);

    const jointsOffset = 64;
    const jointIndicesOffset = jointsOffset + jointCount * 100;
    const influencesOffset = jointIndicesOffset + jointCount * 8;
    const jointNamesOffset = influencesOffset + jointCount * 2;
    
    // Calculate name and asset offsets
    let nameOffset = 0;
    let assetOffset = 0;
    let currentOffset = jointNamesOffset;
    
    // Calculate joint names size
    for (const joint of this.joints) {
      currentOffset += (joint.name || '').length + 1; // +1 for null terminator
    }
    
    if (this.name) {
      nameOffset = currentOffset;
      currentOffset += this.name.length + 1;
    }
    
    if (this.asset) {
      assetOffset = currentOffset;
      currentOffset += this.asset.length + 1;
    }

    bs.writeInt32(
      jointsOffset,
      jointIndicesOffset,
      influencesOffset,
      nameOffset,
      assetOffset,
      jointNamesOffset
    );

    bs.writeUInt32(0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF);

    const jointOffset: number[] = [];
    bs.seek(jointNamesOffset);
    for (let i = 0; i < jointCount; i++) {
      jointOffset[i] = bs.tell();
      const jointName = this.joints[i].name || '';
      bs.writeString(jointName);
      bs.writeUInt8(0);
    }

    bs.seek(jointsOffset);
    for (let jointId = 0; jointId < jointCount; jointId++) {
      const joint = this.joints[jointId];
      bs.writeUInt16(joint.flags || 0); // flags
      bs.writeUInt16(jointId); // id
      bs.writeInt16(joint.parent !== undefined ? joint.parent : -1); // parent
      bs.writeUInt16(0); // pad
      bs.writeUInt32(joint.hash || 0);
      bs.writeFloat32(joint.radius || 0);

      // local
      bs.writeVec3(joint.local_translate || new Vector(0, 0, 0));
      bs.writeVec3(joint.local_scale || new Vector(1, 1, 1));
      bs.writeQuat(joint.local_rotate || new Quaternion(0, 0, 0, 1));

      // inversed bind
      bs.writeVec3(joint.ibind_translate || new Vector(0, 0, 0));
      bs.writeVec3(joint.ibind_scale || new Vector(1, 1, 1));
      bs.writeQuat(joint.ibind_rotate || new Quaternion(0, 0, 0, 1));

      const offset = jointOffset[jointId] - bs.tell();
      bs.writeUInt32(offset >>> 0); // Convert to unsigned 32-bit
    }

    // influences
    bs.seek(influencesOffset);
    const influences = Array.from({ length: jointCount }, (_, i) => i);
    bs.writeUInt16(...influences);

    // joint indices
    bs.seek(jointIndicesOffset);
    // Note: Python code has a bug where it uses the last joint's hash for all entries
    // We replicate this for compatibility
    const lastJointHash = this.joints[jointCount - 1]?.hash || 0;
    for (let i = 0; i < jointCount; i++) {
      bs.writeUInt16(i);
      bs.writeUInt16(0); // pad
      bs.writeUInt32(lastJointHash);
    }

    // Write skeleton name and asset
    if (this.name && nameOffset > 0) {
      bs.seek(nameOffset);
      bs.writeString(this.name);
      bs.writeUInt8(0);
    }
    
    if (this.asset && assetOffset > 0) {
      bs.seek(assetOffset);
      bs.writeString(this.asset);
      bs.writeUInt8(0);
    }

    // file size
    bs.seek(0);
    bs.writeUInt32(bs.end());
    
    if (raw !== undefined) {
      return bs.raw();
    } else if (path) {
      // Save to file
      const fs = require('fs');
      fs.writeFileSync(path, bs.raw());
    }
  }

  __json__(): any {
    return {
      file_size: this.file_size,
      signature: this.signature,
      version: this.version,
      flags: this.flags,
      name: this.name !== undefined ? this.name : null,
      asset: this.asset !== undefined ? this.asset : null,
      joints: this.joints,
      influences: this.influences
    };
  }

  // Keep toJSON for standard JavaScript compatibility
  toJSON(): any {
    return this.__json__();
  }
}