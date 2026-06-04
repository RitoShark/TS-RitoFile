/**
 * RMAN (release manifest) format implementation.
 *
 * A `.manifest` file is a small header followed by a zstd-compressed FlatBuffer
 * body. The body contains four tables — bundles (each with chunks), files,
 * directories, and a locale/platform flag table. Full file paths are rebuilt by
 * walking each file's directory chain; file bodies are reconstructed by
 * concatenating the decompressed contents of their ordered chunk ids, which are
 * located inside CDN bundles.
 *
 * This is a reader. (The previous implementation in this file parsed a different,
 * legacy "RLSM" release-manifest layout and could not read any modern RMAN file.)
 */

import * as fs from "fs";
import * as zstd from "zstd-napi";
import { JsonSerializable } from "../core/json-encoder";

const RMAN_MAGIC = "RMAN";
// magic(4) + major(1) + minor(1) + flags(2) + offset(4) + compressedSize(4)
// + manifestId(8) + uncompressedSize(4)
const HEADER_LEN = 28;

export interface RMANChunk {
  id: bigint;
  compressedSize: number;
  uncompressedSize: number;
}

export interface RMANBundle {
  id: bigint;
  chunks: RMANChunk[];
}

export interface RMANDirectory {
  id: bigint;
  parentId: bigint | null;
  name: string;
}

export interface RMANFlag {
  id: number;
  name: string;
}

/** File-entry fields the reader preserves verbatim but does not interpret. */
export interface RMANFileExtra {
  field5: number | null;
  field6: number | null;
  field8: number | null;
  field10: number | null;
  field11: number | null;
}

export interface RMANFileEntry {
  id: bigint;
  name: string;
  size: number;
  directoryId: bigint | null;
  chunkIds: bigint[];
  link: string | null;
  permissions: number;
  flagsMask: bigint | null;
  extra: RMANFileExtra;
}

export interface RMANChunkRange {
  bundleId: bigint;
  chunkId: bigint;
  offsetInBundle: number;
  compressedSize: number;
  uncompressedSize: number;
}

/**
 * Bounds-checked walker over the decompressed FlatBuffer body. RMAN uses signed
 * self-relative offsets and a vtable per table; the cursor tracks a position
 * into the body and every read validates the range before slicing.
 */
class FlatCursor {
  constructor(
    public readonly body: Buffer,
    public offset: number,
  ) {}

  private slice(at: number, n: number): Buffer {
    if (at < 0 || n < 0) throw new Error("RMAN: negative offset");
    const end = at + n;
    if (end > this.body.length) throw new Error("RMAN: read past end of body");
    return this.body.subarray(at, end);
  }

  readSlice(n: number): Buffer {
    const s = this.slice(this.offset, n);
    this.offset += n;
    return s;
  }

  skip(n: number): void {
    const next = this.offset + n;
    if (next < 0) throw new Error("RMAN: negative offset");
    this.offset = next;
  }

  readU8(): number {
    return this.readSlice(1)[0];
  }

  readI32(): number {
    return this.readSlice(4).readInt32LE(0);
  }

  readU32(): number {
    return this.readSlice(4).readUInt32LE(0);
  }

  readU64(): bigint {
    return this.readSlice(8).readBigUInt64LE(0);
  }

  /** Read a self-relative i32 offset; return the absolute body offset. */
  readOffset(): number {
    const base = this.offset;
    return base + this.readI32();
  }

  /** Follow a self-relative offset into a fresh cursor. */
  subcursor(): FlatCursor {
    return new FlatCursor(this.body, this.readOffset());
  }

  /** Resolve this entry's vtable and expose its indexed fields. */
  fields(): Fields {
    const entry = this.offset;
    const vtableRel = this.readI32();
    const vtable = entry - vtableRel + 4;
    return new Fields(this.body, vtable, entry);
  }
}

/**
 * Indexed-field view of one FlatBuffer table. `vtable` points past the two u16
 * header entries to the field-offset array; each field's u16 slot is its byte
 * offset from `entry`, where 0 means the field is absent.
 */
class Fields {
  constructor(
    private readonly body: Buffer,
    private readonly vtable: number,
    private readonly entry: number,
  ) {}

  private at(absolute: number, n: number): Buffer {
    if (absolute < 0 || n < 0) throw new Error("RMAN: negative offset");
    const end = absolute + n;
    if (end > this.body.length) throw new Error("RMAN: read past end of body");
    return this.body.subarray(absolute, end);
  }

  private fieldOffset(field: number): number {
    const at = this.vtable + 2 * field;
    return this.at(at, 2).readUInt16LE(0);
  }

  private fieldAt(field: number): number | null {
    const o = this.fieldOffset(field);
    return o === 0 ? null : this.entry + o;
  }

  getU8(field: number): number | null {
    const at = this.fieldAt(field);
    return at === null ? null : this.at(at, 1)[0];
  }

