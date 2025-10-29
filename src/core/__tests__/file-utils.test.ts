/**
 * Tests for file-utils optimizations
 */

import {
  guessFileFormat,
  getFileExtension,
  isValidPath,
  ensureDirectoryExists,
  normalizePath,
  getFileSize,
  isDirectory,
  isFile,
  clearPathCache,
  clearDirCache,
  clearAllCaches,
} from "../file-utils";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

describe("File Utils (Optimized)", () => {
  describe("guessFileFormat", () => {
    it("should detect SKL new format", () => {
      const buffer = Buffer.alloc(8);
      buffer.writeUInt32LE(0x22fd4fc3, 4);
      expect(guessFileFormat(buffer)).toBe("skl");
    });

    it("should detect SKN format", () => {
      const buffer = Buffer.alloc(4);
      buffer.writeUInt32LE(0x00112233, 0);
      expect(guessFileFormat(buffer)).toBe("skn");
    });

    it("should detect BIN format (PROP)", () => {
      const buffer = Buffer.from("PROP\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("bin");
    });

    it("should detect BIN format (PTCH)", () => {
      const buffer = Buffer.from("PTCH\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("bin");
    });

    it("should detect WAD format", () => {
      const buffer = Buffer.from("RW\x00\x00");
      expect(guessFileFormat(buffer)).toBe("wad");
    });

    it("should detect BNK format", () => {
      const buffer = Buffer.from("BKHD\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("bnk");
    });

    it("should detect TEX format", () => {
      const buffer = Buffer.from("TEX\0\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("tex");
    });

    it("should detect MAPGEO format", () => {
      const buffer = Buffer.from("OEGM\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("mapgeo");
    });

    it("should detect ANM format (r3d2anmd)", () => {
      const buffer = Buffer.from("r3d2anmd\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("anm");
    });

    it("should detect ANM format (r3d2canm)", () => {
      const buffer = Buffer.from("r3d2canm\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("anm");
    });

    it("should detect SCB format", () => {
      const buffer = Buffer.from("r3d2Mesh\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("scb");
    });

    it("should detect SCO format", () => {
      const buffer = Buffer.from("[ObjectBegin]\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBe("sco");
    });

    it("should return null for unknown format", () => {
      const buffer = Buffer.from("UNKNOWN\x00\x00\x00\x00");
      expect(guessFileFormat(buffer)).toBeNull();
    });

    it("should return null for buffer too small", () => {
      const buffer = Buffer.alloc(2);
      expect(guessFileFormat(buffer)).toBeNull();
    });
  });

  describe("getFileExtension", () => {
    it("should return correct extension for known formats", () => {
      expect(getFileExtension("skl")).toBe(".skl");
      expect(getFileExtension("skn")).toBe(".skn");
      expect(getFileExtension("anm")).toBe(".anm");
      expect(getFileExtension("bin")).toBe(".bin");
      expect(getFileExtension("bnk")).toBe(".bnk");
      expect(getFileExtension("wpk")).toBe(".wpk");
      expect(getFileExtension("tex")).toBe(".tex");
      expect(getFileExtension("wad")).toBe(".wad.client");
      expect(getFileExtension("sco")).toBe(".sco");
      expect(getFileExtension("scb")).toBe(".scb");
      expect(getFileExtension("mapgeo")).toBe(".mapgeo");
      expect(getFileExtension("rst")).toBe(".rst");
    });

    it("should return generic extension for unknown format", () => {
      expect(getFileExtension("unknown")).toBe(".unknown");
      expect(getFileExtension("xyz")).toBe(".xyz");
    });
  });

  describe("isValidPath", () => {
    it("should return true for existing file", () => {
      const testFile = path.join(__dirname, "file-utils.test.ts");
      expect(isValidPath(testFile)).toBe(true);
    });

    it("should return false for non-existing file", () => {
      const testFile = path.join(__dirname, "non-existing-file-12345.txt");
      expect(isValidPath(testFile)).toBe(false);
    });

    it("should use cache by default", () => {
      const testFile = path.join(__dirname, "file-utils.test.ts");

      // First call
      const result1 = isValidPath(testFile);

      // Second call should use cache
      const result2 = isValidPath(testFile);

      expect(result1).toBe(result2);
      expect(result1).toBe(true);
    });

    it("should bypass cache when requested", () => {
      const testFile = path.join(__dirname, "file-utils.test.ts");

      const result = isValidPath(testFile, false);
      expect(result).toBe(true);
    });
  });

  describe("ensureDirectoryExists", () => {
    it("should create directory if it does not exist", () => {
      const tempDir = path.join(os.tmpdir(), `test-dir-${Date.now()}`);
      const testFile = path.join(tempDir, "test.txt");

      try {
        ensureDirectoryExists(testFile);
        expect(fs.existsSync(tempDir)).toBe(true);
      } finally {
        // Cleanup
        if (fs.existsSync(tempDir)) {
          fs.rmdirSync(tempDir);
        }
      }
    });

    it("should not fail if directory already exists", () => {
      const tempDir = path.join(os.tmpdir(), `test-dir-${Date.now()}`);
      fs.mkdirSync(tempDir, { recursive: true });

      try {
        const testFile = path.join(tempDir, "test.txt");
        ensureDirectoryExists(testFile);
        expect(fs.existsSync(tempDir)).toBe(true);
      } finally {
        // Cleanup
        if (fs.existsSync(tempDir)) {
          fs.rmdirSync(tempDir);
        }
      }
    });
  });

  describe("normalizePath", () => {
    it("should normalize path separators", () => {
      const result = normalizePath("path\\to\\file.txt");
      expect(result).toBe("path/to/file.txt");
    });

    it("should handle already normalized paths", () => {
      const result = normalizePath("path/to/file.txt");
      expect(result).toBe("path/to/file.txt");
    });
  });

  describe("getFileSize", () => {
    it("should return file size for existing file", () => {
      const testFile = path.join(__dirname, "file-utils.test.ts");
      const size = getFileSize(testFile);
      expect(size).toBeGreaterThan(0);
    });

    it("should return -1 for non-existing file", () => {
      const testFile = path.join(__dirname, "non-existing-file-12345.txt");
      const size = getFileSize(testFile);
      expect(size).toBe(-1);
    });
  });

  describe("isDirectory", () => {
    it("should return true for directory", () => {
      const result = isDirectory(__dirname);
      expect(result).toBe(true);
    });

    it("should return false for file", () => {
      const testFile = path.join(__dirname, "file-utils.test.ts");
      const result = isDirectory(testFile);
      expect(result).toBe(false);
    });

    it("should return false for non-existing path", () => {
      const result = isDirectory("/non/existing/path/12345");
      expect(result).toBe(false);
    });
  });

  describe("isFile", () => {
    it("should return true for file", () => {
      const testFile = path.join(__dirname, "file-utils.test.ts");
      const result = isFile(testFile);
      expect(result).toBe(true);
    });

    it("should return false for directory", () => {
      const result = isFile(__dirname);
      expect(result).toBe(false);
    });

    it("should return false for non-existing path", () => {
      const result = isFile("/non/existing/file/12345.txt");
      expect(result).toBe(false);
    });
  });

  describe("cache management", () => {
    it("should clear path cache", () => {
      const testFile = path.join(__dirname, "file-utils.test.ts");

      // Populate cache
      isValidPath(testFile);

      // Clear cache
      clearPathCache();

      // Should still work after clearing
      expect(isValidPath(testFile)).toBe(true);
    });

    it("should clear directory cache", () => {
      const tempDir = path.join(os.tmpdir(), `test-dir-${Date.now()}`);
      const testFile = path.join(tempDir, "test.txt");

      try {
        // Populate cache
        ensureDirectoryExists(testFile);

        // Clear cache
        clearDirCache();

        // Should still work after clearing
        ensureDirectoryExists(testFile);
        expect(fs.existsSync(tempDir)).toBe(true);
      } finally {
        // Cleanup
        if (fs.existsSync(tempDir)) {
          fs.rmdirSync(tempDir);
        }
      }
    });

    it("should clear all caches", () => {
      const testFile = path.join(__dirname, "file-utils.test.ts");

      // Populate caches
      isValidPath(testFile);
      ensureDirectoryExists(testFile);

      // Clear all caches
      clearAllCaches();

      // Should still work after clearing
      expect(isValidPath(testFile)).toBe(true);
    });
  });
});
