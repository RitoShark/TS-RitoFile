/**
 * ReleaseManifest (RMAN) API-surface tests.
 *
 * The format-level parsing of real manifests is covered in rman.test.ts (which
 * needs fixture files). These tests validate the in-memory API and error
 * handling without fixtures.
 */

import { ReleaseManifest } from "../release-manifest";

describe("ReleaseManifest (RMAN) API", () => {
  it("constructs an empty manifest with the expected shape", () => {
    const manifest = new ReleaseManifest();
    expect(manifest.version).toEqual([0, 0]);
    expect(manifest.bundles).toEqual([]);
    expect(manifest.files).toEqual([]);
    expect(manifest.directories).toEqual([]);
    expect(manifest.fileFlags).toEqual([]);
  });

  it("exposes the expected helper methods", () => {
    const manifest = new ReleaseManifest();
    expect(typeof manifest.read).toBe("function");
    expect(typeof manifest.fromBuffer).toBe("function");
    expect(typeof manifest.filePaths).toBe("function");
    expect(typeof manifest.fileFlagNames).toBe("function");
    expect(typeof manifest.filesWithFlag).toBe("function");
    expect(typeof manifest.chunkIndex).toBe("function");
    expect(typeof manifest.fileChunks).toBe("function");
  });

  it("rejects a buffer without the RMAN magic", () => {
    const manifest = new ReleaseManifest();
    const bad = Buffer.alloc(32);
    bad.write("XXXX", 0, "utf-8");
    expect(() => manifest.fromBuffer(bad)).toThrow(/signature/i);
  });

  it("rejects an unsupported major version", () => {
    const manifest = new ReleaseManifest();
    const buf = Buffer.alloc(32);
    buf.write("RMAN", 0, "utf-8");
    buf.writeUInt8(9, 4); // major = 9 (unsupported)
    buf.writeUInt8(0, 5);
    expect(() => manifest.fromBuffer(buf)).toThrow(/version/i);
  });

  it("serializes a summary via toJSON", () => {
    const manifest = new ReleaseManifest();
    const json = manifest.toJSON();
    expect(json).toHaveProperty("version");
    expect(json).toHaveProperty("fileCount", 0);
    expect(json).toHaveProperty("bundleCount", 0);
  });

  it("computes an empty chunk index and file paths with no data", () => {
    const manifest = new ReleaseManifest();
    expect(manifest.chunkIndex().size).toBe(0);
    expect(manifest.filePaths()).toEqual([]);
  });
});
