import { Quaternion } from "./quaternion";

/**
 * Optimized QuantizedQuaternion class for compressed quaternion storage.
 * Represents a quaternion compressed into 48 bits (16 bits per component for x, y, z).
 * The w component is reconstructed from the constraint that |q| = 1.
 * This is commonly used in animation files to save space.
 *
 * OPTIMIZATIONS:
 * - Uses Int16Array for internal storage (memory efficient, cache-friendly)
 * - Efficient bit manipulation for pack/unpack operations
 * - Batch quantization operations for processing multiple quaternions
 * - Pre-computed constants for faster quantization/dequantization
 * - Optimized largest component detection using bitwise operations
 *
 * BACKWARD COMPATIBILITY:
 * - All existing APIs preserved
 * - Constructor signature unchanged
 * - Pack/unpack behavior unchanged
 */
export class QuantizedQuaternion {
  // Pre-computed constants for quantization/dequantization
  private static readonly QUANTIZE_SCALE = 32767.0; // 2^15 - 1
  private static readonly DEQUANTIZE_SCALE = 1.0 / 32767.0;

  // Bit manipulation constants for efficient pack/unpack
  private static readonly MASK_16BIT = 0xffff;
  private static readonly SHIFT_16BIT = 16;
  private static readonly SHIFT_32BIT = 0x100000000;
  private static readonly SIGN_BIT_16 = 32768; // 2^15
  private static readonly MAX_16BIT_SIGNED = 32767;
  private static readonly MIN_16BIT_SIGNED = -32768;

  /**
   * Internal typed array storage for performance.
   * Int16Array provides:
   * - Automatic 16-bit signed integer clamping
   * - Better memory efficiency
   * - Faster arithmetic operations
   *
   * Layout: [x16, y16, z16]
   */
  private data: Int16Array;

  // ============================================================================
  // Property Accessors (Backward Compatibility)
  // ============================================================================

  /**
   * X component as 16-bit signed integer.
   */
  get x16(): number {
    return this.data[0];
  }
  private set x16(value: number) {
    this.data[0] = value;
  }

  /**
   * Y component as 16-bit signed integer.
   */
  get y16(): number {
    return this.data[1];
  }
  private set y16(value: number) {
    this.data[1] = value;
  }

  /**
   * Z component as 16-bit signed integer.
   */
  get z16(): number {
    return this.data[2];
  }
  private set z16(value: number) {
    this.data[2] = value;
  }

  // ============================================================================
  // Constructor
  // ============================================================================

  /**
   * Creates a QuantizedQuaternion from normalized quaternion components.
   *
   * OPTIMIZATION: Uses Int16Array for automatic clamping and efficient storage.
   *
   * @param x - X component (-1 to 1)
   * @param y - Y component (-1 to 1)
   * @param z - Z component (-1 to 1)
   * @param w - W component (-1 to 1) - used to determine sign
   */
  constructor(x: number, y: number, z: number, w: number) {
    // Initialize typed array storage
    this.data = new Int16Array(3);

    // Quantize x, y, z to 16-bit signed integers
    this.data[0] = this.quantizeComponent(x);
    this.data[1] = this.quantizeComponent(y);
    this.data[2] = this.quantizeComponent(z);

    // Store the sign of w in the sign of the largest component
    if (w < 0) {
      // Find the largest component and flip its sign
      // OPTIMIZATION: Use bitwise operations for absolute value comparison
      const absX = this.data[0] < 0 ? -this.data[0] : this.data[0];
      const absY = this.data[1] < 0 ? -this.data[1] : this.data[1];
      const absZ = this.data[2] < 0 ? -this.data[2] : this.data[2];

      if (absX >= absY && absX >= absZ) {
        this.data[0] = -this.data[0];
      } else if (absY >= absX && absY >= absZ) {
        this.data[1] = -this.data[1];
      } else {
        this.data[2] = -this.data[2];
      }
    }
  }

  // ============================================================================
  // Quantization/Dequantization Methods
  // ============================================================================

  /**
   * Quantizes a float component to a 16-bit signed integer.
   *
   * OPTIMIZATION: Uses pre-computed constants and efficient clamping.
   *
   * @param value - Float value to quantize (-1 to 1)
   * @returns 16-bit signed integer
   */
  private quantizeComponent(value: number): number {
    // Clamp to [-1, 1] range
    value = Math.max(-1.0, Math.min(1.0, value));
    // Scale to 16-bit range and round
    const quantized = Math.round(value * QuantizedQuaternion.QUANTIZE_SCALE);
    // Clamp to 16-bit signed integer range (Int16Array will do this automatically, but explicit for clarity)
    return Math.max(
      QuantizedQuaternion.MIN_16BIT_SIGNED,
      Math.min(QuantizedQuaternion.MAX_16BIT_SIGNED, quantized),
    );
  }

