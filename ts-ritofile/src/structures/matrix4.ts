import { JsonSerializable } from "../core/json-encoder";
import { Vector } from "./vector";
import { Quaternion } from "./quaternion";

/**
 * Optimized 4x4 Matrix class for 3D transformations.
 *
 * OPTIMIZATIONS:
 * - Uses Float32Array for internal storage (memory efficient, cache-friendly)
 * - Provides in-place operations to reduce allocations
 * - Batch transformation methods for processing multiple vectors
 * - Optimized matrix multiplication, transpose, and inverse operations
 *
 * BACKWARD COMPATIBILITY:
 * - Maintains a-p property accessors (row-major order)
 * - All existing APIs preserved
 * - Constructor signature unchanged
 *
 * Matrix layout (row-major):
 * [ a  b  c  d ]   [ 0  1  2  3 ]
 * [ e  f  g  h ] = [ 4  5  6  7 ]
 * [ i  j  k  l ]   [ 8  9 10 11 ]
 * [ m  n  o  p ]   [12 13 14 15 ]
 */
export class Matrix4 implements JsonSerializable {
  /**
   * Internal typed array storage for performance.
   * Float32Array provides:
   * - 50% memory reduction vs regular arrays
   * - Better CPU cache utilization
   * - Faster arithmetic operations
   *
   * Layout: [a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p]
   */
  private data: Float32Array;

  // ============================================================================
  // Property Accessors (Backward Compatibility)
  // ============================================================================

  // Row 0
  get a(): number {
    return this.data[0];
  }
  set a(value: number) {
    this.data[0] = value;
  }

  get b(): number {
    return this.data[1];
  }
  set b(value: number) {
    this.data[1] = value;
  }

  get c(): number {
    return this.data[2];
  }
  set c(value: number) {
    this.data[2] = value;
  }

  get d(): number {
    return this.data[3];
  }
  set d(value: number) {
    this.data[3] = value;
  }

  // Row 1
  get e(): number {
    return this.data[4];
  }
  set e(value: number) {
    this.data[4] = value;
  }

  get f(): number {
    return this.data[5];
  }
  set f(value: number) {
    this.data[5] = value;
  }

  get g(): number {
    return this.data[6];
  }
  set g(value: number) {
    this.data[6] = value;
  }

  get h(): number {
    return this.data[7];
  }
  set h(value: number) {
    this.data[7] = value;
  }

  // Row 2
  get i(): number {
    return this.data[8];
  }
  set i(value: number) {
    this.data[8] = value;
  }

  get j(): number {
    return this.data[9];
  }
  set j(value: number) {
    this.data[9] = value;
  }

  get k(): number {
    return this.data[10];
  }
  set k(value: number) {
    this.data[10] = value;
  }

  get l(): number {
    return this.data[11];
  }
  set l(value: number) {
    this.data[11] = value;
  }

  // Row 3
  get m(): number {
    return this.data[12];
  }
  set m(value: number) {
    this.data[12] = value;
  }

  get n(): number {
    return this.data[13];
  }
  set n(value: number) {
    this.data[13] = value;
  }

  get o(): number {
    return this.data[14];
  }
  set o(value: number) {
    this.data[14] = value;
  }

  get p(): number {
    return this.data[15];
  }
  set p(value: number) {
    this.data[15] = value;
  }

  // ============================================================================
  // Constructor
  // ============================================================================

  /**
   * Creates a new 4x4 matrix.
   *
   * @param values - Optional 16 values in row-major order. If not provided, creates identity matrix.
   */
  constructor(...values: number[]) {
    if (values.length === 16) {
      // Initialize with provided values
      this.data = new Float32Array(values);
    } else {
      // Identity matrix: diagonal = 1, rest = 0
      this.data = new Float32Array([
        1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
      ]);
    }
  }

  // ============================================================================
  // Static Factory Methods
  // ============================================================================

  /**
   * Creates an identity matrix.
   *
   * @returns New identity matrix
   */
  static identity(): Matrix4 {
    return new Matrix4();
  }

  /**
   * Creates a zero matrix (all elements = 0).
   *
   * @returns New zero matrix
   */
  static zero(): Matrix4 {
    const mat = new Matrix4();
    mat.data.fill(0);
    return mat;
  }

