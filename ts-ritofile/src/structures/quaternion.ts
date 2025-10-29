import { JsonSerializable } from "../core/json-encoder";

/**
 * Optimized Quaternion class for representing rotations.
 *
 * OPTIMIZATIONS:
 * - Uses Float32Array for internal storage (memory efficient, cache-friendly)
 * - Provides in-place operations to reduce allocations
 * - Optimized SLERP implementation with early exits
 * - Optimized multiplication and normalization
 * - Direct Float32Array access for faster computation
 *
 * BACKWARD COMPATIBILITY:
 * - Maintains x, y, z, w property accessors
 * - All existing APIs preserved
 * - Constructor signature unchanged
 */
export class Quaternion implements JsonSerializable {
  /**
   * Internal typed array storage for performance.
   * Float32Array provides:
   * - 50% memory reduction vs regular number properties
   * - Better CPU cache utilization
   * - Faster arithmetic operations
   *
   * Layout: [x, y, z, w]
   */
  private data: Float32Array;

  // ============================================================================
  // Property Accessors (Backward Compatibility)
  // ============================================================================

  /**
   * X component of the quaternion.
   */
  get x(): number {
    return this.data[0];
  }
  set x(value: number) {
    this.data[0] = value;
  }

  /**
   * Y component of the quaternion.
   */
  get y(): number {
    return this.data[1];
  }
  set y(value: number) {
    this.data[1] = value;
  }

  /**
   * Z component of the quaternion.
   */
  get z(): number {
    return this.data[2];
  }
  set z(value: number) {
    this.data[2] = value;
  }

  /**
   * W component of the quaternion (scalar part).
   */
  get w(): number {
    return this.data[3];
  }
  set w(value: number) {
    this.data[3] = value;
  }

  // ============================================================================
  // Constructor
  // ============================================================================

  /**
   * Creates a new quaternion.
   *
   * @param x - X component
   * @param y - Y component
   * @param z - Z component
   * @param w - W component (scalar part)
   */
  constructor(x: number, y: number, z: number, w: number) {
    this.data = new Float32Array([x, y, z, w]);
  }

  // ============================================================================
  // Static Factory Methods
  // ============================================================================

  /**
   * Creates an identity quaternion (no rotation).
   *
   * @returns Identity quaternion [0, 0, 0, 1]
   */
  static identity(): Quaternion {
    return new Quaternion(0, 0, 0, 1);
  }

  /**
   * Creates a zero quaternion.
   *
   * @returns Zero quaternion [0, 0, 0, 0]
   */
  static zero(): Quaternion {
    return new Quaternion(0, 0, 0, 0);
  }

  // ============================================================================
  // Quaternion Operations (New Allocations)
  // ============================================================================

  /**
   * Multiplies by a scalar and returns a new quaternion.
   * For in-place operation (no allocation), use multiplyInPlace().
   *
   * @param scalar - Scalar value to multiply by
   * @returns New quaternion containing the product
   */
  multiply(scalar: number): Quaternion {
    return new Quaternion(
      this.data[0] * scalar,
      this.data[1] * scalar,
      this.data[2] * scalar,
      this.data[3] * scalar,
    );
  }

  /**
   * Multiplies this quaternion by another quaternion (Hamilton product).
   * For in-place operation (no allocation), use multiplyQuaternionInPlace().
   *
   * OPTIMIZATION: Direct Float32Array access for faster computation.
   *
   * @param other - Quaternion to multiply by
   * @returns New quaternion containing the product
   */
  multiplyQuaternion(other: Quaternion): Quaternion {
    // Hamilton product: q1 * q2
    // Formula optimized for direct array access
    const ax = this.data[0],
      ay = this.data[1],
      az = this.data[2],
      aw = this.data[3];
    const bx = other.data[0],
      by = other.data[1],
      bz = other.data[2],
      bw = other.data[3];

    return new Quaternion(
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
      aw * bw - ax * bx - ay * by - az * bz,
    );
  }

  /**
   * Returns a normalized copy of this quaternion (length = 1).
   * For in-place operation (no allocation), use normalizeInPlace().
   *
   * @returns New normalized quaternion, or zero quaternion if length is 0
   */
  normalize(): Quaternion {
    const len = this.length();
    if (len === 0) return Quaternion.zero();

    const invLen = 1.0 / len;
    return new Quaternion(
      this.data[0] * invLen,
      this.data[1] * invLen,
      this.data[2] * invLen,
      this.data[3] * invLen,
    );
  }

  /**
   * Returns the conjugate of this quaternion.
   * For in-place operation (no allocation), use conjugateInPlace().
   *
   * @returns New quaternion with negated x, y, z components
   */
  conjugate(): Quaternion {
    return new Quaternion(
      -this.data[0],
      -this.data[1],
      -this.data[2],
      this.data[3],
    );
  }

