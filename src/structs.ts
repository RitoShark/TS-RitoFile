// Mathematical structures - will be implemented in task 2
// This is a placeholder to establish the directory structure

export class Vector {
  // __slots__ equivalent - only these properties are allowed
  x: number;
  y: number;
  z?: number;
  w?: number;

  constructor(x: number, y: number, z?: number, w?: number) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }

  *[Symbol.iterator]() {
    yield this.x;
    yield this.y;
    if (this.z != null) {  // Match Python's != None check
      yield this.z;
    }
    if (this.w != null) {  // Match Python's != None check
      yield this.w;
    }
  }

  toString(): string {
    let s = `${this.x.toFixed(4)} ${this.y.toFixed(4)}`;
    if (this.z != null) {  // Match Python's != None check
      s += ` ${this.z.toFixed(4)}`;
    }
    if (this.w != null) {  // Match Python's != None check
      s += ` ${this.w.toFixed(4)}`;
    }
    return s;
  }

  toJSON(): number[] {
    // Match Python's __json__ method: [v for v in self]
    return Array.from(this);
  }

  // Safe mathematical operations that handle undefined values
  add(other: Vector): Vector {
    const result = new Vector(
      this.x + other.x,
      this.y + other.y,
      (this.z ?? 0) + (other.z ?? 0)
    );
    
    if (this.w !== undefined || other.w !== undefined) {
      result.w = (this.w ?? 0) + (other.w ?? 0);
    }
    
    return result;
  }

  subtract(other: Vector): Vector {
    const result = new Vector(
      this.x - other.x,
      this.y - other.y,
      (this.z ?? 0) - (other.z ?? 0)
    );
    
    if (this.w !== undefined || other.w !== undefined) {
      result.w = (this.w ?? 0) - (other.w ?? 0);
    }
    
    return result;
  }

  multiply(scalar: number): Vector {
    const result = new Vector(
      this.x * scalar,
      this.y * scalar,
      (this.z ?? 0) * scalar
    );
    
    if (this.w !== undefined) {
      result.w = this.w * scalar;
    }
    
    return result;
  }

  length(): number {
    return Math.sqrt(
      this.x * this.x + 
      this.y * this.y + 
      (this.z ?? 0) * (this.z ?? 0) + 
      (this.w ?? 0) * (this.w ?? 0)
    );
  }

  normalize(): Vector {
    const len = this.length();
    if (len === 0) {
      return new Vector(0, 0, 0);
    }
    
    const result = new Vector(
      this.x / len,
      this.y / len,
      (this.z ?? 0) / len
    );
    
    if (this.w !== undefined) {
      result.w = this.w / len;
    }
    
    return result;
  }

  dot(other: Vector): number {
    return this.x * other.x + 
           this.y * other.y + 
           (this.z ?? 0) * (other.z ?? 0) + 
           (this.w ?? 0) * (other.w ?? 0);
  }

  static lerp(vec1: Vector, vec2: Vector, weight: number): Vector {
    if (weight < 0.005) {
      return vec1;
    }
    if (weight > 0.995) {
      return vec2;
    }
    
    // Match Python implementation exactly - direct arithmetic
    // Python handles None values in arithmetic, TypeScript needs explicit handling
    const z1 = vec1.z ?? 0;
    const z2 = vec2.z ?? 0;
    
    return new Vector(
      vec1.x + (vec2.x - vec1.x) * weight,
      vec1.y + (vec2.y - vec1.y) * weight,
      z1 + (z2 - z1) * weight
    );
  }
}

export class Quaternion {
  // __slots__ equivalent - only these properties are allowed
  x: number;
  y: number;
  z: number;
  w: number;