  // ============================================================================
  // Element Access
  // ============================================================================

  /**
   * Gets the element at the specified index (0-15).
   *
   * OPTIMIZATION: Direct Float32Array access.
   *
   * @param index - Element index (0-15)
   * @returns Element value
   */
  get(index: number): number {
    return this.data[index];
  }

  /**
   * Sets the element at the specified index (0-15).
   *
   * OPTIMIZATION: Direct Float32Array access.
   *
   * @param index - Element index (0-15)
   * @param value - New value
   */
  set(index: number, value: number): void {
    this.data[index] = value;
  }

  // ============================================================================
  // Matrix Operations (New Allocations)
  // ============================================================================

  /**
   * Multiplies this matrix by another matrix and returns a new matrix.
   * For in-place operation (no allocation), use multiplyInPlace().
   *
   * OPTIMIZATION: Direct Float32Array access for faster computation.
   * Matrix multiplication: C = A * B where C[i,j] = sum(A[i,k] * B[k,j])
   *
   * @param other - Matrix to multiply by
   * @returns New matrix containing the product
   */
  multiply(other: Matrix4): Matrix4 {
    const a = this.data;
    const b = other.data;

    // Optimized matrix multiplication using direct array access
    // Each result element is computed as a dot product of a row from 'this' and a column from 'other'
    return new Matrix4(
      // Row 0
      a[0] * b[0] + a[1] * b[4] + a[2] * b[8] + a[3] * b[12],
      a[0] * b[1] + a[1] * b[5] + a[2] * b[9] + a[3] * b[13],
      a[0] * b[2] + a[1] * b[6] + a[2] * b[10] + a[3] * b[14],
      a[0] * b[3] + a[1] * b[7] + a[2] * b[11] + a[3] * b[15],

      // Row 1
      a[4] * b[0] + a[5] * b[4] + a[6] * b[8] + a[7] * b[12],
      a[4] * b[1] + a[5] * b[5] + a[6] * b[9] + a[7] * b[13],
      a[4] * b[2] + a[5] * b[6] + a[6] * b[10] + a[7] * b[14],
      a[4] * b[3] + a[5] * b[7] + a[6] * b[11] + a[7] * b[15],

      // Row 2
      a[8] * b[0] + a[9] * b[4] + a[10] * b[8] + a[11] * b[12],
      a[8] * b[1] + a[9] * b[5] + a[10] * b[9] + a[11] * b[13],
      a[8] * b[2] + a[9] * b[6] + a[10] * b[10] + a[11] * b[14],
      a[8] * b[3] + a[9] * b[7] + a[10] * b[11] + a[11] * b[15],

      // Row 3
      a[12] * b[0] + a[13] * b[4] + a[14] * b[8] + a[15] * b[12],
      a[12] * b[1] + a[13] * b[5] + a[14] * b[9] + a[15] * b[13],
      a[12] * b[2] + a[13] * b[6] + a[14] * b[10] + a[15] * b[14],
      a[12] * b[3] + a[13] * b[7] + a[14] * b[11] + a[15] * b[15],
    );
  }

  /**
   * Returns the transpose of this matrix (rows become columns).
   * For in-place operation (no allocation), use transposeInPlace().
   *
   * @returns New transposed matrix
   */
  transpose(): Matrix4 {
    const d = this.data;
    return new Matrix4(
      d[0],
      d[4],
      d[8],
      d[12],
      d[1],
      d[5],
      d[9],
      d[13],
      d[2],
      d[6],
      d[10],
      d[14],
      d[3],
      d[7],
      d[11],
      d[15],
    );
  }

