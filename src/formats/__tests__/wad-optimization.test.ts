/**
 * Tests for WAD format optimizations
 */

import * as fs from "fs";
import * as path from "path";
import { WAD, WADChunk, WADCompressionType } from "../wad";

describe("WAD Optimization", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");
  const testWadPath = path.join(testFilesDir, "Aatrox.wad.client");

  // Skip tests if test file doesn't exist
  const testFileExists = fs.existsSync(testWadPath);

  describe("readStreaming", () => {
    it("should read WAD file with streaming approach", () => {
      if (!testFileExists) {
        console.log("Skipping test: test file not found");
        return;
      }

      const wad = new WAD();
      wad.readStreaming(testWadPath);

      expect(wad.signature).toBe("RW");
      expect(wad.version).toBeGreaterThan(0);
      expect(wad.chunks.length).toBeGreaterThan(0);
    });

    it("should produce identical results to standard read", () => {
      if (!testFileExists) {
        console.log("Skipping test: test file not found");
        return;
      }

      const wadStandard = new WAD();
      wadStandard.read(testWadPath);

      const wadStreaming = new WAD();
      wadStreaming.readStreaming(testWadPath);

      expect(wadStreaming.signature).toBe(wadStandard.signature);
      expect(wadStreaming.version).toBe(wadStandard.version);
      expect(wadStreaming.chunks.length).toBe(wadStandard.chunks.length);

      // Compare first few chunks
      for (let i = 0; i < Math.min(5, wadStandard.chunks.length); i++) {
        expect(wadStreaming.chunks[i].hash).toBe(wadStandard.chunks[i].hash);
        expect(wadStreaming.chunks[i].offset).toBe(
          wadStandard.chunks[i].offset,
        );
        expect(wadStreaming.chunks[i].compressedSize).toBe(
          wadStandard.chunks[i].compressedSize,
        );
        expect(wadStreaming.chunks[i].decompressedSize).toBe(
          wadStandard.chunks[i].decompressedSize,
        );
      }
    });
  });

  describe("extractEntriesParallel", () => {
    it("should extract entries in parallel", async () => {
      if (!testFileExists) {
        console.log("Skipping test: test file not found");
        return;
      }

      const wad = new WAD();
      wad.read(testWadPath);

      // Extract first 3 entries
      const entriesToExtract = wad.chunks.slice(0, 3);
      const outputDir = path.join(__dirname, "temp-parallel-extract");

      // Clean up output directory if it exists
      if (fs.existsSync(outputDir)) {
        fs.rmSync(outputDir, { recursive: true });
      }

      await wad.extractEntriesParallel(entriesToExtract, outputDir, {
        concurrency: 2,
        wadPath: testWadPath,
      });

      // Verify files were extracted
      expect(fs.existsSync(outputDir)).toBe(true);
      const files = fs.readdirSync(outputDir);
      expect(files.length).toBeGreaterThan(0);

      // Clean up
      fs.rmSync(outputDir, { recursive: true });
    });
  });

  describe("writeOptimized", () => {
    it("should write WAD file with optimized approach", () => {
      if (!testFileExists) {
        console.log("Skipping test: test file not found");
        return;
      }

      const wad = new WAD();
      wad.read(testWadPath);

      // Read all chunk data (required for writing)
      const bs = require("../../stream/bin-stream").BinStream.fromFile(
        testWadPath,
        "rb",
      );
      for (const chunk of wad.chunks) {
        chunk.readData(bs);
      }
      bs.close();

      const outputPath = path.join(__dirname, "temp-optimized.wad");

      // Write using optimized method
      wad.writeOptimized(outputPath);

      // Verify file was created
      expect(fs.existsSync(outputPath)).toBe(true);

      // Read back and verify
      const wadRead = new WAD();
      wadRead.read(outputPath);

      expect(wadRead.signature).toBe(wad.signature);
      // Version may differ (we always write 3.3)
      expect(wadRead.version).toBeGreaterThan(0);
      expect(wadRead.chunks.length).toBe(wad.chunks.length);

      // Clean up
      fs.unlinkSync(outputPath);
    });
  });

  describe("compression", () => {
    it("should compress chunk data with optimal settings", () => {
      const testData = Buffer.from("Hello, World! ".repeat(100));

      const result = WADChunk.compressChunkData(testData, {
        extension: "txt",
      });

      expect(result.compressed).toBeDefined();
      expect(result.type).toBe(WADCompressionType.Zstd);
      expect(result.compressed.length).toBeLessThan(testData.length);
    });

    it("should not compress audio files", () => {
      const testData = Buffer.from("Audio data");

      const result = WADChunk.compressChunkData(testData, {
        extension: "bnk",
      });

      expect(result.compressed).toBe(testData);
      expect(result.type).toBe(WADCompressionType.Raw);
    });
  });
});
