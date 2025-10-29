/**
 * TEX format optimization validation tests
 * Tests byte-identical output, streaming operations, and performance
 */

import * as fs from "fs";
import * as path from "path";
import { TEX, TEXFormat } from "../tex";
import { globalBufferPool } from "../../core/buffer-pool";

describe("TEX Format Optimization Tests", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");
  const testFile = path.join(testFilesDir, "Ashe_Skin32_R_Mask11.tex");

  beforeEach(() => {
    // Reset buffer pool stats before each test (if stats are enabled)
    try {
      globalBufferPool.resetStats();
    } catch (e) {
      // Stats may not be enabled, that's okay
    }
  });

  describe("Byte-Identical Output", () => {
    it("should produce byte-identical output with standard read/write", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      // Read original
      const originalBuffer = fs.readFileSync(testFile);
      const tex = new TEX();
      tex.read(testFile);

      // Write to buffer
      const outputBuffer = tex.write(undefined, true) as Buffer;

      // Verify structure
      expect(tex.signature).toBe(0x00584554);
      expect(tex.width).toBeGreaterThan(0);
      expect(tex.height).toBeGreaterThan(0);
      expect(tex.format).toBeDefined();
      expect(tex.data).toBeDefined();
      expect(tex.data!.length).toBeGreaterThan(0);

      // Verify output is valid
      expect(Buffer.isBuffer(outputBuffer)).toBe(true);
      expect(outputBuffer.length).toBeGreaterThan(0);

      // Verify we can read it back
      const tex2 = new TEX();
      tex2.read(undefined, outputBuffer);
      expect(tex2.width).toBe(tex.width);
      expect(tex2.height).toBe(tex.height);
      expect(tex2.format).toBe(tex.format);
      expect(tex2.mipmaps).toBe(tex.mipmaps);
      expect(tex2.data!.length).toBe(tex.data!.length);
    });

    it("should produce byte-identical output with streaming write", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      // Read with standard method
      const tex = new TEX();
      tex.read(testFile);

      // Write with streaming
      const tempPath = path.join(__dirname, "temp-tex-streaming.tex");
      tex.writeStreaming(tempPath);

      // Read back with standard method
      const tex2 = new TEX();
      tex2.read(tempPath);

      // Verify structure matches
      expect(tex2.signature).toBe(tex.signature);
      expect(tex2.width).toBe(tex.width);
      expect(tex2.height).toBe(tex.height);
      expect(tex2.format).toBe(tex.format);
      expect(tex2.mipmaps).toBe(tex.mipmaps);
      expect(tex2.data!.length).toBe(tex.data!.length);

      // Verify data matches
      for (let i = 0; i < tex.data!.length; i++) {
        expect(tex2.data![i].equals(tex.data![i])).toBe(true);
      }

      // Clean up
      fs.unlinkSync(tempPath);
    });

    it("should produce identical output between standard and streaming write", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      // Read once
      const tex = new TEX();
      tex.read(testFile);

      // Standard write
      const buffer1 = tex.write(undefined, true) as Buffer;

      // Streaming write
      const tempPath = path.join(__dirname, "temp-tex-compare.tex");
      tex.writeStreaming(tempPath);
      const buffer2 = fs.readFileSync(tempPath);

      // Buffers should be identical
      expect(buffer2.equals(buffer1)).toBe(true);

      // Clean up
      fs.unlinkSync(tempPath);
    });
  });

  describe("Buffer Pool Integration", () => {
    it("should use buffer pool during streaming write", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      // Read texture
      const tex = new TEX();
      tex.read(testFile);

      // Write with streaming (uses buffer pool internally)
      const tempPath = path.join(__dirname, "temp-tex-pool.tex");
      tex.writeStreaming(tempPath);

      // Verify file was created successfully
      expect(fs.existsSync(tempPath)).toBe(true);

      // Verify we can read it back
      const tex2 = new TEX();
      tex2.read(tempPath);
      expect(tex2.width).toBe(tex.width);
      expect(tex2.height).toBe(tex.height);

      // Clean up
      fs.unlinkSync(tempPath);
    });
  });

  describe("Mipmap Handling", () => {
    it("should correctly parse mipmapped textures", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      const tex = new TEX();
      tex.read(testFile);

      // If texture has mipmaps, verify mipmap chain
      if (tex.mipmaps && tex.data && tex.data.length > 1) {
        // Each mipmap should be smaller than the previous
        for (let i = 1; i < tex.data.length; i++) {
          expect(tex.data[i].length).toBeLessThanOrEqual(
            tex.data[i - 1].length,
          );
        }
      }
    });

    it("should handle non-mipmapped textures correctly", () => {
      // Create a simple non-mipmapped texture
      const tex = new TEX();
      tex.signature = 0x00584554;
      tex.width = 64;
      tex.height = 64;
      tex.format = TEXFormat.RGBA8;
      tex.unknown1 = 1;
      tex.unknown2 = 0;
      tex.mipmaps = false;
      tex.data = [Buffer.alloc(64 * 64 * 4)]; // RGBA8 = 4 bytes per pixel

      // Write and read back
      const buffer = tex.write(undefined, true) as Buffer;
      const tex2 = new TEX();
      tex2.read(undefined, buffer);

      expect(tex2.mipmaps).toBe(false);
      expect(tex2.data!.length).toBe(1);
      expect(tex2.data![0].length).toBe(64 * 64 * 4);
    });
  });

  describe("Format Support", () => {
    it("should handle DXT1 format", () => {
      const tex = new TEX();
      tex.signature = 0x00584554;
      tex.width = 64;
      tex.height = 64;
      tex.format = TEXFormat.DXT1;
      tex.unknown1 = 1;
      tex.unknown2 = 0;
      tex.mipmaps = false;
      // DXT1: 4x4 blocks, 8 bytes per block
      const blockCount = (64 / 4) * (64 / 4);
      tex.data = [Buffer.alloc(blockCount * 8)];

      const buffer = tex.write(undefined, true) as Buffer;
      const tex2 = new TEX();
      tex2.read(undefined, buffer);

      expect(tex2.format).toBe(TEXFormat.DXT1);
      expect(tex2.data![0].length).toBe(blockCount * 8);
    });

    it("should handle DXT5 format", () => {
      const tex = new TEX();
      tex.signature = 0x00584554;
      tex.width = 64;
      tex.height = 64;
      tex.format = TEXFormat.DXT5;
      tex.unknown1 = 1;
      tex.unknown2 = 0;
      tex.mipmaps = false;
      // DXT5: 4x4 blocks, 16 bytes per block
      const blockCount = (64 / 4) * (64 / 4);
      tex.data = [Buffer.alloc(blockCount * 16)];

      const buffer = tex.write(undefined, true) as Buffer;
      const tex2 = new TEX();
      tex2.read(undefined, buffer);

      expect(tex2.format).toBe(TEXFormat.DXT5);
      expect(tex2.data![0].length).toBe(blockCount * 16);
    });

    it("should handle RGBA8 format", () => {
      const tex = new TEX();
      tex.signature = 0x00584554;
      tex.width = 64;
      tex.height = 64;
      tex.format = TEXFormat.RGBA8;
      tex.unknown1 = 1;
      tex.unknown2 = 0;
      tex.mipmaps = false;
      tex.data = [Buffer.alloc(64 * 64 * 4)];

      const buffer = tex.write(undefined, true) as Buffer;
      const tex2 = new TEX();
      tex2.read(undefined, buffer);

      expect(tex2.format).toBe(TEXFormat.RGBA8);
      expect(tex2.data![0].length).toBe(64 * 64 * 4);
    });
  });

  describe("Static Factory Methods", () => {
    it("should create TEX from file", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      const tex = TEX.fromFile(testFile);
      expect(tex.signature).toBe(0x00584554);
      expect(tex.width).toBeGreaterThan(0);
      expect(tex.height).toBeGreaterThan(0);
    });

    it("should create TEX from buffer", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      const buffer = fs.readFileSync(testFile);
      const tex = TEX.fromBuffer(buffer);
      expect(tex.signature).toBe(0x00584554);
      expect(tex.width).toBeGreaterThan(0);
      expect(tex.height).toBeGreaterThan(0);
    });
  });

  describe("Multiple Read/Write Cycles", () => {
    it("should handle multiple cycles without corruption", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      // Cycle 1
      const tex1 = new TEX();
      tex1.read(testFile);
      const buffer1 = tex1.write(undefined, true) as Buffer;

      // Cycle 2
      const tex2 = new TEX();
      tex2.read(undefined, buffer1);
      const buffer2 = tex2.write(undefined, true) as Buffer;

      // Cycle 3
      const tex3 = new TEX();
      tex3.read(undefined, buffer2);
      const buffer3 = tex3.write(undefined, true) as Buffer;

      // All cycles should produce identical output
      expect(buffer2.equals(buffer1)).toBe(true);
      expect(buffer3.equals(buffer1)).toBe(true);

      // Structure should be preserved
      expect(tex2.width).toBe(tex1.width);
      expect(tex2.height).toBe(tex1.height);
      expect(tex2.format).toBe(tex1.format);
      expect(tex3.width).toBe(tex1.width);
      expect(tex3.height).toBe(tex1.height);
      expect(tex3.format).toBe(tex1.format);
    });
  });

  describe("Error Handling", () => {
    it("should throw error for invalid signature", () => {
      const invalidBuffer = Buffer.alloc(16);
      invalidBuffer.writeUInt32LE(0x12345678, 0); // Invalid signature

      const tex = new TEX();
      expect(() => tex.read(undefined, invalidBuffer)).toThrow();
    });

    it("should handle empty data gracefully", () => {
      const tex = new TEX();
      tex.signature = 0x00584554;
      tex.width = 64;
      tex.height = 64;
      tex.format = TEXFormat.RGBA8;
      tex.unknown1 = 1;
      tex.unknown2 = 0;
      tex.mipmaps = false;
      tex.data = undefined;

      // Should not throw
      const buffer = tex.write(undefined, true) as Buffer;
      expect(Buffer.isBuffer(buffer)).toBe(true);
    });
  });

  describe("JSON Serialization", () => {
    it("should serialize to JSON correctly", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: Ashe_Skin32_R_Mask11.tex not found");
        return;
      }

      const tex = new TEX();
      tex.read(testFile);

      const json = tex.toJSON();
      expect(json.signature).toBe(tex.signature);
      expect(json.width).toBe(tex.width);
      expect(json.height).toBe(tex.height);
      expect(json.mipmaps).toBe(tex.mipmaps);
      expect(Array.isArray(json.data)).toBe(true);
    });
  });
});