  /**
   * Computes the inverse of this matrix.
   *
   * OPTIMIZATION: Direct Float32Array access, optimized determinant calculation.
   * Uses the adjugate matrix method for 4x4 matrix inversion.
   *
   * @returns New inverted matrix, or identity matrix if determinant is near zero
   */
  inverse(): Matrix4 {
    const m = this.data;

    // Calculate determinant using cofactor expansion
    // This is the same algorithm as before, but optimized with direct array access
    const det =
      (m[0] * m[5] - m[4] * m[1]) * (m[10] * m[15] - m[14] * m[11]) -
      (m[0] * m[9] - m[8] * m[1]) * (m[6] * m[15] - m[14] * m[7]) +
      (m[0] * m[13] - m[12] * m[1]) * (m[6] * m[11] - m[10] * m[7]) +
      (m[4] * m[9] - m[8] * m[5]) * (m[2] * m[15] - m[14] * m[3]) -
      (m[4] * m[13] - m[12] * m[5]) * (m[2] * m[11] - m[10] * m[3]) +
      (m[8] * m[13] - m[12] * m[9]) * (m[2] * m[7] - m[6] * m[3]);

    const inv = new Matrix4();

    // Check if matrix is invertible (determinant not near zero)
    if (Math.abs(det) >= 0.001) {
      const invDet = 1.0 / det;
      const invData = inv.data;

      // Calculate inverse using adjugate matrix / determinant
      // Row 0
      invData[0] =
        invDet *
        (m[5] * (m[10] * m[15] - m[14] * m[11]) +
          m[9] * (m[14] * m[7] - m[6] * m[15]) +
          m[13] * (m[6] * m[11] - m[10] * m[7]));
      invData[1] =
        invDet *
        (m[9] * (m[2] * m[15] - m[14] * m[3]) +
          m[13] * (m[10] * m[3] - m[2] * m[11]) +
          m[1] * (m[14] * m[11] - m[10] * m[15]));
      invData[2] =
        invDet *
        (m[13] * (m[2] * m[7] - m[6] * m[3]) +
          m[1] * (m[6] * m[15] - m[14] * m[7]) +
          m[5] * (m[14] * m[3] - m[2] * m[15]));
      invData[3] =
        invDet *
        (m[1] * (m[10] * m[7] - m[6] * m[11]) +
          m[5] * (m[2] * m[11] - m[10] * m[3]) +
          m[9] * (m[6] * m[3] - m[2] * m[7]));

      // Row 1
      invData[4] =
        invDet *
        (m[6] * (m[8] * m[15] - m[12] * m[11]) +
          m[10] * (m[12] * m[7] - m[4] * m[15]) +
          m[14] * (m[4] * m[11] - m[8] * m[7]));
      invData[5] =
        invDet *
        (m[10] * (m[0] * m[15] - m[12] * m[3]) +
          m[14] * (m[8] * m[3] - m[0] * m[11]) +
          m[2] * (m[12] * m[11] - m[8] * m[15]));
      invData[6] =
        invDet *
        (m[14] * (m[0] * m[7] - m[4] * m[3]) +
          m[2] * (m[4] * m[15] - m[12] * m[7]) +
          m[6] * (m[12] * m[3] - m[0] * m[15]));
      invData[7] =
        invDet *
        (m[2] * (m[8] * m[7] - m[4] * m[11]) +
          m[6] * (m[0] * m[11] - m[8] * m[3]) +
          m[10] * (m[4] * m[3] - m[0] * m[7]));

      // Row 2
      invData[8] =
        invDet *
        (m[7] * (m[8] * m[13] - m[12] * m[9]) +
          m[11] * (m[12] * m[5] - m[4] * m[13]) +
          m[15] * (m[4] * m[9] - m[8] * m[5]));
      invData[9] =
        invDet *
        (m[11] * (m[0] * m[13] - m[12] * m[1]) +
          m[15] * (m[8] * m[1] - m[0] * m[9]) +
          m[3] * (m[12] * m[9] - m[8] * m[13]));
      invData[10] =
        invDet *
        (m[15] * (m[0] * m[5] - m[4] * m[1]) +
          m[3] * (m[4] * m[13] - m[12] * m[5]) +
          m[7] * (m[12] * m[1] - m[0] * m[13]));
      invData[11] =
        invDet *
        (m[3] * (m[8] * m[5] - m[4] * m[9]) +
          m[7] * (m[0] * m[9] - m[8] * m[1]) +
          m[11] * (m[4] * m[1] - m[0] * m[5]));

      // Row 3
      invData[12] =
        invDet *
        (m[4] * (m[13] * m[10] - m[9] * m[14]) +
          m[8] * (m[5] * m[14] - m[13] * m[6]) +
          m[12] * (m[9] * m[6] - m[5] * m[10]));
      invData[13] =
        invDet *
        (m[8] * (m[13] * m[2] - m[1] * m[14]) +
          m[12] * (m[1] * m[10] - m[9] * m[2]) +
          m[0] * (m[9] * m[14] - m[13] * m[10]));
      invData[14] =
        invDet *
        (m[12] * (m[5] * m[2] - m[1] * m[6]) +
          m[0] * (m[13] * m[6] - m[5] * m[14]) +
          m[4] * (m[1] * m[14] - m[13] * m[2]));
      invData[15] =
        invDet *
        (m[0] * (m[5] * m[10] - m[9] * m[6]) +
          m[4] * (m[9] * m[2] - m[1] * m[10]) +
          m[8] * (m[1] * m[6] - m[5] * m[2]));
    }
    // else: return identity matrix (already initialized)

    return inv;
  }