  constructor(x: number, y: number, z: number, w: number) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }

  *[Symbol.iterator]() {
    yield this.x;
    yield this.y;
    yield this.z;
    yield this.w;
  }

  multiply(other: number): Quaternion {
    // Match Python's __mul__ behavior exactly
    if (typeof other === 'number') {
      this.x *= other;
      this.y *= other;
      this.z *= other;
      this.w *= other;
    }
    return this;
  }

  // Safe normalization that handles zero-length quaternions
  normalize(): Quaternion {
    const length = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
    if (length === 0) {
      // Return identity quaternion for zero-length quaternion
      return new Quaternion(0, 0, 0, 1);
    }
    
    return new Quaternion(
      this.x / length,
      this.y / length,
      this.z / length,
      this.w / length
    );
  }

  toString(): string {
    return `${this.x.toFixed(4)} ${this.y.toFixed(4)} ${this.z.toFixed(4)} ${this.w.toFixed(4)}`;
  }

  toJSON(): number[] {
    // Match Python's __json__ method: [v for v in self]
    return Array.from(this);
  }

  static slerp(quat1: Quaternion, quat2: Quaternion, weight: number): Quaternion {
    if (weight < 0.005) {
      return quat1;
    }
    if (weight > 0.995) {
      return quat2;
    }
    
    const epsilon = 1e-6;
    let cos_omega = quat1.x * quat2.x + quat1.y * quat2.y + quat1.z * quat2.z + quat1.w * quat2.w;
    let flip = false;
    
    if (cos_omega < 0.0) {
      flip = true;
      cos_omega = -cos_omega;
    }
    
    let s1: number, s2: number;
    
    if (cos_omega > (1.0 - epsilon)) {
      s1 = 1.0 - weight;
      s2 = flip ? -weight : weight;
    } else {
      const omega = Math.acos(cos_omega);
      const inv_sin_omega = 1 / Math.sin(omega);
      s1 = Math.sin((1.0 - weight) * omega) * inv_sin_omega;
      s2 = flip ? -Math.sin(weight * omega) * inv_sin_omega : Math.sin(weight * omega) * inv_sin_omega;
    }
    
    return new Quaternion(
      s1 * quat1.x + s2 * quat2.x,
      s1 * quat1.y + s2 * quat2.y,
      s1 * quat1.z + s2 * quat2.z,
      s1 * quat1.w + s2 * quat2.w
    );
  }
}

export class Matrix4 {
  // __slots__ equivalent - only these properties are allowed
  a: number; b: number; c: number; d: number;
  e: number; f: number; g: number; h: number;
  i: number; j: number; k: number; l: number;
  m: number; n: number; o: number; p: number;

  constructor(...values: number[]) {
    if (values.length === 16) {
      [this.a, this.b, this.c, this.d,
       this.e, this.f, this.g, this.h,
       this.i, this.j, this.k, this.l,
       this.m, this.n, this.o, this.p] = values;
    } else {
      // Identity matrix
      this.a = this.f = this.k = this.p = 1.0;
      this.b = this.c = this.d = this.e = this.g = this.h = 
      this.i = this.j = this.l = this.m = this.n = this.o = 0.0;
    }
  }

  static identity(): Matrix4 {
    return new Matrix4();
  }

  getItem(index: number): number {
    // Match Python's __getitem__ method exactly
    return (
      [this.a, this.b, this.c, this.d,
       this.e, this.f, this.g, this.h,
       this.i, this.j, this.k, this.l,
       this.m, this.n, this.o, this.p]
    )[index];
  }

  setItem(index: number, value: number): void {
    // Match Python's __setitem__ method exactly
    const values = [
      this.a, this.b, this.c, this.d,
      this.e, this.f, this.g, this.h,
      this.i, this.j, this.k, this.l,
      this.m, this.n, this.o, this.p
    ];
    values[index] = value;
    [this.a, this.b, this.c, this.d,
     this.e, this.f, this.g, this.h,
     this.i, this.j, this.k, this.l,
     this.m, this.n, this.o, this.p] = values;
  }

  *[Symbol.iterator]() {
    yield this.a; yield this.b; yield this.c; yield this.d;
    yield this.e; yield this.f; yield this.g; yield this.h;
    yield this.i; yield this.j; yield this.k; yield this.l;
    yield this.m; yield this.n; yield this.o; yield this.p;
  }

  toString(): string {
    return (
      `${this.a.toFixed(4)} ${this.b.toFixed(4)} ${this.c.toFixed(4)} ${this.d.toFixed(4)}\n` +
      `${this.e.toFixed(4)} ${this.f.toFixed(4)} ${this.g.toFixed(4)} ${this.h.toFixed(4)}\n` +
      `${this.i.toFixed(4)} ${this.j.toFixed(4)} ${this.k.toFixed(4)} ${this.l.toFixed(4)}\n` +
      `${this.m.toFixed(4)} ${this.n.toFixed(4)} ${this.o.toFixed(4)} ${this.p.toFixed(4)}`
    );
  }

  toJSON(): number[] {
    // Match Python's __json__ method: [v for v in self]
    return Array.from(this);
  }

