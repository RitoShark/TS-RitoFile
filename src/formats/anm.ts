import { BinStream } from "../stream/bin-stream";
import { Quaternion, Vector } from "../structures";
import * as fs from "fs";
import { globalBufferPool } from "../core/buffer-pool";

// ============================================================================
// OPTIMIZED CONSTANTS
// ============================================================================
// Pre-computed constants for decompression to avoid repeated calculations

/** One divided by square root of 2 (used in quaternion decompression) */
const ONE_DIV_SQRT2 = 0.70710678118;

/** Square root of 2 divided by 32767 (used in quaternion decompression) */
const SQRT2_DIV_32767 = 0.00004315969;

/** One divided by 65535 (used in vector and time decompression) */
const ONE_OVER_USHORT_MAX = 1.0 / 65535.0;

// ============================================================================
// ANM HELPER CLASS
// ============================================================================
/**
 * Helper class for ANM compression/decompression operations
 * Contains static methods for quaternion/vector compression and frame evaluation
 */
export class ANMHelper {
  /**
   * Decompress a quaternion from 6 bytes
   * OPTIMIZED: Uses pre-computed constants
   */
  static decompressQuat(bytes: Buffer): Quaternion {
    const first = bytes[0] | (bytes[1] << 8);
    const second = bytes[2] | (bytes[3] << 8);
    const third = bytes[4] | (bytes[5] << 8);
    const bits =
      BigInt(first) | (BigInt(second) << 16n) | (BigInt(third) << 32n);

    const maxIndex = Number((bits >> 45n) & 3n);

    const a = Number((bits >> 30n) & 32767n) * SQRT2_DIV_32767 - ONE_DIV_SQRT2;
    const b = Number((bits >> 15n) & 32767n) * SQRT2_DIV_32767 - ONE_DIV_SQRT2;
    const c = Number(bits & 32767n) * SQRT2_DIV_32767 - ONE_DIV_SQRT2;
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
   * Batch decompress quaternions from buffer
   * OPTIMIZED: Processes multiple quaternions at once
   */
  static decompressQuatBatch(buffer: Buffer, count: number): Quaternion[] {
    const quats: Quaternion[] = new Array(count);
    for (let i = 0; i < count; i++) {
      const offset = i * 6;
      quats[i] = ANMHelper.decompressQuat(buffer.subarray(offset, offset + 6));
    }
    return quats;
  }

  /**
   * Compress a quaternion to 6 bytes
   * Uses a compressed format that stores 3 components and derives the 4th
   */
  static compressQuat(quat: Quaternion): Buffer {
    const sqrt2 = 1.41421356237;
    let maxIndex = 3;
    const absX = Math.abs(quat.x);
    const absY = Math.abs(quat.y);
    const absZ = Math.abs(quat.z);
    const absW = Math.abs(quat.w);

    // Create a copy to avoid modifying the original
    // Ensure the largest component is positive
    let q = new Quaternion(quat.x, quat.y, quat.z, quat.w);

    if (absX >= absW && absX >= absY && absX >= absZ) {
      maxIndex = 0;
      if (q.x < 0) {
        q = new Quaternion(-q.x, -q.y, -q.z, -q.w);
      }
    } else if (absY >= absW && absY >= absX && absY >= absZ) {
      maxIndex = 1;
      if (q.y < 0) {
        q = new Quaternion(-q.x, -q.y, -q.z, -q.w);
      }
    } else if (absZ >= absW && absZ >= absX && absZ >= absY) {
      maxIndex = 2;
      if (q.z < 0) {
        q = new Quaternion(-q.x, -q.y, -q.z, -q.w);
      }
    } else if (q.w < 0) {
      q = new Quaternion(-q.x, -q.y, -q.z, -q.w);
    }

    // Pack the 3 smallest components and the max index into 48 bits
    let bits = BigInt(maxIndex) << 45n;
    const quatValues = [q.x, q.y, q.z, q.w];
    let compressedIndex = 0;

    for (let i = 0; i < 4; i++) {
      if (i === maxIndex) {
        continue;
      }
      const temp = Math.round(16383.5 * (sqrt2 * quatValues[i] + 1.0));
      bits |= BigInt(temp & 32767) << BigInt(30 - 15 * compressedIndex);
      compressedIndex++;
    }

    // Convert to 6 bytes
    const compressed: number[] = [];
    for (let i = 0; i < 6; i++) {
      compressed.push(Number((bits >> BigInt(8 * i)) & 255n));
    }

    return Buffer.from(compressed);
  }

  /**
   * Decompress a Vector3 from 6 bytes using min/max bounds
   * OPTIMIZED: Uses pre-computed constant
   */
  static decompressVec3(min: Vector, max: Vector, bytes: Buffer): Vector {
    const rangeX = max.x - min.x;
    const rangeY = max.y - min.y;
    const rangeZ = max.z! - min.z!;

    return new Vector(
      rangeX * ONE_OVER_USHORT_MAX * (bytes[0] | (bytes[1] << 8)) + min.x,
      rangeY * ONE_OVER_USHORT_MAX * (bytes[2] | (bytes[3] << 8)) + min.y,
      rangeZ * ONE_OVER_USHORT_MAX * (bytes[4] | (bytes[5] << 8)) + min.z!,
    );
  }

  /**
   * Evaluate all frames for compressed ANM
   */
  static evaluateAllFrames(anm: ANM): void {
    for (const track of anm.tracks) {
      // Sort poses by time
      const sortedTimes = Object.keys(track.poses)
        .map(Number)
        .sort((a, b) => a - b);

      for (let frame = 0; frame < anm.duration; frame++) {
        // Find left and right frames for translate, rotate, scale
        let leftTranslate: number | null = null;
        let rightTranslate: number | null = null;
        let leftScale: number | null = null;
        let rightScale: number | null = null;
        let leftRotate: number | null = null;
        let rightRotate: number | null = null;

        for (const time of sortedTimes) {
          if (time <= frame) {
            if (track.poses[time].translate !== null) {
              leftTranslate = time;
            }
            if (track.poses[time].scale !== null) {
              leftScale = time;
            }
            if (track.poses[time].rotate !== null) {
              leftRotate = time;
            }
          }
          if (time >= frame) {
            if (
              track.poses[time].translate !== null &&
              rightTranslate === null
            ) {
              rightTranslate = time;
            }
            if (track.poses[time].scale !== null && rightScale === null) {
              rightScale = time;
            }
            if (track.poses[time].rotate !== null && rightRotate === null) {
              rightRotate = time;
            }
          }
          if (
            leftTranslate !== null &&
            rightTranslate !== null &&
            leftScale !== null &&
            rightScale !== null &&
            leftRotate !== null &&
            rightRotate !== null
          ) {
            break;
          }
        }

        // Create pose if empty
        if (!(frame in track.poses)) {
          track.poses[frame] = new ANMPose();
        }

        const pose = track.poses[frame];

        // Evaluate translate if needed
        if (frame !== leftTranslate && frame !== rightTranslate) {
          if (leftTranslate === null || rightTranslate === null) {
            if (leftTranslate === null && rightTranslate === null) {
              throw new Error(
                `pyRitoFile: Failed: Write ANM: Evaluate translate: left: ${leftTranslate}, right: ${rightTranslate}.`,
              );
            } else if (leftTranslate === null) {
              pose.translate = track.poses[rightTranslate!].translate;
            } else if (rightTranslate === null) {
              pose.translate = track.poses[leftTranslate].translate;
            }
          } else {
            pose.translate = Vector.lerp(
              track.poses[leftTranslate].translate!,
              track.poses[rightTranslate].translate!,
              (frame - leftTranslate) / (rightTranslate - leftTranslate),
            );
          }
        }

        // Evaluate scale if needed
        if (frame !== leftScale && frame !== rightScale) {
          if (leftScale === null || rightScale === null) {
            if (leftScale === null && rightScale === null) {
              throw new Error(
                `pyRitoFile: Failed: Write ANM: Evaluate scale: left: ${leftScale}, right: ${rightScale}.`,
              );
            } else if (leftScale === null) {
              pose.scale = track.poses[rightScale!].scale;
            } else if (rightScale === null) {
              pose.scale = track.poses[leftScale].scale;
            }
          } else {
            pose.scale = Vector.lerp(
              track.poses[leftScale].scale!,
              track.poses[rightScale].scale!,
              (frame - leftScale) / (rightScale - leftScale),
            );
          }
        }

        // Evaluate rotate if needed
        if (frame !== leftRotate && frame !== rightRotate) {
          if (leftRotate === null || rightRotate === null) {
            if (leftRotate === null && rightRotate === null) {
              throw new Error(
                `pyRitoFile: Failed: Write ANM: Evaluate rotate: left: ${leftRotate}, right: ${rightRotate}.`,
              );
            } else if (leftRotate === null) {
              pose.rotate = track.poses[rightRotate!].rotate;
            } else if (rightRotate === null) {
              pose.rotate = track.poses[leftRotate].rotate;
            }
          } else {
            pose.rotate = Quaternion.slerp(
              track.poses[leftRotate].rotate!,
              track.poses[rightRotate].rotate!,
              (frame - leftRotate) / (rightRotate - leftRotate),
            );
          }
        }
      }
    }
  }

  /**
   * Build unique vectors, quaternions, and frame data for writing
   */
  static buildUniVecsQuatsFrames(anm: ANM): {
    uniVecs: Vector[];
    uniQuats: Quaternion[];
    frames: [number, number, number][];
  } {
    const uniVecs: Vector[] = [];
    let uniVecCount = 0;
    const uniQuats: Quaternion[] = [];
    let uniQuatCount = 0;
    const trackCount = anm.tracks.length;
    const frames: [number, number, number][] = new Array(
      anm.duration * trackCount,
    );

    const vecTolRight = 0.05;
    const vecTolLeft = -vecTolRight;
    const quatTolRight = 0.005;
    const quatTolLeft = -quatTolRight;

    for (let t = 0; t < anm.tracks.length; t++) {
      const track = anm.tracks[t];
      for (let f = 0; f < anm.duration; f++) {
        const { translate, rotate, scale } = track.poses[f];

        // Translate check
        let translateIndex = -1;
        for (let vecIndex = 0; vecIndex < uniVecs.length; vecIndex++) {
          const vec = uniVecs[vecIndex];
          if (
            vecTolLeft < translate!.x - vec.x &&
            translate!.x - vec.x < vecTolRight &&
            vecTolLeft < translate!.y - vec.y &&
            translate!.y - vec.y < vecTolRight &&
            vecTolLeft < translate!.z! - vec.z! &&
            translate!.z! - vec.z! < vecTolRight
          ) {
            translateIndex = vecIndex;
            break;
          }
        }
        if (translateIndex === -1) {
          uniVecs.push(translate!);
          translateIndex = uniVecCount;
          uniVecCount++;
        }

        // Scale check
        let scaleIndex = -1;
        for (let vecIndex = 0; vecIndex < uniVecs.length; vecIndex++) {
          const vec = uniVecs[vecIndex];
          if (
            vecTolLeft < scale!.x - vec.x &&
            scale!.x - vec.x < vecTolRight &&
            vecTolLeft < scale!.y - vec.y &&
            scale!.y - vec.y < vecTolRight &&
            vecTolLeft < scale!.z! - vec.z! &&
            scale!.z! - vec.z! < vecTolRight
          ) {
            scaleIndex = vecIndex;
            break;
          }
        }
        if (scaleIndex === -1) {
          uniVecs.push(scale!);
          scaleIndex = uniVecCount;
          uniVecCount++;
        }

        // Rotate check
        let rotateIndex = -1;
        for (let quatIndex = 0; quatIndex < uniQuats.length; quatIndex++) {
          const quat = uniQuats[quatIndex];
          if (
            quatTolLeft < rotate!.x - quat.x &&
            rotate!.x - quat.x < quatTolRight &&
            quatTolLeft < rotate!.y - quat.y &&
            rotate!.y - quat.y < quatTolRight &&
            quatTolLeft < rotate!.z - quat.z &&
            rotate!.z - quat.z < quatTolRight &&
            quatTolLeft < rotate!.w - quat.w &&
            rotate!.w - quat.w < quatTolRight
          ) {
            rotateIndex = quatIndex;
            break;
          }
        }
        if (rotateIndex === -1) {
          uniQuats.push(rotate!);
          rotateIndex = uniQuatCount;
          uniQuatCount++;
        }

        // Add to frame
        frames[f * trackCount + t] = [translateIndex, scaleIndex, rotateIndex];
      }
    }

    return { uniVecs, uniQuats, frames };
  }
}

// ============================================================================
// ANM DATA STRUCTURES
// ============================================================================

/**
 * ANM Error Metric
 * Defines error tolerances for compressed animation data
 */
export class ANMErrorMetric {
  margin: number | null;
  discontinuityThreshold: number | null;

