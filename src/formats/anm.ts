// ANM file format handler
import { Vector, Quaternion } from '../structs';
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError, ANMError } from '../errors';
import { elf } from '../hash';

/**
 * Represents error metrics for animation compression
 */
export class ANMErrorMetric {
  // Python __slots__ equivalent properties
  margin?: number;
  discontinuity_threshold?: number;

  constructor(margin?: number, discontinuity_threshold?: number) {
    this.margin = margin;
    this.discontinuity_threshold = discontinuity_threshold;
  }

  /**
   * Converts the error metric to a JSON representation - matches Python __json__
   */
  toJSON(): Record<string, any> {
    return {
      margin: this.margin,
      discontinuity_threshold: this.discontinuity_threshold
    };
  }
}

/**
 * Represents a pose (transformation) at a specific time in an animation
 */
export class ANMPose {
  // Python __slots__ equivalent properties
  translate?: Vector;
  rotate?: Quaternion;
  scale?: Vector;

  constructor(translate?: Vector, rotate?: Quaternion, scale?: Vector) {
    this.translate = translate;
    this.rotate = rotate;
    this.scale = scale;
  }

  /**
   * Converts the pose to a JSON representation - matches Python __json__
   */
  toJSON(): Record<string, any> {
    return {
      translate: this.translate,
      rotate: this.rotate,
      scale: this.scale
    };
  }
}

/**
 * Represents an animation track for a specific joint
 */
export class ANMTrack {
  // Python __slots__ equivalent properties
  joint_hash?: number;
  poses: Record<number, ANMPose> = {};

  constructor(joint_hash?: number, poses?: Record<number, ANMPose>) {
    this.joint_hash = joint_hash;
    this.poses = poses || {};
  }

  /**
   * Converts the track to a JSON representation - matches Python __json__
   */
  toJSON(): Record<string, any> {
    return {
      joint_hash: this.joint_hash,
      poses: this.poses
    };
  }
}

/**
 * Helper class for ANM compression and decompression operations - matches Python ANMHepler typo
 */
export class ANMHepler {
  /**
   * Decompresses a quaternion from 6 bytes of compressed data
   * @param bytes - 6 bytes of compressed quaternion data
   * @returns Decompressed quaternion
   */
  static decompress_quat(bytes: Uint8Array): Quaternion {
    if (bytes.length !== 6) {
      throw new Error('Quaternion compression requires exactly 6 bytes');
    }

    const first = bytes[0]! | (bytes[1]! << 8);
    const second = bytes[2]! | (bytes[3]! << 8);
    const third = bytes[4]! | (bytes[5]! << 8);
    
    // Use BigInt for proper 48-bit operations
    const bits = BigInt(first) | (BigInt(second) << 16n) | (BigInt(third) << 32n);
    
    const maxIndex = Number((bits >> 45n) & 3n);
    const oneDivSqrt2 = 0.70710678118;
    const sqrt2Div32767 = 0.00004315969;
    
    const a = Number((bits >> 30n) & 32767n) * sqrt2Div32767 - oneDivSqrt2;
    const b = Number((bits >> 15n) & 32767n) * sqrt2Div32767 - oneDivSqrt2;
    const c = Number(bits & 32767n) * sqrt2Div32767 - oneDivSqrt2;
    const d = Math.sqrt(Math.max(0.0, 1.0 - (a * a + b * b + c * c)));
    
    if (maxIndex === 0) {
      return new Quaternion(d, a, b, c);
    } else if (maxIndex === 1) {
      return new Quaternion(a, d, b, c);
    } else if (maxIndex === 2) {
      return new Quaternion(a, b, d, c);
    } else {
      return new Quaternion(a, b, c, d);
    }
  }

