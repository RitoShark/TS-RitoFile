/**
 * Golden-vector tests for the hashing primitives.
 *
 * The expected values are produced by the reference Python library
 * (pyritofile.ermmm.FNV1a) and confirmed against the Rust ltk_hash/rs_hash
 * crates. They guard against regressions like the float-multiply precision
 * bug that previously made FNV1a return wrong hashes for every multi-character
 * string (e.g. "mName" -> 0x08f376b0 instead of 0x19efbfdb).
 */

import { FNV1a, name_to_hash, name_to_hex, name_or_hex_to_hash } from "../hash-utils";
import { fnv1a_fast } from "../bin-hash-cache";

describe("FNV1a golden vectors", () => {
  // [input, expected 32-bit hash] — from pyritofile.ermmm.FNV1a
  const VECTORS: Array<[string, number]> = [
    ["", 0x811c9dc5],
    ["a", 0xe40c292c],
    ["mName", 0x19efbfdb],
    ["mCharacterName", 0xff675dd4],
    ["mEvent", 0x0fc45f40],
  ];

  it.each(VECTORS)("FNV1a(%p) === %p", (input, expected) => {
    expect(FNV1a(input) >>> 0).toBe(expected >>> 0);
  });

  it("is case-insensitive (lowercases input)", () => {
    expect(FNV1a("MNAME")).toBe(FNV1a("mname"));
    expect(FNV1a("mName")).toBe(FNV1a("mname"));
  });

  it("agrees with the fast cache implementation", () => {
    for (const [input] of VECTORS) {
      expect(FNV1a(input) >>> 0).toBe(fnv1a_fast(input) >>> 0);
    }
  });

  it("name_to_hash delegates to FNV1a", () => {
    expect(name_to_hash("mName") >>> 0).toBe(0x19efbfdb);
  });

  it("name_to_hex zero-pads to 8 chars", () => {
    expect(name_to_hex("mEvent")).toBe("0fc45f40");
    expect(name_to_hex("mName")).toBe("19efbfdb");
  });
});

describe("name_or_hex_to_hash classification", () => {
  it("treats an exact 8-hex-digit token as a raw hash", () => {
    expect(name_or_hex_to_hash("19efbfdb") >>> 0).toBe(0x19efbfdb);
    expect(name_or_hex_to_hash("0fc45f40") >>> 0).toBe(0x0fc45f40);
  });

  it("hashes anything that is not exactly 8 hex digits", () => {
    // real property name
    expect(name_or_hex_to_hash("mName") >>> 0).toBe(0x19efbfdb);
    // hex-looking but wrong length -> hashed, not parsed
    expect(name_or_hex_to_hash("deadbeefXYZ") >>> 0).toBe(FNV1a("deadbeefXYZ") >>> 0);
    expect(name_or_hex_to_hash("abc") >>> 0).toBe(FNV1a("abc") >>> 0);
  });
});
