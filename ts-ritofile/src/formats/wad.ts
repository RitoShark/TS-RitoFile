/**
 * WAD (Archive) format implementation
 * 1:1 port of Python pyritofile WAD functionality
 */

import * as fs from 'fs';
import * as zlib from 'zlib';
import * as zstd from 'zstd-napi';
import { BinStream } from '../stream/bin-stream';
import { JsonSerializable } from '../core/json-encoder';
import { 
  wad_name_to_hash, 
  wad_hash_to_hex, 
  wad_hex_to_hash, 
  wad_name_or_hex_to_hash,
  wad_hex_to_name,
  guess_extension,
  parse_extension,
  xxh3_64_intdigest
} from '../hash/hash-utils';

// Signature to extension mapping - matches Python exactly
const signatureToExtension: Record<string, string> = {
  'OggS': 'ogg',
  '00010000': 'ttf',
  '1a45dfa3': 'webm',
  'true': 'ttf',
  'OTTO\0': 'otf',
  '"use strict";': 'min.js',
  '<template ': 'template.html',
  '<!-- Elements -->': 'template.html',
  'DDS ': 'dds',
  '<svg': 'svg',
  'PROP': 'bin',
  'PTCH': 'bin',
  'BKHD': 'bnk',
  'r3d2Mesh': 'scb',
  'r3d2anmd': 'anm',
  'r3d2canm': 'anm',
  'r3d2sklt': 'skl',
  'r3d2': 'wpk',
  '33221100': 'skn',
  'PreLoadBuildingBlocks = {': 'preload',
  '\x1bLuaQ\x00\x01\x04\x04': 'luabin',
  '\x1bLuaQ\x00\x01\x04\x08': 'luabin64',
  '023d0028': 'troybin',
  '[ObjectBegin]': 'sco',
  'OEGM': 'mapgeo',
  'TEX\0': 'tex',
  'RW': 'wad'
};

export enum WADCompressionType {
  Raw = 0,
  Gzip = 1,
  Satellite = 2,
  Zstd = 3,
  ZstdChunked = 4
}

export class WADChunk implements JsonSerializable {
  public id?: number;
  public hash?: string;
  public offset?: number;
  public compressedSize?: number;
  public decompressedSize?: number;
  public compressionType?: WADCompressionType;
  public duplicated?: boolean;
  public subchunkStart?: number;
  public subchunkCount?: number;
  public checksum?: bigint;
  public data?: Buffer;
  public extension?: string;

  constructor(
    id?: number,
    hash?: string,
    offset?: number,
    compressedSize?: number,
    decompressedSize?: number,
    compressionType?: WADCompressionType,
    duplicated?: boolean,
    subchunkStart?: number,
    subchunkCount?: number,
    checksum?: bigint,
    data?: Buffer,
    extension?: string
  ) {
    this.id = id;
    this.hash = hash;
    this.offset = offset;
    this.compressedSize = compressedSize;
    this.decompressedSize = decompressedSize;
    this.compressionType = compressionType;
    this.duplicated = duplicated;
    this.subchunkStart = subchunkStart;
    this.subchunkCount = subchunkCount;
    this.checksum = checksum;
    this.data = data;
    this.extension = extension;
  }

  /**
   * Create a default WADChunk with specified parameters
   * Matches Python WADChunk.default() method
   */
  static default(options: {
    id?: number;
    hash?: string;
    offset?: number;
    compressedSize?: number;
    decompressedSize?: number;
    compressionType?: WADCompressionType;
    duplicated?: boolean;
    subchunkStart?: number;
    subchunkCount?: number;
    checksum?: bigint;
  } = {}): WADChunk {
    const chunk = new WADChunk();
    chunk.id = options.id ?? 0;
    chunk.hash = options.hash ?? '';
    chunk.offset = options.offset ?? 0;
    chunk.compressedSize = options.compressedSize ?? 0;
    chunk.decompressedSize = options.decompressedSize ?? 0;
    chunk.compressionType = options.compressionType ?? WADCompressionType.Raw;
    chunk.duplicated = options.duplicated ?? false;
    chunk.subchunkStart = options.subchunkStart ?? 0;
    chunk.subchunkCount = options.subchunkCount ?? 0;
    chunk.checksum = options.checksum ?? 0n;
    return chunk;
  }

  /**
   * Free the data buffer to save memory
   * Matches Python free_data() method
   */
  freeData(): void {
    this.data = undefined;
  }

