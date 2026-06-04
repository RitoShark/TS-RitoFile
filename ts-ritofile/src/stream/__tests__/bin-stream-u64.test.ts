/**
 * write_u64/write_i64 must accept number and string inputs, not only bigint:
 * 64-bit BIN values (U64, File/WadChunkLink) survive a JSON round-trip as a
 * number or string (JSON has no bigint), and the old code passed those straight
 * to writeBigUInt64LE, which throws on anything but a bigint.
 */

import { BinStream } from "../bin-stream";

describe("BinStream write_u64/write_i64 coercion", () => {
  it("writes a bigint value", () => {
    const bs = BinStream.create();
    bs.write_u64(0x0123456789abcdefn);
    const out = bs.raw();
    expect(out.readBigUInt64LE(0)).toBe(0x0123456789abcdefn);
  });

  it("coerces a number value (post-JSON) without throwing", () => {
    const bs = BinStream.create();
    expect(() => bs.write_u64(255)).not.toThrow();
    expect(bs.raw().readBigUInt64LE(0)).toBe(255n);
  });

  it("coerces a decimal string value (post-JSON) without throwing", () => {
    const bs = BinStream.create();
    expect(() => bs.write_u64("81985529216486895")).not.toThrow();
    expect(bs.raw().readBigUInt64LE(0)).toBe(81985529216486895n);
  });

  it("write_i64 coerces a number value", () => {
    const bs = BinStream.create();
    expect(() => bs.write_i64(-1)).not.toThrow();
    expect(bs.raw().readBigInt64LE(0)).toBe(-1n);
  });
});
