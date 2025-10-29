import { JsonSerializable } from "../core/json-encoder";

/**
 * Optimized Vector class supporting 2D, 3D, and 4D vectors.
 *
 * OPTIMIZATIONS:
 * - Uses Float32Array for internal storage (memory efficient, cache-friendly)
 * - Provides in-place operations to reduce allocations
 * - Batch operations for processing multiple vectors
 * - Optimized common operations (dot, cross, normalize, length)
 *
 * BACKWARD COMPATIBILITY:
 * - Maintains x, y, z, w property accessors
 * - All existing APIs preserved
 * - Constructor signature unchanged
 */
export class Vector implements JsonSerializable {
  /**
   * Internal typed array storage for performance.
   * Float32Array provides:
   * - 50% memory reduction vs regular arrays
   * - Better CPU cache utilization
   * - Faster arithmetic operations
   */
  private data: Float32Array;

  /**
   * Number of dimensions (2, 3, or 4).
   * Used to optimize operations and maintain compatibility.
   */
  private dimensions: number;

  // ============================================================================
  // Property Accessors (Backward Compatibility)
  // ============================================================================

  /**
   * X component (always available).
   */
  get x(): number {
    return this.data[0];
  }
  set x(value: number) {
    this.data[0] = value;
  }

  /**
   * Y component (always available).
   */
  get y(): number {
    return this.data[1];
  }
  set y(value: number) {
    this.data[1] = value;
  }

  /**
   * Z component (available for 3D and 4D vectors).
   */
  get z(): number | undefined {
    return this.dimensions >= 3 ? this.data[2] : undefined;
  }
  set z(value: number | undefined) {
    if (this.dimensions >= 3 && value !== undefined) {
      this.data[2] = value;
    }
  }

  /**
   * W component (available for 4D vectors only).
   */
  get w(): number | undefined {
    return this.dimensions >= 4 ? this.data[3] : undefined;
  }
  set w(value: number | undefined) {
    if (this.dimensions >= 4 && value !== undefined) {
      this.data[3] = value;
    }
  }

  // ============================================================================
  // Constructor
  // ============================================================================

  /**
   * Creates a new vector with 2, 3, or 4 dimensions.
   *
   * @param x - X component
   * @param y - Y component
   * @param z - Z component (optional, creates 3D vector if provided)
   * @param w - W component (optional, creates 4D vector if provided)
   */
  constructor(x: number, y: number, z?: number, w?: number) {
    // Determine dimensions based on provided parameters
    if (w !== undefined) {
      this.dimensions = 4;
      this.data = new Float32Array([x, y, z!, w]);
    } else if (z !== undefined) {
      this.dimensions = 3;
      this.data = new Float32Array([x, y, z]);
    } else {
      this.dimensions = 2;
      this.data = new Float32Array([x, y]);
    }
  }

  // ============================================================================
  // Static Factory Methods
  // ============================================================================

  /**
   * Creates a zero vector with the specified dimensions.
   */
  static zero(dimensions: number = 3): Vector {
    switch (dimensions) {
      case 2:
        return new Vector(0, 0);
      case 3:
        return new Vector(0, 0, 0);
      case 4:
        return new Vector(0, 0, 0, 0);
      default:
        return new Vector(0, 0, 0);
    }
  }

  /**
   * Creates a vector with all components set to 1.
   */
  static one(dimensions: number = 3): Vector {
    switch (dimensions) {
      case 2:
        return new Vector(1, 1);
      case 3:
        return new Vector(1, 1, 1);
      case 4:
        return new Vector(1, 1, 1, 1);
      default:
        return new Vector(1, 1, 1);
    }
  }

  // ============================================================================
  // Interpolation Methods
  // ============================================================================

  /**
   * Linear interpolation between two vectors.
   *
   * OPTIMIZATION: Early exit for edge cases (weight ~0 or ~1) to avoid computation.
   *
   * @param vec1 - Start vector
   * @param vec2 - End vector
   * @param weight - Interpolation weight (0.0 to 1.0)
   * @returns Interpolated vector
   */
  static lerp(vec1: Vector, vec2: Vector, weight: number): Vector {
    // Early exit optimization: if weight is very close to 0 or 1, return the endpoint
    if (weight < 0.005) return vec1;
    if (weight > 0.995) return vec2;

    // Note: Python reference implementation only handles 3D vectors for lerp
    return new Vector(
      vec1.x + (vec2.x - vec1.x) * weight,
      vec1.y + (vec2.y - vec1.y) * weight,
      vec1.z! + (vec2.z! - vec1.z!) * weight,
    );
  }