  /**
   * Compresses a quaternion to 6 bytes
   * @param quat - Quaternion to compress
   * @returns 6 bytes of compressed data
   */
  static compress_quat(quat: Quaternion): Uint8Array {
    const sqrt2 = 1.41421356237;
    let maxIndex = 3;
    const absX = Math.abs(quat.x);
    const absY = Math.abs(quat.y);
    const absZ = Math.abs(quat.z);
    const absW = Math.abs(quat.w);
    
    // Create a copy to avoid modifying the original
    let workingQuat = new Quaternion(quat.x, quat.y, quat.z, quat.w);
    
    if (absX >= absW && absX >= absY && absX >= absZ) {
      maxIndex = 0;
      if (workingQuat.x < 0) {
        workingQuat = workingQuat.multiply(-1);
      }
    } else if (absY >= absW && absY >= absX && absY >= absZ) {
      maxIndex = 1;
      if (workingQuat.y < 0) {
        workingQuat = workingQuat.multiply(-1);
      }
    } else if (absZ >= absW && absZ >= absX && absZ >= absY) {
      maxIndex = 2;
      if (workingQuat.z < 0) {
        workingQuat = workingQuat.multiply(-1);
      }
    } else if (workingQuat.w < 0) {
      workingQuat = workingQuat.multiply(-1);
    }
    
    // Use BigInt for proper 48-bit operations
    let bits = BigInt(maxIndex) << 45n;
    const quatValues = [workingQuat.x, workingQuat.y, workingQuat.z, workingQuat.w];
    let compressedIndex = 0;
    
    for (let i = 0; i < 4; i++) {
      if (i === maxIndex) {
        continue;
      }
      const temp = Math.round(16383.5 * (sqrt2 * quatValues[i]! + 1.0));
      bits |= BigInt(temp & 32767) << BigInt(30 - 15 * compressedIndex);
      compressedIndex++;
    }
    
    const compressed = new Uint8Array(6);
    for (let i = 0; i < 6; i++) {
      compressed[i] = Number((bits >> BigInt(8 * i)) & 255n);
    }
    
    return compressed;
  }

  /**
   * Decompresses a Vector3 from 6 bytes using min/max bounds
   * @param min - Minimum bounds vector
   * @param max - Maximum bounds vector
   * @param bytes - 6 bytes of compressed data
   * @returns Decompressed vector
   */
  static decompress_vec3(min: Vector, max: Vector, bytes: Uint8Array): Vector {
    if (bytes.length !== 6) {
      throw new Error('Vector3 compression requires exactly 6 bytes');
    }

    return new Vector(
      (max.x - min.x) / 65535.0 * (bytes[0]! | (bytes[1]! << 8)) + min.x,
      (max.y - min.y) / 65535.0 * (bytes[2]! | (bytes[3]! << 8)) + min.y,
      (max.z! - min.z!) / 65535.0 * (bytes[4]! | (bytes[5]! << 8)) + min.z!
    );
  }

