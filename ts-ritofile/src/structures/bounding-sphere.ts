import { JsonSerializable } from '../core/json-encoder';
import { Vector } from './vector';

export class BoundingSphere implements JsonSerializable {
  public point: Vector;
  public radius: number;

  constructor(point: Vector, radius: number) {
    this.point = point;
    this.radius = radius;
  }

  toString(): string {
    const p = this.point;
    const r = this.radius;
    return `${p.x}, ${p.y}, ${p.z} ${r}`;
  }

  toJSON(): { point: number[]; radius: number } {
    return {
      point: this.point.toJSON(),
      radius: this.radius
    };
  }
}