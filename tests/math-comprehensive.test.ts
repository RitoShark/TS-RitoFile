import { describe, it, expect } from 'vitest';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';

describe('Mathematical Structures - Comprehensive Python Compatibility', () => {
  describe('Vector comprehensive tests', () => {
    it('should handle all constructor variations like Python', () => {
      // Test 2D vector
      const vec2 = new Vector(1, 2);
      expect(vec2.x).toBe(1);
      expect(vec2.y).toBe(2);
      expect(vec2.z).toBeUndefined();
      expect(vec2.w).toBeUndefined();
      
      // Test 3D vector
      const vec3 = new Vector(1, 2, 3);
      expect(vec3.x).toBe(1);
      expect(vec3.y).toBe(2);
      expect(vec3.z).toBe(3);
      expect(vec3.w).toBeUndefined();
      
      // Test 4D vector
      const vec4 = new Vector(1, 2, 3, 4);
      expect(vec4.x).toBe(1);
      expect(vec4.y).toBe(2);
      expect(vec4.z).toBe(3);
      expect(vec4.w).toBe(4);
      
      // Test default constructor
      const vecDefault = new Vector();
      expect(vecDefault.x).toBe(0);
      expect(vecDefault.y).toBe(0);
      expect(vecDefault.z).toBeUndefined();
      expect(vecDefault.w).toBeUndefined();
    });

    it('should iterate correctly matching Python __iter__', () => {
      const vec2 = new Vector(1, 2);
      const vec3 = new Vector(1, 2, 3);
      const vec4 = new Vector(1, 2, 3, 4);
      
      expect(Array.from(vec2)).toEqual([1, 2]);
      expect(Array.from(vec3)).toEqual([1, 2, 3]);
      expect(Array.from(vec4)).toEqual([1, 2, 3, 4]);
      
      // Test with for...of loop
      const vec3Values = [];
      for (const value of vec3) {
        vec3Values.push(value);
      }
      expect(vec3Values).toEqual([1, 2, 3]);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const vec2 = new Vector(1.5, 2.5);
      const vec3 = new Vector(1.5, 2.5, 3.5);
      const vec4 = new Vector(1.5, 2.5, 3.5, 4.5);
      
      expect(vec2.toJSON()).toEqual([1.5, 2.5]);
      expect(vec3.toJSON()).toEqual([1.5, 2.5, 3.5]);
      expect(vec4.toJSON()).toEqual([1.5, 2.5, 3.5, 4.5]);
    });

    it('should handle string representation like Python __str__', () => {
      const vec2 = new Vector(1, 2);
      const vec3 = new Vector(1, 2, 3);
      const vec4 = new Vector(1, 2, 3, 4);
      
      expect(vec2.toString()).toBe('1, 2');
      expect(vec3.toString()).toBe('1, 2, 3');
      expect(vec4.toString()).toBe('1, 2, 3, 4');
      
      // Test with decimal values
      const vecFloat = new Vector(1.5, 2.7, 3.14159);
      expect(vecFloat.toString()).toBe('1.5, 2.7, 3.14159');
    });

    it('should perform lerp correctly matching Python implementation', () => {
      const vec1 = new Vector(0, 0, 0);
      const vec2 = new Vector(10, 10, 10);
      
      // Test basic lerp
      const result = Vector.lerp(vec1, vec2, 0.5);
      expect(result.x).toBe(5);
      expect(result.y).toBe(5);
      expect(result.z).toBe(5);
      
      // Test edge cases with early returns
      expect(Vector.lerp(vec1, vec2, 0.001)).toBe(vec1);
      expect(Vector.lerp(vec1, vec2, 0.999)).toBe(vec2);
      
      // Test t=0 and t=1
      const result0 = Vector.lerp(vec1, vec2, 0);
      expect(result0.x).toBe(0);
      expect(result0.y).toBe(0);
      expect(result0.z).toBe(0);
      
      const result1 = Vector.lerp(vec1, vec2, 1);
      expect(result1.x).toBe(10);
      expect(result1.y).toBe(10);
      expect(result1.z).toBe(10);
      
      // Test with 2D vectors
      const vec2D1 = new Vector(0, 0);
      const vec2D2 = new Vector(4, 6);
      const result2D = Vector.lerp(vec2D1, vec2D2, 0.25);
      expect(result2D.x).toBe(1);
      expect(result2D.y).toBe(1.5);
      expect(result2D.z).toBeUndefined();
    });

    it('should handle mathematical operations with precision', () => {
      const vec1 = new Vector(1.0000001, 2.0000001, 3.0000001);
      const vec2 = new Vector(1.0000002, 2.0000002, 3.0000002);
      
      // Test that very small differences are handled correctly
      const lerp = Vector.lerp(vec1, vec2, 0.5);
      expect(lerp.x).toBeCloseTo(1.00000015, 8);
      expect(lerp.y).toBeCloseTo(2.00000015, 8);
      expect(lerp.z).toBeCloseTo(3.00000015, 8);
    });

    it('should handle negative values correctly', () => {
      const vec1 = new Vector(-5, -10, -15);
      const vec2 = new Vector(5, 10, 15);
      
      const lerp = Vector.lerp(vec1, vec2, 0.5);
      expect(lerp.x).toBe(0);
      expect(lerp.y).toBe(0);
      expect(lerp.z).toBe(0);
      
      expect(vec1.toString()).toBe('-5, -10, -15');
    });

    it('should handle mixed dimension vectors in lerp', () => {
      const vec2D = new Vector(0, 0);
      const vec3D = new Vector(10, 10, 10);
      
      // Should handle mixed dimensions gracefully
      const result = Vector.lerp(vec2D, vec3D, 0.5);
      expect(result.x).toBe(5);
      expect(result.y).toBe(5);
      expect(result.z).toBe(5); // Should interpolate z even if first vector doesn't have it
    });
  });

  describe('Quaternion comprehensive tests', () => {
    it('should handle constructor correctly like Python', () => {
      const quat = new Quaternion(1, 2, 3, 4);
      expect(quat.x).toBe(1);
      expect(quat.y).toBe(2);
      expect(quat.z).toBe(3);
      expect(quat.w).toBe(4);
      
      // Test default constructor (identity quaternion)
      const quatDefault = new Quaternion();
      expect(quatDefault.x).toBe(0);
      expect(quatDefault.y).toBe(0);
      expect(quatDefault.z).toBe(0);
      expect(quatDefault.w).toBe(1);
    });

    it('should iterate correctly matching Python __iter__', () => {
      const quat = new Quaternion(1, 2, 3, 4);
      expect(Array.from(quat)).toEqual([1, 2, 3, 4]);
      
      // Test with for...of loop
      const values = [];
      for (const value of quat) {
        values.push(value);
      }
      expect(values).toEqual([1, 2, 3, 4]);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const quat = new Quaternion(0.5, 0.5, 0.5, 0.5);
      expect(quat.toJSON()).toEqual([0.5, 0.5, 0.5, 0.5]);
      
      const quatFloat = new Quaternion(0.1, 0.2, 0.3, 0.4);
      expect(quatFloat.toJSON()).toEqual([0.1, 0.2, 0.3, 0.4]);
    });

    it('should handle string representation like Python __str__', () => {
      const quat = new Quaternion(1, 2, 3, 4);
      expect(quat.toString()).toBe('1, 2, 3, 4');
      
      const quatFloat = new Quaternion(0.1, 0.2, 0.3, 0.4);
      expect(quatFloat.toString()).toBe('0.1, 0.2, 0.3, 0.4');
    });

    it('should multiply correctly matching Python __mul__', () => {
      const quat = new Quaternion(1, 2, 3, 4);
      const result = quat.multiply(2);
      
      expect(result.x).toBe(2);
      expect(result.y).toBe(4);
      expect(result.z).toBe(6);
      expect(result.w).toBe(8);
      
      // Test with decimal multiplier
      const result2 = quat.multiply(0.5);
      expect(result2.x).toBe(0.5);
      expect(result2.y).toBe(1);
      expect(result2.z).toBe(1.5);
      expect(result2.w).toBe(2);
      
      // Test with negative multiplier
      const result3 = quat.multiply(-1);
      expect(result3.x).toBe(-1);
      expect(result3.y).toBe(-2);
      expect(result3.z).toBe(-3);
      expect(result3.w).toBe(-4);
    });

    it('should perform slerp correctly matching Python implementation', () => {
      // Test identity to 90-degree rotation
      const quat1 = new Quaternion(0, 0, 0, 1);
      const quat2 = new Quaternion(0, 0, 0.7071067811865476, 0.7071067811865476);
      const result = Quaternion.slerp(quat1, quat2, 0.5);
      
      // Should be approximately halfway between the quaternions
      expect(result.w).toBeCloseTo(0.9238795325112867, 10);
      expect(result.z).toBeCloseTo(0.3826834323650898, 10);
      expect(result.x).toBeCloseTo(0, 10);
      expect(result.y).toBeCloseTo(0, 10);
      
      // Test edge cases
      expect(Quaternion.slerp(quat1, quat2, 0)).toEqual(quat1);
      expect(Quaternion.slerp(quat1, quat2, 1)).toEqual(quat2);
      
      // Test with t=0.001 and t=0.999 (should return original quaternions)
      expect(Quaternion.slerp(quat1, quat2, 0.001)).toBe(quat1);
      expect(Quaternion.slerp(quat1, quat2, 0.999)).toBe(quat2);
    });

    it('should handle slerp with identical quaternions', () => {
      const quat = new Quaternion(0, 0, 0, 1);
      const result = Quaternion.slerp(quat, quat, 0.5);
      
      expect(result).toBe(quat);
    });

    it('should handle slerp with opposite quaternions', () => {
      const quat1 = new Quaternion(0, 0, 0, 1);
      const quat2 = new Quaternion(0, 0, 0, -1);
      
      const result = Quaternion.slerp(quat1, quat2, 0.5);
      
      // Should handle the 180-degree case correctly
      expect(result.w).toBeCloseTo(0, 5);
      // One of x, y, z should be non-zero to represent the 90-degree rotation
      const magnitude = Math.sqrt(result.x * result.x + result.y * result.y + result.z * result.z);
      expect(magnitude).toBeCloseTo(1, 5);
    });

    it('should maintain unit quaternion property in slerp', () => {
      const quat1 = new Quaternion(0.1, 0.2, 0.3, 0.9);
      const quat2 = new Quaternion(0.4, 0.5, 0.6, 0.5);
      
      // Normalize input quaternions
      const len1 = Math.sqrt(quat1.x * quat1.x + quat1.y * quat1.y + quat1.z * quat1.z + quat1.w * quat1.w);
      const len2 = Math.sqrt(quat2.x * quat2.x + quat2.y * quat2.y + quat2.z * quat2.z + quat2.w * quat2.w);
      
      quat1.x /= len1; quat1.y /= len1; quat1.z /= len1; quat1.w /= len1;
      quat2.x /= len2; quat2.y /= len2; quat2.z /= len2; quat2.w /= len2;
      
      const result = Quaternion.slerp(quat1, quat2, 0.5);
      
      // Result should be unit quaternion
      const resultLen = Math.sqrt(result.x * result.x + result.y * result.y + result.z * result.z + result.w * result.w);
      expect(resultLen).toBeCloseTo(1, 10);
    });
  });

  describe('Matrix4 comprehensive tests', () => {
    it('should handle constructor correctly like Python', () => {
      // Test identity matrix (default)
      const mat = new Matrix4();
      expect(mat.getItem(0)).toBe(1);  // m00
      expect(mat.getItem(5)).toBe(1);  // m11
      expect(mat.getItem(10)).toBe(1); // m22
      expect(mat.getItem(15)).toBe(1); // m33
      expect(mat.getItem(1)).toBe(0);  // m01
      expect(mat.getItem(4)).toBe(0);  // m10
      
      // Test custom matrix
      const customMat = new Matrix4(
        1, 2, 3, 4,
        5, 6, 7, 8,
        9, 10, 11, 12,
        13, 14, 15, 16
      );
      
      for (let i = 0; i < 16; i++) {
        expect(customMat.getItem(i)).toBe(i + 1);
      }
    });

    it('should iterate correctly matching Python __iter__', () => {
      const mat = new Matrix4(
        1, 2, 3, 4,
        5, 6, 7, 8,
        9, 10, 11, 12,
        13, 14, 15, 16
      );
      
      const values = Array.from(mat);
      expect(values).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
      
      // Test with for...of loop
      const iterValues = [];
      for (const value of mat) {
        iterValues.push(value);
      }
      expect(iterValues).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const mat = new Matrix4();
      expect(mat.toJSON()).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      
      const customMat = new Matrix4(
        1, 2, 3, 4,
        5, 6, 7, 8,
        9, 10, 11, 12,
        13, 14, 15, 16
      );
      expect(customMat.toJSON()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    });

    it('should handle getItem/setItem correctly matching Python __getitem__/__setitem__', () => {
      const mat = new Matrix4();
      
      // Test getItem
      expect(mat.getItem(0)).toBe(1);   // m00
      expect(mat.getItem(5)).toBe(1);   // m11
      expect(mat.getItem(10)).toBe(1);  // m22
      expect(mat.getItem(15)).toBe(1);  // m33
      expect(mat.getItem(1)).toBe(0);   // m01
      
      // Test setItem
      mat.setItem(0, 5);
      expect(mat.getItem(0)).toBe(5);
      
      mat.setItem(15, 10);
      expect(mat.getItem(15)).toBe(10);
      
      mat.setItem(7, 3.14159);
      expect(mat.getItem(7)).toBeCloseTo(3.14159, 5);
      
      // Test bounds checking
      expect(() => mat.getItem(-1)).toThrow();
      expect(() => mat.getItem(16)).toThrow();
      expect(() => mat.setItem(-1, 0)).toThrow();
      expect(() => mat.setItem(16, 0)).toThrow();
    });

    it('should decompose correctly matching Python implementation', () => {
      // Test identity matrix decomposition
      const mat = new Matrix4();
      const [translate, rotate, scale] = mat.decompose();
      
      expect(translate.x).toBeCloseTo(0, 10);
      expect(translate.y).toBeCloseTo(0, 10);
      expect(translate.z).toBeCloseTo(0, 10);
      
      expect(scale.x).toBeCloseTo(1, 10);
      expect(scale.y).toBeCloseTo(1, 10);
      expect(scale.z).toBeCloseTo(1, 10);
      
      expect(rotate.w).toBeCloseTo(1, 10);
      expect(rotate.x).toBeCloseTo(0, 10);
      expect(rotate.y).toBeCloseTo(0, 10);
      expect(rotate.z).toBeCloseTo(0, 10);
      
      // Test translation matrix
      const transMat = new Matrix4();
      transMat.setItem(3, 5);   // tx
      transMat.setItem(7, 10);  // ty
      transMat.setItem(11, 15); // tz
      
      const [translate2, rotate2, scale2] = transMat.decompose();
      expect(translate2.x).toBeCloseTo(5, 10);
      expect(translate2.y).toBeCloseTo(10, 10);
      expect(translate2.z).toBeCloseTo(15, 10);
      
      expect(scale2.x).toBeCloseTo(1, 10);
      expect(scale2.y).toBeCloseTo(1, 10);
      expect(scale2.z).toBeCloseTo(1, 10);
      
      // Test scale matrix
      const scaleMat = new Matrix4();
      scaleMat.setItem(0, 2);   // sx
      scaleMat.setItem(5, 3);   // sy
      scaleMat.setItem(10, 4);  // sz
      
      const [translate3, rotate3, scale3] = scaleMat.decompose();
      expect(translate3.x).toBeCloseTo(0, 10);
      expect(translate3.y).toBeCloseTo(0, 10);
      expect(translate3.z).toBeCloseTo(0, 10);
      
      expect(scale3.x).toBeCloseTo(2, 10);
      expect(scale3.y).toBeCloseTo(3, 10);
      expect(scale3.z).toBeCloseTo(4, 10);
    });

    it('should handle complex transformation matrices', () => {
      // Create a matrix with translation, rotation, and scale
      const mat = new Matrix4(
        2, 0, 0, 5,    // Scale X=2, Translate X=5
        0, 3, 0, 10,   // Scale Y=3, Translate Y=10
        0, 0, 4, 15,   // Scale Z=4, Translate Z=15
        0, 0, 0, 1
      );
      
      const [translate, rotate, scale] = mat.decompose();
      
      expect(translate.x).toBeCloseTo(5, 5);
      expect(translate.y).toBeCloseTo(10, 5);
      expect(translate.z).toBeCloseTo(15, 5);
      
      expect(scale.x).toBeCloseTo(2, 5);
      expect(scale.y).toBeCloseTo(3, 5);
      expect(scale.z).toBeCloseTo(4, 5);
      
      // Rotation should be identity for this axis-aligned matrix
      expect(rotate.w).toBeCloseTo(1, 5);
      expect(Math.abs(rotate.x)).toBeLessThan(0.001);
      expect(Math.abs(rotate.y)).toBeLessThan(0.001);
      expect(Math.abs(rotate.z)).toBeLessThan(0.001);
    });

    it('should handle negative scale correctly', () => {
      const mat = new Matrix4(
        -1, 0, 0, 0,
        0, -2, 0, 0,
        0, 0, -3, 0,
        0, 0, 0, 1
      );
      
      const [translate, rotate, scale] = mat.decompose();
      
      expect(translate.x).toBeCloseTo(0, 10);
      expect(translate.y).toBeCloseTo(0, 10);
      expect(translate.z).toBeCloseTo(0, 10);
      
      // Should handle negative scales
      expect(Math.abs(scale.x)).toBeCloseTo(1, 5);
      expect(Math.abs(scale.y)).toBeCloseTo(2, 5);
      expect(Math.abs(scale.z)).toBeCloseTo(3, 5);
    });
  });

  describe('BoundingBox comprehensive tests', () => {
    it('should use snake_case properties matching Python', () => {
      const min = new Vector(0, 0, 0);
      const max = new Vector(1, 1, 1);
      const bbox = new BoundingBox(min, max);
      
      expect(bbox.min_vec).toBe(min);
      expect(bbox.max_vec).toBe(max);
      
      // Verify no camelCase properties exist
      expect('minVec' in bbox).toBe(false);
      expect('maxVec' in bbox).toBe(false);
    });

    it('should format toString correctly matching Python', () => {
      const min = new Vector(0, 0, 0);
      const max = new Vector(1, 1, 1);
      const bbox = new BoundingBox(min, max);
      
      expect(bbox.toString()).toBe('0, 0, 0 1, 1, 1');
      
      // Test with decimal values
      const min2 = new Vector(1.5, 2.7, 3.14159);
      const max2 = new Vector(4.2, 5.8, 6.28318);
      const bbox2 = new BoundingBox(min2, max2);
      
      expect(bbox2.toString()).toBe('1.5, 2.7, 3.14159 4.2, 5.8, 6.28318');
    });

    it('should serialize to JSON correctly', () => {
      const min = new Vector(0, 0, 0);
      const max = new Vector(1, 1, 1);
      const bbox = new BoundingBox(min, max);
      
      const json = bbox.toJSON();
      expect(json).toEqual({
        min_vec: [0, 0, 0],
        max_vec: [1, 1, 1]
      });
    });

    it('should handle 2D bounding boxes', () => {
      const min = new Vector(0, 0);
      const max = new Vector(1, 1);
      const bbox = new BoundingBox(min, max);
      
      expect(bbox.toString()).toBe('0, 0 1, 1');
      
      const json = bbox.toJSON();
      expect(json).toEqual({
        min_vec: [0, 0],
        max_vec: [1, 1]
      });
    });

    it('should handle negative coordinates', () => {
      const min = new Vector(-5, -10, -15);
      const max = new Vector(-1, -2, -3);
      const bbox = new BoundingBox(min, max);
      
      expect(bbox.toString()).toBe('-5, -10, -15 -1, -2, -3');
    });
  });

  describe('BoundingSphere comprehensive tests', () => {
    it('should handle constructor correctly', () => {
      const point = new Vector(0, 0, 0);
      const sphere = new BoundingSphere(point, 1.5);
      
      expect(sphere.point).toBe(point);
      expect(sphere.radius).toBe(1.5);
    });

    it('should format toString correctly matching Python', () => {
      const point = new Vector(0, 0, 0);
      const sphere = new BoundingSphere(point, 1.5);
      
      expect(sphere.toString()).toBe('0, 0, 0 1.5');
      
      // Test with decimal values
      const point2 = new Vector(1.5, 2.7, 3.14159);
      const sphere2 = new BoundingSphere(point2, 4.28318);
      
      expect(sphere2.toString()).toBe('1.5, 2.7, 3.14159 4.28318');
    });

    it('should serialize to JSON correctly', () => {
      const point = new Vector(1, 2, 3);
      const sphere = new BoundingSphere(point, 5.0);
      
      const json = sphere.toJSON();
      expect(json).toEqual({
        point: [1, 2, 3],
        radius: 5.0
      });
    });

    it('should handle 2D points', () => {
      const point = new Vector(1, 2);
      const sphere = new BoundingSphere(point, 3.0);
      
      expect(sphere.toString()).toBe('1, 2 3');
      
      const json = sphere.toJSON();
      expect(json).toEqual({
        point: [1, 2],
        radius: 3.0
      });
    });

    it('should handle negative coordinates and radius', () => {
      const point = new Vector(-1, -2, -3);
      const sphere = new BoundingSphere(point, 0.5);
      
      expect(sphere.toString()).toBe('-1, -2, -3 0.5');
    });
  });

  describe('Mathematical precision and edge cases', () => {
    it('should handle very small numbers correctly', () => {
      const vec = new Vector(1e-10, 1e-15, 1e-20);
      expect(vec.toString()).toBe('1e-10, 1e-15, 1e-20');
      
      const quat = new Quaternion(1e-10, 1e-15, 1e-20, 1);
      expect(quat.toString()).toBe('1e-10, 1e-15, 1e-20, 1');
    });

    it('should handle very large numbers correctly', () => {
      const vec = new Vector(1e10, 1e15, 1e20);
      expect(vec.toString()).toBe('10000000000, 1e+15, 1e+20');
      
      const quat = new Quaternion(1e10, 1e15, 1e20, 1);
      expect(quat.toString()).toBe('10000000000, 1e+15, 1e+20, 1');
    });

    it('should handle NaN and Infinity correctly', () => {
      const vec = new Vector(NaN, Infinity, -Infinity);
      expect(vec.toString()).toBe('NaN, Infinity, -Infinity');
      
      const quat = new Quaternion(NaN, Infinity, -Infinity, 1);
      expect(quat.toString()).toBe('NaN, Infinity, -Infinity, 1');
    });

    it('should maintain precision in mathematical operations', () => {
      // Test Vector lerp precision
      const vec1 = new Vector(0.1, 0.2, 0.3);
      const vec2 = new Vector(0.4, 0.5, 0.6);
      const lerp = Vector.lerp(vec1, vec2, 1/3);
      
      expect(lerp.x).toBeCloseTo(0.2, 10);
      expect(lerp.y).toBeCloseTo(0.3, 10);
      expect(lerp.z).toBeCloseTo(0.4, 10);
      
      // Test Quaternion slerp precision
      const quat1 = new Quaternion(0, 0, 0, 1);
      const quat2 = new Quaternion(0, 0, Math.sin(Math.PI/8), Math.cos(Math.PI/8));
      const slerp = Quaternion.slerp(quat1, quat2, 0.5);
      
      // Should maintain unit quaternion property
      const len = Math.sqrt(slerp.x*slerp.x + slerp.y*slerp.y + slerp.z*slerp.z + slerp.w*slerp.w);
      expect(len).toBeCloseTo(1, 10);
    });

    it('should handle zero vectors and quaternions correctly', () => {
      const zeroVec = new Vector(0, 0, 0);
      const nonZeroVec = new Vector(1, 1, 1);
      
      const lerp = Vector.lerp(zeroVec, nonZeroVec, 0.5);
      expect(lerp.x).toBe(0.5);
      expect(lerp.y).toBe(0.5);
      expect(lerp.z).toBe(0.5);
      
      // Test zero quaternion (should be handled gracefully)
      const zeroQuat = new Quaternion(0, 0, 0, 0);
      const identityQuat = new Quaternion(0, 0, 0, 1);
      
      // This should not crash, even with zero quaternion
      expect(() => Quaternion.slerp(zeroQuat, identityQuat, 0.5)).not.toThrow();
    });
  });
});