  getU16(field: number): number | null {
    const at = this.fieldAt(field);
    return at === null ? null : this.at(at, 2).readUInt16LE(0);
  }

  getU32(field: number): number | null {
    const at = this.fieldAt(field);
    return at === null ? null : this.at(at, 4).readUInt32LE(0);
  }

  getU64(field: number): bigint | null {
    const at = this.fieldAt(field);
    return at === null ? null : this.at(at, 8).readBigUInt64LE(0);
  }

  /** Cursor that a field's self-relative offset points to. */
  offsetCursor(field: number): FlatCursor | null {
    const at = this.fieldAt(field);
    if (at === null) return null;
    const c = new FlatCursor(this.body, at);
    return new FlatCursor(this.body, c.readOffset());
  }

  /** Follow a field's offset to a length-prefixed UTF-8 string. */
  getStr(field: number): string | null {
    const c = this.offsetCursor(field);
    if (c === null) return null;
    const len = c.readI32();
    return c.readSlice(len).toString("utf-8");
  }
}

function parseTable<T>(
  body: Buffer,
  offset: number,
  parse: (c: FlatCursor) => T,
): T[] {
  const cursor = new FlatCursor(body, offset);
  const count = cursor.readU32();
  const out: T[] = [];
  for (let i = 0; i < count; i++) {
    out.push(parse(cursor.subcursor()));
  }
  return out;
}

function parseChunks(cursor: FlatCursor): RMANChunk[] {
  const count = cursor.readU32();
  const out: RMANChunk[] = [];
  for (let i = 0; i < count; i++) {
    const fields = cursor.subcursor().fields();
    const id = fields.getU64(0);
    const compressedSize = fields.getU32(1);
    const uncompressedSize = fields.getU32(2);
    if (id === null || compressedSize === null || uncompressedSize === null) {
      throw new Error("RMAN: malformed chunk");
    }
    out.push({ id, compressedSize, uncompressedSize });
  }
  return out;
}

function parseBundle(cursor: FlatCursor): RMANBundle {
  const fields = cursor.fields();
  const id = fields.getU64(0);
  if (id === null) throw new Error("RMAN: malformed bundle id");
  const chunkCursor = fields.offsetCursor(1);
  const chunks = chunkCursor ? parseChunks(chunkCursor) : [];
  return { id, chunks };
}

/**
 * Flag-table entries use a fixed body layout: a self-relative vtable pointer
 * (i32), three reserved bytes, the flag id (u8) at entry offset 7, then a
 * self-relative offset (i32) to the length-prefixed name at offset 8.
 */
function parseFlag(cursor: FlatCursor): RMANFlag {
  cursor.skip(4);
  cursor.skip(3);
  const id = cursor.readU8();
  const nameCursor = cursor.subcursor();
  const len = nameCursor.readI32();
  const name = nameCursor.readSlice(len).toString("utf-8");
  return { id, name };
}

function parseChunkIds(cursor: FlatCursor): bigint[] {
  const count = cursor.readU32();
  const out: bigint[] = [];
  for (let i = 0; i < count; i++) {
    out.push(cursor.readU64());
  }
  return out;
}

function parseFile(cursor: FlatCursor): RMANFileEntry {
  const fields = cursor.fields();
  const id = fields.getU64(0);
  const size = fields.getU32(2);
  const name = fields.getStr(3);
  if (id === null || size === null || name === null) {
    throw new Error("RMAN: malformed file entry");
  }
  const chunkCursor = fields.offsetCursor(7);
  const chunkIds = chunkCursor ? parseChunkIds(chunkCursor) : [];
  const link = fields.getStr(9);
  return {
    id,
    name,
    size,
    directoryId: fields.getU64(1),
    chunkIds,
    link: link && link.length > 0 ? link : null,
    permissions: fields.getU8(12) ?? 0,
    flagsMask: fields.getU64(4),
    extra: {
      field5: fields.getU32(5),
      field6: fields.getU32(6),
      field8: fields.getU32(8),
      field10: fields.getU32(10),
      field11: fields.getU16(11),
    },
  };
}

function parseDirectory(cursor: FlatCursor): RMANDirectory {
  const fields = cursor.fields();
  const name = fields.getStr(2);
  if (name === null) throw new Error("RMAN: malformed directory name");
  return {
    id: fields.getU64(0) ?? 0n,
    parentId: fields.getU64(1),
    name,
  };
}

export class ReleaseManifest implements JsonSerializable {
  public version: [number, number] = [0, 0];
  public flags = 0;
  public manifestId = 0n;
  public bundles: RMANBundle[] = [];
  public files: RMANFileEntry[] = [];
  public directories: RMANDirectory[] = [];
  public fileFlags: RMANFlag[] = [];

  /** Read an RMAN manifest from a file path or a raw buffer. */
  read(path?: string, raw?: Buffer): this {
    const buf = raw ?? fs.readFileSync(path as string);
    return this.fromBuffer(buf);
  }