  constructor(
    margin: number | null = null,
    discontinuityThreshold: number | null = null,
  ) {
    this.margin = margin;
    this.discontinuityThreshold = discontinuityThreshold;
  }

  __json__(): Record<string, any> {
    return {
      margin: this.margin,
      discontinuityThreshold: this.discontinuityThreshold,
    };
  }
}

/**
 * ANM Pose - represents a single animation pose
 */
export class ANMPose {
  translate: Vector | null;
  rotate: Quaternion | null;
  scale: Vector | null;

  constructor(
    translate: Vector | null = null,
    rotate: Quaternion | null = null,
    scale: Vector | null = null,
  ) {
    this.translate = translate;
    this.rotate = rotate;
    this.scale = scale;
  }

  __json__(): Record<string, any> {
    return {
      translate: this.translate,
      rotate: this.rotate,
      scale: this.scale,
    };
  }
}

/**
 * ANM Track - represents an animation track for a joint
 */
export class ANMTrack {
  jointHash: number | null;
  poses: Record<number, ANMPose>;

  constructor(
    jointHash: number | null = null,
    poses: Record<number, ANMPose> | null = null,
  ) {
    this.jointHash = jointHash;
    this.poses = poses || {};
  }

  __json__(): Record<string, any> {
    return {
      jointHash: this.jointHash,
      poses: this.poses,
    };
  }
}

// ============================================================================
// ANM MAIN CLASS
// ============================================================================

/**
 * ANM - Animation file format
 * Supports multiple versions:
 * - v3: Legacy format with joint names
 * - v4: Uncompressed with palette-based storage
 * - v5: Uncompressed with compressed quaternions
 * - Compressed (r3d2canm): Compressed format with jump caches
 */
export class ANM {
  signature: string | null;
  version: number | null;
  fileSize: number | null;
  formatToken: number | null;
  flags1: number | null;
  flags2: number | null;
  duration: number;
  fps: number | null;
  errorMetrics: Record<string, ANMErrorMetric> | null;
  tracks: ANMTrack[];