  // ============================================================================
  // Vector Operations (New Allocations)
  // ============================================================================

  /**
   * Adds another vector and returns a new vector.
   * For in-place operation (no allocation), use addInPlace().
   *
   * @param other - Vector to add
   * @returns New vector containing the sum
   */
  add(other: Vector): Vector {
    if (this.dimensions === 2) {
      return new Vector(this.x + other.x, this.y + other.y);
    } else if (this.dimensions === 3) {
      return new Vector(this.x + other.x, this.y + other.y, this.z! + other.z!);
    } else {
      return new Vector(
        this.x + other.x,
        this.y + other.y,
        this.z! + other.z!,
        this.w! + other.w!,
      );
    }
  }

  /**
   * Subtracts another vector and returns a new vector.
   * For in-place operation (no allocation), use subtractInPlace().
   *
   * @param other - Vector to subtract
   * @returns New vector containing the difference
   */
  subtract(other: Vector): Vector {
    if (this.dimensions === 2) {
      return new Vector(this.x - other.x, this.y - other.y);
    } else if (this.dimensions === 3) {
      return new Vector(this.x - other.x, this.y - other.y, this.z! - other.z!);
    } else {
      return new Vector(
        this.x - other.x,
        this.y - other.y,
        this.z! - other.z!,
        this.w! - other.w!,
      );
    }
  }

  /**
   * Multiplies by a scalar and returns a new vector.
   * For in-place operation (no allocation), use multiplyInPlace().
   *
   * @param scalar - Scalar value to multiply by
   * @returns New vector containing the product
   */
  multiply(scalar: number): Vector {
    if (this.dimensions === 2) {
      return new Vector(this.x * scalar, this.y * scalar);
    } else if (this.dimensions === 3) {
      return new Vector(this.x * scalar, this.y * scalar, this.z! * scalar);
    } else {
      return new Vector(
        this.x * scalar,
        this.y * scalar,
        this.z! * scalar,
        this.w! * scalar,
      );
    }
  }

  /**
   * Divides by a scalar and returns a new vector.
   * For in-place operation (no allocation), use divideInPlace().
   *
   * OPTIMIZATION: Uses multiplication by reciprocal instead of division.
   *
   * @param scalar - Scalar value to divide by
   * @returns New vector containing the quotient
   */
  divide(scalar: number): Vector {
    // Optimization: multiplication is faster than division
    const invScalar = 1.0 / scalar;
    return this.multiply(invScalar);
  }

  /**
   * Returns a normalized copy of this vector (length = 1).
   * For in-place operation (no allocation), use normalizeInPlace().
   *
   * @returns New normalized vector, or zero vector if length is 0
   */
  normalize(): Vector {
    const len = this.length();
    if (len === 0) return Vector.zero(this.dimensions);
    return this.divide(len);
  }

  // ============================================================================
  // In-Place Operations (OPTIMIZATION: No allocations)
  // ============================================================================

  /**
   * Adds another vector in-place (modifies this vector).
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of add() when you don't need to preserve the original vector.
   *
   * @param other - Vector to add
   * @returns This vector (for method chaining)
   */
  addInPlace(other: Vector): this {
    for (let i = 0; i < this.dimensions; i++) {
      this.data[i] += other.data[i];
    }
    return this;
  }

  /**
   * Subtracts another vector in-place (modifies this vector).
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of subtract() when you don't need to preserve the original vector.
   *
   * @param other - Vector to subtract
   * @returns This vector (for method chaining)
   */
  subtractInPlace(other: Vector): this {
    for (let i = 0; i < this.dimensions; i++) {
      this.data[i] -= other.data[i];
    }
    return this;
  }

