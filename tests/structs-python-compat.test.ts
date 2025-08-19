import { describe, it, expect } from 'vitest';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';

describe('Mathematical Structures Python Compatibility', () => {
  describe('Vector', () => {
    it('should iterate correctly matching Python __iter__', () => {
      const vec2 = new Vector(1, 2);
      const vec3 = new Vector(1, 2, 3);
      const vec4 = new Vector(1, 2, 3, 4);
      
      expect(Array.from(vec2)).toEqual([1, 2]);
      expect(Array.from(vec3)).toEqual([1, 2, 3]);
      expect(Array.from(vec4)).toEqual([1, 2, 3, 4]);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const vec = new Vector(1.5, 2.5, 3.5);
      expect(vec.toJSON()).toEqual([1.5, 2.5, 3.5]);
    });

    it('should lerp correctly matching Python implementation', () => {
      const vec1 = new Vector(0, 0, 0);
      const vec2 = new Vector(10, 10, 10);
      const result = Vector.lerp(vec1, vec2, 0.5);
      
      expect(result.x).toBe(5);
      expect(result.y).toBe(5);
      expect(result.z).toBe(5);
    });

    it('should handle early returns in lerp', () => {
      const vec1 = new Vector(1, 2, 3);
      const vec2 = new Vector(4, 5, 6);
      
      expect(Vector.lerp(vec1, vec2, 0.001)).toBe(vec1);
      expect(Vector.lerp(vec1, vec2, 0.999)).toBe(vec2);
    });
  });

  describe('Quaternion', () => {
    it('should iterate correctly matching Python __iter__', () => {
      const quat = new Quaternion(1, 2, 3, 4);
      expect(Array.from(quat)).toEqual([1, 2, 3, 4]);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const quat = new Quaternion(0.5, 0.5, 0.5, 0.5);
      expect(quat.toJSON()).toEqual([0.5, 0.5, 0.5, 0.5]);
    });

    it('should multiply correctly matching Python __mul__', () => {
      const quat = new Quaternion(1, 2, 3, 4);
      const result = quat.multiply(2);
      
      expect(result.x).toBe(2);
      expect(result.y).toBe(4);
      expect(result.z).toBe(6);
      expect(result.w).toBe(8);
    });

    it('should slerp correctly matching Python implementation', () => {
      const quat1 = new Quaternion(0, 0, 0, 1);
      const quat2 = new Quaternion(0, 0, 0.7071, 0.7071);
      const result = Quaternion.slerp(quat1, quat2, 0.5);
      
      // Should be approximately halfway between the quaternions
      expect(result.w).toBeCloseTo(0.9239, 3);
      expect(result.z).toBeCloseTo(0.3827, 3);
    });
  });

  describe('Matrix4', () => {
    it('should iterate correctly matching Python __iter__', () => {
      const mat = new Matrix4(
        1, 2, 3, 4,
        5, 6, 7, 8,
        9, 10, 11, 12,
        13, 14, 15, 16
      );
      
      const values = Array.from(mat);
      expect(values).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    });

    it('should serialize to JSON matching Python __json__', () => {
      const mat = new Matrix4();
      expect(mat.toJSON()).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    });

    it('should getItem/setItem correctly matching Python __getitem__/__setitem__', () => {
      const mat = new Matrix4();
      
      expect(mat.getItem(0)).toBe(1);
      expect(mat.getItem(5)).toBe(1);
      
      mat.setItem(0, 5);
      expect(mat.getItem(0)).toBe(5);
    });

    it('should decompose correctly matching Python implementation', () => {
      const mat = new Matrix4();
      const [translate, rotate, scale] = mat.decompose();
      
      expect(translate.x).toBe(0);
      expect(translate.y).toBe(0);
      expect(translate.z).toBe(0);
      
      expect(scale.x).toBeCloseTo(1, 5);
      expect(scale.y).toBeCloseTo(1, 5);
      expect(scale.z).toBeCloseTo(1, 5);
    });
  });

  describe('BoundingBox', () => {
    it('should use snake_case properties matching Python', () => {
      const min = new Vector(0, 0, 0);
      const max = new Vector(1, 1, 1);
      const bbox = new BoundingBox(min, max);
      
      expect(bbox.min_vec).toBe(min);
      expect(bbox.max_vec).toBe(max);
    });

    it('should format toString correctly matching Python', () => {
      const min = new Vector(0, 0, 0);
      const max = new Vector(1, 1, 1);
      const bbox = new BoundingBox(min, max);
      
      expect(bbox.toString()).toBe('0, 0, 0 1, 1, 1');
    });
  });

  describe('BoundingSphere', () => {
    it('should format toString correctly matching Python', () => {
      const point = new Vector(0, 0, 0);
      const sphere = new BoundingSphere(point, 1.5);
      
      expect(sphere.toString()).toBe('0, 0, 0 1.5');
    });
  });
});