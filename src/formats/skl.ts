// SKL file format handler
import { Vector, Quaternion, Matrix4 } from '../structs';
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError } from '../errors';
import { elf, fnv1a, binHash } from '../hash';

/**
 * Represents one single joint in an SKL skeleton
 * 
 * Fields:
 * - id: A integer that represents the id of the joint
 * - name: A string that has the name of the joint
 * - binHash: A string, name of the joint as FNV1a lowered hash
 * - parent: A integer that points to the parent bone, -1 means world parent (not a child of any joint)
 * - hash: A integer that represents the hash from the current joint
 * - radius: A float that represent the radius of the joint
 * - flags: A integer that represents the flags of the current joint
 * 
 * Local stands for the local matrix of the joint.
 * And the ibind stands for the inverse bind pose matrix.
 * - localTranslate: Local translation vector
 * - localRotate: Local rotation quaternion
 * - localScale: Local scale vector
 * - ibindTranslate: Inverse bind translation vector
 * - ibindRotate: Inverse bind rotation quaternion
 * - ibindScale: Inverse bind scale vector
 */
export class SKLJoint {
  id?: number;
  name?: string;
  binHash?: string;
  parent?: number;
  hash?: number;
  radius?: number;
  flags?: number;
  localTranslate?: Vector;
  localRotate?: Quaternion;
  localScale?: Vector;
  ibindTranslate?: Vector;
  ibindRotate?: Quaternion;
  ibindScale?: Vector;

  constructor() {
    // Properties are initialized when reading from file or set manually
  }

  /**
   * Converts the joint to a JSON representation
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    
    if (this.id !== undefined) result.id = this.id;
    if (this.name !== undefined) result.name = this.name;
    if (this.binHash !== undefined) result.binHash = this.binHash;
    if (this.parent !== undefined) result.parent = this.parent;
    if (this.hash !== undefined) result.hash = this.hash;
    if (this.radius !== undefined) result.radius = this.radius;
    if (this.flags !== undefined) result.flags = this.flags;
    if (this.localTranslate !== undefined) result.localTranslate = this.localTranslate.toJSON();
    if (this.localRotate !== undefined) result.localRotate = this.localRotate.toJSON();
    if (this.localScale !== undefined) result.localScale = this.localScale.toJSON();
    if (this.ibindTranslate !== undefined) result.ibindTranslate = this.ibindTranslate.toJSON();
    if (this.ibindRotate !== undefined) result.ibindRotate = this.ibindRotate.toJSON();
    if (this.ibindScale !== undefined) result.ibindScale = this.ibindScale.toJSON();
    
    return result;
  }
}

/**
 * Represents a Skeleton from League of Legends
 * 
 * Fields:
 * Unique from new SKL:
 * - flags: Integer that represents the flags
 * - name: String that represents the name
 * - asset: String that represents the asset
 * 
 * Persistents:
 * - signature: A string that contains the hex value of the SKL signature
 * - version: A integer that represents the version
 * - fileSize: A integer that represents the file size
 * - joints: A list of SKLJoint
 * - influences: A tuple of integer that represents each unique bound joint id.
 *   Note: not every joint is inside influences, because not every joint have skin bound, for example vfx bones.
 */
export class SKL {
  fileSize?: number;
  signature?: string;
  version?: number;
  flags?: number;
  name?: string;
  asset?: string;
  joints: SKLJoint[] = [];
  influences: number[] = [];

  constructor() {
    // Properties are initialized when reading from file
  }