  multiply(other: Matrix4): Matrix4 {
    return new Matrix4(
      this.a * other.a + this.b * other.e + this.c * other.i + this.d * other.m,
      this.a * other.b + this.b * other.f + this.c * other.j + this.d * other.n,
      this.a * other.c + this.b * other.g + this.c * other.k + this.d * other.o,
      this.a * other.d + this.b * other.h + this.c * other.l + this.d * other.p,

      this.e * other.a + this.f * other.e + this.g * other.i + this.h * other.m,
      this.e * other.b + this.f * other.f + this.g * other.j + this.h * other.n,
      this.e * other.c + this.f * other.g + this.g * other.k + this.h * other.o,
      this.e * other.d + this.f * other.h + this.g * other.l + this.h * other.p,

      this.i * other.a + this.j * other.e + this.k * other.i + this.l * other.m,
      this.i * other.b + this.j * other.f + this.k * other.j + this.l * other.n,
      this.i * other.c + this.j * other.g + this.k * other.k + this.l * other.o,
      this.i * other.d + this.j * other.h + this.k * other.l + this.l * other.p,

      this.m * other.a + this.n * other.e + this.o * other.i + this.p * other.m,
      this.m * other.b + this.n * other.f + this.o * other.j + this.p * other.n,
      this.m * other.c + this.n * other.g + this.o * other.k + this.p * other.o,
      this.m * other.d + this.n * other.h + this.o * other.l + this.p * other.p
    );
  }

  inverse(): Matrix4 {
    // Match Python implementation exactly
    const d = (
      (this.a * this.f - this.e * this.b)
      * (this.k * this.p - this.o * this.l)
      - (this.a * this.j - this.i * this.b)
      * (this.g * this.p - this.o * this.h)
      + (this.a * this.n - this.m * this.b)
      * (this.g * this.l - this.k * this.h)
      + (this.e * this.j - this.i * this.f)
      * (this.c * this.p - this.o * this.d)
      - (this.e * this.n - this.m * this.f)
      * (this.c * this.l - this.k * this.d)
      + (this.i * this.n - this.m * this.j)
      * (this.c * this.h - this.g * this.d)
    );

    const inv = new Matrix4();
    if (Math.abs(d) >= 0.001) {
      const invD = 1.0 / d;

      inv.a = invD * (this.f * (this.k * this.p - this.o * this.l) + this.j * (
        this.o * this.h - this.g * this.p) + this.n * (this.g * this.l - this.k * this.h));
      inv.e = invD * (this.g * (this.i * this.p - this.m * this.l) + this.k * (
        this.m * this.h - this.e * this.p) + this.o * (this.e * this.l - this.i * this.h));
      inv.i = invD * (this.h * (this.i * this.n - this.m * this.j) + this.l * (
        this.m * this.f - this.e * this.n) + this.p * (this.e * this.j - this.i * this.f));
      inv.m = invD * (this.e * (this.n * this.k - this.j * this.o) + this.i * (
        this.f * this.o - this.n * this.g) + this.m * (this.j * this.g - this.f * this.k));

      inv.b = invD * (this.j * (this.c * this.p - this.o * this.d) + this.n * (
        this.k * this.d - this.c * this.l) + this.b * (this.o * this.l - this.k * this.p));
      inv.f = invD * (this.k * (this.a * this.p - this.m * this.d) + this.o * (
        this.i * this.d - this.a * this.l) + this.c * (this.m * this.l - this.i * this.p));
      inv.j = invD * (this.l * (this.a * this.n - this.m * this.b) + this.p * (
        this.i * this.b - this.a * this.j) + this.d * (this.m * this.j - this.i * this.n));
      inv.n = invD * (this.i * (this.n * this.c - this.b * this.o) + this.m * (
        this.b * this.k - this.j * this.c) + this.a * (this.j * this.o - this.n * this.k));

      inv.c = invD * (this.n * (this.c * this.h - this.g * this.d) + this.b * (
        this.g * this.p - this.o * this.h) + this.f * (this.o * this.d - this.c * this.p));
      inv.g = invD * (this.o * (this.a * this.h - this.e * this.d) + this.c * (
        this.e * this.p - this.m * this.h) + this.g * (this.m * this.d - this.a * this.p));
      inv.k = invD * (this.p * (this.a * this.f - this.e * this.b) + this.d * (
        this.e * this.n - this.m * this.f) + this.h * (this.m * this.b - this.a * this.n));
      inv.o = invD * (this.m * (this.f * this.c - this.b * this.g) + this.a * (
        this.n * this.g - this.f * this.o) + this.e * (this.b * this.o - this.n * this.c));

      inv.d = invD * (this.b * (this.k * this.h - this.g * this.l) + this.f * (
        this.c * this.l - this.k * this.d) + this.j * (this.g * this.d - this.c * this.h));
      inv.h = invD * (this.c * (this.i * this.h - this.e * this.l) + this.g * (
        this.a * this.l - this.i * this.d) + this.k * (this.e * this.d - this.a * this.h));
      inv.l = invD * (this.d * (this.i * this.f - this.e * this.j) + this.h * (
        this.a * this.j - this.i * this.b) + this.l * (this.e * this.b - this.a * this.f));
      inv.p = invD * (this.a * (this.f * this.k - this.j * this.g) + this.e * (
        this.j * this.c - this.b * this.k) + this.i * (this.b * this.g - this.f * this.c));
    }
    // else: return identity anyway
    return inv;
  }

