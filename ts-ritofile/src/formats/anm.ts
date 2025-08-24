import * as fs from 'fs';
import { JsonSerializable } from '../core/json-encoder';
import { Vector } from '../structures/vector';
import { Quaternion } from '../structures/quaternion';
import { BinStream } from '../stream/bin-stream';
import { Elf } from '../hash/hash-utils';

export class ANMHelper {
  static decompressQuat(bytes: Buffer): Quaternion {
    const first = bytes[0] | (bytes[1] << 8);
    const second = bytes[2] | (bytes[3] << 8);
    const third = bytes[4] | (bytes[5] << 8);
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

  static compressQuat(quat: Quaternion): Buffer {
    const sqrt2 = 1.41421356237;
    let maxIndex = 3;
    const absX = Math.abs(quat.x);
    const absY = Math.abs(quat.y);
    const absZ = Math.abs(quat.z);
    const absW = Math.abs(quat.w);
    
    if (absX >= absW && absX >= absY && absX >= absZ) {
      maxIndex = 0;
      if (quat.x < 0) {
        quat.multiply(-1);
      }
    } else if (absY >= absW && absY >= absX && absY >= absZ) {
      maxIndex = 1;
      if (quat.y < 0) {
        quat.multiply(-1);
      }
    } else if (absZ >= absW && absZ >= absX && absZ >= absY) {
      maxIndex = 2;
      if (quat.z < 0) {
        quat.multiply(-1);
      }
    } else if (quat.w < 0) {
      quat.multiply(-1);
    }
    
    let bits = BigInt(maxIndex) << 45n;
    const quatValues = [quat.x, quat.y, quat.z, quat.w];
    let compressedIndex = 0;
    
    for (let i = 0; i < 4; i++) {
      if (i === maxIndex) {
        continue;
      }
      const temp = Math.round(16383.5 * (sqrt2 * quatValues[i] + 1.0));
      bits |= BigInt(temp & 32767) << BigInt(30 - 15 * compressedIndex);
      compressedIndex++;
    }
    
    const compressed = [];
    for (let i = 0; i < 6; i++) {
      compressed.push(Number((bits >> BigInt(8 * i)) & 255n));
    }
    
    return Buffer.from(compressed);
  }

  static decompressVec3(min: Vector, max: Vector, bytes: Buffer): Vector {
    return new Vector(
      (max.x - min.x) / 65535.0 * (bytes[0] | (bytes[1] << 8)) + min.x,
      (max.y - min.y) / 65535.0 * (bytes[2] | (bytes[3] << 8)) + min.y,
      (max.z! - min.z!) / 65535.0 * (bytes[4] | (bytes[5] << 8)) + min.z!
    );
  }

  static evaluateAllFrames(anm: ANM): void {
    // Compressed ANM needs this
    for (const track of anm.tracks) {
      // Sort poses by time
      const sortedPoses = new Map([...track.poses.entries()].sort(([a], [b]) => a - b));
      track.poses = sortedPoses;
      
      for (let frame = 0; frame < anm.duration!; frame++) {
        // Find left/right translate, rotate, scale frames
        let leftTranslate: number | null = null;
        let rightTranslate: number | null = null;
        let leftScale: number | null = null;
        let rightScale: number | null = null;
        let leftRotate: number | null = null;
        let rightRotate: number | null = null;
        
        for (const time of track.poses.keys()) {
          if (time <= frame) {
            if (track.poses.get(time)!.translate != null) {
              leftTranslate = time;
            }
            if (track.poses.get(time)!.scale != null) {
              leftScale = time;
            }
            if (track.poses.get(time)!.rotate != null) {
              leftRotate = time;
            }
          }
          if (time >= frame) {
            if (track.poses.get(time)!.translate != null && rightTranslate == null) {
              rightTranslate = time;
            }
            if (track.poses.get(time)!.scale != null && rightScale == null) {
              rightScale = time;
            }
            if (track.poses.get(time)!.rotate != null && rightRotate == null) {
              rightRotate = time;
            }
          }
          if (leftTranslate != null && rightTranslate != null && 
              leftScale != null && rightScale != null && 
              leftRotate != null && rightRotate != null) {
            break;
          }
        }
        
        // Create pose if empty
        if (!track.poses.has(frame)) {
          track.poses.set(frame, new ANMPose());
        }
        const pose = track.poses.get(frame)!;
        
        // Evaluate translate if needed
        if (frame !== leftTranslate && frame !== rightTranslate) {
          if (leftTranslate == null || rightTranslate == null) {
            if (leftTranslate == null && rightTranslate == null) {
              throw new Error(`pyRitoFile: Failed: Write ANM: Evaluate translate: left: ${leftTranslate}, right: ${rightTranslate}.`);
            } else if (leftTranslate == null) {
              pose.translate = track.poses.get(rightTranslate!)!.translate;
            } else if (rightTranslate == null) {
              pose.translate = track.poses.get(leftTranslate)!.translate;
            }
          } else {
            pose.translate = Vector.lerp(
              track.poses.get(leftTranslate)!.translate!,
              track.poses.get(rightTranslate)!.translate!,
              (frame - leftTranslate) / (rightTranslate - leftTranslate)
            );
          }
        }
        
        // Evaluate scale if needed
        if (frame !== leftScale && frame !== rightScale) {
          if (leftScale == null || rightScale == null) {
            if (leftScale == null && rightScale == null) {
              throw new Error(`pyRitoFile: Failed: Write ANM: Evaluate scale: left: ${leftScale}, right: ${rightScale}.`);
            } else if (leftScale == null) {
              pose.scale = track.poses.get(rightScale!)!.scale;
            } else if (rightScale == null) {
              pose.scale = track.poses.get(leftScale)!.scale;
            }
          } else {
            pose.scale = Vector.lerp(
              track.poses.get(leftScale)!.scale!,
              track.poses.get(rightScale)!.scale!,
              (frame - leftScale) / (rightScale - leftScale)
            );
          }
        }
        
        // Evaluate rotate if needed
        if (frame !== leftRotate && frame !== rightRotate) {
          if (leftRotate == null || rightRotate == null) {
            if (leftRotate == null && rightRotate == null) {
              throw new Error(`pyRitoFile: Failed: Write ANM: Evaluate rotate: left: ${leftRotate}, right: ${rightRotate}.`);
            } else if (leftRotate == null) {
              pose.rotate = track.poses.get(rightRotate!)!.rotate;
            } else if (rightRotate == null) {
              pose.rotate = track.poses.get(leftRotate)!.rotate;
            }
          } else {
            pose.rotate = Quaternion.slerp(
              track.poses.get(leftRotate)!.rotate!,
              track.poses.get(rightRotate)!.rotate!,
              (frame - leftRotate) / (rightRotate - leftRotate)
            );
          }
        }
      }
    }
  }

  static buildUniVecsQuatsFrames(anm: ANM): [Vector[], Quaternion[], Array<[number, number, number]>] {
    // Build uni vecs, uni quats, frame data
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
      const track = anm.tracks[t];
      for (let f = 0; f < anm.duration!; f++) {
        const pose = track.poses.get(f)!;
        const translate = pose.translate!;
        const rotate = pose.rotate!;
        const scale = pose.scale!;
        
        // Translate check
        let translateIndex = -1;
        for (let vecIndex = 0; vecIndex < uniVecs.length; vecIndex++) {
          const vec = uniVecs[vecIndex];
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
        
        // Scale check
        let scaleIndex = -1;
        for (let vecIndex = 0; vecIndex < uniVecs.length; vecIndex++) {
          const vec = uniVecs[vecIndex];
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
        
        // Rotate check
        let rotateIndex = -1;
        for (let quatIndex = 0; quatIndex < uniQuats.length; quatIndex++) {
          const quat = uniQuats[quatIndex];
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
        
        // Add to frame
        frames[f * trackCount + t] = [translateIndex, scaleIndex, rotateIndex];
      }
    }
    
    return [uniVecs, uniQuats, frames];
  }
}

export class ANMErrorMetric implements JsonSerializable {
  public margin?: number;
  public discontinuityThreshold?: number;

  constructor(margin?: number, discontinuityThreshold?: number) {
    this.margin = margin;
    this.discontinuityThreshold = discontinuityThreshold;
  }

  __json__(): any {
    return {
      margin: this.margin,
      discontinuityThreshold: this.discontinuityThreshold
    };
  }

  toJSON(): any {
    return this.__json__();
  }
}

export class ANMPose implements JsonSerializable {
  public translate?: Vector;
  public rotate?: Quaternion;
  public scale?: Vector;

  constructor(translate?: Vector, rotate?: Quaternion, scale?: Vector) {
    this.translate = translate;
    this.rotate = rotate;
    this.scale = scale;
  }

  __json__(): any {
    return {
      translate: this.translate,
      rotate: this.rotate,
      scale: this.scale
    };
  }

  toJSON(): any {
    return this.__json__();
  }
}

export class ANMTrack implements JsonSerializable {
  public jointHash?: number;
  public poses: Map<number, ANMPose> = new Map();

  constructor(jointHash?: number, poses?: Map<number, ANMPose>) {
    this.jointHash = jointHash;
    this.poses = poses || new Map();
  }

  __json__(): any {
    return {
      jointHash: this.jointHash,
      poses: Object.fromEntries(this.poses)
    };
  }

  toJSON(): any {
    return this.__json__();
  }
}

export class ANM implements JsonSerializable {
  public signature?: string;
  public version?: number;
  public fileSize?: number;
  public formatToken?: number;
  public flags1?: number;
  public flags2?: number;
  public duration?: number;
  public fps?: number;
  public errorMetrics?: { [key: string]: ANMErrorMetric };
  public tracks: ANMTrack[] = [];

  constructor(
    signature?: string,
    version?: number,
    fileSize?: number,
    formatToken?: number,
    flags1?: number,
    flags2?: number,
    duration?: number,
    fps?: number,
    errorMetrics?: { [key: string]: ANMErrorMetric },
    tracks?: ANMTrack[]
  ) {
    this.signature = signature;
    this.version = version;
    this.fileSize = fileSize;
    this.formatToken = formatToken;
    this.flags1 = flags1;
    this.flags2 = flags2;
    this.duration = duration;
    this.fps = fps;
    this.errorMetrics = errorMetrics;
    this.tracks = tracks || [];
  }

  private stream(path: string, mode: string, raw?: boolean | Buffer): BinStream {
    if (raw != null) {
      if (raw === true) {
        return BinStream.create();
      } else {
        return BinStream.fromBuffer(raw as Buffer);
      }
    }
    return BinStream.fromFile(path, mode);
  }

  read(path: string, raw?: boolean | Buffer): void {
    const bs = this.stream(path, 'rb', raw);
    
    try {
      [this.signature] = bs.read_s(8);
      [this.version] = bs.read_u32();

      if (this.signature === 'r3d2canm') {
        // Compressed format
        this.readCompressed(bs);
      } else if (this.signature === 'r3d2anmd') {
        if (this.version === 5) {
          this.readV5(bs);
        } else if (this.version === 4) {
          this.readV4(bs);
        } else if (this.version === 3) {
          this.readV3(bs);
        } else {
          throw new Error(`pyRitoFile: Failed: Read ANM: Unsupported file version: ${this.version}`);
        }
      } else {
        throw new Error(`pyRitoFile: Failed: Read ANM: Wrong signature file: ${this.signature}`);
      }
    } finally {
      bs.close();
    }
  }

  private readCompressed(bs: BinStream): void {
    // Read header
    const [fileSize, formatToken, flags1] = bs.read_u32(3);
    this.fileSize = fileSize;
    this.formatToken = formatToken;
    this.flags1 = flags1;
    
    const [trackCount, frameCount] = bs.read_u32(2);
    bs.pad(4); // Jump cache count
    const [maxTime, fps] = bs.read_f32(2);
    this.fps = fps;
    this.duration = (maxTime + 1) * this.fps;
    
    // Read error metrics
    this.errorMetrics = {
      rotate: new ANMErrorMetric(),
      translate: new ANMErrorMetric(),
      scale: new ANMErrorMetric()
    };
    
    const [rotateMargin, rotateDiscontinuity] = bs.read_f32(2);
    this.errorMetrics.rotate.margin = rotateMargin;
    this.errorMetrics.rotate.discontinuityThreshold = rotateDiscontinuity;
    
    const [translateMargin, translateDiscontinuity] = bs.read_f32(2);
    this.errorMetrics.translate.margin = translateMargin;
    this.errorMetrics.translate.discontinuityThreshold = translateDiscontinuity;
    
    const [scaleMargin, scaleDiscontinuity] = bs.read_f32(2);
    this.errorMetrics.scale.margin = scaleMargin;
    this.errorMetrics.scale.discontinuityThreshold = scaleDiscontinuity;
    
    const [translateMin, translateMax, scaleMin, scaleMax] = bs.read_vec3(4);
    
    // Read offsets
    const [framesOffset, , jointHashesOffset] = bs.read_i32(3);
    
    if (framesOffset <= 0) {
      throw new Error('pyRitoFile: Failed: Read ANM: File does not contain frames.');
    }
    if (jointHashesOffset <= 0) {
      throw new Error('pyRitoFile: Failed: Read ANM: File does not contain joint hashes.');
    }
    
    // Read joint hashes
    bs.seek(jointHashesOffset + 12);
    const jointHashes = bs.read_u32(trackCount);
    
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
      const [compressedTime, bits] = bs.read_u16(2);
      const compressedTransform = bs.read(6);
      
      // Parse track
      const jointHash = jointHashes[bits & 16383];
      let matchTrack: ANMTrack | null = null;
      for (const track of this.tracks) {
        if (track.jointHash === jointHash) {
          matchTrack = track;
          break;
        }
      }
      
      if (matchTrack == null) {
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
        pose.rotate = ANMHelper.decompressQuat(compressedTransform);
      } else if (transformType === 1) {
        pose.translate = ANMHelper.decompressVec3(translateMin, translateMax, compressedTransform);
      } else if (transformType === 2) {
        pose.scale = ANMHelper.decompressVec3(scaleMin, scaleMax, compressedTransform);
      } else {
        throw new Error(`pyRitoFile: Failed: Read ANM: Unknown compressed transform type: ${transformType}.`);
      }
    }
  }

  private readV5(bs: BinStream): void {
    // Read headers
    const [fileSize, formatToken, flags1, flags2] = bs.read_u32(4);
    this.fileSize = fileSize;
    this.formatToken = formatToken;
    this.flags1 = flags1;
    this.flags2 = flags2;
    
    const [trackCount, frameCount] = bs.read_u32(2);
    const [frameDuration] = bs.read_f32();
    this.fps = 1 / frameDuration;
    this.duration = frameCount;
    
    // Read offsets and calculate stuffs
    const [jointHashesOffset, , , vecsOffset, quatsOffset, framesOffset] = bs.read_i32(6);
    
    if (jointHashesOffset <= 0) {
      throw new Error('pyRitoFile: Failed: Read ANM: File does not contain joint hashes data.');
    }
    if (vecsOffset <= 0) {
      throw new Error('pyRitoFile: Failed: Read ANM: File does not contain unique vectors data.');
    }
    if (quatsOffset <= 0) {
      throw new Error('pyRitoFile: Failed: Read ANM: File does not contain unique quaternions data.');
    }
    if (framesOffset <= 0) {
      throw new Error('pyRitoFile: Failed: Read ANM: File does not contain frames data.');
    }
    
    const jointHashCount = Math.floor((framesOffset - jointHashesOffset) / 4);
    const vecCount = Math.floor((quatsOffset - vecsOffset) / 12);
    const quatCount = Math.floor((jointHashesOffset - quatsOffset) / 6);
    
    // Read joint hashes
    bs.seek(jointHashesOffset + 12);
    const jointHashes = bs.read_u32(jointHashCount);
    
    // Read vecs
    bs.seek(vecsOffset + 12);
    const uniVecs = bs.read_vec3(vecCount);
    
    // Read quats
    bs.seek(quatsOffset + 12);
    const uniQuats: Quaternion[] = [];
    for (let i = 0; i < quatCount; i++) {
      uniQuats.push(ANMHelper.decompressQuat(bs.read(6)));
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
        const [translateIndex, scaleIndex, rotateIndex] = bs.read_u16(3);
        
        // Parse pose
        const pose = new ANMPose();
        const translate = uniVecs[translateIndex];
        pose.translate = new Vector(translate.x, translate.y, translate.z);
        const scale = uniVecs[scaleIndex];
        pose.scale = new Vector(scale.x, scale.y, scale.z);
        const rotate = uniQuats[rotateIndex];
        pose.rotate = new Quaternion(rotate.x, rotate.y, rotate.z, rotate.w);
        track.poses.set(f, pose);
      }
    }
  }

  private readV4(bs: BinStream): void {
    // Read headers
    const [fileSize, formatToken, flags1, flags2] = bs.read_u32(4);
    this.fileSize = fileSize;
    this.formatToken = formatToken;
    this.flags1 = flags1;
    this.flags2 = flags2;
    
    const [trackCount, frameCount] = bs.read_u32(2);
    const [frameDuration] = bs.read_f32();
    this.fps = 1 / frameDuration;
    this.duration = frameCount;
    
    // Read offsets & calculate stuffs
    const [, , , vecsOffset, quatsOffset, framesOffset] = bs.read_i32(6);
    
    if (vecsOffset <= 0) {
      throw new Error('pyRitoFile: Failed: File does not contain unique vectors data.');
    }
    if (quatsOffset <= 0) {
      throw new Error('pyRitoFile: Failed: File does not contain unique quaternions data.');
    }
    if (framesOffset <= 0) {
      throw new Error('pyRitoFile: Failed: File does not contain frames data.');
    }
    
    const vecCount = Math.floor((quatsOffset - vecsOffset) / 12);
    const quatCount = Math.floor((framesOffset - quatsOffset) / 16);
    
    // Read uni vecs
    bs.seek(vecsOffset + 12);
    const uniVecs = bs.read_vec3(vecCount);
    
    // Read uni quats
    bs.seek(quatsOffset + 12);
    const uniQuats = bs.read_quat(quatCount);
    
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
        const [jointHash] = bs.read_u32();
        const [translateIndex, scaleIndex, rotateIndex] = bs.read_u16(3);
        bs.pad(2);
        
        const track = this.tracks[t];
        if (track.jointHash == null) {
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
            if (matchTrack == null) {
              // No track found???
              continue;
            }
          }
        }
        
        // Parse pose
        const pose = new ANMPose();
        const translate = uniVecs[translateIndex];
        pose.translate = new Vector(translate.x, translate.y, translate.z);
        const scale = uniVecs[scaleIndex];
        pose.scale = new Vector(scale.x, scale.y, scale.z);
        const rotate = uniQuats[rotateIndex];
        pose.rotate = new Quaternion(rotate.x, rotate.y, rotate.z, rotate.w);
        track.poses.set(track.poses.size, pose);
      }
    }
  }

  private readV3(bs: BinStream): void {
    // Legacy format
    bs.pad(4); // SKL ID
    const [trackCount, frameCount] = bs.read_u32(2);
    [this.fps] = bs.read_u32();
    this.duration = frameCount;
    
    // Prepare tracks
    this.tracks = [];
    for (let i = 0; i < trackCount; i++) {
      const track = new ANMTrack();
      const [jointName] = bs.read_s_padded(32);
      track.jointHash = Elf(jointName);
      bs.pad(4); // flags
      
      // Read poses
      track.poses = new Map();
      for (let f = 0; f < frameCount; f++) {
        const pose = new ANMPose();
        [pose.rotate] = bs.read_quat();
        [pose.translate] = bs.read_vec3();
        // Legacy not support scaling
        pose.scale = new Vector(1.0, 1.0, 1.0);
        track.poses.set(f, pose);
      }
      this.tracks.push(track);
    }
  }

  write(path: string, raw?: boolean | Buffer): Buffer | null {
    const bs = this.stream(path, 'wb', raw);
    
    try {
      this.duration = Math.floor(this.duration!);
      ANMHelper.evaluateAllFrames(this);
      const [uniVecs, uniQuats, frames] = ANMHelper.buildUniVecsQuatsFrames(this);
      
      // Start write ANM
      bs.write_s('r3d2anmd'); // signature
      bs.write_u32(
        5, // version
        0, // file_size
        0, // format token
        0, // flags1
        0  // flags2
      );
      bs.write_u32(
        this.tracks.length, // track_count
        this.duration       // frame_count
      );
      bs.write_f32(1 / this.fps!); // fps
      bs.write_u32(
        0, // joint_hashes_offset
        0,
        0,
        0, // vecs_offset
        0, // quats_offset
        0  // frames_offset
      );
      bs.write_u32(0, 0, 0); // pad 12 bytes
      
      // Write data - must be in order: vecs -> quats -> joint_hashes -> frames
      
      // Vec
      const vecsOffset = bs.tell();
      bs.write_vec3(...uniVecs);
      
      // Quat
      const quatOffset = bs.tell();
      const compressedQuats = Buffer.concat(uniQuats.map(quat => ANMHelper.compressQuat(quat)));
      bs.write(compressedQuats);
      
      // Joint hash
      const jointHashesOffset = bs.tell();
      bs.write_u32(...this.tracks.map(track => track.jointHash!));
      
      // Frame
      const framesOffset = bs.tell();
      for (const [translateIndex, scaleIndex, rotateIndex] of frames) {
        bs.write_u16(translateIndex, scaleIndex, rotateIndex);
      }
      
      // Write offsets
      bs.seek(12);
      bs.write_u32(bs.end()); // file_size
      bs.seek(40);
      bs.write_u32(jointHashesOffset - 12);
      bs.seek(52);
      bs.write_u32(vecsOffset - 12, quatOffset - 12, framesOffset - 12);
      
      return raw ? bs.raw() : null;
    } finally {
      bs.close();
    }
  }

  __json__(): any {
    return {
      signature: this.signature,
      version: this.version,
      fileSize: this.fileSize,
      formatToken: this.formatToken,
      flags1: this.flags1,
      flags2: this.flags2,
      duration: this.duration,
      fps: this.fps,
      errorMetrics: this.errorMetrics,
      tracks: this.tracks
    };
  }

  toJSON(): any {
    return this.__json__();
  }
}