  /**
   * Evaluates all frames for compressed animations by interpolating between keyframes
   * @param anm - ANM instance to process
   */
  static evaluate_all_frames(anm: ANM): void {
    for (const track of anm.tracks) {
      // Sort poses by time
      const sortedTimes = Array.from(track.poses.keys()).sort((a, b) => a - b);
      const sortedPoses = new Map<number, ANMPose>();
      for (const time of sortedTimes) {
        sortedPoses.set(time, track.poses.get(time)!);
      }
      track.poses = sortedPoses;

      for (let frame = 0; frame < anm.duration!; frame++) {
        // Find left and right keyframes for each transform type
        let leftTranslate: number | null = null;
        let rightTranslate: number | null = null;
        let leftScale: number | null = null;
        let rightScale: number | null = null;
        let leftRotate: number | null = null;
        let rightRotate: number | null = null;

        for (const time of sortedTimes) {
          const pose = track.poses.get(time)!;
          
          if (time <= frame) {
            if (pose.translate !== undefined) leftTranslate = time;
            if (pose.scale !== undefined) leftScale = time;
            if (pose.rotate !== undefined) leftRotate = time;
          }
          
          if (time >= frame) {
            if (pose.translate !== undefined && rightTranslate === null) rightTranslate = time;
            if (pose.scale !== undefined && rightScale === null) rightScale = time;
            if (pose.rotate !== undefined && rightRotate === null) rightRotate = time;
          }
          
          if (leftTranslate !== null && rightTranslate !== null && 
              leftScale !== null && rightScale !== null && 
              leftRotate !== null && rightRotate !== null) {
            break;
          }
        }

        // Create pose if it doesn't exist
        if (!track.poses.has(frame)) {
          track.poses.set(frame, new ANMPose());
        }
        const pose = track.poses.get(frame)!;

        // Evaluate translate if needed
        if (frame !== leftTranslate && frame !== rightTranslate) {
          if (leftTranslate === null || rightTranslate === null) {
            if (leftTranslate === null && rightTranslate === null) {
              throw new ANMError(`Evaluate translate: left: ${leftTranslate}, right: ${rightTranslate}`, 'Write');
            } else if (leftTranslate === null) {
              pose.translate = track.poses.get(rightTranslate!)!.translate;
            } else if (rightTranslate === null) {
              pose.translate = track.poses.get(leftTranslate)!.translate;
            }
          } else {
            const leftPose = track.poses.get(leftTranslate)!;
            const rightPose = track.poses.get(rightTranslate)!;
            const weight = (frame - leftTranslate) / (rightTranslate - leftTranslate);
            pose.translate = Vector.lerp(leftPose.translate!, rightPose.translate!, weight);
          }
        }

        // Evaluate scale if needed
        if (frame !== leftScale && frame !== rightScale) {
          if (leftScale === null || rightScale === null) {
            if (leftScale === null && rightScale === null) {
              throw new ANMError(`Evaluate scale: left: ${leftScale}, right: ${rightScale}`, 'Write');
            } else if (leftScale === null) {
              pose.scale = track.poses.get(rightScale!)!.scale;
            } else if (rightScale === null) {
              pose.scale = track.poses.get(leftScale)!.scale;
            }
          } else {
            const leftPose = track.poses.get(leftScale)!;
            const rightPose = track.poses.get(rightScale)!;
            const weight = (frame - leftScale) / (rightScale - leftScale);
            pose.scale = Vector.lerp(leftPose.scale!, rightPose.scale!, weight);
          }
        }

        // Evaluate rotate if needed
        if (frame !== leftRotate && frame !== rightRotate) {
          if (leftRotate === null || rightRotate === null) {
            if (leftRotate === null && rightRotate === null) {
              throw new ANMError(`Evaluate rotate: left: ${leftRotate}, right: ${rightRotate}`, 'Write');
            } else if (leftRotate === null) {
              pose.rotate = track.poses.get(rightRotate!)!.rotate;
            } else if (rightRotate === null) {
              pose.rotate = track.poses.get(leftRotate)!.rotate;
            }
          } else {
            const leftPose = track.poses.get(leftRotate)!;
            const rightPose = track.poses.get(rightRotate)!;
            const weight = (frame - leftRotate) / (rightRotate - leftRotate);
            pose.rotate = Quaternion.slerp(leftPose.rotate!, rightPose.rotate!, weight);
          }
        }
      }
    }
  }

