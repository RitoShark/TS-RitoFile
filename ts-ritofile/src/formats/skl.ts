import { BinStream } from "../stream/bin-stream";
import { Vector } from "../structures/vector";
import { Quaternion } from "../structures/quaternion";
import { Matrix4 } from "../structures/matrix4";
import { JsonSerializable } from "../core/json-encoder";
import { Elf, FNV1a, bin_hash } from "../hash/hash-utils";
import { globalBufferPool } from "../core/buffer-pool";

/**
 * Represents a single skeleton joint (bone).
 *
 * A joint defines a bone in the skeleton hierarchy with its transform data.
 * Each joint has a local transform (relative to parent) and an inverse bind pose transform.
 *
 * Properties:
 * - id: Unique identifier for the joint
 * - name: Human-readable name of the joint
 * - bin_hash: FNV1a hash of the lowercased joint name (for fast lookups)
 * - parent: Index of parent joint (-1 for root joints)
 * - hash: ELF hash of the joint name
 * - radius: Collision/influence radius of the joint
 * - flags: Joint-specific flags
 *
 * Local Transform (relative to parent):
 * - local_translate: Translation vector
 * - local_rotate: Rotation quaternion
 * - local_scale: Scale vector
 *
 * Inverse Bind Pose Transform (for skinning):
 * - ibind_translate: Translation vector
 * - ibind_rotate: Rotation quaternion
 * - ibind_scale: Scale vector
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
      ibind_scale: this.ibind_scale,
    };
  }

  // Keep toJSON for standard JavaScript compatibility
  toJSON(): any {
    return this.__json__();
  }
}

/**
 * Represents a League of Legends skeleton file (.skl).
 *
 * A skeleton defines the bone hierarchy and transforms used for character animation.
 * Supports both legacy (r3d2sklt) and modern (0x22FD4FC3) formats.
 *
 * Properties:
 * - signature: File format signature (hex string)
 * - version: File format version number
 * - file_size: Total size of the file in bytes
 * - flags: Skeleton-specific flags (modern format only)
 * - name: Skeleton name (modern format only)
 * - asset: Asset name/path (modern format only)
 * - joints: Array of skeleton joints (bones)
 * - influences: Array of joint indices that influence mesh vertices
 *   Note: Not all joints are in influences - VFX bones typically don't affect meshes
 *
 * Usage:
 * ```typescript
 * // Read from file
 * const skl = SKL.fromFile('champion.skl');
 *
 * // Read from buffer
 * const skl = SKL.fromBuffer(buffer);
 *
 * // Write to file
 * skl.write('output.skl');
 * ```
 *
 * Optimizations:
 * - Batch reading of joint data for better cache locality
 * - Typed arrays for influence indices
 * - Buffer pooling for temporary allocations
 * - Separated transform computation from I/O operations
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
  stream(path?: string, mode?: string, raw?: Buffer | boolean): BinStream {
    if (raw === true) {
      // raw === true: write into a fresh in-memory buffer
      return new BinStream(Buffer.alloc(0), true);
    }
    if (Buffer.isBuffer(raw)) {
      // raw is an input buffer to read from (or write into)
      return new BinStream(raw, mode === "wb");
    }
    if (path) {
      return BinStream.fromFile(path, mode);
    }
    throw new Error("Either path or raw buffer must be provided");
  }

  /**
   * Reads and parses a SKL file from either a file path or buffer.
   * Automatically detects and handles both legacy and modern formats.
   *
   * @param path - Optional file path to read from
   * @param raw - Optional buffer to read from
   */
  read(path?: string, raw?: Buffer): void {
    const bs = this.stream(path, "rb", raw);

    // Detect format by reading signature at offset 4
    // Modern format: 0x22FD4FC3
    // Legacy format: 'r3d2sklt' (different signature)
    bs.seek(4);
    const signature = bs.readUInt32(1)[0];
    bs.seek(0);

    if (signature === 0x22fd4fc3) {
      this.readNewFormat(bs);
    } else {
      this.readLegacyFormat(bs);
    }
  }

  /**
   * Reads modern SKL format (version 0, signature 0x22FD4FC3).
   * This is the current format used by League of Legends.
   *
   * Format structure:
   * - Header: file size, signature, version, flags, counts
   * - Offsets: pointers to various data sections
   * - Joints: bone hierarchy and transform data
   * - Influences: indices of joints that affect mesh vertices
   * - Names: skeleton name and asset name
   */
  private readNewFormat(bs: BinStream): void {
    // Read header
    const header = bs.readUInt32(3);
    this.file_size = header[0];
    this.signature = `0x${header[1].toString(16)}`;
    this.version = header[2];

    if (this.version !== 0) {
      throw new Error(
        `pyRitoFile: Failed: Read SKL: Unsupported file version: ${this.version}`,
      );
    }

    // Read flags and counts
    this.flags = bs.read_u16_fast();
    const jointCount = bs.read_u16_fast();
    const influenceCount = bs.read_u32_fast();

    // Read section offsets
    const offsets = bs.readInt32(6);
    const [jointsOffset, , influencesOffset, nameOffset, assetOffset] = offsets;

    // Skip reserved fields
    bs.pad(20);

    // Read joints section
    if (jointsOffset > 0 && jointCount > 0) {
      bs.seek(jointsOffset);
      this.joints = this.readJointsBatch(bs, jointCount);
    }

    // Read influences section (joint indices that affect mesh)
    if (influencesOffset > 0 && influenceCount > 0) {
      bs.seek(influencesOffset);
      const influencesArray = bs.readUInt16(influenceCount);
      this.influences = Array.from(influencesArray);
    }

    // Read skeleton and asset names
    if (nameOffset > 0) {
      bs.seek(nameOffset);
      this.name = bs.readCStringUntil0();
    }
    if (assetOffset > 0) {
      bs.seek(assetOffset);
      this.asset = bs.readCStringUntil0();
    }
  }

  /**
   * Batch reads all joints from modern format for better performance.
   *
   * Uses a two-pass approach:
   * 1. Read all joint data sequentially (better cache locality)
   * 2. Read joint names separately (avoids seeking during main read)
   *
   * Each joint is 100 bytes:
   * - 2 bytes: flags
   * - 2 bytes: id
   * - 2 bytes: parent id
   * - 2 bytes: padding
   * - 4 bytes: hash
   * - 4 bytes: radius
   * - 12 bytes: local translation (3 floats)
   * - 12 bytes: local scale (3 floats)
   * - 16 bytes: local rotation (4 floats, quaternion)
   * - 12 bytes: inverse bind translation (3 floats)
   * - 12 bytes: inverse bind scale (3 floats)
   * - 16 bytes: inverse bind rotation (4 floats, quaternion)
   * - 4 bytes: name offset
   */
  private readJointsBatch(bs: BinStream, jointCount: number): SKLJoint[] {
    const joints: SKLJoint[] = new Array(jointCount);

    // OPTIMIZED: Use typed array for temporary joint name offset storage
    const jointNameOffsets = new Int32Array(jointCount);

    // Store the joints offset for name calculation
    const jointsStartOffset = bs.tell();

    // First pass: Read all joint data
    for (let i = 0; i < jointCount; i++) {
      const joint = new SKLJoint();

      // OPTIMIZED: Use fast-path methods for primitive reads
      joint.flags = bs.read_u16_fast();
      joint.id = bs.read_u16_fast();
      joint.parent = bs.read_i16_fast();
      bs.pad(2); // pad
      joint.hash = bs.read_u32_fast();
      joint.radius = bs.read_f32_fast();

      // OPTIMIZED: Read vectors and quaternions in batch
      joint.local_translate = bs.readVec3(1)[0];
      joint.local_scale = bs.readVec3(1)[0];
      joint.local_rotate = bs.readQuat(1)[0];

      joint.ibind_translate = bs.readVec3(1)[0];
      joint.ibind_scale = bs.readVec3(1)[0];
      joint.ibind_rotate = bs.readQuat(1)[0];

      // Store name offset for second pass
      jointNameOffsets[i] = bs.read_i32_fast();

      joints[i] = joint;
    }

    // Second pass: Read joint names
    // OPTIMIZED: Read all names in a single pass to improve cache locality
    for (let i = 0; i < jointCount; i++) {
      const joint = joints[i];
      const nameOffset = jointNameOffsets[i];

      // Calculate absolute position for name
      const namePosition = jointsStartOffset + i * 100 + 96 + nameOffset;
      bs.seek(namePosition);
      joint.name = bs.readCStringUntil0();
      joint.bin_hash = bin_hash(joint.name);
    }

    return joints;
  }

  /**
   * Reads legacy SKL format (versions 1-2, signature 'r3d2sklt').
   * This is the older format that stores global transforms instead of local transforms.
   *
   * Format structure:
   * - Header: signature, version, skeleton ID, joint count
   * - Joints: name, parent, radius, global transform matrix (3x4)
   * - Influences: joint indices (version 2 only, version 1 uses all joints)
   *
   * Note: Global transforms are converted to local transforms during reading.
   */
  private readLegacyFormat(bs: BinStream): void {
    // Validate signature
    this.signature = bs.readString(8);
    if (this.signature !== "r3d2sklt") {
      throw new Error(
        `pyRitoFile: Failed: Read SKL: Wrong file signature: ${this.signature}`,
      );
    }

    // Read version
    this.version = bs.read_u32_fast();
    if (![1, 2].includes(this.version)) {
      throw new Error(
        `pyRitoFile: Failed: Read SKL: Unsupported file version: ${this.version}`,
      );
    }

    // Read skeleton ID (unused but required)
    const skeletonId = bs.read_u32_fast();

    // Read joint count and pre-allocate arrays
    const jointCount = bs.read_u32_fast();
    this.joints = new Array(jointCount);
    const oldMatrices: Matrix4[] = new Array(jointCount);

    // Read all joints with their global transforms
    this.readLegacyJointsBatch(bs, jointCount, oldMatrices);

    // Convert global transforms to local transforms
    this.computeJointTransforms(oldMatrices);

    // Read influences
    if (this.version === 1) {
      // Version 1: All joints are influences
      this.influences = Array.from({ length: jointCount }, (_, i) => i);
    } else if (this.version === 2) {
      // Version 2: Explicit influence list
      const influenceCount = bs.read_u32_fast();
      const influencesArray = bs.readUInt32(influenceCount);
      this.influences = Array.from(influencesArray);
    }
  }

  /**
   * Batch reads all joints from legacy format.
   *
   * Legacy format stores global transforms as 3x4 matrices (column-major).
   * Each joint contains:
   * - 32 bytes: padded name string
   * - 4 bytes: parent id
   * - 4 bytes: radius
   * - 48 bytes: global transform matrix (12 floats, 3x4)
   *
   * The matrix is stored in column-major order and needs to be transposed.
   */
  private readLegacyJointsBatch(
    bs: BinStream,
    jointCount: number,
    oldMatrices: Matrix4[],
  ): void {
    for (let jointId = 0; jointId < jointCount; jointId++) {
      const joint = new SKLJoint();
      joint.name = bs.readStringPadded(32);
      joint.bin_hash = bin_hash(joint.name);
      joint.id = jointId;
      joint.hash = Elf(joint.name);
      joint.parent = bs.read_i32_fast();
      joint.radius = bs.read_f32_fast();

      // OPTIMIZED: Batch read matrix floats using typed array
      const matrixFloats = bs.readFloat32(12); // Read 12 floats at once
      const floats = new Float32Array(16);

      // Transpose matrix from column-major to row-major
      let floatIndex = 0;
      for (let c = 0; c < 3; c++) {
        for (let r = 0; r < 4; r++) {
          floats[r * 4 + c] = matrixFloats[floatIndex++];
        }
      }
      floats[15] = 1.0;

      oldMatrices[jointId] = new Matrix4(...floats);
      this.joints[jointId] = joint;
    }
  }

  /**
   * Converts global transforms to local transforms for all joints.
   *
   * For each joint:
   * - Local transform = GlobalTransform * ParentGlobalTransform^-1
   * - Inverse bind transform = GlobalTransform^-1
   *
   * This separation from reading improves cache locality and makes the code cleaner.
   */
  private computeJointTransforms(oldMatrices: Matrix4[]): void {
    for (let jointId = 0; jointId < this.joints.length; jointId++) {
      const joint = this.joints[jointId];

      // Compute local transform
      const local =
        joint.parent === -1
          ? oldMatrices[jointId]
          : oldMatrices[jointId].multiply(oldMatrices[joint.parent!].inverse());

      const localDecomp = local.decompose();
      joint.local_translate = localDecomp.translate;
      joint.local_rotate = localDecomp.rotate;
      joint.local_scale = localDecomp.scale;

      // Compute inverse bind transform
      const ibind = oldMatrices[jointId].inverse();
      const ibindDecomp = ibind.decompose();
      joint.ibind_translate = ibindDecomp.translate;
      joint.ibind_rotate = ibindDecomp.rotate;
      joint.ibind_scale = ibindDecomp.scale;
    }
  }

  /**
   * Writes the skeleton to a file or buffer in modern format.
   *
   * Always writes in modern format (version 0, signature 0x22FD4FC3).
   * Uses batch operations and buffer pooling for optimal performance.
   *
   * @param path - Optional file path to write to
   * @param raw - Optional buffer to write to (returns buffer if provided)
   * @returns Buffer if raw parameter provided, void otherwise
   */
  write(path?: string, raw?: Buffer | boolean): Buffer | void {
    const bs = this.stream(path, "wb", raw);

    // file size, magic, version
    bs.writeUInt32(0, 0x22fd4fc3, 0);

    const jointCount = this.joints.length;
    bs.writeUInt16(0); // flags
    bs.writeUInt16(jointCount);
    bs.writeUInt32(jointCount);

    const jointsOffset = 64;
    const jointIndicesOffset = jointsOffset + jointCount * 100;
    const influencesOffset = jointIndicesOffset + jointCount * 8;
    const jointNamesOffset = influencesOffset + jointCount * 2;

    // OPTIMIZED: Calculate all offsets in one pass
    const { nameOffset, assetOffset, jointNameOffsets } =
      this.calculateOffsets(jointNamesOffset);

    bs.writeInt32(
      jointsOffset,
      jointIndicesOffset,
      influencesOffset,
      nameOffset,
      assetOffset,
      jointNamesOffset,
    );

    bs.writeUInt32(0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff);

    // OPTIMIZED: Write joint names in batch
    bs.seek(jointNamesOffset);
    this.writeJointNames(bs, jointNameOffsets);

    // OPTIMIZED: Write joint data using batch operations
    bs.seek(jointsOffset);
    this.writeJointsBatch(bs, jointNameOffsets);

    // OPTIMIZED: Batch write influences
    bs.seek(influencesOffset);
    const influences = Array.from({ length: jointCount }, (_, i) => i);
    bs.write_u16_batch(influences);

    // OPTIMIZED: Batch write joint indices using buffer pool
    bs.seek(jointIndicesOffset);
    this.writeJointIndicesBatch(bs, jointCount);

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
      const fs = require("fs");
      fs.writeFileSync(path, bs.raw());
    }
  }

  /**
   * Calculates all file offsets in a single pass.
   *
   * Computes offsets for:
   * - Each joint name
   * - Skeleton name
   * - Asset name
   *
   * This pre-calculation allows single-pass writing without seeking.
   */
  private calculateOffsets(jointNamesOffset: number): {
    nameOffset: number;
    assetOffset: number;
    jointNameOffsets: number[];
  } {
    const jointNameOffsets: number[] = new Array(this.joints.length);
    let currentOffset = jointNamesOffset;

    // Calculate joint names offsets
    for (let i = 0; i < this.joints.length; i++) {
      jointNameOffsets[i] = currentOffset;
      currentOffset += (this.joints[i].name || "").length + 1; // +1 for null terminator
    }

    // Calculate skeleton name offset
    const nameOffset = this.name ? currentOffset : 0;
    if (this.name) {
      currentOffset += this.name.length + 1;
    }

    // Calculate asset name offset
    const assetOffset = this.asset ? currentOffset : 0;

    return { nameOffset, assetOffset, jointNameOffsets };
  }

  /**
   * Writes all joint names sequentially.
   * Each name is null-terminated.
   */
  private writeJointNames(bs: BinStream, jointNameOffsets: number[]): void {
    for (let i = 0; i < this.joints.length; i++) {
      const jointName = this.joints[i].name || "";
      bs.writeString(jointName);
      bs.writeUInt8(0);
    }
  }

  /**
   * Writes all joint data in batch.
   *
   * Each joint is written as 100 bytes containing:
   * - Header data (flags, id, parent, hash, radius)
   * - Local transform (translation, scale, rotation)
   * - Inverse bind transform (translation, scale, rotation)
   * - Name offset (relative to current position)
   */
  private writeJointsBatch(bs: BinStream, jointNameOffsets: number[]): void {
    const jointCount = this.joints.length;

    for (let jointId = 0; jointId < jointCount; jointId++) {
      const joint = this.joints[jointId];

      // Write joint header
      bs.writeUInt16(joint.flags || 0); // flags
      bs.writeUInt16(jointId); // id
      bs.writeInt16(joint.parent !== undefined ? joint.parent : -1); // parent
      bs.writeUInt16(0); // pad
      bs.writeUInt32(joint.hash || 0);
      bs.writeFloat32(joint.radius || 0);

      // Write local transform
      bs.writeVec3(joint.local_translate || new Vector(0, 0, 0));
      bs.writeVec3(joint.local_scale || new Vector(1, 1, 1));
      bs.writeQuat(joint.local_rotate || new Quaternion(0, 0, 0, 1));

      // Write inverse bind transform
      bs.writeVec3(joint.ibind_translate || new Vector(0, 0, 0));
      bs.writeVec3(joint.ibind_scale || new Vector(1, 1, 1));
      bs.writeQuat(joint.ibind_rotate || new Quaternion(0, 0, 0, 1));

      // Write name offset
      const offset = jointNameOffsets[jointId] - bs.tell();
      bs.writeUInt32(offset >>> 0); // Convert to unsigned 32-bit
    }
  }

  /**
   * Writes joint indices section using buffer pooling.
   *
   * Each entry is 8 bytes:
   * - 2 bytes: joint index
   * - 2 bytes: padding
   * - 4 bytes: joint hash
   *
   * Note: Replicates a bug from the original Python implementation where
   * all entries use the last joint's hash for compatibility.
   */
  private writeJointIndicesBatch(bs: BinStream, jointCount: number): void {
    // Note: Python code has a bug where it uses the last joint's hash for all entries
    // We replicate this for compatibility
    const lastJointHash = this.joints[jointCount - 1]?.hash || 0;

    // Use buffer pool for temporary joint indices data
    const jointIndicesBuffer = globalBufferPool.acquire(jointCount * 8);
    try {
      let offset = 0;
      for (let i = 0; i < jointCount; i++) {
        jointIndicesBuffer.writeUInt16LE(i, offset);
        offset += 2;
        jointIndicesBuffer.writeUInt16LE(0, offset); // pad
        offset += 2;
        jointIndicesBuffer.writeUInt32LE(lastJointHash, offset);
        offset += 4;
      }
      bs.write(jointIndicesBuffer.subarray(0, jointCount * 8));
    } finally {
      globalBufferPool.release(jointIndicesBuffer);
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
      influences: this.influences,
    };
  }

  // Keep toJSON for standard JavaScript compatibility
  toJSON(): any {
    return this.__json__();
  }
}