  decompose(): [Vector, Quaternion, Vector] {
    // Match Python implementation exactly
    // this only support scale (1.0, 1.0, 1.0)
    // but we only use for update old skl, so its enough
    const translate = new Vector(this.m, this.n, this.o);

    const scale = new Vector(
      this.p * Math.sqrt(this.a**2 + this.b**2 + this.c**2),
      this.p * Math.sqrt(this.e**2 + this.f**2 + this.g**2),
      this.p * Math.sqrt(this.i**2 + this.j**2 + this.k**2)
    );

    const r_mat = new Matrix4(
      this.a/scale.x, this.b/scale.y, this.c/(scale.z ?? 1), 0,
      this.e/scale.x, this.f/scale.y, this.g/(scale.z ?? 1), 0,
      this.i/scale.x, this.j/scale.y, this.k/(scale.z ?? 1), 0,
      0, 0, 0, 1
    );
    
    const dott = (r_mat.b * r_mat.g - r_mat.c * r_mat.f) * r_mat.i
      + (r_mat.c * r_mat.e - r_mat.a * r_mat.g) * r_mat.j
      + (r_mat.a * r_mat.f - r_mat.b * r_mat.e) * r_mat.k;
      
    if (dott < 0) {
      scale.x *= -1;
      r_mat.a *= -1;
      r_mat.b *= -1;
      r_mat.c *= -1;
    }
    
    const trace = r_mat.a + r_mat.f + r_mat.k;
    let rotate: Quaternion;
    
    if (trace > 0.00000001) {
      const s = Math.sqrt(trace + 1.0);
      const i_s = 0.5 / s;
      rotate = new Quaternion(
        (r_mat.g - r_mat.j) * i_s,
        (r_mat.i - r_mat.c) * i_s,
        (r_mat.b - r_mat.e) * i_s,
        s * 0.5
      );
    } else {
      if (r_mat.a >= r_mat.f && r_mat.a >= r_mat.k) {
        const s = Math.sqrt(1.0 + r_mat.a - r_mat.f - r_mat.k);
        const i_s = 0.5 / s;
        rotate = new Quaternion(
          0.5 * s,
          (r_mat.b + r_mat.e) * i_s,
          (r_mat.i + r_mat.c) * i_s,
          (r_mat.g - r_mat.j) * i_s
        );
      } else if (r_mat.f > r_mat.k) {
        const s = Math.sqrt(1.0 + r_mat.f - r_mat.a - r_mat.k);
        const i_s = 0.5 / s;
        rotate = new Quaternion(
          (r_mat.e + r_mat.b) * i_s,
          0.5 * s,
          (r_mat.j + r_mat.g) * i_s,
          (r_mat.c - r_mat.i) * i_s
        );
      } else {
        const s = Math.sqrt(1.0 + r_mat.k - r_mat.a - r_mat.f);
        const i_s = 0.5 / s;
        rotate = new Quaternion(
          (r_mat.c + r_mat.i) * i_s,
          (r_mat.j + r_mat.g) * i_s,
          0.5 * s,
          (r_mat.b - r_mat.e) * i_s
        );
      }
    }

    return [translate, rotate, scale];
  }
}

export class BoundingSphere {
  // __slots__ equivalent
  point: Vector;
  radius: number;

  constructor(point: Vector, radius: number) {
    this.point = point;
    this.radius = radius;
  }

  toString(): string {
    // Match Python implementation exactly
    const p = this.point;
    const r = this.radius;
    return `${p.x}, ${p.y}, ${p.z} ${r}`;
  }

  toJSON(): Record<string, any> {
    return {
      point: this.point.toJSON(),
      radius: this.radius
    };
  }
}

export class BoundingBox {
  // __slots__ equivalent - match Python property names exactly
  min_vec: Vector;
  max_vec: Vector;

  constructor(min_vec: Vector, max_vec: Vector) {
    this.min_vec = min_vec;
    this.max_vec = max_vec;
  }

  toString(): string {
    // Match Python implementation exactly
    const min = this.min_vec;
    const max = this.max_vec;
    return `${min.x}, ${min.y}, ${min.z} ${max.x}, ${max.y}, ${max.z}`;
  }

  toJSON(): Record<string, any> {
    return {
      min: this.min_vec.toJSON(),
      max: this.max_vec.toJSON()
    };
  }
}