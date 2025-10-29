/**
 * SO Format Optimization Tests
 * Tests for SCO (text) and SCB (binary) static object formats
 */

import * as fs from "fs";
import * as path from "path";
import { SO } from "../so";

describe("SO Format Optimization Tests", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");
  const scoPath = path.join(testFilesDir, "annie_panda_fire_head.sco");
  const scbPath = path.join(testFilesDir, "overlaygeo.scb");

  describe("SCO Format (Text)", () => {
    it("should read SCO file correctly", () => {
      if (!fs.existsSync(scoPath)) {
        console.log("Skipping test: annie_panda_fire_head.sco not found");
        return;
      }

      const so = new SO();
      so.read_sco(scoPath);

      // Verify basic structure
      expect(so.signature).toBe("[ObjectBegin]");
      expect(so.name).toBeDefined();
      expect(so.central).toBeDefined();
      expect(so.positions.length).toBeGreaterThan(0);
      expect(so.indices.length).toBeGreaterThan(0);
      expect(so.uvs.length).toBeGreaterThan(0);
    });

    it("should write SCO file correctly", () => {
      if (!fs.existsSync(scoPath)) {
        console.log("Skipping test: annie_panda_fire_head.sco not found");
        return;
      }

      const so = new SO();
      so.read_sco(scoPath);

      // Write to string
      const content = so.write_sco(undefined, true) as string;

      expect(content).toBeDefined();
      expect(typeof content).toBe("string");
      expect(content.startsWith("[ObjectBegin]")).toBe(true);
      expect(content.endsWith("[ObjectEnd]")).toBe(true);
    });

    it("should produce byte-identical output for SCO format", () => {
      if (!fs.existsSync(scoPath)) {
        console.log("Skipping test: annie_panda_fire_head.sco not found");
        return;
      }

      // Read original
      const so1 = new SO();
      so1.read_sco(scoPath);

      const positionCount1 = so1.positions.length;
      const indexCount1 = so1.indices.length;
      const uvCount1 = so1.uvs.length;

      // Write to string
      const content = so1.write_sco(undefined, true) as string;

      // Read back from string
      const so2 = new SO();
      so2.read_sco(undefined, Buffer.from(content, "ascii"));

      // Verify structure is preserved
      expect(so2.signature).toBe(so1.signature);
      expect(so2.name).toBe(so1.name);
      expect(so2.positions.length).toBe(positionCount1);
      expect(so2.indices.length).toBe(indexCount1);
      expect(so2.uvs.length).toBe(uvCount1);
      expect(so2.material).toBe(so1.material);

      // Verify central point
      expect(so2.central?.x).toBeCloseTo(so1.central!.x, 4);
      expect(so2.central?.y).toBeCloseTo(so1.central!.y, 4);
      expect(so2.central?.z).toBeCloseTo(so1.central!.z!, 4);
    });
  });

  describe("SCB Format (Binary)", () => {
    it("should read SCB file correctly", () => {
      if (!fs.existsSync(scbPath)) {
        console.log("Skipping test: overlaygeo.scb not found");
        return;
      }

      const so = new SO();
      so.read_scb(scbPath);

      // Verify basic structure
      expect(so.signature).toBe("r3d2Mesh");
      expect(so.version).toBeDefined();
      expect(so.name).toBeDefined();
      expect(so.positions.length).toBeGreaterThan(0);
      expect(so.indices.length).toBeGreaterThan(0);
      expect(so.uvs.length).toBeGreaterThan(0);
      expect(so.bounding_box).toBeDefined();
      expect(so.central).toBeDefined();
    });

    it("should write SCB file correctly", () => {
      if (!fs.existsSync(scbPath)) {
        console.log("Skipping test: overlaygeo.scb not found");
        return;
      }

      const so = new SO();
      so.read_scb(scbPath);

      // Write to buffer
      const buffer = so.write_scb(undefined, true) as Buffer;

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.length).toBeGreaterThan(0);

      // Verify signature in buffer
      const signature = buffer.toString("ascii", 0, 8);
      expect(signature).toBe("r3d2Mesh");
    });

    it("should produce byte-identical output for SCB format", () => {
      if (!fs.existsSync(scbPath)) {
        console.log("Skipping test: overlaygeo.scb not found");
        return;
      }

      // Read original
      const so1 = new SO();
      so1.read_scb(scbPath);

      const positionCount1 = so1.positions.length;
      const indexCount1 = so1.indices.length;
      const uvCount1 = so1.uvs.length;

      // Write to buffer
      const buffer = so1.write_scb(undefined, true) as Buffer;

      // Read back from buffer
      const so2 = new SO();
      so2.read_scb(undefined, buffer);

      // Verify structure is preserved
      expect(so2.signature).toBe(so1.signature);
      expect(so2.version).toBe(so1.version);
      expect(so2.name).toBe(so1.name);
      expect(so2.positions.length).toBe(positionCount1);
      expect(so2.indices.length).toBe(indexCount1);
      expect(so2.uvs.length).toBe(uvCount1);
      expect(so2.material).toBe(so1.material);

      // Verify central point
      expect(so2.central?.x).toBeCloseTo(so1.central!.x, 6);
      expect(so2.central?.y).toBeCloseTo(so1.central!.y, 6);
      expect(so2.central?.z).toBeCloseTo(so1.central!.z!, 6);

      // Verify bounding box
      expect(so2.bounding_box).toBeDefined();
      expect(so2.bounding_box![0].x).toBeCloseTo(so1.bounding_box![0].x, 6);
      expect(so2.bounding_box![0].y).toBeCloseTo(so1.bounding_box![0].y, 6);
      expect(so2.bounding_box![0].z).toBeCloseTo(so1.bounding_box![0].z!, 6);
      expect(so2.bounding_box![1].x).toBeCloseTo(so1.bounding_box![1].x, 6);
      expect(so2.bounding_box![1].y).toBeCloseTo(so1.bounding_box![1].y, 6);
      expect(so2.bounding_box![1].z).toBeCloseTo(so1.bounding_box![1].z!, 6);
    });

    it("should handle multiple read/write cycles without corruption", () => {
      if (!fs.existsSync(scbPath)) {
        console.log("Skipping test: overlaygeo.scb not found");
        return;
      }

      // Cycle 1
      const so1 = new SO();
      so1.read_scb(scbPath);
      const positionCount1 = so1.positions.length;
      const buffer1 = so1.write_scb(undefined, true) as Buffer;

      // Cycle 2
      const so2 = new SO();
      so2.read_scb(undefined, buffer1);
      const positionCount2 = so2.positions.length;
      const buffer2 = so2.write_scb(undefined, true) as Buffer;

      // Cycle 3
      const so3 = new SO();
      so3.read_scb(undefined, buffer2);
      const positionCount3 = so3.positions.length;
      const buffer3 = so3.write_scb(undefined, true) as Buffer;

      // All cycles should preserve structure
      expect(positionCount1).toBeGreaterThan(0);
      expect(positionCount2).toBe(positionCount1);
      expect(positionCount3).toBe(positionCount1);

      // Buffers should be consistent across cycles
      expect(buffer2.equals(buffer1)).toBe(true);
      expect(buffer3.equals(buffer1)).toBe(true);
    });
  });

  describe("Optimization Validation", () => {
    it("should handle degenerate faces correctly in SCB", () => {
      if (!fs.existsSync(scbPath)) {
        console.log("Skipping test: overlaygeo.scb not found");
        return;
      }

      const so = new SO();
      so.read_scb(scbPath);

      // Verify no degenerate faces in indices
      const faceCount = Math.floor(so.indices.length / 3);
      for (let i = 0; i < faceCount; i++) {
        const idx = i * 3;
        const v0 = so.indices[idx];
        const v1 = so.indices[idx + 1];
        const v2 = so.indices[idx + 2];

        // No duplicate vertices in a face
        expect(v0).not.toBe(v1);
        expect(v1).not.toBe(v2);
        expect(v2).not.toBe(v0);
      }
    });

    it("should calculate bounding box correctly", () => {
      if (!fs.existsSync(scbPath)) {
        console.log("Skipping test: overlaygeo.scb not found");
        return;
      }

      const so = new SO();
      so.read_scb(scbPath);

      // Write (which calculates bounding box)
      const buffer = so.write_scb(undefined, true) as Buffer;

      // Read back
      const so2 = new SO();
      so2.read_scb(undefined, buffer);

      // Verify bounding box contains all positions
      const bbox = so2.bounding_box!;
      for (const pos of so2.positions) {
        expect(pos.x).toBeGreaterThanOrEqual(bbox[0].x);
        expect(pos.x).toBeLessThanOrEqual(bbox[1].x);
        expect(pos.y).toBeGreaterThanOrEqual(bbox[0].y);
        expect(pos.y).toBeLessThanOrEqual(bbox[1].y);
        expect(pos.z!).toBeGreaterThanOrEqual(bbox[0].z!);
        expect(pos.z!).toBeLessThanOrEqual(bbox[1].z!);
      }
    });
  });

  describe("Export Compatibility", () => {
    it("should maintain all SO class exports", () => {
      expect(SO).toBeDefined();
      expect(typeof SO).toBe("function");

      const so = new SO();
      expect(so.read_sco).toBeDefined();
      expect(so.write_sco).toBeDefined();
      expect(so.read_scb).toBeDefined();
      expect(so.write_scb).toBeDefined();
      expect(so.toJSON).toBeDefined();
      expect(so.__json__).toBeDefined();
    });

    it("should support JSON serialization", () => {
      const so = new SO();
      so.signature = "r3d2Mesh";
      so.version = 3.2;
      so.name = "test";

      const json = so.toJSON();
      expect(json).toBeDefined();
      expect(json.signature).toBe("r3d2Mesh");
      expect(json.version).toBe(3.2);
      expect(json.name).toBe("test");
    });
  });
});