  /**
   * Builds unique vectors, quaternions, and frame data for compression
   * @param anm - ANM instance to process
   * @returns Tuple of [unique vectors, unique quaternions, frame data]
   */
  static build_uni_vecs_quats_frames(anm: ANM): [Vector[], Quaternion[], Array<[number, number, number]>] {
    const uniVecs: Vector[] = [];
    let uniVecCount = 0;
    const uniQuats: Quaternion[] = [];
    let uniQuatCount = 0;
    const trackCount = anm.tracks.length;
    const frames: Array<[number, number, number]> = new Array(anm.duration! * trackCount);
    
    const vecTolRight = 0.05;
    const vecTolLeft = -vecTolRight;
    const quatTolRight = 0.005;
    const quatTolLeft = -quatTolRight;

    for (let t = 0; t < anm.tracks.length; t++) {
      const track = anm.tracks[t]!;
      
      for (let f = 0; f < anm.duration!; f++) {
        const pose = track.poses.get(f)!;
        const translate = pose.translate!;
        const rotate = pose.rotate!;
        const scale = pose.scale!;

        // Find or add translate vector
        let translateIndex = -1;
        for (let vecIndex = 0; vecIndex < uniVecs.length; vecIndex++) {
          const vec = uniVecs[vecIndex]!;
          if (vecTolLeft < translate.x - vec.x && translate.x - vec.x < vecTolRight &&
              vecTolLeft < translate.y - vec.y && translate.y - vec.y < vecTolRight &&
              vecTolLeft < translate.z! - vec.z! && translate.z! - vec.z! < vecTolRight) {
            translateIndex = vecIndex;
            break;
          }
        }
        if (translateIndex === -1) {
          uniVecs.push(translate);
          translateIndex = uniVecCount;
          uniVecCount++;
        }

        // Find or add scale vector
        let scaleIndex = -1;
        for (let vecIndex = 0; vecIndex < uniVecs.length; vecIndex++) {
          const vec = uniVecs[vecIndex]!;
          if (vecTolLeft < scale.x - vec.x && scale.x - vec.x < vecTolRight &&
              vecTolLeft < scale.y - vec.y && scale.y - vec.y < vecTolRight &&
              vecTolLeft < scale.z! - vec.z! && scale.z! - vec.z! < vecTolRight) {
            scaleIndex = vecIndex;
            break;
          }
        }
        if (scaleIndex === -1) {
          uniVecs.push(scale);
          scaleIndex = uniVecCount;
          uniVecCount++;
        }

        // Find or add rotate quaternion
        let rotateIndex = -1;
        for (let quatIndex = 0; quatIndex < uniQuats.length; quatIndex++) {
          const quat = uniQuats[quatIndex]!;
          if (quatTolLeft < rotate.x - quat.x && rotate.x - quat.x < quatTolRight &&
              quatTolLeft < rotate.y - quat.y && rotate.y - quat.y < quatTolRight &&
              quatTolLeft < rotate.z - quat.z && rotate.z - quat.z < quatTolRight &&
              quatTolLeft < rotate.w - quat.w && rotate.w - quat.w < quatTolRight) {
            rotateIndex = quatIndex;
            break;
          }
        }
        if (rotateIndex === -1) {
          uniQuats.push(rotate);
          rotateIndex = uniQuatCount;
          uniQuatCount++;
        }

        // Add to frame data
        frames[f * trackCount + t] = [translateIndex, scaleIndex, rotateIndex];
      }
    }

    return [uniVecs, uniQuats, frames];
  }
}/**
 *
 Represents an Animation (ANM) file from League of Legends
 */
export class ANM {
  // Python __slots__ equivalent properties
  signature?: string;
  version?: number;
  file_size?: number;
  format_token?: number;
  flags1?: number;
  flags2?: number;
  duration?: number;
  fps?: number;
  error_metrics?: Record<string, ANMErrorMetric>;
  tracks: ANMTrack[] = [];

  constructor(
    signature?: string,
    version?: number,
    file_size?: number,
    format_token?: number,
    flags1?: number,
    flags2?: number,
    duration?: number,
    fps?: number,
    error_metrics?: Record<string, ANMErrorMetric>,
    tracks?: ANMTrack[]
  ) {
    this.signature = signature;
    this.version = version;
    this.file_size = file_size;
    this.format_token = format_token;
    this.flags1 = flags1;
    this.flags2 = flags2;
    this.duration = duration;
    this.fps = fps;
    this.error_metrics = error_metrics;
    this.tracks = tracks || [];
  }

