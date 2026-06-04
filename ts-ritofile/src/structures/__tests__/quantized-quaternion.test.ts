import { QuantizedQuaternion } from "../quantized-quaternion";
import { Quaternion } from "../quaternion";
import { ANMHelper } from "../../formats/anm";

/**
 * The QuantizedQuaternion class must implement the exact same "smallest three"
 * 48-bit scheme that the ANM reader/writer uses (ANMHelper). These tests pin
 * both byte-level agreement with that reference and round-trip fidelity.
 */
describe("QuantizedQuaternion (smallest-three scheme)", () => {
  const samples: Quaternion[] = [
    new Quaternion(0, 0, 0, 1), // identity
    new Quaternion(0.5, 0.5, 0.5, 0.5),
    new Quaternion(-0.5, 0.5, -0.5, 0.5),
    new Quaternion(0.2474, 0.0, 0.0, 0.9689),
    new Quaternion(0.183, -0.683, 0.183, 0.683),
  ];

  it("byte output matches ANMHelper.compressQuat", () => {
    for (const q of samples) {
      const norm = QuantizedQuaternion.fromQuaternion(q);
      const a = norm.toBytes();
      const b = ANMHelper.compressQuat(
        new Quaternion(norm.x, norm.y, norm.z, norm.w),
      );
      expect(Buffer.from(a).toString("hex")).toBe(
        Buffer.from(b).toString("hex"),
      );
    }
  });

  it("fromBytes matches ANMHelper.decompressQuat", () => {
    for (const q of samples) {
      const bytes = ANMHelper.compressQuat(q);
      const viaClass = QuantizedQuaternion.fromBytes(bytes);
      const viaHelper = ANMHelper.decompressQuat(Buffer.from(bytes));
      expect(viaClass.x).toBeCloseTo(viaHelper.x, 6);
      expect(viaClass.y).toBeCloseTo(viaHelper.y, 6);
      expect(viaClass.z).toBeCloseTo(viaHelper.z, 6);
      expect(viaClass.w).toBeCloseTo(viaHelper.w, 6);
    }
  });

  it("round-trips a normalized quaternion within quantization error", () => {
    for (const q of samples) {
      const decoded = QuantizedQuaternion.fromBytes(
        QuantizedQuaternion.fromQuaternion(q).toBytes(),
      );
      // q and -q are the same rotation; align signs before comparing.
      const norm = QuantizedQuaternion.fromQuaternion(q);
      const dot =
        norm.x * decoded.x +
        norm.y * decoded.y +
        norm.z * decoded.z +
        norm.w * decoded.w;
      const s = dot < 0 ? -1 : 1;
      expect(decoded.x * s).toBeCloseTo(norm.x, 3);
      expect(decoded.y * s).toBeCloseTo(norm.y, 3);
      expect(decoded.z * s).toBeCloseTo(norm.z, 3);
      expect(decoded.w * s).toBeCloseTo(norm.w, 3);
    }
  });
});