  /**
   * Read and decompress chunk data from the binary stream
   * Matches Python read_data() method exactly
   */
  readData(bs: BinStream): void {
    // Read data and decompress
    bs.seek(this.offset!);
    const raw = bs.read(this.compressedSize!);

    if (this.compressionType === WADCompressionType.Raw) {
      this.data = raw;
    } else if (this.compressionType === WADCompressionType.Gzip) {
      this.data = zlib.gunzipSync(raw);
    } else if (this.compressionType === WADCompressionType.Satellite) {
      // Satellite is not supported
      this.data = undefined;
    } else if (this.compressionType === WADCompressionType.Zstd) {
      this.data = zstd.decompress(raw);
    } else if (this.compressionType === WADCompressionType.ZstdChunked) {
      if (raw.subarray(0, 4).equals(Buffer.from([0x28, 0xb5, 0x2f, 0xfd]))) {
        this.data = zstd.decompress(raw);
      } else {
        this.data = raw;
      }
    }

    // Guess extension if not set
    if (this.extension === undefined && this.data) {
      this.extension = guess_extension(this.data);
    }
  }

  /**
   * Write chunk data to the binary stream with compression
   * Matches Python write_data() method exactly
   */
  writeData(
    bs: BinStream, 
    chunkId: number, 
    chunkHash: string, 
    chunkData: Buffer, 
    options: { previousChunks?: WADChunk[] } = {}
  ): void {
    this.hash = chunkHash;

    // Determine compression based on extension
    if (this.extension === 'bnk' || this.extension === 'wpk') {
      this.data = chunkData;
      this.compressionType = WADCompressionType.Raw;
    } else {
      this.data = zstd.compress(chunkData);
      this.compressionType = WADCompressionType.Zstd;
    }

    this.compressedSize = this.data!.length;
    this.decompressedSize = chunkData.length;
    this.checksum = xxh3_64_intdigest(this.data!.toString('binary'));

    // Check for duplicated data
    if (options.previousChunks) {
      let dupedId: number | undefined;
      let dupedChunk: WADChunk | undefined;

      for (let id = 0; id < options.previousChunks.length; id++) {
        const chunk = options.previousChunks[id];
        if (chunk.checksum === this.checksum && 
            chunk.compressedSize === this.compressedSize && 
            chunk.decompressedSize === this.decompressedSize) {
          dupedId = id;
          dupedChunk = chunk;
          break;
        }
      }

      if (dupedChunk) {
        // If there is a duped chunk in previous
        if (!dupedChunk.duplicated) {
          // If the chunk was not a duped chunk
          // Rewrite the duplicated value for the previous chunk
          dupedChunk.duplicated = true;
          bs.seek(272 + dupedId! * 32 + 21);
          bs.write_b(dupedChunk.duplicated ? 1 : 0);
        }
        // Set this chunk as duplicated and copy the offset from duped chunk
        this.duplicated = true;
        this.offset = dupedChunk.offset;
      }
    }

    if (!this.duplicated) {
      // If it's duplicated don't need to write data
      // Go to end file, save data offset and write chunk data
      bs.seek(0, 2); // Seek to end
      this.offset = bs.tell();
      bs.write(this.data!);
    }

    // Go to this chunk offset and write stuffs
    // The first chunk starts at 272 (because we write version 3.3)
    this.id = chunkId;
    const chunkOffset = 272 + chunkId * 32;
    bs.seek(chunkOffset);
    bs.write_u64(wad_name_or_hex_to_hash(chunkHash));
    bs.write_u32(this.offset!);
    bs.write_u32(this.compressedSize!);
    bs.write_u32(this.decompressedSize!);
    bs.write_u8(this.compressionType);
    bs.write_b(this.duplicated! ? 1 : 0);
    bs.write_u16(0);
    bs.write_u64(this.checksum!);
  }

  toJSON(): any {
    return {
      id: this.id,
      hash: this.hash,
      offset: this.offset,
      compressedSize: this.compressedSize,
      decompressedSize: this.decompressedSize,
      compressionType: this.compressionType,
      duplicated: this.duplicated,
      subchunkStart: this.subchunkStart,
      subchunkCount: this.subchunkCount,
      checksum: this.checksum?.toString(),
      extension: this.extension
    };
  }
}

export class WAD implements JsonSerializable {
  public signature?: string;
  public version?: number;
  public chunks: WADChunk[] = [];

  constructor(signature?: string, version?: number, chunks?: WADChunk[]) {
    this.signature = signature;
    this.version = version;
    this.chunks = chunks ?? [];
  }