  fromBuffer(buf: Buffer): this {
    const magic = buf.subarray(0, 4).toString("utf-8");
    if (magic !== RMAN_MAGIC) {
      throw new Error(
        `pyRitoFile: Failed: Read RMAN: Wrong file signature: ${magic}`,
      );
    }
    const major = buf.readUInt8(4);
    const minor = buf.readUInt8(5);
    if (major !== 2) {
      throw new Error(
        `pyRitoFile: Failed: Read RMAN: Unsupported version: ${major}.${minor}`,
      );
    }
    this.version = [major, minor];
    this.flags = buf.readUInt16LE(6);
    const offset = buf.readUInt32LE(8);
    const compressedSize = buf.readUInt32LE(12);
    this.manifestId = buf.readBigUInt64LE(16);
    // uncompressedSize at 24 (u32) — informational; not needed for decode.

    if (offset < HEADER_LEN) {
      throw new Error("RMAN: body offset overlaps header");
    }
    const compressed = buf.subarray(offset, offset + compressedSize);
    const body = zstd.decompress(compressed);

    this.parseBody(body);
    return this;
  }

  private parseBody(body: Buffer): void {
    const root = new FlatCursor(body, 0);
    const headerLen = root.readI32();
    root.skip(headerLen);

    const bundlesOff = root.readOffset();
    const flagsOff = root.readOffset();
    const filesOff = root.readOffset();
    const dirsOff = root.readOffset();

    this.bundles = parseTable(body, bundlesOff, parseBundle);
    this.fileFlags = parseTable(body, flagsOff, parseFlag);
    this.files = parseTable(body, filesOff, parseFile);
    this.directories = parseTable(body, dirsOff, parseDirectory);
  }

  private dirPath(id: bigint, byId: Map<bigint, RMANDirectory>): string {
    const parts: string[] = [];
    let current = byId.get(id);
    const seen = new Set<bigint>();
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      if (current.name.length > 0) parts.push(current.name);
      const pid = current.parentId;
      current = pid !== null && pid !== current.id ? byId.get(pid) : undefined;
    }
    parts.reverse();
    return parts.join("/");
  }

  /** Full file paths paired with their extracted size. */
  filePaths(): Array<{ path: string; size: number }> {
    const byId = new Map<bigint, RMANDirectory>();
    for (const d of this.directories) byId.set(d.id, d);

    return this.files.map((f) => {
      let path: string;
      if (f.directoryId !== null) {
        const dir = this.dirPath(f.directoryId, byId);
        path = dir.length > 0 ? `${dir}/${f.name}` : f.name;
      } else {
        path = f.name;
      }
      return { path, size: f.size };
    });
  }

  /** Names of the flags (locale/platform tags) active for a file. */
  fileFlagNames(file: RMANFileEntry): string[] {
    if (file.flagsMask === null) return [];
    const mask = file.flagsMask;
    return this.fileFlags
      .filter((f) => (mask & (1n << BigInt(f.id))) !== 0n)
      .map((f) => f.name);
  }

  /** Every file whose flag mask includes the flag named `tag`. */
  filesWithFlag(tag: string): RMANFileEntry[] {
    const flag = this.fileFlags.find((f) => f.name === tag);
    if (!flag) return [];
    const bit = 1n << BigInt(flag.id);
    return this.files.filter(
      (f) => f.flagsMask !== null && (f.flagsMask & bit) !== 0n,
    );
  }

  /** Index every chunk by id, recording its bundle and running byte offset. */
  chunkIndex(): Map<bigint, RMANChunkRange> {
    const index = new Map<bigint, RMANChunkRange>();
    for (const bundle of this.bundles) {
      let offset = 0;
      for (const chunk of bundle.chunks) {
        if (!index.has(chunk.id)) {
          index.set(chunk.id, {
            bundleId: bundle.id,
            chunkId: chunk.id,
            offsetInBundle: offset,
            compressedSize: chunk.compressedSize,
            uncompressedSize: chunk.uncompressedSize,
          });
        }
        offset += chunk.compressedSize;
      }
    }
    return index;
  }

  /** Ordered chunk byte-ranges that reconstruct a file. */
  fileChunks(
    file: RMANFileEntry,
    index: Map<bigint, RMANChunkRange> = this.chunkIndex(),
  ): RMANChunkRange[] {
    const out: RMANChunkRange[] = [];
    for (const id of file.chunkIds) {
      const range = index.get(id);
      if (range) out.push(range);
    }
    return out;
  }

  toJSON(): any {
    return {
      version: `${this.version[0]}.${this.version[1]}`,
      flags: this.flags,
      manifestId: this.manifestId.toString(16).padStart(16, "0"),
      bundleCount: this.bundles.length,
      fileCount: this.files.length,
      directoryCount: this.directories.length,
      fileFlags: this.fileFlags,
    };
  }
}