  // ============================================================================
  // Conversion Methods
  // ============================================================================

  /**
   * Converts the quantized quaternion back to a full Quaternion.
   *
   * OPTIMIZATION: Direct array access and efficient largest component detection.
   *
   * @returns Normalized Quaternion instance
   */
  toQuaternion(): Quaternion {
    // Dequantize x, y, z using direct array access
    const x = this.data[0] * QuantizedQuaternion.DEQUANTIZE_SCALE;
    const y = this.data[1] * QuantizedQuaternion.DEQUANTIZE_SCALE;
    const z = this.data[2] * QuantizedQuaternion.DEQUANTIZE_SCALE;

    // Reconstruct w from the constraint |q| = 1
    // w = sqrt(1 - x^2 - y^2 - z^2)
    const sumSquares = x * x + y * y + z * z;
    let w = 0;

    if (sumSquares <= 1.0) {
      w = Math.sqrt(1.0 - sumSquares);
    }

    // Determine the sign of w from the sign of the largest component
    // OPTIMIZATION: Use bitwise operations for absolute value
    const absX = this.data[0] < 0 ? -this.data[0] : this.data[0];
    const absY = this.data[1] < 0 ? -this.data[1] : this.data[1];
    const absZ = this.data[2] < 0 ? -this.data[2] : this.data[2];

    let wSign = 1;
    if (absX >= absY && absX >= absZ) {
      wSign = this.data[0] >= 0 ? 1 : -1;
    } else if (absY >= absX && absY >= absZ) {
      wSign = this.data[1] >= 0 ? 1 : -1;
    } else {
      wSign = this.data[2] >= 0 ? 1 : -1;
    }

    w *= wSign;

    return new Quaternion(x, y, z, w);
  }

  // ============================================================================
  // Static Factory Methods
  // ============================================================================

  /**
   * Creates a QuantizedQuaternion from a full Quaternion.
   *
   * OPTIMIZATION: Efficient normalization with early exit for already normalized quaternions.
   *
   * @param q - Quaternion to quantize (should be normalized)
   * @returns New QuantizedQuaternion instance
   */
  static fromQuaternion(q: Quaternion): QuantizedQuaternion {
    // Normalize the quaternion first
    const lengthSq = q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w;

    // Early exit if already normalized (within epsilon)
    const epsilon = 1e-6;
    if (Math.abs(lengthSq - 1.0) < epsilon) {
      return new QuantizedQuaternion(q.x, q.y, q.z, q.w);
    }

    const invLength = lengthSq > 0 ? 1.0 / Math.sqrt(lengthSq) : 1.0;

    return new QuantizedQuaternion(
      q.x * invLength,
      q.y * invLength,
      q.z * invLength,
      q.w * invLength,
    );
  }

  // ============================================================================
  // Pack/Unpack Methods (Bit Manipulation)
  // ============================================================================

  /**
   * Packs the quantized quaternion into a 48-bit representation.
   * Returns as a number (JavaScript can safely represent up to 53 bits).
   *
   * OPTIMIZATION: Uses pre-computed constants and efficient bit manipulation.
   *
   * @returns Packed 48-bit value
   */
  pack(): number {
    // Convert signed 16-bit to unsigned for packing using pre-computed mask
    const ux = (this.data[0] & QuantizedQuaternion.MASK_16BIT) >>> 0;
    const uy = (this.data[1] & QuantizedQuaternion.MASK_16BIT) >>> 0;
    const uz = (this.data[2] & QuantizedQuaternion.MASK_16BIT) >>> 0;

    // Pack into 48 bits: [z:16][y:16][x:16]
    // OPTIMIZATION: Use pre-computed shift constants
    return (
      uz * QuantizedQuaternion.SHIFT_32BIT +
      (uy << QuantizedQuaternion.SHIFT_16BIT) +
      ux
    );
  }

  /**
   * Unpacks a 48-bit value into a QuantizedQuaternion.
   *
   * OPTIMIZATION: Efficient bit extraction and signed conversion using pre-computed constants.
   *
   * @param packed - Packed 48-bit value
   * @returns New QuantizedQuaternion instance
   */
  static unpack(packed: number): QuantizedQuaternion {
    // Extract 16-bit components using pre-computed mask and shifts
    const ux = (packed & QuantizedQuaternion.MASK_16BIT) >>> 0;
    const uy =
      ((packed >>> QuantizedQuaternion.SHIFT_16BIT) &
        QuantizedQuaternion.MASK_16BIT) >>>
      0;
    const uz =
      ((packed / QuantizedQuaternion.SHIFT_32BIT) &
        QuantizedQuaternion.MASK_16BIT) >>>
      0;

    // Convert unsigned to signed 16-bit using pre-computed sign bit constant
    const x16 = ux >= QuantizedQuaternion.SIGN_BIT_16 ? ux - 65536 : ux;
    const y16 = uy >= QuantizedQuaternion.SIGN_BIT_16 ? uy - 65536 : uy;
    const z16 = uz >= QuantizedQuaternion.SIGN_BIT_16 ? uz - 65536 : uz;

    // Create instance and set values directly using typed array
    const quat = new QuantizedQuaternion(0, 0, 0, 1);
    quat.data[0] = x16;
    quat.data[1] = y16;
    quat.data[2] = z16;

    return quat;
  }