  /**
   * Create a BinStream for file operations
   * Matches Python stream() method
   */
  private stream(path: string, mode: string, raw?: Buffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return BinStream.create();
      } else {
        return BinStream.fromBuffer(raw as Buffer);
      }
    }
    return BinStream.fromFile(path, mode);
  }

  /**
   * Read WAD file from path or buffer
   * Matches Python read() method exactly
   */
  read(path: string, raw?: Buffer | boolean): void {
    const bs = this.stream(path, 'rb', raw);
    
    try {
      // Read header
      this.signature = bs.read_s(2)[0];
      if (this.signature !== 'RW') {
        throw new Error(`pyRitoFile: Failed: Read WAD ${path}: Wrong file signature: ${this.signature}`);
      }

      const [major, minor] = bs.read_u8(2);
      this.version = parseFloat(`${major}.${minor}`);
      
      if (major > 3) {
        throw new Error(`pyRitoFile: Failed: Read WAD ${path}: Unsupported file version: ${this.version}`);
      }

      let wadChecksum = 0n;
      if (major === 2) {
        const ecdsaLen = bs.read_u8(1)[0];
        bs.pad(83);
        wadChecksum = bs.read_u64(1)[0];
      } else if (major === 3) {
        bs.pad(256);
        wadChecksum = bs.read_u64(1)[0];
      }

      if (major === 1 || major === 2) {
        const [tocStartOffset, tocFileEntrySize] = bs.read_u16(2);
      }

      // Read chunks
      const chunkCount = bs.read_u32(1)[0];
      this.chunks = [];

      for (let chunkId = 0; chunkId < chunkCount; chunkId++) {
        const chunk = new WADChunk();
        chunk.id = chunkId;
        chunk.hash = wad_hash_to_hex(bs.read_u64(1)[0]);
        
        const [offset, compressedSize, decompressedSize] = bs.read_u32(3);
        chunk.offset = offset;
        chunk.compressedSize = compressedSize;
        chunk.decompressedSize = decompressedSize;
        
        chunk.compressionType = bs.read_u8(1)[0] & 15;
        chunk.duplicated = bs.read_b(1)[0];
        chunk.subchunkStart = bs.read_u16(1)[0];
        chunk.subchunkCount = chunk.compressionType >> 4;
        chunk.checksum = major >= 2 ? bs.read_u64(1)[0] : 0n;
        
        this.chunks.push(chunk);
      }
    } finally {
      bs.close();
    }
  }

  /**
   * Write WAD file to path or return buffer
   * Matches Python write() method exactly
   */
  write(path: string, raw?: Buffer | boolean): Buffer | undefined {
    const bs = this.stream(path, 'wb', raw);
    
    try {
      // Calculate chunk offsets first
      let currentOffset = 272 + (this.chunks.length * 32); // Header (272) + chunk table
      
      for (const chunk of this.chunks) {
        if (!chunk.duplicated && chunk.data) {
          chunk.offset = currentOffset;
          currentOffset += chunk.compressedSize!;
        }
      }

      // Write header
      bs.write_s('RW'); // signature
      bs.write_u8(3); // major version
      bs.write_u8(3); // minor version
      bs.write(Buffer.alloc(256)); // pad 256 bytes
      bs.write_u64(0n); // wad checksum
      bs.write_u32(this.chunks.length);

      // Write chunk table
      for (const chunk of this.chunks) {
        bs.write_u64(wad_name_or_hex_to_hash(chunk.hash!));
        bs.write_u32(chunk.offset!);
        bs.write_u32(chunk.compressedSize!);
        bs.write_u32(chunk.decompressedSize!);
        bs.write_u8(chunk.compressionType!);
        bs.write_b(chunk.duplicated! ? 1 : 0);
        bs.write_u16(chunk.subchunkStart!);
        bs.write_u64(chunk.checksum!);
      }

      // Write chunk data
      for (const chunk of this.chunks) {
        if (!chunk.duplicated && chunk.data) {
          bs.write(chunk.data);
        }
      }

      // If writing to file, save the buffer to disk
      if (!raw && path) {
        fs.writeFileSync(path, bs.raw());
      }

      return raw ? bs.raw() : undefined;
    } finally {
      if (!raw) {
        bs.close();
      }
    }
  }

  /**
   * Resolve hashes to names using hash tables
   * Matches Python un_hash() method exactly
   */
  unHash(hashtables?: Record<string, Record<string, string>>): void {
    if (!hashtables) {
      return;
    }

    for (const chunk of this.chunks) {
      if (chunk.hash) {
        chunk.hash = wad_hex_to_name(hashtables, 'hashes.game.txt', chunk.hash);
        if (chunk.hash.includes('.') && chunk.extension === undefined) {
          chunk.extension = parse_extension(chunk.hash);
        }
      }
    }

    // Sort chunks by hash
    this.chunks.sort((a, b) => (a.hash || '').localeCompare(b.hash || ''));
  }

  toJSON(): any {
    return {
      signature: this.signature,
      version: this.version,
      chunks: this.chunks
    };
  }
}

// Convenience functions matching Python API
export function read_wad(path: string, raw?: Buffer | boolean): WAD {
  const wad = new WAD();
  wad.read(path, raw);
  return wad;
}

export function write_wad(wad: WAD, path: string, raw?: Buffer | boolean): Buffer | undefined {
  return wad.write(path, raw);
}

// Export wad_hash and guess_extension aliases to match Python import
export { wad_name_to_hex as wad_hash, guess_extension } from '../hash/hash-utils';