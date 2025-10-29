/**
 * ReleaseManifest format optimization tests
 * Validates optimizations maintain correctness and backward compatibility
 */

import {
  ReleaseManifest,
  ManifestHeader,
  ManifestFile,
  ManifestFolder,
} from "../release-manifest";
import { BinStream } from "../../stream/bin-stream";

describe("ReleaseManifest Optimization Tests", () => {
  describe("Functionality", () => {
    it("should create empty manifest", () => {
      const manifest = new ReleaseManifest();

      expect(manifest.header).toBeDefined();
      expect(manifest.folders).toEqual([]);
      expect(manifest.files.size).toBe(0);
    });

    it("should handle JSON serialization", () => {
      const manifest = new ReleaseManifest();
      manifest.header = {
        magic: "RLSM",
        majorVersion: 1,
        minorVersion: 0,
        projectNameIndex: 0,
        releaseVersion: 100,
      };

      const json = manifest.toJSON();

      expect(json.header.magic).toBe("RLSM");
      expect(json.header.majorVersion).toBe(1);
      expect(json.header.minorVersion).toBe(0);
      expect(json.header.releaseVersion).toBe(100);
      expect(json.files).toEqual([]);
    });

    it("should deserialize from JSON", () => {
      const json = {
        header: {
          magic: "RLSM",
          majorVersion: 1,
          minorVersion: 0,
          releaseVersion: 100,
        },
        files: [
          {
            path: "test/file.txt",
            version: "1.0.0",
            md5: "abcdef1234567890abcdef1234567890",
            sizeRaw: 1000,
            sizeCompressed: 500,
            date: "123456789",
            deployMode: 0,
          },
        ],
      };

      const manifest = ReleaseManifest.fromJSON(json);

      expect(manifest.header.magic).toBe("RLSM");
      expect(manifest.header.majorVersion).toBe(1);
      expect(manifest.files.size).toBe(1);

      const file = manifest.getFile("test/file.txt");
      expect(file).toBeDefined();
      expect(file?.version).toBe("1.0.0");
      expect(file?.md5).toBe("abcdef1234567890abcdef1234567890");
    });

    it("should get file by path", () => {
      const manifest = new ReleaseManifest();
      const testFile: ManifestFile = {
        path: "data/test.bin",
        version: "1.0",
        md5: "00112233445566778899aabbccddeeff",
        sizeRaw: 2000,
        sizeCompressed: 1000,
        date: BigInt(123456),
        deployMode: 1,
      };

      manifest.files.set(testFile.path, testFile);

      const retrieved = manifest.getFile("data/test.bin");
      expect(retrieved).toBeDefined();
      expect(retrieved?.path).toBe("data/test.bin");
      expect(retrieved?.version).toBe("1.0");
    });

    it("should get all files", () => {
      const manifest = new ReleaseManifest();

      manifest.files.set("file1.txt", {
        path: "file1.txt",
        version: "1.0",
        md5: "00000000000000000000000000000000",
        sizeRaw: 100,
        sizeCompressed: 50,
        date: BigInt(1),
        deployMode: 0,
      });

      manifest.files.set("file2.txt", {
        path: "file2.txt",
        version: "2.0",
        md5: "11111111111111111111111111111111",
        sizeRaw: 200,
        sizeCompressed: 100,
        date: BigInt(2),
        deployMode: 0,
      });

      const allFiles = manifest.getAllFiles();
      expect(allFiles.length).toBe(2);
    });

    it("should filter files by folder", () => {
      const manifest = new ReleaseManifest();

      manifest.files.set("folder1/file1.txt", {
        path: "folder1/file1.txt",
        version: "1.0",
        md5: "00000000000000000000000000000000",
        sizeRaw: 100,
        sizeCompressed: 50,
        date: BigInt(1),
        deployMode: 0,
      });

      manifest.files.set("folder1/file2.txt", {
        path: "folder1/file2.txt",
        version: "1.0",
        md5: "11111111111111111111111111111111",
        sizeRaw: 100,
        sizeCompressed: 50,
        date: BigInt(1),
        deployMode: 0,
      });

      manifest.files.set("folder2/file3.txt", {
        path: "folder2/file3.txt",
        version: "1.0",
        md5: "22222222222222222222222222222222",
        sizeRaw: 100,
        sizeCompressed: 50,
        date: BigInt(1),
        deployMode: 0,
      });

      const folder1Files = manifest.getFilesByFolder("folder1");
      expect(folder1Files.length).toBe(2);

      const folder2Files = manifest.getFilesByFolder("folder2");
      expect(folder2Files.length).toBe(1);
    });
  });

  describe("Export Compatibility", () => {
    it("should export ReleaseManifest class", () => {
      expect(ReleaseManifest).toBeDefined();
      expect(typeof ReleaseManifest).toBe("function");
    });

    it("should export ManifestHeader interface", () => {
      const header: ManifestHeader = {
        magic: "RLSM",
        majorVersion: 1,
        minorVersion: 0,
        projectNameIndex: 0,
        releaseVersion: 100,
      };

      expect(header.magic).toBe("RLSM");
    });

    it("should export ManifestFile interface", () => {
      const file: ManifestFile = {
        path: "test.txt",
        version: "1.0",
        md5: "00000000000000000000000000000000",
        sizeRaw: 100,
        sizeCompressed: 50,
        date: BigInt(123),
        deployMode: 0,
      };

      expect(file.path).toBe("test.txt");
    });

    it("should export ManifestFolder interface", () => {
      const folder: ManifestFolder = {
        nameIndex: 0,
        name: "test",
        parent: null,
        subFolders: [],
        files: [],
      };

      expect(folder.name).toBe("test");
    });

    it("should maintain all public methods", () => {
      const manifest = new ReleaseManifest();

      expect(typeof manifest.read).toBe("function");
      expect(typeof manifest.toJSON).toBe("function");
      expect(typeof manifest.getFile).toBe("function");
      expect(typeof manifest.getAllFiles).toBe("function");
      expect(typeof manifest.getFilesByFolder).toBe("function");
    });

    it("should maintain static methods", () => {
      expect(typeof ReleaseManifest.fromJSON).toBe("function");
    });

    it("should maintain public properties", () => {
      const manifest = new ReleaseManifest();

      expect(manifest.header).toBeDefined();
      expect(manifest.folders).toBeDefined();
      expect(manifest.files).toBeDefined();
    });
  });

  describe("Optimizations", () => {
    it("should use hex lookup table for MD5 conversion", () => {
      // This test verifies the optimization is in place
      // The hex lookup table should make MD5 conversion faster
      const manifest = new ReleaseManifest();

      // Create a mock buffer with RLSM header
      const bs = BinStream.create();
      bs.write_s("RLSM");
      bs.write_u32(1); // majorVersion
      bs.write_u32(0); // minorVersion
      bs.write_u32(0); // projectNameIndex
      bs.write_u32(100); // releaseVersion
      bs.write_u32(0); // folderCount
      bs.write_u32(1); // fileCount

      // Write file entry
      bs.write_u32(0); // nameIndex
      bs.write_u32(1); // versionIndex

      // Write MD5 (16 bytes)
      for (let i = 0; i < 16; i++) {
        bs.write_u8(i);
      }

      bs.write_u32(1000); // sizeRaw
      bs.write_u32(500); // sizeCompressed
      bs.write_u64(BigInt(123456)); // date
      bs.write_u32(0); // deployMode
      bs.write_u32(0); // folderIndex

      // Write name table
      bs.write_u32(2); // nameTableCount
      bs.write_u32(8); // name length
      bs.write_s("test.txt");
      bs.write_u32(3); // version length
      bs.write_s("1.0");

      const buffer = bs.getBuffer();

      // Read should work without errors
      expect(() => {
        manifest.read("", buffer);
      }).not.toThrow();

      // Verify MD5 was converted correctly
      const file = manifest.getAllFiles()[0];
      expect(file.md5).toBe("000102030405060708090a0b0c0d0e0f");
    });

    it("should handle buffer pooling gracefully", () => {
      // This test ensures buffer pooling doesn't cause issues
      const manifest = new ReleaseManifest();

      // Multiple reads should work without buffer conflicts
      for (let i = 0; i < 3; i++) {
        const bs = BinStream.create();
        bs.write_s("RLSM");
        bs.write_u32(1);
        bs.write_u32(0);
        bs.write_u32(0);
        bs.write_u32(100);
        bs.write_u32(0); // folderCount
        bs.write_u32(0); // fileCount
        bs.write_u32(0); // nameTableCount

        const buffer = bs.getBuffer();

        expect(() => {
          manifest.read("", buffer);
        }).not.toThrow();
      }
    });
  });
});