  /**
   * Reads an ANM file and initializes all fields
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    if (!raw) {
      throw new Error('Raw data is required for reading ANM files');
    }

    const bs = new BinStream(raw);
    
    // Read signature
    const signatureBytes = bs.readString(8, 'ascii');
    this.signature = signatureBytes;
    
    // Read version
    this.version = bs.readU32() as number;

    if (this.signature === 'r3d2canm') {
      // Compressed format
      this.readCompressed(bs);
    } else if (this.signature === 'r3d2anmd') {
      // Uncompressed format
      if (this.version === 5) {
        this.readVersion5(bs);
      } else if (this.version === 4) {
        this.readVersion4(bs);
      } else if (this.version === 3) {
        this.readVersion3(bs);
      } else {
        throw new UnsupportedFileVersionError('ANM', path, this.version);
      }
    } else {
      throw new WrongFileSignatureError('ANM', path, this.signature || 'unknown');
    }
  }

  /**
   * Reads compressed ANM format (r3d2canm)
   * @param bs - Binary stream
   */
  private readCompressed(bs: BinStream): void {
    // Read header
    [this.file_size, this.format_token, this.flags1] = bs.read_u32(3);
    const [track_count, frame_count] = bs.read_u32(2);
    
    bs.pad(4); // Jump cache count
    
    const [max_time, fps_value] = bs.read_f32(2);
    this.fps = fps_value;
    this.duration = (max_time + 1) * this.fps;

    // Read error metrics
    this.error_metrics = {
      rotate: new ANMErrorMetric(),
      translate: new ANMErrorMetric(),
      scale: new ANMErrorMetric()
    };
    
    [this.error_metrics.rotate.margin, this.error_metrics.rotate.discontinuity_threshold] = bs.read_f32(2);
    [this.error_metrics.translate.margin, this.error_metrics.translate.discontinuity_threshold] = bs.read_f32(2);
    [this.error_metrics.scale.margin, this.error_metrics.scale.discontinuity_threshold] = bs.read_f32(2);

    const [translateMin, translateMax, scaleMin, scaleMax] = bs.readVec3(4) as Vector[];

    // Read offsets
    const [framesOffset, , jointHashesOffset] = bs.readI32(3) as number[];
    
    if (framesOffset <= 0) {
      throw new ANMError('File does not contain frames.', 'Read', path);
    }
    if (jointHashesOffset <= 0) {
      throw new ANMError('File does not contain joint hashes.', 'Read', path);
    }

    // Read joint hashes
    bs.seek(jointHashesOffset + 12);
    const jointHashes = bs.readU32(trackCount) as number[];

    // Create tracks
    this.tracks = [];
    for (let i = 0; i < trackCount; i++) {
      const track = new ANMTrack();
      track.jointHash = jointHashes[i];
      track.poses = new Map();
      this.tracks.push(track);
    }

    // Read frames
    bs.seek(framesOffset + 12);
    for (let i = 0; i < frameCount; i++) {
      const [compressedTime, bits] = bs.readU16(2) as number[];
      const compressedTransform = new Uint8Array(6);
      for (let j = 0; j < 6; j++) {
        compressedTransform[j] = bs.readU8() as number;
      }

      // Parse track
      const jointHash = jointHashes[bits & 16383]!;
      let matchTrack: ANMTrack | null = null;
      for (const track of this.tracks) {
        if (track.jointHash === jointHash) {
          matchTrack = track;
          break;
        }
      }
      
      if (matchTrack === null) {
        // This frame has wrong joint hash?
        continue;
      }

      // Parse pose
      const time = (compressedTime / 65535.0 * maxTime) * this.fps;
      let pose: ANMPose;
      if (matchTrack.poses.has(time)) {
        pose = matchTrack.poses.get(time)!;
      } else {
        pose = new ANMPose();
        matchTrack.poses.set(time, pose);
      }

      // Decompress pose data
      const transformType = bits >> 14;
      if (transformType === 0) {
        pose.rotate = ANMHepler.decompress_quat(compressedTransform);
      } else if (transformType === 1) {
        pose.translate = ANMHepler.decompress_vec3(translateMin!, translateMax!, compressedTransform);
      } else if (transformType === 2) {
        pose.scale = ANMHepler.decompress_vec3(scaleMin!, scaleMax!, compressedTransform);
      } else {
        throw new ANMError(`Unknown compressed transform type: ${transformType}.`, 'Read', path);
      }
    }
  }