  // ============================================================================
  // In-Place Operations (OPTIMIZATION: No allocations)
  // ============================================================================

  /**
   * Multiplies this matrix by another matrix in-place (modifies this matrix).
   *
   * OPTIMIZATION: No allocation, but requires temporary storage for intermediate results.
   * Use this instead of multiply() when you don't need to preserve the original matrix.
   *
   * @param other - Matrix to multiply by
   * @returns This matrix (for method chaining)
   */
  multiplyInPlace(other: Matrix4): this {
    const a = this.data;
    const b = other.data;

    // Need temporary storage since we're modifying in-place
    const temp = new Float32Array(16);

    // Compute all 16 elements
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const idx = row * 4 + col;
        temp[idx] =
          a[row * 4 + 0] * b[0 * 4 + col] +
          a[row * 4 + 1] * b[1 * 4 + col] +
          a[row * 4 + 2] * b[2 * 4 + col] +
          a[row * 4 + 3] * b[3 * 4 + col];
      }
    }

    // Copy result back
    this.data.set(temp);
    return this;
  }

  /**
   * Transposes this matrix in-place (modifies this matrix).
   *
   * OPTIMIZATION: No allocation, swaps elements in-place.
   * Use this instead of transpose() when you don't need to preserve the original matrix.
   *
   * @returns This matrix (for method chaining)
   */
  transposeInPlace(): this {
    const d = this.data;

    // Swap elements across the diagonal
    // Only need to swap upper triangle with lower triangle
    let temp: number;

    // Swap (0,1) with (1,0)
    temp = d[1];
    d[1] = d[4];
    d[4] = temp;
    // Swap (0,2) with (2,0)
    temp = d[2];
    d[2] = d[8];
    d[8] = temp;
    // Swap (0,3) with (3,0)
    temp = d[3];
    d[3] = d[12];
    d[12] = temp;
    // Swap (1,2) with (2,1)
    temp = d[6];
    d[6] = d[9];
    d[9] = temp;
    // Swap (1,3) with (3,1)
    temp = d[7];
    d[7] = d[13];
    d[13] = temp;
    // Swap (2,3) with (3,2)
    temp = d[11];
    d[11] = d[14];
    d[14] = temp;

    return this;
  }

  /**
   * Inverts this matrix in-place (modifies this matrix).
   *
   * OPTIMIZATION: No allocation for result, but uses temporary storage.
   * Use this instead of inverse() when you don't need to preserve the original matrix.
   *
   * @returns This matrix (for method chaining)
   */
  inverseInPlace(): this {
    const inv = this.inverse();
    this.data.set(inv.data);
    return this;
  }

  // ============================================================================
  // Vector Transformation Methods
  // ============================================================================

  /**
   * Transforms a 3D vector by this matrix (treating it as a point with w=1).
   *
   * OPTIMIZATION: Direct Float32Array access for faster computation.
   *
   * @param vec - Vector to transform
   * @returns New transformed vector
   */
  transformVector(vec: Vector): Vector {
    const m = this.data;
    const x = vec.x;
    const y = vec.y;
    const z = vec.z!;

    return new Vector(
      m[0] * x + m[1] * y + m[2] * z + m[3],
      m[4] * x + m[5] * y + m[6] * z + m[7],
      m[8] * x + m[9] * y + m[10] * z + m[11],
    );
  }

  /**
   * Transforms a 3D direction vector by this matrix (treating it as a direction with w=0).
   * This ignores the translation component of the matrix.
   *
   * OPTIMIZATION: Direct Float32Array access, skips translation.
   *
   * @param vec - Direction vector to transform
   * @returns New transformed direction vector
   */
  transformDirection(vec: Vector): Vector {
    const m = this.data;
    const x = vec.x;
    const y = vec.y;
    const z = vec.z!;

    return new Vector(
      m[0] * x + m[1] * y + m[2] * z,
      m[4] * x + m[5] * y + m[6] * z,
      m[8] * x + m[9] * y + m[10] * z,
    );
  }

  // ============================================================================
  // Batch Operations (OPTIMIZATION: Process multiple vectors efficiently)
  // ============================================================================

  /**
   * Transforms multiple vectors by this matrix.
   *
   * OPTIMIZATION: Batch processing reduces overhead compared to individual transformations.
   * Useful for transforming large arrays of vertices in mesh data.
   *
   * @param vectors - Array of vectors to transform
   * @returns Array of transformed vectors
   */
  transformVectorsBatch(vectors: Vector[]): Vector[] {
    const m = this.data;
    const result: Vector[] = new Array(vectors.length);

    // Process all vectors in a tight loop for better cache utilization
    for (let i = 0; i < vectors.length; i++) {
      const vec = vectors[i];
      const x = vec.x;
      const y = vec.y;
      const z = vec.z!;

      result[i] = new Vector(
        m[0] * x + m[1] * y + m[2] * z + m[3],
        m[4] * x + m[5] * y + m[6] * z + m[7],
        m[8] * x + m[9] * y + m[10] * z + m[11],
      );
    }

    return result;
  }

  /**
   * Transforms multiple direction vectors by this matrix.
   *
   * OPTIMIZATION: Batch processing, skips translation component.
   * Useful for transforming large arrays of normals in mesh data.
   *
   * @param vectors - Array of direction vectors to transform
   * @returns Array of transformed direction vectors
   */
  transformDirectionsBatch(vectors: Vector[]): Vector[] {
    const m = this.data;
    const result: Vector[] = new Array(vectors.length);

    // Process all vectors in a tight loop for better cache utilization
    for (let i = 0; i < vectors.length; i++) {
      const vec = vectors[i];
      const x = vec.x;
      const y = vec.y;
      const z = vec.z!;

      result[i] = new Vector(
        m[0] * x + m[1] * y + m[2] * z,
        m[4] * x + m[5] * y + m[6] * z,
        m[8] * x + m[9] * y + m[10] * z,
      );
    }

    return result;
  }

  // ============================================================================
  // Decomposition
  // ============================================================================

  /**
   * Decomposes this matrix into translation, rotation, and scale components.
   *
   * NOTE: This implementation only supports uniform scale (1.0, 1.0, 1.0) correctly.
   * It's primarily used for updating old SKL files, which is sufficient for that use case.
   *
   * @returns Object containing translate (Vector), rotate (Quaternion), and scale (Vector)
   */
  decompose(): { translate: Vector; rotate: Quaternion; scale: Vector } {
    const m = this.data;

    // Extract translation from last row
    const translate = new Vector(m[12], m[13], m[14]);

    // Extract scale from the length of each basis vector
    const scale = new Vector(
      m[15] * Math.sqrt(m[0] ** 2 + m[1] ** 2 + m[2] ** 2),
      m[15] * Math.sqrt(m[4] ** 2 + m[5] ** 2 + m[6] ** 2),
      m[15] * Math.sqrt(m[8] ** 2 + m[9] ** 2 + m[10] ** 2),
    );

    // Create rotation matrix by removing scale
    const rMat = new Matrix4(
      m[0] / scale.x!,
      m[1] / scale.y!,
      m[2] / scale.z!,
      0,
      m[4] / scale.x!,
      m[5] / scale.y!,
      m[6] / scale.z!,
      0,
      m[8] / scale.x!,
      m[9] / scale.y!,
      m[10] / scale.z!,
      0,
      0,
      0,
      0,
      1,
    );

    // Check for reflection (negative determinant)
    const rm = rMat.data;
    const det =
      (rm[1] * rm[6] - rm[2] * rm[5]) * rm[8] +
      (rm[2] * rm[4] - rm[0] * rm[6]) * rm[9] +
      (rm[0] * rm[5] - rm[1] * rm[4]) * rm[10];

    if (det < 0) {
      scale.x! *= -1;
      rm[0] *= -1;
      rm[1] *= -1;
      rm[2] *= -1;
    }

    // Extract quaternion from rotation matrix
    const trace = rm[0] + rm[5] + rm[10];
    let rotate: Quaternion;

    if (trace > 0.00000001) {
      // Standard case: trace > 0
      const s = Math.sqrt(trace + 1.0);
      const invS = 0.5 / s;
      rotate = new Quaternion(
        (rm[6] - rm[9]) * invS,
        (rm[8] - rm[2]) * invS,
        (rm[1] - rm[4]) * invS,
        s * 0.5,
      );
    } else {
      // Find largest diagonal element
      if (rm[0] >= rm[5] && rm[0] >= rm[10]) {
        // m[0] is largest
        const s = Math.sqrt(1.0 + rm[0] - rm[5] - rm[10]);
        const invS = 0.5 / s;
        rotate = new Quaternion(
          0.5 * s,
          (rm[1] + rm[4]) * invS,
          (rm[8] + rm[2]) * invS,
          (rm[6] - rm[9]) * invS,
        );
      } else if (rm[5] > rm[10]) {
        // m[5] is largest
        const s = Math.sqrt(1.0 + rm[5] - rm[0] - rm[10]);
        const invS = 0.5 / s;
        rotate = new Quaternion(
          (rm[4] + rm[1]) * invS,
          0.5 * s,
          (rm[9] + rm[6]) * invS,
          (rm[2] - rm[8]) * invS,
        );
      } else {
        // m[10] is largest
        const s = Math.sqrt(1.0 + rm[10] - rm[0] - rm[5]);
        const invS = 0.5 / s;
        rotate = new Quaternion(
          (rm[2] + rm[8]) * invS,
          (rm[9] + rm[6]) * invS,
          0.5 * s,
          (rm[1] - rm[4]) * invS,
        );
      }
    }

    return { translate, rotate, scale };
  }

  // ============================================================================
  // Serialization Methods (Backward Compatibility)
  // ============================================================================

  /**
   * Converts the matrix to a string representation.
   *
   * @returns String with matrix elements formatted to 4 decimal places, one row per line
   */
  toString(): string {
    const d = this.data;
    return [
      `${d[0].toFixed(4)} ${d[1].toFixed(4)} ${d[2].toFixed(4)} ${d[3].toFixed(4)}`,
      `${d[4].toFixed(4)} ${d[5].toFixed(4)} ${d[6].toFixed(4)} ${d[7].toFixed(4)}`,
      `${d[8].toFixed(4)} ${d[9].toFixed(4)} ${d[10].toFixed(4)} ${d[11].toFixed(4)}`,
      `${d[12].toFixed(4)} ${d[13].toFixed(4)} ${d[14].toFixed(4)} ${d[15].toFixed(4)}`,
    ].join("\n");
  }

  /**
   * Converts the matrix to a plain JavaScript array.
   *
   * OPTIMIZATION: Creates new array from Float32Array.
   *
   * @returns Array containing all 16 matrix elements in row-major order
   */
  toArray(): number[] {
    return Array.from(this.data);
  }

  /**
   * Custom JSON serialization method (used by PRFEncoder).
   *
   * @returns Array representation of the matrix
   */
  __json__(): number[] {
    return this.toArray();
  }

  /**
   * Standard JSON serialization method (used by JSON.stringify).
   *
   * @returns Array representation of the matrix
   */
  toJSON(): number[] {
    return this.__json__();
  }

  /**
   * Creates a deep copy of this matrix.
   *
   * OPTIMIZATION: Direct Float32Array copy.
   *
   * @returns New matrix with the same elements
   */
  clone(): Matrix4 {
    const mat = new Matrix4();
    mat.data.set(this.data);
    return mat;
  }
}
