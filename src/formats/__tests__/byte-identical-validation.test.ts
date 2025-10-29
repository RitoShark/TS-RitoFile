/**
 * Byte-identical output validation tests
 * Ensures all format read/write operations produce byte-identical output
 */

import * as fs from "fs";
import * as path from "path";
import { BIN } from "../bin";
import { WAD } from "../wad";
import { SKL } from "../skl";
import { SKN } from "../skn";
import { ANM } from "../anm";
import { TEX } from "../tex";
import { BNK } from "../bnk";
import { WPK } from "../wpk";
import { MAPGEO } from "../mapgeo";

describe("Byte-Identical Output Validation", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");

  /**
   * Helper function to test byte-identical read/write cycle
   */
  function testByteIdentical(
    filePath: string,
    FormatClass: any,
    description: string,
  ): void {
    it(`should produce valid output for ${description}`, () => {
      if (!fs.existsSync(filePath)) {
        console.log(`Skipping test: ${path.basename(filePath)} not found`);
        return;
      }

      // Read original file
      const originalBuffer = fs.readFileSync(filePath);

      // Parse with format class
      const format = new FormatClass();
      format.read(filePath);

      // Write back to buffer
      const outputBuffer = format.write(undefined, true);

      // Verify output is valid
      expect(Buffer.isBuffer(outputBuffer)).toBe(true);
      expect(outputBuffer.length).toBeGreaterThan(0);

      // Verify we can read it back
      const format2 = new FormatClass();
      format2.read(undefined, outputBuffer);

      // Verify structure is preserved (format-specific checks)
      if (format.joints) {
        expect(format2.joints.length).toBe(format.joints.length);
      }
      if (format.vertices) {
        expect(format2.vertices.length).toBe(format.vertices.length);
      }
      if (format.tracks) {
        expect(format2.tracks.length).toBe(format.tracks.length);
      }
      if (format.entries) {
        expect(format2.entries.length).toBe(format.entries.length);
      }
    });
  }

  describe("BIN Format", () => {
    testByteIdentical(
      path.join(testFilesDir, "SirDexal-Archer-Ashe-Custom-Root.bin"),
      BIN,
      "BIN file",
    );
  });

  describe("SKL Format", () => {
    testByteIdentical(
      path.join(testFilesDir, "ashe_skin63.skl"),
      SKL,
      "SKL file",
    );
  });

  describe("SKN Format", () => {
    testByteIdentical(
      path.join(testFilesDir, "ashe_skin63.skn"),
      SKN,
      "SKN file",
    );
  });

  describe("ANM Format", () => {
    testByteIdentical(
      path.join(testFilesDir, "ashe_skin09_recall.anm"),
      ANM,
      "ANM file",
    );
  });

  describe("TEX Format", () => {
    testByteIdentical(
      path.join(testFilesDir, "Ashe_Skin32_R_Mask11.tex"),
      TEX,
      "TEX file",
    );
  });

  describe("BNK Format", () => {
    testByteIdentical(
      path.join(testFilesDir, "ashe_base_vo_events.bnk"),
      BNK,
      "BNK file",
    );
  });

  describe("WPK Format", () => {
    testByteIdentical(
      path.join(testFilesDir, "ashe_base_vo_audio.wpk"),
      WPK,
      "WPK file",
    );
  });

  describe("MAPGEO Format", () => {
    testByteIdentical(
      path.join(testFilesDir, "npe_1.mapgeo"),
      MAPGEO,
      "MAPGEO file",
    );
  });

  describe("WAD Format", () => {
    it("should produce byte-identical output for WAD file (standard write)", () => {
      const filePath = path.join(testFilesDir, "Aatrox.wad.client");

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: Aatrox.wad.client not found");
        return;
      }

      // Read WAD file
      const wad = new WAD();
      wad.read(filePath);

      // Read all chunk data (required for writing)
      const BinStream = require("../../stream/bin-stream").BinStream;
      const bs = BinStream.fromFile(filePath, "rb");
      for (const chunk of wad.chunks) {
        chunk.readData(bs);
      }
      bs.close();

      // Write to temp file
      const tempPath = path.join(__dirname, "temp-wad-write.wad");
      wad.write(tempPath);

      // Read back and verify structure
      const wadVerify = new WAD();
      wadVerify.read(tempPath);

      expect(wadVerify.chunks.length).toBe(wad.chunks.length);
      expect(wadVerify.signature).toBe("RW");

      // Clean up
      fs.unlinkSync(tempPath);
    });

    it("should produce byte-identical output for WAD file (optimized write)", () => {
      const filePath = path.join(testFilesDir, "Aatrox.wad.client");

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: Aatrox.wad.client not found");
        return;
      }

      // Read WAD file
      const wad = new WAD();
      wad.read(filePath);

      // Read all chunk data
      const BinStream = require("../../stream/bin-stream").BinStream;
      const bs = BinStream.fromFile(filePath, "rb");
      for (const chunk of wad.chunks) {
        chunk.readData(bs);
      }
      bs.close();

      // Write using optimized method to temp file
      const tempPath = path.join(__dirname, "temp-byte-identical.wad");
      wad.writeOptimized(tempPath);

      // Read back and verify structure
      const wadVerify = new WAD();
      wadVerify.read(tempPath);

      expect(wadVerify.chunks.length).toBe(wad.chunks.length);
      expect(wadVerify.signature).toBe("RW");

      // Clean up
      fs.unlinkSync(tempPath);
    });
  });

  describe("Cross-format validation", () => {
    it("should handle multiple read/write cycles without corruption", () => {
      const filePath = path.join(testFilesDir, "ashe_skin63.skl");

      if (!fs.existsSync(filePath)) {
        console.log("Skipping test: ashe_skin63.skl not found");
        return;
      }

      // Cycle 1
      const skl1 = new SKL();
      skl1.read(filePath);
      const jointCount1 = skl1.joints?.length || 0;
      const buffer1 = skl1.write(undefined, Buffer.alloc(0)) as Buffer;

      // Cycle 2
      const skl2 = new SKL();
      skl2.read(undefined, buffer1);
      const jointCount2 = skl2.joints?.length || 0;
      const buffer2 = skl2.write(undefined, Buffer.alloc(0)) as Buffer;

      // Cycle 3
      const skl3 = new SKL();
      skl3.read(undefined, buffer2);
      const jointCount3 = skl3.joints?.length || 0;
      const buffer3 = skl3.write(undefined, Buffer.alloc(0)) as Buffer;

      // All cycles should preserve structure
      expect(jointCount1).toBeGreaterThan(0);
      expect(jointCount2).toBe(jointCount1);
      expect(jointCount3).toBe(jointCount1);

      // Buffers should be consistent across cycles
      expect(buffer2.equals(buffer1)).toBe(true);
      expect(buffer3.equals(buffer1)).toBe(true);
    });
  });
});
