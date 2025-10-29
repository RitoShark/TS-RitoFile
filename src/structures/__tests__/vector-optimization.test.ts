import { Vector } from "../vector";

describe("Vector Optimization Tests", () => {
  // ============================================================================
  // Mathematical Correctness Tests
  // ============================================================================

  describe("Mathematical Correctness", () => {
    test("2D vector operations", () => {
      const v1 = new Vector(3, 4);
      const v2 = new Vector(1, 2);

      // Addition
      const sum = v1.add(v2);
      expect(sum.x).toBe(4);
      expect(sum.y).toBe(6);

      // Subtraction
      const diff = v1.subtract(v2);
      expect(diff.x).toBe(2);
      expect(diff.y).toBe(2);

      // Multiplication
      const scaled = v1.multiply(2);
      expect(scaled.x).toBe(6);
      expect(scaled.y).toBe(8);

      // Division
      const divided = v1.divide(2);
      expect(divided.x).toBe(1.5);
      expect(divided.y).toBe(2);

      // Length
      expect(v1.length()).toBe(5);
      expect(v1.lengthSquared()).toBe(25);

      // Dot product
      expect(v1.dot(v2)).toBe(11); // 3*1 + 4*2 = 11
    });

    test("3D vector operations", () => {
      const v1 = new Vector(1, 2, 3);
      const v2 = new Vector(4, 5, 6);

      // Addition
      const sum = v1.add(v2);
      expect(sum.x).toBe(5);
      expect(sum.y).toBe(7);
      expect(sum.z).toBe(9);

      // Subtraction
      const diff = v1.subtract(v2);
      expect(diff.x).toBe(-3);
      expect(diff.y).toBe(-3);
      expect(diff.z).toBe(-3);

      // Multiplication
      const scaled = v1.multiply(2);
      expect(scaled.x).toBe(2);
      expect(scaled.y).toBe(4);
      expect(scaled.z).toBe(6);

      // Length
      expect(v1.lengthSquared()).toBe(14); // 1 + 4 + 9

      // Dot product
      expect(v1.dot(v2)).toBe(32); // 1*4 + 2*5 + 3*6 = 32

      // Cross product
      const cross = v1.cross(v2);
      expect(cross.x).toBe(-3); // 2*6 - 3*5 = -3
      expect(cross.y).toBe(6); // 3*4 - 1*6 = 6
      expect(cross.z).toBe(-3); // 1*5 - 2*4 = -3
    });

    test("4D vector operations", () => {
      const v1 = new Vector(1, 2, 3, 4);
      const v2 = new Vector(5, 6, 7, 8);

      // Addition
      const sum = v1.add(v2);
      expect(sum.x).toBe(6);
      expect(sum.y).toBe(8);
      expect(sum.z).toBe(10);
      expect(sum.w).toBe(12);

      // Dot product
      expect(v1.dot(v2)).toBe(70); // 1*5 + 2*6 + 3*7 + 4*8 = 70

      // Length squared
      expect(v1.lengthSquared()).toBe(30); // 1 + 4 + 9 + 16
    });

    test("normalization", () => {
      const v = new Vector(3, 4);
      const normalized = v.normalize();

      expect(normalized.length()).toBeCloseTo(1, 5);
      expect(normalized.x).toBeCloseTo(0.6, 5);
      expect(normalized.y).toBeCloseTo(0.8, 5);
    });

    test("zero vector normalization", () => {
      const v = new Vector(0, 0, 0);
      const normalized = v.normalize();

      expect(normalized.x).toBe(0);
      expect(normalized.y).toBe(0);
      expect(normalized.z).toBe(0);
    });

    test("distance calculations", () => {
      const v1 = new Vector(0, 0, 0);
      const v2 = new Vector(3, 4, 0);

      expect(v1.distance(v2)).toBe(5);
      expect(v1.distanceSquared(v2)).toBe(25);
    });

    test("lerp interpolation", () => {
      const v1 = new Vector(0, 0, 0);
      const v2 = new Vector(10, 10, 10);

      const mid = Vector.lerp(v1, v2, 0.5);
      expect(mid.x).toBe(5);
      expect(mid.y).toBe(5);
      expect(mid.z).toBe(5);

      // Edge cases
      const start = Vector.lerp(v1, v2, 0);
      expect(start.x).toBe(0);

      const end = Vector.lerp(v1, v2, 1);
      expect(end.x).toBe(10);
    });
  });

  // ============================================================================
  // In-Place Operations Tests
  // ============================================================================

  describe("In-Place Operations", () => {
    test("addInPlace modifies vector", () => {
      const v1 = new Vector(1, 2, 3);
      const v2 = new Vector(4, 5, 6);

      const result = v1.addInPlace(v2);

      expect(result).toBe(v1); // Returns same instance
      expect(v1.x).toBe(5);
      expect(v1.y).toBe(7);
      expect(v1.z).toBe(9);
    });

    test("subtractInPlace modifies vector", () => {
      const v1 = new Vector(5, 7, 9);
      const v2 = new Vector(1, 2, 3);

      const result = v1.subtractInPlace(v2);

      expect(result).toBe(v1);
      expect(v1.x).toBe(4);
      expect(v1.y).toBe(5);
      expect(v1.z).toBe(6);
    });

    test("multiplyInPlace modifies vector", () => {
      const v = new Vector(1, 2, 3);

      const result = v.multiplyInPlace(2);

      expect(result).toBe(v);
      expect(v.x).toBe(2);
      expect(v.y).toBe(4);
      expect(v.z).toBe(6);
    });

    test("divideInPlace modifies vector", () => {
      const v = new Vector(2, 4, 6);

      const result = v.divideInPlace(2);

      expect(result).toBe(v);
      expect(v.x).toBe(1);
      expect(v.y).toBe(2);
      expect(v.z).toBe(3);
    });

    test("normalizeInPlace modifies vector", () => {
      const v = new Vector(3, 4);

      const result = v.normalizeInPlace();

      expect(result).toBe(v);
      expect(v.length()).toBeCloseTo(1, 5);
      expect(v.x).toBeCloseTo(0.6, 5);
      expect(v.y).toBeCloseTo(0.8, 5);
    });

    test("method chaining works", () => {
      const v = new Vector(1, 2, 3);

      v.multiplyInPlace(2)
        .addInPlace(new Vector(1, 1, 1))
        .normalizeInPlace();

      expect(v.length()).toBeCloseTo(1, 5);
    });
  });

  // ============================================================================
  // Batch Operations Tests
  // ============================================================================

  describe("Batch Operations", () => {
    test("addBatch sums multiple vectors", () => {
      const vectors = [
        new Vector(1, 2, 3),
        new Vector(4, 5, 6),
        new Vector(7, 8, 9),
      ];

      const sum = Vector.addBatch(vectors);

      expect(sum.x).toBe(12);
      expect(sum.y).toBe(15);
      expect(sum.z).toBe(18);
    });

    test("addBatch handles empty array", () => {
      const sum = Vector.addBatch([]);

      expect(sum.x).toBe(0);
      expect(sum.y).toBe(0);
      expect(sum.z).toBe(0);
    });

    test("average computes centroid", () => {
      const vectors = [
        new Vector(0, 0, 0),
        new Vector(10, 10, 10),
        new Vector(20, 20, 20),
      ];

      const avg = Vector.average(vectors);

      expect(avg.x).toBe(10);
      expect(avg.y).toBe(10);
      expect(avg.z).toBe(10);
    });

    test("normalizeBatch normalizes all vectors", () => {
      const vectors = [new Vector(3, 4), new Vector(5, 12), new Vector(8, 15)];

      Vector.normalizeBatch(vectors);

      for (const v of vectors) {
        expect(v.length()).toBeCloseTo(1, 5);
      }
    });
  });

  // ============================================================================
  // Backward Compatibility Tests
  // ============================================================================

  describe("Backward Compatibility", () => {
    test("property accessors work", () => {
      const v = new Vector(1, 2, 3, 4);

      expect(v.x).toBe(1);
      expect(v.y).toBe(2);
      expect(v.z).toBe(3);
      expect(v.w).toBe(4);

      v.x = 10;
      v.y = 20;
      v.z = 30;
      v.w = 40;

      expect(v.x).toBe(10);
      expect(v.y).toBe(20);
      expect(v.z).toBe(30);
      expect(v.w).toBe(40);
    });

    test("2D vector has no z/w", () => {
      const v = new Vector(1, 2);

      expect(v.z).toBeUndefined();
      expect(v.w).toBeUndefined();
    });

    test("3D vector has no w", () => {
      const v = new Vector(1, 2, 3);

      expect(v.z).toBe(3);
      expect(v.w).toBeUndefined();
    });

    test("toString formats correctly", () => {
      const v2d = new Vector(1.23456, 2.34567);
      expect(v2d.toString()).toBe("1.2346 2.3457");

      const v3d = new Vector(1.23456, 2.34567, 3.45678);
      expect(v3d.toString()).toBe("1.2346 2.3457 3.4568");
    });

    test("toArray converts correctly", () => {
      const v2d = new Vector(1, 2);
      expect(v2d.toArray()).toEqual([1, 2]);

      const v3d = new Vector(1, 2, 3);
      expect(v3d.toArray()).toEqual([1, 2, 3]);

      const v4d = new Vector(1, 2, 3, 4);
      expect(v4d.toArray()).toEqual([1, 2, 3, 4]);
    });

    test("JSON serialization works", () => {
      const v = new Vector(1, 2, 3);

      expect(v.__json__()).toEqual([1, 2, 3]);
      expect(v.toJSON()).toEqual([1, 2, 3]);
      expect(JSON.stringify(v)).toBe("[1,2,3]");
    });

    test("clone creates independent copy", () => {
      const v1 = new Vector(1, 2, 3);
      const v2 = v1.clone();

      expect(v2.x).toBe(1);
      expect(v2.y).toBe(2);
      expect(v2.z).toBe(3);

      v1.x = 10;
      expect(v2.x).toBe(1); // v2 should not change
    });

    test("static factory methods work", () => {
      const zero2d = Vector.zero(2);
      expect(zero2d.x).toBe(0);
      expect(zero2d.y).toBe(0);
      expect(zero2d.z).toBeUndefined();

      const zero3d = Vector.zero(3);
      expect(zero3d.z).toBe(0);

      const one3d = Vector.one(3);
      expect(one3d.x).toBe(1);
      expect(one3d.y).toBe(1);
      expect(one3d.z).toBe(1);
    });
  });

  // ============================================================================
  // Export Compatibility Tests
  // ============================================================================

  describe("Export Compatibility", () => {
    test("Vector class is exported", () => {
      expect(Vector).toBeDefined();
      expect(typeof Vector).toBe("function");
    });

    test("can create instances", () => {
      const v = new Vector(1, 2, 3);
      expect(v).toBeInstanceOf(Vector);
    });

    test("all methods are accessible", () => {
      const v = new Vector(1, 2, 3);

      expect(typeof v.add).toBe("function");
      expect(typeof v.subtract).toBe("function");
      expect(typeof v.multiply).toBe("function");
      expect(typeof v.divide).toBe("function");
      expect(typeof v.normalize).toBe("function");
      expect(typeof v.addInPlace).toBe("function");
      expect(typeof v.subtractInPlace).toBe("function");
      expect(typeof v.multiplyInPlace).toBe("function");
      expect(typeof v.divideInPlace).toBe("function");
      expect(typeof v.normalizeInPlace).toBe("function");
      expect(typeof v.dot).toBe("function");
      expect(typeof v.cross).toBe("function");
      expect(typeof v.length).toBe("function");
      expect(typeof v.lengthSquared).toBe("function");
      expect(typeof v.distance).toBe("function");
      expect(typeof v.distanceSquared).toBe("function");
      expect(typeof v.toString).toBe("function");
      expect(typeof v.toArray).toBe("function");
      expect(typeof v.clone).toBe("function");
    });

    test("static methods are accessible", () => {
      expect(typeof Vector.zero).toBe("function");
      expect(typeof Vector.one).toBe("function");
      expect(typeof Vector.lerp).toBe("function");
      expect(typeof Vector.addBatch).toBe("function");
      expect(typeof Vector.average).toBe("function");
      expect(typeof Vector.normalizeBatch).toBe("function");
    });
  });
});