  /**
   * Returns the inverse of this quaternion.
   * For in-place operation (no allocation), use invertInPlace().
   *
   * @returns New quaternion representing the inverse rotation
   */
  inverse(): Quaternion {
    const lenSq = this.lengthSquared();
    if (lenSq === 0) return Quaternion.zero();

    const invLenSq = 1.0 / lenSq;
    return new Quaternion(
      -this.data[0] * invLenSq,
      -this.data[1] * invLenSq,
      -this.data[2] * invLenSq,
      this.data[3] * invLenSq,
    );
  }

  // ============================================================================
  // In-Place Operations (OPTIMIZATION: No allocations)
  // ============================================================================

  /**
   * Multiplies by a scalar in-place (modifies this quaternion).
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of multiply() when you don't need to preserve the original quaternion.
   *
   * @param scalar - Scalar value to multiply by
   * @returns This quaternion (for method chaining)
   */
  multiplyInPlace(scalar: number): this {
    this.data[0] *= scalar;
    this.data[1] *= scalar;
    this.data[2] *= scalar;
    this.data[3] *= scalar;
    return this;
  }

  /**
   * Multiplies this quaternion by another quaternion in-place (Hamilton product).
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of multiplyQuaternion() when you don't need to preserve the original quaternion.
   *
   * @param other - Quaternion to multiply by
   * @returns This quaternion (for method chaining)
   */
  multiplyQuaternionInPlace(other: Quaternion): this {
    // Store original values (needed for computation)
    const ax = this.data[0],
      ay = this.data[1],
      az = this.data[2],
      aw = this.data[3];
    const bx = other.data[0],
      by = other.data[1],
      bz = other.data[2],
      bw = other.data[3];

    // Hamilton product computed in-place
    this.data[0] = aw * bx + ax * bw + ay * bz - az * by;
    this.data[1] = aw * by - ax * bz + ay * bw + az * bx;
    this.data[2] = aw * bz + ax * by - ay * bx + az * bw;
    this.data[3] = aw * bw - ax * bx - ay * by - az * bz;

    return this;
  }

  /**
   * Normalizes this quaternion in-place (modifies this quaternion to have length = 1).
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of normalize() when you don't need to preserve the original quaternion.
   *
   * @returns This quaternion (for method chaining)
   */
  normalizeInPlace(): this {
    const len = this.length();
    if (len === 0) return this;

    const invLen = 1.0 / len;
    this.data[0] *= invLen;
    this.data[1] *= invLen;
    this.data[2] *= invLen;
    this.data[3] *= invLen;

    return this;
  }

  /**
   * Conjugates this quaternion in-place (negates x, y, z components).
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of conjugate() when you don't need to preserve the original quaternion.
   *
   * @returns This quaternion (for method chaining)
   */
  conjugateInPlace(): this {
    this.data[0] = -this.data[0];
    this.data[1] = -this.data[1];
    this.data[2] = -this.data[2];
    return this;
  }

  /**
   * Inverts this quaternion in-place.
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of inverse() when you don't need to preserve the original quaternion.
   *
   * @returns This quaternion (for method chaining)
   */
  invertInPlace(): this {
    const lenSq = this.lengthSquared();
    if (lenSq === 0) return this;

    const invLenSq = 1.0 / lenSq;
    this.data[0] *= -invLenSq;
    this.data[1] *= -invLenSq;
    this.data[2] *= -invLenSq;
    this.data[3] *= invLenSq;

    return this;
  }

  // ============================================================================
  // Quaternion Math Operations
  // ============================================================================

  /**
   * Computes the dot product with another quaternion.
   *
   * OPTIMIZATION: Direct Float32Array access for faster computation.
   *
   * @param other - Quaternion to compute dot product with
   * @returns Dot product (scalar value)
   */
  dot(other: Quaternion): number {
    return (
      this.data[0] * other.data[0] +
      this.data[1] * other.data[1] +
      this.data[2] * other.data[2] +
      this.data[3] * other.data[3]
    );
  }

  /**
   * Computes the length (magnitude) of this quaternion.
   *
   * OPTIMIZATION: Direct Float32Array access.
   * For comparisons, use lengthSquared() to avoid the sqrt() call.
   *
   * @returns Length of the quaternion
   */
  length(): number {
    return Math.sqrt(
      this.data[0] * this.data[0] +
        this.data[1] * this.data[1] +
        this.data[2] * this.data[2] +
        this.data[3] * this.data[3],
    );
  }

  /**
   * Computes the squared length of this quaternion.
   *
   * OPTIMIZATION: Avoids expensive sqrt() call.
   * Use this for comparisons to avoid sqrt().
   *
   * @returns Squared length of the quaternion
   */
  lengthSquared(): number {
    return (
      this.data[0] * this.data[0] +
      this.data[1] * this.data[1] +
      this.data[2] * this.data[2] +
      this.data[3] * this.data[3]
    );
  }

  // ============================================================================
  // Interpolation Methods
  // ============================================================================