  /**
   * Converts the SKL to a JSON representation
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    
    if (this.fileSize !== undefined) result.fileSize = this.fileSize;
    if (this.signature !== undefined) result.signature = this.signature;
    if (this.version !== undefined) result.version = this.version;
    if (this.flags !== undefined) result.flags = this.flags;
    if (this.name !== undefined) result.name = this.name;
    if (this.asset !== undefined) result.asset = this.asset;
    
    result.joints = this.joints.map(joint => joint.toJSON());
    result.influences = [...this.influences];
    
    return result;
  }

  /**
   * Reads an SKL file and initializes all fields
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    if (!raw) {
      throw new Error('Raw data is required for reading SKL files');
    }

    const bs = new BinStream(raw);
    
    // Read signature first to check legacy or not
    bs.seek(4); // Skip first 4 bytes
    const signature = bs.readU32() as number;
    bs.seek(0); // Reset to beginning

    if (signature === 0x22FD4FC3) {
      // New SKL data format
      const [fileSize, signatureValue, version] = bs.readU32(3) as number[];
      this.fileSize = fileSize;
      this.signature = `0x${signatureValue.toString(16).toUpperCase()}`;
      this.version = version;
      
      if (version !== 0) {
        throw new UnsupportedFileVersionError('SKL', path, version);
      }

      // Unknown flags
      this.flags = bs.readU16() as number;
      
      // Counts
      const jointCount = bs.readU16() as number;
      const influenceCount = bs.readU32() as number;
      
      // Offsets
      const [jointsOffset, , influencesOffset, nameOffset, assetOffset] = bs.readI32(6) as number[];
      
      // Pad empty (20 bytes)
      bs.seek(bs.tell() + 20);

      // Read joints
      if (jointsOffset > 0 && jointCount > 0) {
        bs.seek(jointsOffset);
        this.joints = [];
        
        for (let i = 0; i < jointCount; i++) {
          const joint = new SKLJoint();
          
          joint.flags = bs.readU16() as number;
          [joint.id, joint.parent] = bs.readI16(2) as number[];
          bs.seek(bs.tell() + 2); // pad
          joint.hash = bs.readU32() as number;
          joint.radius = bs.readF32() as number;
          joint.localTranslate = bs.readVec3() as Vector;
          joint.localScale = bs.readVec3() as Vector;
          joint.localRotate = bs.readQuat() as Quaternion;
          
          joint.ibindTranslate = bs.readVec3() as Vector;
          joint.ibindScale = bs.readVec3() as Vector;
          joint.ibindRotate = bs.readQuat() as Quaternion;
          
          // Name
          const jointNameOffset = bs.readI32() as number;
          const returnOffset = bs.tell();
          bs.seek(returnOffset - 4 + jointNameOffset);
          joint.name = bs.readStringUntil0() as string;
          joint.binHash = binHash(joint.name);
          bs.seek(returnOffset);
          
          this.joints.push(joint);
        }
      }

      // Read influences
      if (influencesOffset > 0 && influenceCount > 0) {
        bs.seek(influencesOffset);
        const influences = bs.readU16(influenceCount);
        this.influences = Array.isArray(influences) ? influences : [influences];
      }
      
      // Name and asset string
      if (nameOffset > 0) {
        bs.seek(nameOffset);
        this.name = bs.readStringUntil0() as string;
      }
      if (assetOffset > 0) {
        bs.seek(assetOffset);
        this.asset = bs.readStringUntil0() as string;
      }
    } else {
      // Legacy SKL format
      this.signature = bs.readString(8) as string;
      if (this.signature !== 'r3d2sklt') {
        throw new WrongFileSignatureError('SKL', path, this.signature);
      }

      this.version = bs.readU32() as number;
      if (![1, 2].includes(this.version)) {
        throw new UnsupportedFileVersionError('SKL', path, this.version);
      }

      // Skeleton id
      const skeletonId = bs.readU32() as number;

      const jointCount = bs.readU32() as number;
      this.joints = [];
      const oldMatrices: Matrix4[] = [];
      
      for (let jointId = 0; jointId < jointCount; jointId++) {
        const joint = new SKLJoint();
        joint.name = bs.readString(32, 'utf-8', true) as string;
        joint.binHash = binHash(joint.name);
        joint.id = jointId;
        joint.hash = elf(joint.name);
        joint.parent = bs.readI32() as number;
        joint.radius = bs.readF32() as number;
        
        // Read matrix (3x4, column-major)
        const floats = new Array(16).fill(0.0);
        for (let c = 0; c < 3; c++) {
          for (let r = 0; r < 4; r++) {
            floats[r * 4 + c] = bs.readF32() as number;
          }
        }
        floats[15] = 1.0;
        oldMatrices[jointId] = new Matrix4(...floats);
        
        this.joints.push(joint);
      }

      // Convert old matrix to local translation, ibind rotation
      for (let jointId = 0; jointId < this.joints.length; jointId++) {
        const joint = this.joints[jointId]!;
        let local: Matrix4;
        
        if (joint.parent === -1 || joint.parent === undefined) {
          local = oldMatrices[jointId]!;
        } else {
          const parentMatrix = oldMatrices[joint.parent];
          if (parentMatrix) {
            local = oldMatrices[jointId]!.multiply(parentMatrix.inverse());
          } else {
            // Fallback if parent matrix doesn't exist
            local = oldMatrices[jointId]!;
          }
        }
        
        [joint.localTranslate, joint.localRotate, joint.localScale] = local.decompose();
        
        const ibind = oldMatrices[jointId]!.inverse();
        [joint.ibindTranslate, joint.ibindRotate, joint.ibindScale] = ibind.decompose();
      }

      // Read influences
      if (this.version === 1) {
        this.influences = Array.from({ length: jointCount }, (_, i) => i);
      }

      if (this.version === 2) {
        const influenceCount = bs.readU32() as number;
        const influences = bs.readU32(influenceCount);
        this.influences = Array.isArray(influences) ? influences : [influences];
      }
    }
  }

  /**
   * Writes the SKL data to binary format
   * @param path - File path (used for error messages)
   * @param raw - If true, returns ArrayBuffer; if false, returns void
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): ArrayBuffer | void {
    const bs = new BinStream(undefined, true);
    
    const jointCount = this.joints.length;
    
    // File size, magic, version
    bs.writeU32(0, 0x22FD4FC3, 0);
    
    bs.writeU16(0); // flags
    bs.writeU16(jointCount);
    bs.writeU32(jointCount);
    
    const jointsOffset = 64;
    const jointIndicesOffset = jointsOffset + jointCount * 100;
    const influencesOffset = jointIndicesOffset + jointCount * 8;
    const jointNamesOffset = influencesOffset + jointCount * 2;
    
    bs.writeI32(
      jointsOffset,
      jointIndicesOffset,
      influencesOffset,
      0, // name offset
      0, // asset offset
      jointNamesOffset
    );
    
    bs.writeU32(0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF);
    
    // Write joint names first to get offsets
    const jointOffsets: number[] = [];
    bs.seek(jointNamesOffset);
    for (let i = 0; i < jointCount; i++) {
      jointOffsets[i] = bs.tell();
      bs.writeCString(this.joints[i]!.name || '');
    }
    
    // Write joints
    bs.seek(jointsOffset);
    for (let jointId = 0; jointId < jointCount; jointId++) {
      const joint = this.joints[jointId]!;
      
      bs.writeU16(0); // flags
      bs.writeI16(jointId); // id
      bs.writeI16(joint.parent !== undefined ? joint.parent : -1); // parent (-1 can't be uint)
      bs.writeU16(0); // pad
      bs.writeU32(joint.hash || 0);
      bs.writeF32(joint.radius || 0.0);
      
      // Local transformation
      bs.writeVec3(joint.localTranslate || new Vector(0, 0, 0));
      bs.writeVec3(joint.localScale || new Vector(1, 1, 1));
      bs.writeQuat(joint.localRotate || new Quaternion(0, 0, 0, 1));
      
      // Inverse bind transformation
      bs.writeVec3(joint.ibindTranslate || new Vector(0, 0, 0));
      bs.writeVec3(joint.ibindScale || new Vector(1, 1, 1));
      bs.writeQuat(joint.ibindRotate || new Quaternion(0, 0, 0, 1));
      
      bs.writeU32(jointOffsets[jointId]! - bs.tell());
    }
    
    // Write influences
    bs.seek(influencesOffset);
    for (let i = 0; i < jointCount; i++) {
      bs.writeU16(i);
    }
    
    // Write joint indices
    bs.seek(jointIndicesOffset);
    for (let i = 0; i < jointCount; i++) {
      bs.writeU16(i);
      bs.writeU16(0); // pad
      bs.writeU32(this.joints[i]!.hash || 0);
    }
    
    // Update file size
    bs.seek(0);
    bs.writeU32(bs.getUsedBuffer().byteLength);
    
    if (raw) {
      return bs.getUsedBuffer();
    }
    
    return undefined;
  }
}