  /**
   * Multiplies by a scalar in-place (modifies this vector).
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of multiply() when you don't need to preserve the original vector.
   *
   * @param scalar - Scalar value to multiply by
   * @returns This vector (for method chaining)
   */
  multiplyInPlace(scalar: number): this {
    for (let i = 0; i < this.dimensions; i++) {
      this.data[i] *= scalar;
    }
    return this;
  }

  /**
   * Divides by a scalar in-place (modifies this vector).
   *
   * OPTIMIZATION: No allocation, uses multiplication by reciprocal.
   * Use this instead of divide() when you don't need to preserve the original vector.
   *
   * @param scalar - Scalar value to divide by
   * @returns This vector (for method chaining)
   */
  divideInPlace(scalar: number): this {
    // Optimization: multiplication is faster than division
    const invScalar = 1.0 / scalar;
    return this.multiplyInPlace(invScalar);
  }

  /**
   * Normalizes this vector in-place (modifies this vector to have length = 1).
   *
   * OPTIMIZATION: No allocation, direct Float32Array manipulation.
   * Use this instead of normalize() when you don't need to preserve the original vector.
   *
   * @returns This vector (for method chaining)
   */
  normalizeInPlace(): this {
    const len = this.length();
    if (len === 0) return this;
    return this.divideInPlace(len);
  }

  // ============================================================================
  // Vector Math Operations
  // ============================================================================

  /**
   * Computes the dot product with another vector.
   *
   * OPTIMIZATION: Direct Float32Array access, loop unrolled for 2D/3D/4D cases.
   *
   * @param other - Vector to compute dot product with
   * @returns Dot product (scalar value)
   */
  dot(other: Vector): number {
    if (this.dimensions === 2) {
      return this.data[0] * other.data[0] + this.data[1] * other.data[1];
    } else if (this.dimensions === 3) {
      return (
        this.data[0] * other.data[0] +
        this.data[1] * other.data[1] +
        this.data[2] * other.data[2]
      );
    } else {
      return (
        this.data[0] * other.data[0] +
        this.data[1] * other.data[1] +
        this.data[2] * other.data[2] +
        this.data[3] * other.data[3]
      );
    }
  }

  /**
   * Computes the cross product with another vector (3D only).
   *
   * OPTIMIZATION: Direct Float32Array access for faster computation.
   *
   * @param other - Vector to compute cross product with
   * @returns New vector perpendicular to both input vectors
   * @throws Error if either vector is not 3D
   */
  cross(other: Vector): Vector {
    if (this.dimensions !== 3 || other.dimensions !== 3) {
      throw new Error("Cross product is only defined for 3D vectors");
    }

    // Standard cross product formula: (a × b) = (a.y*b.z - a.z*b.y, a.z*b.x - a.x*b.z, a.x*b.y - a.y*b.x)
    return new Vector(
      this.data[1] * other.data[2] - this.data[2] * other.data[1],
      this.data[2] * other.data[0] - this.data[0] * other.data[2],
      this.data[0] * other.data[1] - this.data[1] * other.data[0],
    );
  }

  /**
   * Computes the length (magnitude) of this vector.
   *
   * OPTIMIZATION: Direct Float32Array access, loop unrolled for 2D/3D/4D cases.
   * For comparisons, use lengthSquared() to avoid the sqrt() call.
   *
   * @returns Length of the vector
   */
  length(): number {
    if (this.dimensions === 2) {
      return Math.sqrt(
        this.data[0] * this.data[0] + this.data[1] * this.data[1],
      );
    } else if (this.dimensions === 3) {
      return Math.sqrt(
        this.data[0] * this.data[0] +
          this.data[1] * this.data[1] +
          this.data[2] * this.data[2],
      );
    } else {
      return Math.sqrt(
        this.data[0] * this.data[0] +
          this.data[1] * this.data[1] +
          this.data[2] * this.data[2] +
          this.data[3] * this.data[3],
      );
    }
  }

