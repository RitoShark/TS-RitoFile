import { JsonSerializable } from "../core/json-encoder";
import { Vector } from "./vector";

/**
 * Optimized Axis-Aligned Bounding Box (AABB) class.
 *
 * OPTIMIZATIONS:
 * - Uses Float32Array for internal storage (memory efficient, cache-friendly)
 * - Provides optimized bounds calculation methods
 * - Batch operations for processing multiple bounding boxes
 * - Fast containment and intersection tests
 *
 * BACKWARD COMPATIBILITY:
 * - Maintains min_vec and max_vec property accessors
 * - All existing APIs preserved
 * - Constructor signature unchanged
 */
export class BoundingBox implements JsonSerializable {
  /**
   * Internal typed array storage for min and max points.
   * Layout: [min.x, min.y, min.z, max.x, max.y, max.z]
   *
   * Float32Array provides:
   * - 50% memory reduction vs regular arrays
   * - Better CPU cache utilization (contiguous memory)
   * - Faster arithmetic operations
   */
  private data: Float32Array;

  // ============================================================================
  // Property Accessors (Backward Compatibility)
  // ============================================================================

  /**
   * Minimum corner of the bounding box.
   * Returns a Vector instance for backward compatibility.
   */
  get min_vec(): Vector {
    return new Vector(this.data[0], this.data[1], this.data[2]);
  }

  set min_vec(value: Vector) {
    this.data[0] = value.x;
    this.data[1] = value.y;
    this.data[2] = value.z!;
  }

  /**
   * Maximum corner of the bounding box.
   * Returns a Vector instance for backward compatibility.
   */
  get max_vec(): Vector {
    return new Vector(this.data[3], this.data[4], this.data[5]);
  }

  set max_vec(value: Vector) {
    this.data[3] = value.x;
    this.data[4] = value.y;
    this.data[5] = value.z!;
  }

  // ============================================================================
  // Constructor
  // ============================================================================

  /**
   * Creates a new axis-aligned bounding box.
   *
   * @param min_vec - Minimum corner (bottom-left-back)
   * @param max_vec - Maximum corner (top-right-front)
   */
  constructor(min_vec: Vector, max_vec: Vector) {
    // Store min and max in contiguous Float32Array for cache efficiency
    this.data = new Float32Array([
      min_vec.x,
      min_vec.y,
      min_vec.z!,
      max_vec.x,
      max_vec.y,
      max_vec.z!,
    ]);
  }

  // ============================================================================
  // Static Factory Methods
  // ============================================================================

  /**
   * Creates an empty bounding box (min = +Infinity, max = -Infinity).
   * Useful as a starting point for expanding to fit points.
   */
  static empty(): BoundingBox {
    return new BoundingBox(
      new Vector(Infinity, Infinity, Infinity),
      new Vector(-Infinity, -Infinity, -Infinity),
    );
  }

  /**
   * Creates a bounding box from a center point and half-extents.
   *
   * @param center - Center point of the box
   * @param halfExtents - Half-size in each dimension
   * @returns New bounding box
   */
  static fromCenterAndExtents(
    center: Vector,
    halfExtents: Vector,
  ): BoundingBox {
    return new BoundingBox(
      new Vector(
        center.x - halfExtents.x,
        center.y - halfExtents.y,
        center.z! - halfExtents.z!,
      ),
      new Vector(
        center.x + halfExtents.x,
        center.y + halfExtents.y,
        center.z! + halfExtents.z!,
      ),
    );
  }