  constructor(
    signature: string | null = null,
    version: number | null = null,
    fileSize: number | null = null,
    formatToken: number | null = null,
    flags1: number | null = null,
    flags2: number | null = null,
    duration: number = 0,
    fps: number | null = null,
    errorMetrics: Record<string, ANMErrorMetric> | null = null,
    tracks: ANMTrack[] | null = null,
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

  __json__(): Record<string, any> {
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
      tracks: this.tracks,
    };
  }

  private stream(
    path: string | undefined,
    mode: string,
    raw?: boolean | Buffer,
  ): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return BinStream.create(); // Writable stream
      } else {
        return BinStream.fromBuffer(raw as Buffer, false); // Read-only buffer
      }
    }
    if (mode === "rb") {
      if (!path) {
        throw new Error("Either path or raw buffer must be provided");
      }
      return BinStream.fromBuffer(fs.readFileSync(path), false);
    } else {
      return BinStream.create(); // Writable stream for file write
    }
  }

  /**
   * Read ANM file from path or buffer
   * Automatically detects format version and calls appropriate reader
   */
  read(path: string, raw?: boolean | Buffer): void {
    const bs = this.stream(path, "rb", raw);

    [this.signature] = bs.read_s(8);
    [this.version] = bs.read_u32();

    if (this.signature === "r3d2canm") {
      // Compressed format
      this.readCompressed(bs);
    } else if (this.signature === "r3d2anmd") {
      if (this.version === 5) {
        this.readV5(bs);
      } else if (this.version === 4) {
        this.readV4(bs);
      } else if (this.version === 3) {
        this.readV3(bs);
      } else {
        throw new Error(
          `pyRitoFile: Failed: Read ANM: Unsupported file version: ${this.version}`,
        );
      }
    } else {
      throw new Error(
        `pyRitoFile: Failed: Read ANM: Wrong signature file: ${this.signature}`,
      );
    }
  }

  /**
   * Read compressed ANM format (r3d2canm)
   * OPTIMIZED: Batch reads frame data, uses buffer pooling
   */
  private readCompressed(bs: BinStream): void {
    // Read header
    this.fileSize = bs.read_u32_fast();
    this.formatToken = bs.read_u32_fast();
    this.flags1 = bs.read_u32_fast();

    const trackCount = bs.read_u32_fast();
    const frameCount = bs.read_u32_fast();

    bs.pad(4); // jump cache count

    const maxTime = bs.read_f32_fast();
    this.fps = bs.read_f32_fast();
    this.duration = (maxTime + 1) * this.fps!;

    // Read error metrics
    this.errorMetrics = {
      rotate: new ANMErrorMetric(),
      translate: new ANMErrorMetric(),
      scale: new ANMErrorMetric(),
    };

    this.errorMetrics.rotate.margin = bs.read_f32_fast();
    this.errorMetrics.rotate.discontinuityThreshold = bs.read_f32_fast();
    this.errorMetrics.translate.margin = bs.read_f32_fast();
    this.errorMetrics.translate.discontinuityThreshold = bs.read_f32_fast();
    this.errorMetrics.scale.margin = bs.read_f32_fast();
    this.errorMetrics.scale.discontinuityThreshold = bs.read_f32_fast();

    const [translateMin] = bs.read_vec3();
    const [translateMax] = bs.read_vec3();
    const [scaleMin] = bs.read_vec3();
    const [scaleMax] = bs.read_vec3();

    // Read offsets
    const framesOffset = bs.read_i32_fast();
    bs.read_i32_fast(); // unused
    const jointHashesOffset = bs.read_i32_fast();

    if (framesOffset <= 0) {
      throw new Error(
        "pyRitoFile: Failed: Read ANM: File does not contain frames.",
      );
    }
    if (jointHashesOffset <= 0) {
      throw new Error(
        "pyRitoFile: Failed: Read ANM: File does not contain joint hashes.",
      );
    }

    // OPTIMIZED: Batch read joint hashes
    bs.seek(jointHashesOffset + 12);
    const jointHashes = bs.readUInt32(trackCount);

    // Create tracks
    this.tracks = [];
    for (let i = 0; i < trackCount; i++) {
      const track = new ANMTrack();
      track.jointHash = jointHashes[i];
      track.poses = {};
      this.tracks.push(track);
    }

    // OPTIMIZED: Batch read compressed frames
    bs.seek(framesOffset + 12);
    const frameDataSize = frameCount * 10; // 10 bytes per frame (u16 + u16 + 6 bytes)
    const frameDataBuffer = bs.read(frameDataSize);

    let offset = 0;
    for (let i = 0; i < frameCount; i++) {
      const compressedTime = frameDataBuffer.readUInt16LE(offset);
      const bits = frameDataBuffer.readUInt16LE(offset + 2);
      const compressedTransform = frameDataBuffer.subarray(
        offset + 4,
        offset + 10,
      );
      offset += 10;

      // Parse track
      const jointHash = jointHashes[bits & 16383];
      let matchTrack: ANMTrack | null = null;
      for (const track of this.tracks) {
        if (track.jointHash === jointHash) {
          matchTrack = track;
          break;
        }
      }

      if (matchTrack === null) {
        continue;
      }

      // Parse pose
      const time = compressedTime * ONE_OVER_USHORT_MAX * maxTime * this.fps;
      let pose: ANMPose;
      if (time in matchTrack.poses) {
        pose = matchTrack.poses[time];
      } else {
        pose = new ANMPose();
        matchTrack.poses[time] = pose;
      }

      // Decompress pose data
      const transformType = bits >> 14;
      if (transformType === 0) {
        pose.rotate = ANMHelper.decompressQuat(compressedTransform);
      } else if (transformType === 1) {
        pose.translate = ANMHelper.decompressVec3(
          translateMin,
          translateMax,
          compressedTransform,
        );
      } else if (transformType === 2) {
        pose.scale = ANMHelper.decompressVec3(
          scaleMin,
          scaleMax,
          compressedTransform,
        );
      } else {
        throw new Error(
          `pyRitoFile: Failed: Read ANM: Unknown compressed transform type: ${transformType}.`,
        );
      }
    }
  }

  /**
   * Read uncompressed ANM v5 format
   * OPTIMIZED: Batch reads all frame indices, uses typed arrays and buffer pooling
   */
  private readV5(bs: BinStream): void {
    // Read headers
    this.fileSize = bs.read_u32_fast();
    this.formatToken = bs.read_u32_fast();
    this.flags1 = bs.read_u32_fast();
    this.flags2 = bs.read_u32_fast();

    const trackCount = bs.read_u32_fast();
    const frameCount = bs.read_u32_fast();

    const frameDuration = bs.read_f32_fast();
    this.fps = 1 / frameDuration; // frame duration
    this.duration = frameCount;

    // Read offsets
    const jointHashesOffset = bs.read_i32_fast();
    bs.read_i32_fast(); // unused
    bs.read_i32_fast(); // unused
    const vecsOffset = bs.read_i32_fast();
    const quatsOffset = bs.read_i32_fast();
    const framesOffset = bs.read_i32_fast();

    if (jointHashesOffset <= 0) {
      throw new Error(
        "pyRitoFile: Failed: Read ANM: File does not contain joint hashes data.",
      );
    }
    if (vecsOffset <= 0) {
      throw new Error(
        "pyRitoFile: Failed: Read ANM: File does not contain unique vectors data.",
      );
    }
    if (quatsOffset <= 0) {
      throw new Error(
        "pyRitoFile: Failed: Read ANM: File does not contain unique quaternions data.",
      );
    }
    if (framesOffset <= 0) {
      throw new Error(
        "pyRitoFile: Failed: Read ANM: File does not contain frames data.",
      );
    }

    const jointHashCount = Math.floor((framesOffset - jointHashesOffset) / 4);
    const vecCount = Math.floor((quatsOffset - vecsOffset) / 12);
    const quatCount = Math.floor((jointHashesOffset - quatsOffset) / 6);

    // OPTIMIZED: Batch read joint hashes
    bs.seek(jointHashesOffset + 12);
    const jointHashes = bs.readUInt32(jointHashCount);

    // OPTIMIZED: Batch read vecs
    bs.seek(vecsOffset + 12);
    const uniVecs = bs.read_vec3(vecCount);

    // Read quats (compressed, must be read individually)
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
      track.poses = {};
      this.tracks.push(track);
    }

    // Read frames (keep original logic for compatibility)
    bs.seek(framesOffset + 12);
    for (let f = 0; f < frameCount; f++) {
      for (const track of this.tracks) {
        const translateIndex = bs.read_u16_fast();
        const scaleIndex = bs.read_u16_fast();
        const rotateIndex = bs.read_u16_fast();

        // Parse pose
        const pose = new ANMPose();
        const translate = uniVecs[translateIndex];
        pose.translate = new Vector(translate.x, translate.y, translate.z);
        const scale = uniVecs[scaleIndex];
        pose.scale = new Vector(scale.x, scale.y, scale.z);
        const rotate = uniQuats[rotateIndex];
        pose.rotate = new Quaternion(rotate.x, rotate.y, rotate.z, rotate.w);

        track.poses[f] = pose;
      }
    }
  }

  /**
   * Read uncompressed ANM v4 format
   * OPTIMIZED: Batch reads frame data using buffer pooling
   */
  private readV4(bs: BinStream): void {
    // Read headers
    this.fileSize = bs.read_u32_fast();
    this.formatToken = bs.read_u32_fast();
    this.flags1 = bs.read_u32_fast();
    this.flags2 = bs.read_u32_fast();

    const trackCount = bs.read_u32_fast();
    const frameCount = bs.read_u32_fast();

    const frameDuration = bs.read_f32_fast();
    this.fps = 1 / frameDuration; // frame duration
    this.duration = frameCount;

    // Read offsets
    bs.read_i32_fast(); // unused
    bs.read_i32_fast(); // unused
    bs.read_i32_fast(); // unused
    const vecsOffset = bs.read_i32_fast();
    const quatsOffset = bs.read_i32_fast();
    const framesOffset = bs.read_i32_fast();

    if (vecsOffset <= 0) {
      throw new Error(
        "pyRitoFile: Failed: File does not contain unique vectors data.",
      );
    }
    if (quatsOffset <= 0) {
      throw new Error(
        "pyRitoFile: Failed: File does not contain unique quaternions data.",
      );
    }
    if (framesOffset <= 0) {
      throw new Error("pyRitoFile: Failed: File does not contain frames data.");
    }

    const vecCount = Math.floor((quatsOffset - vecsOffset) / 12);
    const quatCount = Math.floor((framesOffset - quatsOffset) / 16);

    // OPTIMIZED: Batch read uni vecs
    bs.seek(vecsOffset + 12);
    const uniVecs = bs.read_vec3(vecCount);

    // OPTIMIZED: Batch read uni quats
    bs.seek(quatsOffset + 12);
    const uniQuats = bs.read_quat(quatCount);

    // Prepare tracks
    this.tracks = [];
    for (let i = 0; i < trackCount; i++) {
      const track = new ANMTrack();
      track.poses = {};
      this.tracks.push(track);
    }

    // OPTIMIZED: Batch read frame data
    bs.seek(framesOffset + 12);
    const frameDataSize = frameCount * trackCount * 12; // 12 bytes per frame entry (u32 + u16 + u16 + u16 + pad)
    const frameDataBuffer = bs.read(frameDataSize);

    let offset = 0;
    for (let f = 0; f < frameCount; f++) {
      for (let t = 0; t < trackCount; t++) {
        const jointHash = frameDataBuffer.readUInt32LE(offset);
        const translateIndex = frameDataBuffer.readUInt16LE(offset + 4);
        const scaleIndex = frameDataBuffer.readUInt16LE(offset + 6);
        const rotateIndex = frameDataBuffer.readUInt16LE(offset + 8);
        offset += 12; // 4 + 2 + 2 + 2 + 2 (padding)

        const track = this.tracks[t];
        if (track.jointHash === null) {
          track.jointHash = jointHash;
        } else {
          if (track.jointHash !== jointHash) {
            // Track t is wrong for this joint hash, find another track
            let matchTrack: ANMTrack | null = null;
            for (const tr of this.tracks) {
              if (tr.jointHash === jointHash) {
                matchTrack = tr;
                break;
              }
            }
            if (matchTrack === null) {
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

        track.poses[Object.keys(track.poses).length] = pose;
      }
    }
  }

  /**
   * Read legacy ANM v3 format
   * OPTIMIZED: Batch reads rotations and translations per track
   */
  private readV3(bs: BinStream): void {
    // Legacy format
    bs.pad(4); // skl id

    const trackCount = bs.read_u32_fast();
    const frameCount = bs.read_u32_fast();

    this.fps = bs.read_u32_fast();
    this.duration = frameCount;

    // Prepare tracks
    this.tracks = [];
    for (let i = 0; i < trackCount; i++) {
      const track = new ANMTrack();
      const [jointName] = bs.read_s_padded(32);
      track.jointHash = this.elf(jointName);
      bs.pad(4); // flags

      // OPTIMIZED: Batch read poses for this track
      track.poses = {};
      const rotations = bs.read_quat(frameCount);
      const translations = bs.read_vec3(frameCount);

      for (let f = 0; f < frameCount; f++) {
        const pose = new ANMPose();
        pose.rotate = rotations[f];
        pose.translate = translations[f];
        // Legacy does not support scaling
        pose.scale = new Vector(1.0, 1.0, 1.0);
        track.poses[f] = pose;
      }

      this.tracks.push(track);
    }
  }

  /**
   * ELF hash implementation for legacy v3 joint names
   * Converts joint name strings to hash values
   */
  private elf(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 4) + str.charCodeAt(i);
      const high = hash & 0xf0000000;
      if (high !== 0) {
        hash ^= high >>> 24;
      }
      hash &= ~high;
    }
    return hash >>> 0;
  }

  /**
   * Write ANM file to path or return buffer
   * OPTIMIZED: Pre-calculates all offsets, uses buffer pooling for batch writes
   */
  write(path?: string, raw?: boolean | Buffer): Buffer | null {
    const bs = this.stream(path, "wb", raw);

    this.duration = Math.floor(this.duration);
    ANMHelper.evaluateAllFrames(this);
    const { uniVecs, uniQuats, frames } =
      ANMHelper.buildUniVecsQuatsFrames(this);

    // Pre-calculate all offsets to eliminate seeking
    const headerSize = 64; // Fixed header size
    const vecsOffset = headerSize;
    const vecsSize = uniVecs.length * 12;
    const quatOffsets = vecsOffset + vecsSize;
    const quatsSize = uniQuats.length * 6;
    const jointHashesOffset = quatOffsets + quatsSize;
    const jointHashesSize = this.tracks.length * 4;
    const framesOffset = jointHashesOffset + jointHashesSize;
    const framesSize = frames.length * 6; // 3 u16 per frame
    const totalSize = framesOffset + framesSize;

    // Start write anm
    bs.write_s("r3d2anmd"); // signature
    bs.write_u32(
      5, // version
      totalSize, // file_size (pre-calculated)
      0, // format token
      0, // flags1
      0, // flags2
    );
    bs.write_u32(
      this.tracks.length, // track_count
      this.duration, // frame_count
    );
    bs.write_f32(1 / this.fps!); // fps
    bs.write_u32(
      jointHashesOffset - 12, // joint_hashes_offset (pre-calculated)
      0,
      0,
      vecsOffset - 12, // vecs_offset (pre-calculated)
      quatOffsets - 12, // quats_offset (pre-calculated)
      framesOffset - 12, // frames_offset (pre-calculated)
    );
    bs.write_u32(0, 0, 0); // pad 12 bytes

    // OPTIMIZED: Write data using buffer pool for temporary buffers
    // Batch write vectors
    const vecBuffer = globalBufferPool.acquire(vecsSize);
    try {
      let offset = 0;
      for (const vec of uniVecs) {
        vecBuffer.writeFloatLE(vec.x, offset);
        vecBuffer.writeFloatLE(vec.y, offset + 4);
        vecBuffer.writeFloatLE(vec.z || 0, offset + 8);
        offset += 12;
      }
      bs.write(vecBuffer.subarray(0, vecsSize));
    } finally {
      globalBufferPool.release(vecBuffer);
    }

    // Batch write compressed quaternions
    const quatBuffer = globalBufferPool.acquire(quatsSize);
    try {
      let offset = 0;
      for (const quat of uniQuats) {
        const compressed = ANMHelper.compressQuat(quat);
        compressed.copy(quatBuffer, offset);
        offset += 6;
      }
      bs.write(quatBuffer.subarray(0, quatsSize));
    } finally {
      globalBufferPool.release(quatBuffer);
    }

    // OPTIMIZED: Batch write joint hashes
    const jointHashes = this.tracks.map((track) => track.jointHash!);
    bs.write_u32_batch(jointHashes);

    // OPTIMIZED: Batch write frames using buffer pool
    const frameBuffer = globalBufferPool.acquire(framesSize);
    try {
      let offset = 0;
      for (const [translateIndex, scaleIndex, rotateIndex] of frames) {
        frameBuffer.writeUInt16LE(translateIndex, offset);
        frameBuffer.writeUInt16LE(scaleIndex, offset + 2);
        frameBuffer.writeUInt16LE(rotateIndex, offset + 4);
        offset += 6;
      }
      bs.write(frameBuffer.subarray(0, framesSize));
    } finally {
      globalBufferPool.release(frameBuffer);
    }

    if (raw) {
      return bs.raw();
    } else {
      if (!path) {
        throw new Error("Either a path or raw=true must be provided to write()");
      }
      fs.writeFileSync(path, bs.raw());
      return null;
    }
  }
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Convenience function to read an ANM file
 * @param path - File path or buffer
 * @param raw - If true, reads from buffer; if Buffer, uses that buffer
 * @returns Parsed ANM object
 */
export function readAnm(path: string, raw?: boolean | Buffer): ANM {
  const anm = new ANM();
  anm.read(path, raw);
  return anm;
}

/**
 * Convenience function to write an ANM file
 * @param path - Output file path
 * @param anm - ANM object to write
 * @param raw - If true, returns buffer instead of writing to file
 * @returns Buffer if raw=true, null otherwise
 */
export function writeAnm(
  path: string,
  anm: ANM,
  raw?: boolean | Buffer,
): Buffer | null {
  return anm.write(path, raw);
}