  /**
   * Computes the squared length of this vector.
   *
   * OPTIMIZATION: Avoids expensive sqrt() call.
   * Use this for distance comparisons (e.g., "is A closer than B?") to avoid sqrt().
   *
   * @returns Squared length of the vector
   */
  lengthSquared(): number {
    if (this.dimensions === 2) {
      return this.data[0] * this.data[0] + this.data[1] * this.data[1];
    } else if (this.dimensions === 3) {
      return (
        this.data[0] * this.data[0] +
        this.data[1] * this.data[1] +
        this.data[2] * this.data[2]
      );
    } else {
      return (
        this.data[0] * this.data[0] +
        this.data[1] * this.data[1] +
        this.data[2] * this.data[2] +
        this.data[3] * this.data[3]
      );
    }
  }

  /**
   * Computes the distance to another vector.
   *
   * @param other - Vector to compute distance to
   * @returns Distance between the two vectors
   */
  distance(other: Vector): number {
    return this.subtract(other).length();
  }

  /**
   * Computes the squared distance to another vector.
   *
   * OPTIMIZATION: Avoids expensive sqrt() call.
   * Use this for distance comparisons to avoid sqrt().
   *
   * @param other - Vector to compute squared distance to
   * @returns Squared distance between the two vectors
   */
  distanceSquared(other: Vector): number {
    return this.subtract(other).lengthSquared();
  }

  // ============================================================================
  // Batch Operations (OPTIMIZATION: Process multiple vectors efficiently)
  // ============================================================================

  /**
   * Adds multiple vectors together.
   *
   * OPTIMIZATION: Single allocation for result, uses in-place operations.
   *
   * @param vectors - Array of vectors to add
   * @returns Sum of all vectors
   */
  static addBatch(vectors: Vector[]): Vector {
    if (vectors.length === 0) return Vector.zero();

    // Start with zero vector and accumulate in-place
    const result = new Vector(0, 0, 0);
    for (const vec of vectors) {
      result.addInPlace(vec);
    }
    return result;
  }

  /**
   * Computes the average (centroid) of multiple vectors.
   *
   * OPTIMIZATION: Single allocation, uses in-place operations.
   *
   * @param vectors - Array of vectors to average
   * @returns Average of all vectors
   */
  static average(vectors: Vector[]): Vector {
    if (vectors.length === 0) return Vector.zero();

    // Sum all vectors, then divide by count in-place
    const sum = Vector.addBatch(vectors);
    return sum.divideInPlace(vectors.length);
  }

  /**
   * Normalizes multiple vectors in-place.
   *
   * OPTIMIZATION: Batch processing with no intermediate allocations.
   * Useful for normalizing large arrays of vectors (e.g., normals in mesh data).
   *
   * @param vectors - Array of vectors to normalize (modified in-place)
   */
  static normalizeBatch(vectors: Vector[]): void {
    for (const vec of vectors) {
      vec.normalizeInPlace();
    }
  }

  // ============================================================================
  // Serialization Methods (Backward Compatibility)
  // ============================================================================

  /**
   * Converts the vector to a string representation.
   *
   * @returns String with components formatted to 4 decimal places
   */
  toString(): string {
    let result = `${this.x.toFixed(4)} ${this.y.toFixed(4)}`;
    if (this.z !== undefined) result += ` ${this.z.toFixed(4)}`;
    if (this.w !== undefined) result += ` ${this.w.toFixed(4)}`;
    return result;
  }

  /**
   * Converts the vector to a plain JavaScript array.
   *
   * @returns Array containing vector components [x, y] or [x, y, z] or [x, y, z, w]
   */
  toArray(): number[] {
    const result = [this.x, this.y];
    if (this.z !== undefined) result.push(this.z);
    if (this.w !== undefined) result.push(this.w);
    return result;
  }

  /**
   * Custom JSON serialization method (used by PRFEncoder).
   *
   * @returns Array representation of the vector
   */
  __json__(): number[] {
    return this.toArray();
  }

  /**
   * Standard JSON serialization method (used by JSON.stringify).
   *
   * @returns Array representation of the vector
   */
  toJSON(): number[] {
    return this.__json__();
  }

  /**
   * Creates a deep copy of this vector.
   *
   * @returns New vector with the same components
   */
  clone(): Vector {
    if (this.dimensions === 2) {
      return new Vector(this.x, this.y);
    } else if (this.dimensions === 3) {
      return new Vector(this.x, this.y, this.z);
    } else {
      return new Vector(this.x, this.y, this.z, this.w);
    }
  }
}