  /**
   * Creates a bounding box that encompasses all given points.
   *
   * OPTIMIZATION: Single pass through points, direct Float32Array access.
   *
   * @param points - Array of points to bound
   * @returns Bounding box containing all points
   */
  static fromPoints(points: Vector[]): BoundingBox {
    if (points.length === 0) {
      return BoundingBox.empty();
    }

    // Initialize with first point
    let minX = points[0].x,
      minY = points[0].y,
      minZ = points[0].z!;
    let maxX = points[0].x,
      maxY = points[0].y,
      maxZ = points[0].z!;

    // Single pass to find min/max
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.z! < minZ) minZ = p.z!;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      if (p.z! > maxZ) maxZ = p.z!;
    }

    return new BoundingBox(
      new Vector(minX, minY, minZ),
      new Vector(maxX, maxY, maxZ),
    );
  }

  // ============================================================================
  // Bounds Calculation Methods (OPTIMIZATION: Direct Float32Array access)
  // ============================================================================

  /**
   * Gets the center point of the bounding box.
   *
   * OPTIMIZATION: Direct Float32Array access, no intermediate allocations.
   *
   * @returns Center point
   */
  getCenter(): Vector {
    return new Vector(
      (this.data[0] + this.data[3]) * 0.5,
      (this.data[1] + this.data[4]) * 0.5,
      (this.data[2] + this.data[5]) * 0.5,
    );
  }

  /**
   * Gets the size (extents) of the bounding box.
   *
   * OPTIMIZATION: Direct Float32Array access.
   *
   * @returns Size vector (width, height, depth)
   */
  getSize(): Vector {
    return new Vector(
      this.data[3] - this.data[0],
      this.data[4] - this.data[1],
      this.data[5] - this.data[2],
    );
  }

  /**
   * Gets the half-extents of the bounding box.
   *
   * OPTIMIZATION: Direct Float32Array access, combined calculation.
   *
   * @returns Half-size vector
   */
  getHalfExtents(): Vector {
    return new Vector(
      (this.data[3] - this.data[0]) * 0.5,
      (this.data[4] - this.data[1]) * 0.5,
      (this.data[5] - this.data[2]) * 0.5,
    );
  }

  /**
   * Gets the volume of the bounding box.
   *
   * OPTIMIZATION: Direct Float32Array access, single calculation.
   *
   * @returns Volume (width * height * depth)
   */
  getVolume(): number {
    return (
      (this.data[3] - this.data[0]) *
      (this.data[4] - this.data[1]) *
      (this.data[5] - this.data[2])
    );
  }

  /**
   * Gets the surface area of the bounding box.
   *
   * OPTIMIZATION: Direct Float32Array access, optimized calculation.
   *
   * @returns Surface area
   */
  getSurfaceArea(): number {
    const dx = this.data[3] - this.data[0];
    const dy = this.data[4] - this.data[1];
    const dz = this.data[5] - this.data[2];
    return 2.0 * (dx * dy + dy * dz + dz * dx);
  }

  // ============================================================================
  // Containment and Intersection Tests
  // ============================================================================

  /**
   * Tests if a point is contained within the bounding box.
   *
   * OPTIMIZATION: Direct Float32Array access, early exit on first failure.
   *
   * @param point - Point to test
   * @returns True if point is inside or on the boundary
   */
  containsPoint(point: Vector): boolean {
    return (
      point.x >= this.data[0] &&
      point.x <= this.data[3] &&
      point.y >= this.data[1] &&
      point.y <= this.data[4] &&
      point.z! >= this.data[2] &&
      point.z! <= this.data[5]
    );
  }

  /**
   * Tests if another bounding box is fully contained within this one.
   *
   * OPTIMIZATION: Direct Float32Array access, early exit.
   *
   * @param other - Bounding box to test
   * @returns True if other is fully contained
   */
  containsBox(other: BoundingBox): boolean {
    return (
      other.data[0] >= this.data[0] &&
      other.data[3] <= this.data[3] &&
      other.data[1] >= this.data[1] &&
      other.data[4] <= this.data[4] &&
      other.data[2] >= this.data[2] &&
      other.data[5] <= this.data[5]
    );
  }

  /**
   * Tests if this bounding box intersects with another.
   *
   * OPTIMIZATION: Direct Float32Array access, early exit on separation.
   * Uses separating axis theorem (SAT) for AABB intersection.
   *
   * @param other - Bounding box to test
   * @returns True if boxes intersect or touch
   */
  intersects(other: BoundingBox): boolean {
    // Boxes intersect if they overlap on all three axes
    return (
      this.data[0] <= other.data[3] &&
      this.data[3] >= other.data[0] &&
      this.data[1] <= other.data[4] &&
      this.data[4] >= other.data[1] &&
      this.data[2] <= other.data[5] &&
      this.data[5] >= other.data[2]
    );
  }

  // ============================================================================
  // Expansion and Merging Operations
  // ============================================================================

  /**
   * Expands this bounding box to include a point (modifies in-place).
   *
   * OPTIMIZATION: Direct Float32Array manipulation, no allocations.
   *
   * @param point - Point to include
   * @returns This bounding box (for method chaining)
   */
  expandToIncludePoint(point: Vector): this {
    if (point.x < this.data[0]) this.data[0] = point.x;
    if (point.y < this.data[1]) this.data[1] = point.y;
    if (point.z! < this.data[2]) this.data[2] = point.z!;
    if (point.x > this.data[3]) this.data[3] = point.x;
    if (point.y > this.data[4]) this.data[4] = point.y;
    if (point.z! > this.data[5]) this.data[5] = point.z!;
    return this;
  }

  /**
   * Expands this bounding box to include another box (modifies in-place).
   *
   * OPTIMIZATION: Direct Float32Array manipulation, no allocations.
   *
   * @param other - Bounding box to include
   * @returns This bounding box (for method chaining)
   */
  expandToIncludeBox(other: BoundingBox): this {
    if (other.data[0] < this.data[0]) this.data[0] = other.data[0];
    if (other.data[1] < this.data[1]) this.data[1] = other.data[1];
    if (other.data[2] < this.data[2]) this.data[2] = other.data[2];
    if (other.data[3] > this.data[3]) this.data[3] = other.data[3];
    if (other.data[4] > this.data[4]) this.data[4] = other.data[4];
    if (other.data[5] > this.data[5]) this.data[5] = other.data[5];
    return this;
  }

  /**
   * Creates a new bounding box that is the union of this and another box.
   *
   * OPTIMIZATION: Direct Float32Array access, single allocation.
   *
   * @param other - Bounding box to merge with
   * @returns New bounding box containing both boxes
   */
  merge(other: BoundingBox): BoundingBox {
    return new BoundingBox(
      new Vector(
        Math.min(this.data[0], other.data[0]),
        Math.min(this.data[1], other.data[1]),
        Math.min(this.data[2], other.data[2]),
      ),
      new Vector(
        Math.max(this.data[3], other.data[3]),
        Math.max(this.data[4], other.data[4]),
        Math.max(this.data[5], other.data[5]),
      ),
    );
  }

  // ============================================================================
  // Batch Operations (OPTIMIZATION: Process multiple boxes efficiently)
  // ============================================================================

  /**
   * Computes a bounding box that encompasses all given bounding boxes.
   *
   * OPTIMIZATION: Single pass, direct Float32Array access, minimal allocations.
   *
   * @param boxes - Array of bounding boxes to merge
   * @returns Bounding box containing all input boxes
   */
  static mergeBatch(boxes: BoundingBox[]): BoundingBox {
    if (boxes.length === 0) {
      return BoundingBox.empty();
    }

    // Initialize with first box
    let minX = boxes[0].data[0],
      minY = boxes[0].data[1],
      minZ = boxes[0].data[2];
    let maxX = boxes[0].data[3],
      maxY = boxes[0].data[4],
      maxZ = boxes[0].data[5];

    // Single pass to find overall min/max
    for (let i = 1; i < boxes.length; i++) {
      const box = boxes[i];
      if (box.data[0] < minX) minX = box.data[0];
      if (box.data[1] < minY) minY = box.data[1];
      if (box.data[2] < minZ) minZ = box.data[2];
      if (box.data[3] > maxX) maxX = box.data[3];
      if (box.data[4] > maxY) maxY = box.data[4];
      if (box.data[5] > maxZ) maxZ = box.data[5];
    }

    return new BoundingBox(
      new Vector(minX, minY, minZ),
      new Vector(maxX, maxY, maxZ),
    );
  }

  /**
   * Computes bounding boxes for multiple point arrays in batch.
   *
   * OPTIMIZATION: Batch processing reduces overhead, efficient for large datasets.
   * Useful for computing bounds for multiple meshes or objects.
   *
   * @param pointArrays - Array of point arrays
   * @returns Array of bounding boxes, one for each point array
   */
  static fromPointsBatch(pointArrays: Vector[][]): BoundingBox[] {
    return pointArrays.map((points) => BoundingBox.fromPoints(points));
  }

  /**
   * Tests if a point is contained in any of the given bounding boxes.
   *
   * OPTIMIZATION: Early exit on first match, efficient for spatial queries.
   *
   * @param point - Point to test
   * @param boxes - Array of bounding boxes
   * @returns True if point is in any box
   */
  static pointInAnyBox(point: Vector, boxes: BoundingBox[]): boolean {
    for (const box of boxes) {
      if (box.containsPoint(point)) {
        return true;
      }
    }
    return false;
  }

  // ============================================================================
  // Serialization Methods (Backward Compatibility)
  // ============================================================================

  /**
   * Converts the bounding box to a string representation.
   *
   * @returns String with min and max coordinates
   */
  toString(): string {
    return `${this.data[0]}, ${this.data[1]}, ${this.data[2]} ${this.data[3]}, ${this.data[4]}, ${this.data[5]}`;
  }

  /**
   * Standard JSON serialization method.
   *
   * @returns Object with min_vec and max_vec arrays
   */
  toJSON(): { min_vec: number[]; max_vec: number[] } {
    return {
      min_vec: [this.data[0], this.data[1], this.data[2]],
      max_vec: [this.data[3], this.data[4], this.data[5]],
    };
  }

  /**
   * Creates a deep copy of this bounding box.
   *
   * @returns New bounding box with the same bounds
   */
  clone(): BoundingBox {
    return new BoundingBox(
      new Vector(this.data[0], this.data[1], this.data[2]),
      new Vector(this.data[3], this.data[4], this.data[5]),
    );
  }
}