  /**
   * Reads ANM version 5 format
   * @param bs - Binary stream
   */
  private readVersion5(bs: BinStream): void {
    // Read headers
    [this.fileSize, this.formatToken, this.flags1, this.flags2] = bs.readU32(4) as number[];
    const [trackCount, frameCount] = bs.readU32(2) as number[];
    const frameDuration = bs.readF32() as number;
    this.fps = 1 / frameDuration;
    this.duration = frameCount;

    // Read offsets and calculate counts
    const [jointHashesOffset, , , vecsOffset, quatsOffset, framesOffset] = bs.readI32(6) as number[];
    
    if (jointHashesOffset <= 0) {
      throw new ANMError('File does not contain joint hashes data.', 'Read', path);
    }
    if (vecsOffset <= 0) {
      throw new ANMError('File does not contain unique vectors data.', 'Read', path);
    }
    if (quatsOffset <= 0) {
      throw new ANMError('File does not contain unique quaternions data.', 'Read', path);
    }
    if (framesOffset <= 0) {
      throw new ANMError('File does not contain frames data.', 'Read', path);
    }

    const vecCount = Math.floor((quatsOffset - vecsOffset) / 12);
    const quatCount = Math.floor((jointHashesOffset - quatsOffset) / 6);
    const jointHashCount = trackCount; // Should match track count

    // Read joint hashes
    bs.seek(jointHashesOffset + 12);
    const jointHashes = bs.readU32(trackCount) as number[];

    // Read vectors
    bs.seek(vecsOffset + 12);
    const uniVecs = bs.readVec3(vecCount) as Vector[];

    // Read quaternions
    bs.seek(quatsOffset + 12);
    const uniQuats: Quaternion[] = [];
    for (let i = 0; i < quatCount; i++) {
      const quatBytes = new Uint8Array(6);
      for (let j = 0; j < 6; j++) {
        quatBytes[j] = bs.readU8() as number;
      }
      uniQuats.push(ANMHelper.decompressQuat(quatBytes));
    }

    // Prepare tracks
    this.tracks = [];
    for (let i = 0; i < trackCount; i++) {
      const track = new ANMTrack();
      track.jointHash = jointHashes[i];
      track.poses = new Map();
      this.tracks.push(track);
    }

    // Read frames
    bs.seek(framesOffset + 12);
    for (let f = 0; f < frameCount; f++) {
      for (const track of this.tracks) {
        const [translateIndex, scaleIndex, rotateIndex] = bs.readU16(3) as number[];

        // Parse pose
        const pose = new ANMPose();
        const translate = uniVecs[translateIndex]!;
        pose.translate = new Vector(translate.x, translate.y, translate.z);
        const scale = uniVecs[scaleIndex]!;
        pose.scale = new Vector(scale.x, scale.y, scale.z);
        const rotate = uniQuats[rotateIndex]!;
        pose.rotate = new Quaternion(rotate.x, rotate.y, rotate.z, rotate.w);
        
        track.poses.set(f, pose);
      }
    }
  }

