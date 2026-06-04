/**
 * Validates WAD chunk-table parsing and the type-byte (compression + subchunk
 * count nibble) read/write logic against a real archive. The type byte packs
 * `(subchunkCount << 4) | compressionType`; a regression here silently dropped
 * the count and mis-derived it from the masked value (always 0).
 */

import * as fs from "fs";
import { WAD, WADCompressionType } from "../wad";
import { maybeFixture } from "../../__tests__/fixtures";

const wadPath = maybeFixture("Azir.wad.client") ?? maybeFixture("DATA.wad.client");
const describeIf = wadPath ? describe : describe.skip;

describeIf("WAD chunk-table round-trip (real fixture)", () => {
  let wad: WAD;
  let buf: Buffer;

  beforeAll(() => {
    buf = fs.readFileSync(wadPath as string);
    wad = new WAD();
    wad.read(wadPath as string);
  });

  it("parses a non-empty chunk table", () => {
    expect(wad.chunks.length).toBeGreaterThan(0);
  });

  it("derives compressionType and subchunkCount from the raw type byte", () => {
    // Compute the chunk-table start from the header (v3: 2 magic + 2 version +
    // 256 pad + 8 checksum + 4 count = first entry at 272).
    const major = buf.readUInt8(2);
    expect(major).toBe(3);
    const tableStart = 272;
    const ENTRY = 32;

    for (let i = 0; i < wad.chunks.length; i++) {
      const typeByte = buf.readUInt8(tableStart + i * ENTRY + 20);
      const chunk = wad.chunks[i];
      expect(chunk.compressionType).toBe(typeByte & 0x0f);
      expect(chunk.subchunkCount).toBe(typeByte >> 4);
      // The reconstructed write byte must equal the original.
      const repacked =
        (((chunk.subchunkCount ?? 0) & 0x0f) << 4) |
        (chunk.compressionType! & 0x0f);
      expect(repacked).toBe(typeByte);
    }
  });

  it("only yields known compression types", () => {
    const valid = new Set([
      WADCompressionType.Raw,
      WADCompressionType.Gzip,
      WADCompressionType.Satellite,
      WADCompressionType.Zstd,
      WADCompressionType.ZstdChunked,
    ]);
    for (const chunk of wad.chunks) {
      expect(valid.has(chunk.compressionType!)).toBe(true);
    }
  });
});
