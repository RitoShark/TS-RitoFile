import { Quaternion } from "./quaternion";

/**
 * A quaternion compressed into 48 bits (6 bytes) using the "smallest three"
 * scheme that League of Legends uses for compressed animation rotations.
 *
 * Layout of the 48-bit little-endian value:
 *
 *   bits 45-46  maxIndex   (2 bits) — which component was dropped (the largest)
 *   bits 30-44  a          (15 bits) — first remaining component, quantized
 *   bits 15-29  b          (15 bits) — second remaining component, quantized
 *   bits  0-14  c          (15 bits) — third remaining component, quantized
 *
 * Each stored component is mapped from the range [-1/sqrt(2), 1/sqrt(2)] into a
 * 15-bit integer. The dropped (largest) component is reconstructed from the unit
 * constraint |q| = 1, with a positive sign (the encoder negates the whole
 * quaternion so the largest component is non-negative — q and -q are the same
 * rotation).
 *
 * This mirrors `ANMHelper.decompressQuat`/`compressQuat` in `formats/anm.ts`,
 * which is the implementation used by the ANM reader/writer; this class exposes
 * the same algorithm as a reusable structure.
 *
 * NOTE: a previous version of this class stored three full 16-bit components and
 * reconstructed w — that is a different, incorrect scheme and produced garbage
 * for real animation data. It has been replaced.
 */
export class QuantizedQuaternion {
  private static readonly ONE_DIV_SQRT2 = 0.70710678118;
  private static readonly SQRT2_DIV_32767 = 0.00004315969;
  private static readonly SQRT2 = 1.41421356237;
  private static readonly QUANT_SCALE = 16383.5;

  /** Reconstructed (already de-quantized) quaternion components. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;

  /**
   * Construct from explicit quaternion components. The components are stored
   * as-is; use {@link fromQuaternion} to normalize first, or {@link unpack} to
   * decode a packed value.
   */
  constructor(x: number, y: number, z: number, w: number) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }

  /**
   * Decode a 6-byte buffer (little-endian 48-bit value) into a quaternion.
   */
  static fromBytes(bytes: Uint8Array | Buffer): QuantizedQuaternion {
    const first = bytes[0] | (bytes[1] << 8);
    const second = bytes[2] | (bytes[3] << 8);
    const third = bytes[4] | (bytes[5] << 8);
    const bits =
      BigInt(first) | (BigInt(second) << 16n) | (BigInt(third) << 32n);
    return QuantizedQuaternion.unpack(bits);
  }

  /**
   * Decode a packed 48-bit value (as a bigint) into a quaternion.
   */
  static unpack(bits: bigint): QuantizedQuaternion {
    const maxIndex = Number((bits >> 45n) & 3n);
    const a =
      Number((bits >> 30n) & 32767n) * QuantizedQuaternion.SQRT2_DIV_32767 -
      QuantizedQuaternion.ONE_DIV_SQRT2;
    const b =
      Number((bits >> 15n) & 32767n) * QuantizedQuaternion.SQRT2_DIV_32767 -
      QuantizedQuaternion.ONE_DIV_SQRT2;
    const c =
      Number(bits & 32767n) * QuantizedQuaternion.SQRT2_DIV_32767 -
      QuantizedQuaternion.ONE_DIV_SQRT2;
    const d = Math.sqrt(Math.max(0.0, 1.0 - (a * a + b * b + c * c)));

    switch (maxIndex) {
      case 0:
        return new QuantizedQuaternion(d, a, b, c);
      case 1:
        return new QuantizedQuaternion(a, d, b, c);
      case 2:
        return new QuantizedQuaternion(a, b, d, c);
      default:
        return new QuantizedQuaternion(a, b, c, d);
    }
  }

  /**
   * Quantize a (preferably normalized) quaternion using the smallest-three
   * scheme and return the packed 48-bit value as a bigint.
   */
  static pack(quat: Quaternion): bigint {
    const absX = Math.abs(quat.x);
    const absY = Math.abs(quat.y);
    const absZ = Math.abs(quat.z);
    const absW = Math.abs(quat.w);

    let maxIndex = 3;
    let q = quat;
    if (absX >= absW && absX >= absY && absX >= absZ) {
      maxIndex = 0;
      if (q.x < 0) q = QuantizedQuaternion.negate(q);
    } else if (absY >= absW && absY >= absX && absY >= absZ) {
      maxIndex = 1;
      if (q.y < 0) q = QuantizedQuaternion.negate(q);
    } else if (absZ >= absW && absZ >= absX && absZ >= absY) {
      maxIndex = 2;
      if (q.z < 0) q = QuantizedQuaternion.negate(q);
    } else if (q.w < 0) {
      q = QuantizedQuaternion.negate(q);
    }

    let bits = BigInt(maxIndex) << 45n;
    const values = [q.x, q.y, q.z, q.w];
    let compressedIndex = 0;
    for (let i = 0; i < 4; i++) {
      if (i === maxIndex) continue;
      const temp = Math.round(
        QuantizedQuaternion.QUANT_SCALE *
          (QuantizedQuaternion.SQRT2 * values[i] + 1.0),
      );
      bits |= BigInt(temp & 32767) << BigInt(30 - 15 * compressedIndex);
      compressedIndex++;
    }
    return bits;
  }

  /**
   * Encode this quaternion into a 6-byte little-endian buffer.
   */
  toBytes(): Buffer {
    const bits = QuantizedQuaternion.pack(
      new Quaternion(this.x, this.y, this.z, this.w),
    );
    const out = Buffer.allocUnsafe(6);
    for (let i = 0; i < 6; i++) {
      out[i] = Number((bits >> BigInt(8 * i)) & 255n);
    }
    return out;
  }

  /**
   * Build a QuantizedQuaternion from a full Quaternion, normalizing it first.
   */
  static fromQuaternion(q: Quaternion): QuantizedQuaternion {
    const lengthSq = q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w;
    if (lengthSq <= 0) {
      return new QuantizedQuaternion(0, 0, 0, 1);
    }
    const invLength = 1.0 / Math.sqrt(lengthSq);
    return new QuantizedQuaternion(
      q.x * invLength,
      q.y * invLength,
      q.z * invLength,
      q.w * invLength,
    );
  }

  /**
   * Convert back to a full Quaternion.
   */
  toQuaternion(): Quaternion {
    return new Quaternion(this.x, this.y, this.z, this.w);
  }

  toString(): string {
    return `QuantizedQuaternion(${this.x.toFixed(4)}, ${this.y.toFixed(4)}, ${this.z.toFixed(4)}, ${this.w.toFixed(4)})`;
  }

  clone(): QuantizedQuaternion {
    return new QuantizedQuaternion(this.x, this.y, this.z, this.w);
  }

  private static negate(q: Quaternion): Quaternion {
    return new Quaternion(-q.x, -q.y, -q.z, -q.w);
  }
}