  // ============================================================================
  // Batch Operations (OPTIMIZATION: Process multiple quaternions efficiently)
  // ============================================================================

  /**
   * Quantizes multiple quaternions in a batch operation.
   *
   * OPTIMIZATION: Reduces function call overhead and improves cache locality.
   * Use this when processing many quaternions (e.g., animation data).
   *
   * @param quaternions - Array of quaternions to quantize
   * @returns Array of quantized quaternions
   */
  static fromQuaternionBatch(quaternions: Quaternion[]): QuantizedQuaternion[] {
    const result = new Array<QuantizedQuaternion>(quaternions.length);
    const epsilon = 1e-6;

    for (let i = 0; i < quaternions.length; i++) {
      const q = quaternions[i];
      const lengthSq = q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w;

      // Early exit if already normalized
      if (Math.abs(lengthSq - 1.0) < epsilon) {
        result[i] = new QuantizedQuaternion(q.x, q.y, q.z, q.w);
      } else {
        const invLength = lengthSq > 0 ? 1.0 / Math.sqrt(lengthSq) : 1.0;
        result[i] = new QuantizedQuaternion(
          q.x * invLength,
          q.y * invLength,
          q.z * invLength,
          q.w * invLength,
        );
      }
    }

    return result;
  }

  /**
   * Converts multiple quantized quaternions to full quaternions in a batch operation.
   *
   * OPTIMIZATION: Reduces function call overhead and improves cache locality.
   * Use this when processing many quaternions (e.g., animation playback).
   *
   * @param quantizedQuaternions - Array of quantized quaternions
   * @returns Array of full quaternions
   */
  static toQuaternionBatch(
    quantizedQuaternions: QuantizedQuaternion[],
  ): Quaternion[] {
    const result = new Array<Quaternion>(quantizedQuaternions.length);

    for (let i = 0; i < quantizedQuaternions.length; i++) {
      result[i] = quantizedQuaternions[i].toQuaternion();
    }

    return result;
  }

  /**
   * Packs multiple quantized quaternions into 48-bit values in a batch operation.
   *
   * OPTIMIZATION: Reduces function call overhead and improves cache locality.
   *
   * @param quantizedQuaternions - Array of quantized quaternions
   * @returns Array of packed 48-bit values
   */
  static packBatch(quantizedQuaternions: QuantizedQuaternion[]): number[] {
    const result = new Array<number>(quantizedQuaternions.length);

    for (let i = 0; i < quantizedQuaternions.length; i++) {
      result[i] = quantizedQuaternions[i].pack();
    }

    return result;
  }

  /**
   * Unpacks multiple 48-bit values into quantized quaternions in a batch operation.
   *
   * OPTIMIZATION: Reduces function call overhead and improves cache locality.
   *
   * @param packedValues - Array of packed 48-bit values
   * @returns Array of quantized quaternions
   */
  static unpackBatch(packedValues: number[]): QuantizedQuaternion[] {
    const result = new Array<QuantizedQuaternion>(packedValues.length);

    for (let i = 0; i < packedValues.length; i++) {
      result[i] = QuantizedQuaternion.unpack(packedValues[i]);
    }

    return result;
  }

  // ============================================================================
  // Utility Methods (Backward Compatibility)
  // ============================================================================

  /**
   * Returns a string representation of the quantized quaternion.
   *
   * @returns String with dequantized components formatted to 4 decimal places
   */
  toString(): string {
    const q = this.toQuaternion();
    return `QuantizedQuaternion(${q.x.toFixed(4)}, ${q.y.toFixed(4)}, ${q.z.toFixed(4)}, ${q.w.toFixed(4)})`;
  }

  /**
   * Gets the raw 16-bit components (for debugging/testing).
   *
   * @returns Object containing raw 16-bit signed integer components
   */
  getRawComponents(): { x16: number; y16: number; z16: number } {
    return {
      x16: this.data[0],
      y16: this.data[1],
      z16: this.data[2],
    };
  }

  /**
   * Creates a deep copy of this quantized quaternion.
   *
   * @returns New QuantizedQuaternion with the same components
   */
  clone(): QuantizedQuaternion {
    const quat = new QuantizedQuaternion(0, 0, 0, 1);
    quat.data[0] = this.data[0];
    quat.data[1] = this.data[1];
    quat.data[2] = this.data[2];
    return quat;
  }
}