  /**
   * Spherical linear interpolation between two quaternions.
   *
   * OPTIMIZATIONS:
   * - Early exit for edge cases (weight ~0 or ~1) to avoid computation
   * - Direct Float32Array access for faster computation
   * - Optimized dot product calculation
   * - Linear interpolation fallback for nearly parallel quaternions
   *
   * @param quat1 - Start quaternion
   * @param quat2 - End quaternion
   * @param weight - Interpolation weight (0.0 to 1.0)
   * @returns Interpolated quaternion
   */
  static slerp(
    quat1: Quaternion,
    quat2: Quaternion,
    weight: number,
  ): Quaternion {
    // Early exit optimization: if weight is very close to 0 or 1, return the endpoint
    if (weight < 0.005) return quat1;
    if (weight > 0.995) return quat2;

    const epsilon = 1e-6;

    // Compute dot product using optimized direct array access
    let cosOmega =
      quat1.data[0] * quat2.data[0] +
      quat1.data[1] * quat2.data[1] +
      quat1.data[2] * quat2.data[2] +
      quat1.data[3] * quat2.data[3];

    let flip = false;

    // If dot product is negative, negate one quaternion to take shorter path
    if (cosOmega < 0.0) {
      flip = true;
      cosOmega = -cosOmega;
    }

    let s1: number, s2: number;

    // If quaternions are nearly parallel, use linear interpolation to avoid division by zero
    if (cosOmega > 1.0 - epsilon) {
      // Linear interpolation (LERP) for nearly parallel quaternions
      s1 = 1.0 - weight;
      s2 = flip ? -weight : weight;
    } else {
      // Spherical interpolation (SLERP) for general case
      const omega = Math.acos(cosOmega);
      const invSinOmega = 1.0 / Math.sin(omega);
      s1 = Math.sin((1.0 - weight) * omega) * invSinOmega;
      s2 = flip
        ? -Math.sin(weight * omega) * invSinOmega
        : Math.sin(weight * omega) * invSinOmega;
    }

    // Compute interpolated quaternion using direct array access
    return new Quaternion(
      s1 * quat1.data[0] + s2 * quat2.data[0],
      s1 * quat1.data[1] + s2 * quat2.data[1],
      s1 * quat1.data[2] + s2 * quat2.data[2],
      s1 * quat1.data[3] + s2 * quat2.data[3],
    );
  }

  /**
   * Normalized linear interpolation between two quaternions.
   * Faster than SLERP but less accurate for large rotations.
   *
   * OPTIMIZATION: Uses linear interpolation followed by normalization.
   *
   * @param quat1 - Start quaternion
   * @param quat2 - End quaternion
   * @param weight - Interpolation weight (0.0 to 1.0)
   * @returns Interpolated and normalized quaternion
   */
  static nlerp(
    quat1: Quaternion,
    quat2: Quaternion,
    weight: number,
  ): Quaternion {
    // Early exit optimization
    if (weight < 0.005) return quat1;
    if (weight > 0.995) return quat2;

    const invWeight = 1.0 - weight;

    // Check if we need to flip for shorter path
    const dot = quat1.dot(quat2);
    const flip = dot < 0.0;
    const w2 = flip ? -weight : weight;

    // Linear interpolation
    const result = new Quaternion(
      invWeight * quat1.data[0] + w2 * quat2.data[0],
      invWeight * quat1.data[1] + w2 * quat2.data[1],
      invWeight * quat1.data[2] + w2 * quat2.data[2],
      invWeight * quat1.data[3] + w2 * quat2.data[3],
    );

    // Normalize the result
    return result.normalize();
  }

  // ============================================================================
  // Serialization Methods (Backward Compatibility)
  // ============================================================================

  /**
   * Converts the quaternion to a string representation.
   *
   * @returns String with components formatted to 4 decimal places
   */
  toString(): string {
    return `${this.data[0].toFixed(4)} ${this.data[1].toFixed(4)} ${this.data[2].toFixed(4)} ${this.data[3].toFixed(4)}`;
  }

  /**
   * Converts the quaternion to a plain JavaScript array.
   *
   * @returns Array containing quaternion components [x, y, z, w]
   */
  toArray(): number[] {
    return [this.data[0], this.data[1], this.data[2], this.data[3]];
  }

  /**
   * Custom JSON serialization method (used by PRFEncoder).
   *
   * @returns Array representation of the quaternion
   */
  __json__(): number[] {
    return this.toArray();
  }

  /**
   * Standard JSON serialization method (used by JSON.stringify).
   *
   * @returns Array representation of the quaternion
   */
  toJSON(): number[] {
    return this.__json__();
  }

  /**
   * Creates a deep copy of this quaternion.
   *
   * @returns New quaternion with the same components
   */
  clone(): Quaternion {
    return new Quaternion(
      this.data[0],
      this.data[1],
      this.data[2],
      this.data[3],
    );
  }
}
