import { halfToFloat, floatToHalf } from "../bin-stream";

/**
 * IEEE-754 half-precision (float16) codec used by packed MAPGEO vertex formats.
 */
describe("half-float codec", () => {
  it("encodes and decodes exact half-representable values", () => {
    const exact = [0, 1, -1, 0.5, -0.5, 2, -2, 0.25, 65504 /* max half */];
    for (const v of exact) {
      expect(halfToFloat(floatToHalf(v))).toBe(v);
    }
  });

  it("known bit patterns decode correctly", () => {
    expect(halfToFloat(0x3c00)).toBe(1); // 1.0
    expect(halfToFloat(0xc000)).toBe(-2); // -2.0
    expect(halfToFloat(0x0000)).toBe(0); // +0
  });

  it("round-trips arbitrary values within half precision", () => {
    for (const v of [3.14159, -123.5, 0.1, 1000.0]) {
      const back = halfToFloat(floatToHalf(v));
      // half has ~3 significant decimal digits
      expect(Math.abs(back - v)).toBeLessThan(Math.abs(v) * 0.001 + 0.001);
    }
  });

  it("handles infinities and NaN", () => {
    expect(halfToFloat(floatToHalf(Infinity))).toBe(Infinity);
    expect(halfToFloat(floatToHalf(-Infinity))).toBe(-Infinity);
    expect(Number.isNaN(halfToFloat(floatToHalf(NaN)))).toBe(true);
  });
});
