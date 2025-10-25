import { Quaternion } from './quaternion';

/**
 * Represents a quaternion compressed into 48 bits (16 bits per component for x, y, z)
 * The w component is reconstructed from the constraint that |q| = 1
 * This is commonly used in animation files to save space
 */
export class QuantizedQuaternion {
  private static readonly QUANTIZE_SCALE = 32767.0; // 2^15 - 1
  private static readonly DEQUANTIZE_SCALE = 1.0 / 32767.0;

  private x16: number; // 16-bit signed integer
  private y16: number; // 16-bit signed integer
  private z16: number; // 16-bit signed integer

  /**
   * Creates a QuantizedQuaternion from normalized quaternion components
   * @param x X component (-1 to 1)
   * @param y Y component (-1 to 1)
   * @param z Z component (-1 to 1)
   * @param w W component (-1 to 1) - used to determine sign
   */
  constructor(x: number, y: number, z: number, w: number) {
    // Quantize x, y, z to 16-bit signed integers
    this.x16 = this.quantizeComponent(x);
    this.y16 = this.quantizeComponent(y);
    this.z16 = this.quantizeComponent(z);

    // Store the sign of w in the sign of the largest component
    if (w < 0) {
      // Find the largest component and flip its sign
      const absX = Math.abs(this.x16);
      const absY = Math.abs(this.y16);
      const absZ = Math.abs(this.z16);

      if (absX >= absY && absX >= absZ) {
        this.x16 = -this.x16;
      } else if (absY >= absX && absY >= absZ) {
        this.y16 = -this.y16;
      } else {
        this.z16 = -this.z16;
      }
    }
  }

  /**
   * Quantizes a float component to a 16-bit signed integer
   */
  private quantizeComponent(value: number): number {
    // Clamp to [-1, 1] range
    value = Math.max(-1.0, Math.min(1.0, value));
    // Scale to 16-bit range
    const quantized = Math.round(value * QuantizedQuaternion.QUANTIZE_SCALE);
    // Clamp to 16-bit signed integer range
    return Math.max(-32768, Math.min(32767, quantized));
  }

  /**
   * Dequantizes a 16-bit signed integer to a float component
   */
  private dequantizeComponent(value: number): number {
    return value * QuantizedQuaternion.DEQUANTIZE_SCALE;
  }

  /**
   * Converts the quantized quaternion back to a full Quaternion
   * @returns Normalized Quaternion instance
   */
  toQuaternion(): Quaternion {
    // Dequantize x, y, z
    const x = this.dequantizeComponent(this.x16);
    const y = this.dequantizeComponent(this.y16);
    const z = this.dequantizeComponent(this.z16);

    // Reconstruct w from the constraint |q| = 1
    // w = sqrt(1 - x^2 - y^2 - z^2)
    const sumSquares = x * x + y * y + z * z;
    let w = 0;

    if (sumSquares <= 1.0) {
      w = Math.sqrt(1.0 - sumSquares);
    }

    // Determine the sign of w from the sign of the largest component
    const absX = Math.abs(this.x16);
    const absY = Math.abs(this.y16);
    const absZ = Math.abs(this.z16);

    let wSign = 1;
    if (absX >= absY && absX >= absZ) {
      wSign = this.x16 >= 0 ? 1 : -1;
    } else if (absY >= absX && absY >= absZ) {
      wSign = this.y16 >= 0 ? 1 : -1;
    } else {
      wSign = this.z16 >= 0 ? 1 : -1;
    }

    w *= wSign;

    return new Quaternion(x, y, z, w);
  }

  /**
   * Creates a QuantizedQuaternion from a full Quaternion
   * @param q Quaternion to quantize (should be normalized)
   * @returns New QuantizedQuaternion instance
   */
  static fromQuaternion(q: Quaternion): QuantizedQuaternion {
    // Normalize the quaternion first
    const length = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
    const invLength = length > 0 ? 1.0 / length : 1.0;

    return new QuantizedQuaternion(
      q.x * invLength,
      q.y * invLength,
      q.z * invLength,
      q.w * invLength
    );
  }

  /**
   * Packs the quantized quaternion into a 48-bit representation
   * Returns as a number (JavaScript can safely represent up to 53 bits)
   * @returns Packed 48-bit value
   */
  pack(): number {
    // Convert signed 16-bit to unsigned for packing
    const ux = (this.x16 & 0xffff) >>> 0;
    const uy = (this.y16 & 0xffff) >>> 0;
    const uz = (this.z16 & 0xffff) >>> 0;

    // Pack into 48 bits: [z:16][y:16][x:16]
    // Use bitwise operations carefully to avoid sign issues
    return (uz * 0x100000000 + uy * 0x10000 + ux);
  }

  /**
   * Unpacks a 48-bit value into a QuantizedQuaternion
   * @param packed Packed 48-bit value
   * @returns New QuantizedQuaternion instance
   */
  static unpack(packed: number): QuantizedQuaternion {
    // Extract 16-bit components
    const ux = (packed & 0xffff) >>> 0;
    const uy = ((packed >>> 16) & 0xffff) >>> 0;
    const uz = ((packed / 0x100000000) & 0xffff) >>> 0;

    // Convert unsigned to signed 16-bit
    const x16 = ux > 32767 ? ux - 65536 : ux;
    const y16 = uy > 32767 ? uy - 65536 : uy;
    const z16 = uz > 32767 ? uz - 65536 : uz;

    // Create instance and set values directly
    const quat = new QuantizedQuaternion(0, 0, 0, 1);
    quat.x16 = x16;
    quat.y16 = y16;
    quat.z16 = z16;

    return quat;
  }

  /**
   * Returns a string representation of the quantized quaternion
   */
  toString(): string {
    const q = this.toQuaternion();
    return `QuantizedQuaternion(${q.x.toFixed(4)}, ${q.y.toFixed(4)}, ${q.z.toFixed(4)}, ${q.w.toFixed(4)})`;
  }

  /**
   * Gets the raw 16-bit components (for debugging/testing)
   */
  getRawComponents(): { x16: number; y16: number; z16: number } {
    return {
      x16: this.x16,
      y16: this.y16,
      z16: this.z16,
    };
  }
}