  /**
   * Reads ANM version 4 format
   * @param bs - Binary stream
   */
  private readVersion4(bs: BinStream): void {
    // Read headers
    [this.fileSize, this.formatToken, this.flags1, this.flags2] = bs.readU32(4) as number[];
    const [trackCount, frameCount] = bs.readU32(2) as number[];
    const frameDuration = bs.readF32() as number;
    this.fps = 1 / frameDuration;
    this.duration = frameCount;

    // Read offsets and calculate counts
    const [, , , vecsOffset, quatsOffset, framesOffset] = bs.readI32(6) as number[];
    
    if (vecsOffset <= 0) {
      throw new ANMError('File does not contain unique vectors data.', 'Read', path);
    }
    if (quatsOffset <= 0) {
      throw new ANMError('File does not contain unique quaternions data.', 'Read', path);
    }
    if (framesOffset <= 0) {
      throw new ANMError('File does not contain frames data.', 'Read', path);
    }

    const vecCount = Math.floor((quatsOffset - vecsOffset) / 12);
    const quatCount = Math.floor((framesOffset - quatsOffset) / 16);

    // Read unique vectors
    bs.seek(vecsOffset + 12);
    const uniVecs = bs.readVec3(vecCount) as Vector[];

    // Read unique quaternions
    bs.seek(quatsOffset + 12);
    const uniQuats = bs.readQuat(quatCount) as Quaternion[];

    // Prepare tracks
    this.tracks = [];
    for (let i = 0; i < trackCount; i++) {
      const track = new ANMTrack();
      track.poses = new Map();
      this.tracks.push(track);
    }

    // Read frames
    bs.seek(framesOffset + 12);
    for (let f = 0; f < frameCount; f++) {
      for (let t = 0; t < trackCount; t++) {
        const jointHash = bs.readU32() as number;
        const [translateIndex, scaleIndex, rotateIndex] = bs.readU16(3) as number[];
        bs.skip(2); // padding

        let track = this.tracks[t]!;
        if (track.jointHash === undefined) {
          // If track t is new
          track.jointHash = jointHash;
        } else {
          // If track t is not new
          if (track.jointHash !== jointHash) {
            // Track t is wrong for this joint hash, find another track
            let matchTrack: ANMTrack | null = null;
            for (const searchTrack of this.tracks) {
              if (searchTrack.jointHash === jointHash) {
                matchTrack = searchTrack;
                break;
              }
            }
            if (matchTrack === null) {
              // No track found
              continue;
            }
            track = matchTrack;
          }
        }

        // Parse pose
        const pose = new ANMPose();
        const translate = uniVecs[translateIndex]!;
        pose.translate = new Vector(translate.x, translate.y, translate.z);
        const scale = uniVecs[scaleIndex]!;
        pose.scale = new Vector(scale.x, scale.y, scale.z);
        const rotate = uniQuats[rotateIndex]!;
        pose.rotate = new Quaternion(rotate.x, rotate.y, rotate.z, rotate.w);
        
        track.poses.set(track.poses.size, pose);
      }
    }
  }

  /**
   * Reads ANM version 3 format (legacy)
   * @param bs - Binary stream
   */
  private readVersion3(bs: BinStream): void {
    bs.skip(4); // Skip SKL ID
    const [trackCount, frameCount] = bs.readU32(2) as number[];
    this.fps = bs.readU32() as number;
    this.duration = frameCount;

    // Prepare tracks
    this.tracks = [];
    for (let i = 0; i < trackCount; i++) {
      const track = new ANMTrack();
      const jointName = bs.readString(32, 'ascii', true);
      track.jointHash = elf(jointName);
      bs.skip(4); // flags

      // Read poses
      track.poses = new Map();
      for (let f = 0; f < frameCount; f++) {
        const pose = new ANMPose();
        pose.rotate = bs.readQuat() as Quaternion;
        pose.translate = bs.readVec3() as Vector;
        // Legacy doesn't support scaling
        pose.scale = new Vector(1.0, 1.0, 1.0);
        track.poses.set(f, pose);
      }
      
      this.tracks.push(track);
    }
  }

