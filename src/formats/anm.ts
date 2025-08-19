// ANM file format handler
import { Vector, Quaternion } from '../structs';
import { BinStream } from '../stream';
import { elf } from '../hash';
import { ANMError, UnsupportedFileVersionError, WrongSignatureFileError } from '../errors';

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
  __json__(): Record<string, any> {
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
  __json__(): Record<string, any> {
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
  poses?: Record<number, ANMPose>;

  constructor(joint_hash?: number, poses?: Record<number, ANMPose>) {
    this.joint_hash = joint_hash;
    this.poses = poses;
  }

  /**
   * Converts the track to a JSON representation - matches Python __json__
   */
  __json__(): Record<string, any> {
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
    const first = bytes[0] | (bytes[1] << 8);
    const second = bytes[2] | (bytes[3] << 8);
    const third = bytes[4] | (bytes[5] << 8);
    const bits = first | (second << 16) | (third << 32);
    const max_index = (bits >> 45) & 3;
    const one_div_sqrt2 = 0.70710678118;
    const sqrt2_div_32767 = 0.00004315969;
    const a = ((bits >> 30) & 32767) * sqrt2_div_32767 - one_div_sqrt2;
    const b = ((bits >> 15) & 32767) * sqrt2_div_32767 - one_div_sqrt2;
    const c = (bits & 32767) * sqrt2_div_32767 - one_div_sqrt2;
    const d = Math.sqrt(Math.max(0.0, 1.0 - (a * a + b * b + c * c)));
    
    if (max_index === 0) {
      return new Quaternion(d, a, b, c);
    } else if (max_index === 1) {
      return new Quaternion(a, d, b, c);
    } else if (max_index === 2) {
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
    const sqrt_2 = 1.41421356237;
    let max_index = 3;
    const abs_x = Math.abs(quat.x);
    const abs_y = Math.abs(quat.y);
    const abs_z = Math.abs(quat.z);
    const abs_w = Math.abs(quat.w);
    
    if (abs_x >= abs_w && abs_x >= abs_y && abs_x >= abs_z) {
      max_index = 0;
      if (quat.x < 0) {
        quat = quat.multiply(-1);
      }
    } else if (abs_y >= abs_w && abs_y >= abs_x && abs_y >= abs_z) {
      max_index = 1;
      if (quat.y < 0) {
        quat = quat.multiply(-1);
      }
    } else if (abs_z >= abs_w && abs_z >= abs_x && abs_z >= abs_y) {
      max_index = 2;
      if (quat.z < 0) {
        quat = quat.multiply(-1);
      }
    } else if (quat.w < 0) {
      quat = quat.multiply(-1);
    }
    
    let bits = max_index << 45;
    const quatvalues = [quat.x, quat.y, quat.z, quat.w];
    let compressed_index = 0;
    
    for (let i = 0; i < 4; i++) {
      if (i === max_index) {
        continue;
      }
      const temp = Math.round(16383.5 * (sqrt_2 * quatvalues[i] + 1.0));
      bits |= (temp & 32767) << (30 - 15 * compressed_index);
      compressed_index += 1;
    }
    
    const compressed = new Uint8Array(6);
    for (let i = 0; i < 6; i++) {
      compressed[i] = (bits >> (8 * i)) & 255;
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
    return new Vector(
      (max.x - min.x) / 65535.0 * (bytes[0] | (bytes[1] << 8)) + min.x,
      (max.y - min.y) / 65535.0 * (bytes[2] | (bytes[3] << 8)) + min.y,
      (max.z! - min.z!) / 65535.0 * (bytes[4] | (bytes[5] << 8)) + min.z!
    );
  }  /*
*
   * Evaluates all frames for compressed animations by interpolating between keyframes
   * @param anm - ANM instance to process
   */
  static evaluate_all_frames(anm: ANM): void {
    // compressed anm need this
    for (const track of anm.tracks!) {
      track.poses = Object.fromEntries(
        Object.entries(track.poses!).sort(([a], [b]) => Number(a) - Number(b))
      );
      
      for (let frame = 0; frame < anm.duration!; frame++) {
        // find left right translate, rotate, scale frames
        let left_translate: number | null = null;
        let right_translate: number | null = null;
        let left_scale: number | null = null;
        let right_scale: number | null = null;
        let left_rotate: number | null = null;
        let right_rotate: number | null = null;
        
        for (const time_str of Object.keys(track.poses!)) {
          const time = Number(time_str);
          if (time <= frame) {
            if (track.poses![time].translate != null) {
              left_translate = time;
            }
            if (track.poses![time].scale != null) {
              left_scale = time;
            }
            if (track.poses![time].rotate != null) {
              left_rotate = time;
            }
          }
          if (time >= frame) {
            if (track.poses![time].translate != null && right_translate == null) {
              right_translate = time;
            }
            if (track.poses![time].scale != null && right_scale == null) {
              right_scale = time;
            }
            if (track.poses![time].rotate != null && right_rotate == null) {
              right_rotate = time;
            }
          }
          if (left_translate != null && right_translate != null && left_scale != null && right_scale != null && left_rotate != null && right_rotate != null) {
            break;
          }
        }
        
        // create pose if empty
        if (!(frame in track.poses!)) {
          track.poses![frame] = new ANMPose();
        }
        const pose = track.poses![frame];
        
        // evaluate translate if need
        if (frame != left_translate && frame != right_translate) {
          if (left_translate == null || right_translate == null) {
            if (left_translate == null && right_translate == null) {
              throw new ANMError(`Evaluate translate: left: ${left_translate}, right: ${right_translate}.`, 'Write');
            } else if (left_translate == null) {
              pose.translate = track.poses![right_translate!].translate;
            } else if (right_translate == null) {
              pose.translate = track.poses![left_translate].translate;
            }
          } else {
            pose.translate = Vector.lerp(
              track.poses![left_translate].translate!,
              track.poses![right_translate].translate!,
              (frame - left_translate) / (right_translate - left_translate)
            );
          }
        }
        
        // evaluate scale if need
        if (frame != left_scale && frame != right_scale) {
          if (left_scale == null || right_scale == null) {
            if (left_scale == null && right_scale == null) {
              throw new ANMError(`Evaluate scale: left: ${left_scale}, right: ${right_scale}.`, 'Write');
            } else if (left_scale == null) {
              pose.scale = track.poses![right_scale!].scale;
            } else if (right_scale == null) {
              pose.scale = track.poses![left_scale].scale;
            }
          } else {
            pose.scale = Vector.lerp(
              track.poses![left_scale].scale!,
              track.poses![right_scale].scale!,
              (frame - left_scale) / (right_scale - left_scale)
            );
          }
        }
        
        // evaluate rotate if need
        if (frame != left_rotate && frame != right_rotate) {
          if (left_rotate == null || right_rotate == null) {
            if (left_rotate == null && right_rotate == null) {
              throw new ANMError(`Evaluate rotate: left: ${left_rotate}, right: ${right_rotate}.`, 'Write');
            } else if (left_rotate == null) {
              pose.rotate = track.poses![right_rotate!].rotate;
            } else if (right_rotate == null) {
              pose.rotate = track.poses![left_rotate].rotate;
            }
          } else {
            pose.rotate = Quaternion.slerp(
              track.poses![left_rotate].rotate!,
              track.poses![right_rotate].rotate!,
              (frame - left_rotate) / (right_rotate - left_rotate)
            );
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
    // build uni vecs, uni quats, frame data
    const uni_vecs: Vector[] = [];
    let uni_vec_count = 0;
    const uni_quats: Quaternion[] = [];
    let uni_quat_count = 0;
    const track_count = anm.tracks!.length;
    const frames: Array<[number, number, number]> = new Array(anm.duration! * track_count);
    const vec_tol_right = 0.05;
    const vec_tol_left = -vec_tol_right;
    const quat_tol_right = 0.005;
    const quat_tol_left = -quat_tol_right;
    
    for (let t = 0; t < anm.tracks!.length; t++) {
      const track = anm.tracks![t];
      for (let f = 0; f < anm.duration!; f++) {
        const translate = track.poses![f].translate!;
        const rotate = track.poses![f].rotate!;
        const scale = track.poses![f].scale!;
        
        // translate check
        let translate_index = -1;
        for (let vec_index = 0; vec_index < uni_vecs.length; vec_index++) {
          const vec = uni_vecs[vec_index];
          if (vec_tol_left < translate.x - vec.x && translate.x - vec.x < vec_tol_right && 
              vec_tol_left < translate.y - vec.y && translate.y - vec.y < vec_tol_right && 
              vec_tol_left < translate.z! - vec.z! && translate.z! - vec.z! < vec_tol_right) {
            translate_index = vec_index;
            break;
          }
        }
        if (translate_index === -1) {
          uni_vecs.push(translate);
          translate_index = uni_vec_count;
          uni_vec_count += 1;
        }
        
        // scale check
        let scale_index = -1;
        for (let vec_index = 0; vec_index < uni_vecs.length; vec_index++) {
          const vec = uni_vecs[vec_index];
          if (vec_tol_left < scale.x - vec.x && scale.x - vec.x < vec_tol_right && 
              vec_tol_left < scale.y - vec.y && scale.y - vec.y < vec_tol_right && 
              vec_tol_left < scale.z! - vec.z! && scale.z! - vec.z! < vec_tol_right) {
            scale_index = vec_index;
            break;
          }
        }
        if (scale_index === -1) {
          uni_vecs.push(scale);
          scale_index = uni_vec_count;
          uni_vec_count += 1;
        }
        
        // rotate check
        let rotate_index = -1;
        for (let quat_index = 0; quat_index < uni_quats.length; quat_index++) {
          const quat = uni_quats[quat_index];
          if (quat_tol_left < rotate.x - quat.x && rotate.x - quat.x < quat_tol_right && 
              quat_tol_left < rotate.y - quat.y && rotate.y - quat.y < quat_tol_right && 
              quat_tol_left < rotate.z - quat.z && rotate.z - quat.z < quat_tol_right && 
              quat_tol_left < rotate.w - quat.w && rotate.w - quat.w < quat_tol_right) {
            rotate_index = quat_index;
            break;
          }
        }
        if (rotate_index === -1) {
          uni_quats.push(rotate);
          rotate_index = uni_quat_count;
          uni_quat_count += 1;
        }
        
        // add to frame
        frames[f * track_count + t] = [translate_index, scale_index, rotate_index];
      }
    }
    
    return [uni_vecs, uni_quats, frames];
  }
}

/**
 * Represents an Animation (ANM) file from League of Legends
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
  tracks?: ANMTrack[];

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
    this.tracks = tracks;
  }

  /**
   * Converts the ANM to a JSON representation - matches Python __json__
   */
  __json__(): Record<string, any> {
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
    if (raw != null) {
      if (raw === true) {  // the bool True value
        return new BinStream(undefined, true);
      } else {
        return new BinStream(raw as ArrayBuffer);
      }
    }
    throw new Error('File I/O not supported in browser environment');
  }

  /**
   * Reads an ANM file and initializes all fields
   * @param path - File path or ArrayBuffer
   * @param raw - Raw binary data as ArrayBuffer
   */
  read(path: string | ArrayBuffer, raw?: ArrayBuffer): void {
    const bs = this.stream(typeof path === 'string' ? path : '', 'rb', raw || (path instanceof ArrayBuffer ? path : undefined));
    
    this.signature = bs.read_s(8)[0];
    this.version = bs.read_u32()[0];

    if (this.signature === 'r3d2canm') {
      // compressed
      // read header
      [this.file_size, this.format_token, this.flags1] = bs.read_u32(3);
      const [track_count, frame_count] = bs.read_u32(2);
      bs.pad(4);  // jump cache count
      const [max_time, fps_value] = bs.read_f32(2);
      this.fps = fps_value;
      this.duration = (max_time + 1) * this.fps;
      
      // read error metrics
      this.error_metrics = {
        'rotate': new ANMErrorMetric(),
        'translate': new ANMErrorMetric(),
        'scale': new ANMErrorMetric()
      };
      [this.error_metrics['rotate'].margin, this.error_metrics['rotate'].discontinuity_threshold] = bs.read_f32(2);
      [this.error_metrics['translate'].margin, this.error_metrics['translate'].discontinuity_threshold] = bs.read_f32(2);
      [this.error_metrics['scale'].margin, this.error_metrics['scale'].discontinuity_threshold] = bs.read_f32(2);
      
      const [translate_min, translate_max, scale_min, scale_max] = bs.read_vec3(4);
      
      // read offsets
      const [frames_offset, , joint_hashes_offset] = bs.read_i32(3);
      if (frames_offset <= 0) {
        throw new ANMError('File does not contain frames.', 'Read');
      }
      if (joint_hashes_offset <= 0) {
        throw new ANMError('File does not contain joint hashes.', 'Read');
      }
      
      // read joint hashes
      bs.seek(joint_hashes_offset + 12);
      const joint_hashes = bs.read_u32(track_count);
      
      // create tracks
      this.tracks = [];
      for (let i = 0; i < track_count; i++) {
        const track = new ANMTrack();
        track.joint_hash = joint_hashes[i];
        track.poses = {};
        this.tracks.push(track);
      }
      
      // read frames
      bs.seek(frames_offset + 12);
      for (let i = 0; i < frame_count; i++) {
        const [compressed_time, bits] = bs.read_u16(2);
        const compressed_transform = bs.read(6);
        
        // parse track
        const joint_hash = joint_hashes[bits & 16383];
        let match_track: ANMTrack | null = null;
        for (const track of this.tracks) {
          if (track.joint_hash === joint_hash) {
            match_track = track;
            break;
          }
        }
        if (match_track == null) {
          // this frame has wrong joint hash?
          continue;
        }
        
        // parse pose
        const time = (compressed_time / 65535.0 * max_time) * this.fps;
        let pose: ANMPose;
        if (time in match_track.poses!) {
          pose = match_track.poses![time];
        } else {
          pose = new ANMPose();
          match_track.poses![time] = pose;
        }
        
        // decompress pose data
        const transform_type = bits >> 14;
        if (transform_type === 0) {
          pose.rotate = ANMHepler.decompress_quat(new Uint8Array(compressed_transform));
        } else if (transform_type === 1) {
          pose.translate = ANMHepler.decompress_vec3(translate_min, translate_max, new Uint8Array(compressed_transform));
        } else if (transform_type === 2) {
          pose.scale = ANMHepler.decompress_vec3(scale_min, scale_max, new Uint8Array(compressed_transform));
        } else {
          throw new ANMError(`Unknown compressed transform type: ${transform_type}.`, 'Read');
        }
      }
    } else if (this.signature === 'r3d2anmd') {
      if (this.version === 5) {
        // v5
        // read headers
        [this.file_size, this.format_token, this.flags1, this.flags2] = bs.read_u32(4);
        const [track_count, frame_count] = bs.read_u32(2);
        this.fps = 1 / bs.read_f32()[0];  // frame duration
        this.duration = frame_count;
        
        // read offsets and calculate stuffs
        const [joint_hashes_offset, , , vecs_offset, quats_offset, frames_offset] = bs.read_i32(6);
        if (joint_hashes_offset <= 0) {
          throw new ANMError('File does not contain joint hashes data.', 'Read');
        }
        if (vecs_offset <= 0) {
          throw new ANMError('File does not contain unique vectors data.', 'Read');
        }
        if (quats_offset <= 0) {
          throw new ANMError('File does not contain unique quaternions data.', 'Read');
        }
        if (frames_offset <= 0) {
          throw new ANMError('File does not contain frames data.', 'Read');
        }
        
        const joint_hash_count = Math.floor((frames_offset - joint_hashes_offset) / 4);
        const vec_count = Math.floor((quats_offset - vecs_offset) / 12);
        const quat_count = Math.floor((joint_hashes_offset - quats_offset) / 6);
        
        // read joint hashes
        bs.seek(joint_hashes_offset + 12);
        const joint_hashes = bs.read_u32(joint_hash_count);
        
        // read vecs
        bs.seek(vecs_offset + 12);
        const uni_vecs = bs.read_vec3(vec_count);
        
        // read quats
        bs.seek(quats_offset + 12);
        const uni_quats: Quaternion[] = [];
        for (let i = 0; i < quat_count; i++) {
          uni_quats.push(ANMHepler.decompress_quat(new Uint8Array(bs.read(6))));
        }
        
        // prepare tracks
        this.tracks = [];
        for (let track_id = 0; track_id < track_count; track_id++) {
          const track = new ANMTrack();
          track.joint_hash = joint_hashes[track_id];
          track.poses = {};
          this.tracks.push(track);
        }
        
        // read frames
        bs.seek(frames_offset + 12);
        for (let f = 0; f < frame_count; f++) {
          for (const track of this.tracks) {
            const [translate_index, scale_index, rotate_index] = bs.read_u16(3);
            
            // parse pose
            const pose = new ANMPose();
            const translate = uni_vecs[translate_index];
            pose.translate = new Vector(translate.x, translate.y, translate.z);
            const scale = uni_vecs[scale_index];
            pose.scale = new Vector(scale.x, scale.y, scale.z);
            const rotate = uni_quats[rotate_index];
            pose.rotate = new Quaternion(rotate.x, rotate.y, rotate.z, rotate.w);
            track.poses![f] = pose;
          }
        }
      } else if (this.version === 4) {
        // v4
        // read headers
        [this.file_size, this.format_token, this.flags1, this.flags2] = bs.read_u32(4);
        const [track_count, frame_count] = bs.read_u32(2);
        this.fps = 1 / bs.read_f32()[0];  // frame duration
        this.duration = frame_count;
        
        // read offsets & calculate stuffs
        const [, , , vecs_offset, quats_offset, frames_offset] = bs.read_i32(6);
        if (vecs_offset <= 0) {
          throw new ANMError('File does not contain unique vectors data.');
        }
        if (quats_offset <= 0) {
          throw new ANMError('File does not contain unique quaternions data.');
        }
        if (frames_offset <= 0) {
          throw new ANMError('File does not contain frames data.');
        }
        
        const vec_count = Math.floor((quats_offset - vecs_offset) / 12);
        const quat_count = Math.floor((frames_offset - quats_offset) / 16);
        
        // read uni vecs
        bs.seek(vecs_offset + 12);
        const uni_vecs = bs.read_vec3(vec_count);
        
        // read uni quats
        bs.seek(quats_offset + 12);
        const uni_quats = bs.read_quat(quat_count);
        
        // prepare tracks
        this.tracks = [];
        for (let i = 0; i < track_count; i++) {
          const track = new ANMTrack();
          track.poses = {};
          this.tracks.push(track);
        }
        
        // read frames
        bs.seek(frames_offset + 12);
        for (let f = 0; f < frame_count; f++) {
          for (let t = 0; t < track_count; t++) {
            const joint_hash = bs.read_u32()[0];
            const [translate_index, scale_index, rotate_index] = bs.read_u16(3);
            bs.pad(2);
            
            let track = this.tracks[t];
            if (track.joint_hash == null) {
              // if track t is new
              track.joint_hash = joint_hash;
            } else {
              // if track t is not new
              if (track.joint_hash !== joint_hash) {
                // track t is wrong for this joint hash, find another track
                let match_track: ANMTrack | null = null;
                for (const search_track of this.tracks) {
                  if (search_track.joint_hash === joint_hash) {
                    match_track = search_track;
                    break;
                  }
                }
                if (match_track == null) {
                  // no track found???
                  continue;
                }
                track = match_track;
              }
            }
            
            // parse pose
            const pose = new ANMPose();
            const translate = uni_vecs[translate_index];
            pose.translate = new Vector(translate.x, translate.y, translate.z);
            const scale = uni_vecs[scale_index];
            pose.scale = new Vector(scale.x, scale.y, scale.z);
            const rotate = uni_quats[rotate_index];
            pose.rotate = new Quaternion(rotate.x, rotate.y, rotate.z, rotate.w);
            track.poses![Object.keys(track.poses!).length] = pose;
          }
        }
      } else if (this.version === 3) {
        // legacy
        // read headers
        bs.pad(4);  // skl id
        const [track_count, frame_count] = bs.read_u32(2);
        this.fps = bs.read_u32()[0];
        this.duration = frame_count;
        
        // prepare tracks
        this.tracks = [];
        for (let i = 0; i < track_count; i++) {
          const track = new ANMTrack();
          track.joint_hash = elf(bs.read_s_padded(32)[0]);
          bs.pad(4);  // flags
          
          // read pose
          track.poses = {};
          for (let f = 0; f < frame_count; f++) {
            const pose = new ANMPose();
            pose.rotate = bs.read_quat()[0];
            pose.translate = bs.read_vec3()[0];
            // legacy not support scaling
            pose.scale = new Vector(1.0, 1.0, 1.0);
            track.poses[f] = pose;
          }
          this.tracks.push(track);
        }
      } else {
        throw new UnsupportedFileVersionError('ANM', 'buffer', this.version);
      }
    } else {
      throw new WrongSignatureFileError('ANM', 'buffer', this.signature);
    }
  }

  /**
   * Writes the ANM data to binary format
   * @param path - File path (used for error messages)
   * @param raw - If true, returns ArrayBuffer; if false, returns void
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, raw?: ArrayBuffer): ArrayBuffer | void {
    const bs = this.stream(path, 'wb', raw);
    
    this.duration = Math.floor(this.duration!);
    ANMHepler.evaluate_all_frames(this);
    const [uni_vecs, uni_quats, frames] = ANMHepler.build_uni_vecs_quats_frames(this);
    
    // start write anm
    bs.write_s('r3d2anmd'); // signature
    bs.write_u32(
      5, // version
      0, // file_size
      0, // format token
      0, // flags1
      0  // flags2
    );
    bs.write_u32(
      this.tracks!.length, // track_count
      this.duration        // frame_count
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
    
    // write data 
    // must in order: vecs -> quats -> joint_hashses -> frames
    // vec
    const vecs_offset = bs.tell();
    bs.write_vec3(...uni_vecs);
    
    // quat
    const quat_offsets = bs.tell();
    for (const quat of uni_quats) {
      const compressed = ANMHepler.compress_quat(quat);
      bs.write(compressed);
    }
    
    // joint_hash
    const joint_hashes_offset = bs.tell();
    bs.write_u32(...this.tracks!.map(track => track.joint_hash!));
    
    // frame
    const frames_offset = bs.tell();
    for (const [translate_index, scale_index, rotate_index] of frames) {
      bs.write_u16(translate_index, scale_index, rotate_index);
    }
    
    // write offsets
    bs.seek(12);
    bs.write_u32(bs.end()); // file_size
    bs.seek(40);
    bs.write_u32(joint_hashes_offset - 12);
    bs.seek(52);
    bs.write_u32(vecs_offset - 12, quat_offsets - 12, frames_offset - 12);
    
    return raw ? bs.raw() : undefined;
  }
}