  /**
   * Writes the ANM data to binary format
   * @param path - File path (used for error messages)
   * @param raw - If true, returns ArrayBuffer; if false, returns void
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): ArrayBuffer | void {
    const bs = new BinStream(undefined, true);
    
    this.duration = Math.floor(this.duration!);
    ANMHelper.evaluateAllFrames(this);
    const [uniVecs, uniQuats, frames] = ANMHelper.buildUniVecsQuatsFrames(this);

    // Start writing ANM
    bs.writeString('r3d2anmd', 8, 'ascii'); // signature
    bs.writeU32(
      5, // version
      0, // file_size (will be updated later)
      0, // format token
      0, // flags1
      0  // flags2
    );
    bs.writeU32(
      this.tracks.length, // track_count
      this.duration       // frame_count
    );
    bs.writeF32(1 / this.fps!); // fps
    bs.writeU32(
      0, // joint_hashes_offset (will be updated later)
      0,
      0,
      0, // vecs_offset (will be updated later)
      0, // quats_offset (will be updated later)
      0  // frames_offset (will be updated later)
    );
    bs.writeU32(0, 0, 0); // pad 12 bytes

    // Write data in order: vecs -> quats -> joint_hashes -> frames
    
    // Write vectors
    const vecsOffset = bs.tell();
    bs.writeVec3(...uniVecs);

    // Write quaternions
    const quatsOffset = bs.tell();
    for (const quat of uniQuats) {
      const compressed = ANMHelper.compressQuat(quat);
      bs.writeU8(...Array.from(compressed));
    }

    // Write joint hashes
    const jointHashesOffset = bs.tell();
    const jointHashes = this.tracks.map(track => track.jointHash!);
    bs.writeU32(...jointHashes);

    // Write frames
    const framesOffset = bs.tell();
    for (const [translateIndex, scaleIndex, rotateIndex] of frames) {
      bs.writeU16(translateIndex, scaleIndex, rotateIndex);
    }

    // Update offsets in header
    const endPosition = bs.tell();
    
    // Update file size
    bs.seek(12);
    bs.writeU32(endPosition);
    
    // Update offsets
    bs.seek(40);
    bs.writeU32(jointHashesOffset - 12);
    bs.seek(52);
    bs.writeU32(vecsOffset - 12, quatsOffset - 12, framesOffset - 12);

    if (raw) {
      return bs.getUsedBuffer();
    }
    
    return undefined;
  }

  /**
   * Converts the ANM to a JSON representation - matches Python __json__
   */
  toJSON(): Record<string, any> {
    return {
      signature: this.signature,
      version: this.version,
      file_size: this.file_size,
      format_token: this.format_token,
      flags1: this.flags1,
      flags2: this.flags2,
      duration: this.duration,
      fps: this.fps,
      error_metrics: this.error_metrics,
      tracks: this.tracks
    };
  }

  /**
   * Stream method for consistent file I/O - matches Python stream method
   * @param path - File path
   * @param mode - File mode ('rb', 'wb')
   * @param raw - Raw data or true for in-memory stream
   */
  stream(path: string, mode: string, raw?: ArrayBuffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return new BinStream(undefined, true);
      } else {
        return new BinStream(raw as ArrayBuffer);
      }
    }
    // In a real implementation, you would handle file system operations
    throw new Error('File system operations not implemented - use raw parameter');
  }

  /**
   * Converts the ANM to a JSON representation - matches Python __json__
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {
      signature: this.signature,
      version: this.version,
      magic: this.magic,
      flags: this.flags,
      frame_count: this.frame_count,
      joint_count: this.joint_count,
      joint_hashes: this.joint_hashes,
      poses: this.poses?.map(pose => pose.toJSON()),
      tracks: this.tracks?.map(track => track.toJSON())
    };

    if (this.flags2 !== undefined) result.flags2 = this.flags2;
    if (this.duration !== undefined) result.duration = this.duration;
    if (this.fps !== undefined) result.fps = this.fps;
    
    if (this.errorMetrics !== undefined) {
      const errorMetricsObj: Record<string, any> = {};
      for (const [key, value] of Object.entries(this.errorMetrics)) {
        errorMetricsObj[key] = value.toJSON();
      }
      result.errorMetrics = errorMetricsObj;
    }
    
    result.tracks = this.tracks.map(track => track.toJSON());
    
    return result;
  }
}