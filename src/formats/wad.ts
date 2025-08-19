// WAD file format handler - matches Python wad.py exactly
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError, StreamError, CompressionError } from '../errors';
import * as pako from 'pako';
// @ts-ignore - zstd-codec doesn't have types
import { ZstdCodec } from 'zstd-codec';

// Import hash functions from hash.ts
import { wad_name_to_hash, wad_name_to_hex, wad_name_or_hex_to_hash, wad_hex_to_hash, xxh3_64, guess_extension, parse_extension } from '../hash';
import xxhash from 'xxhash-wasm';
import type { XXHashAPI } from 'xxhash-wasm';

// Initialize xxhash for xxh3 calculations
let xxhashAPI: Promise<XXHashAPI> | null = null;

async function getXXHashAPI(): Promise<XXHashAPI> {
  if (!xxhashAPI) {
    xxhashAPI = xxhash();
  }
  return xxhashAPI;
}

/**
 * Convert hex string to hash value - matches Python wad.py hex_to_hash
 * @param hex Hex string to convert
 * @returns Hash value as number
 */
function wad_hex_to_hash_local(hex: string): number {
  return Number(wad_hex_to_hash(hex));
}

/**
 * Signature to extension mapping dictionary - matches Python wad.py signature_to_extension exactly
 */
export const signature_to_extension: Record<string, string> = {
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



/**
 * Converts hash number to hex string - matches Python wad.py hash_to_hex exactly
 * @param hash - Hash value to convert
 * @returns 16-character lowercase hex string
 */
export function hash_to_hex(hash: number | bigint): string {
  if (typeof hash === 'bigint') {
    return hash.toString(16).padStart(16, '0');
  }
  return hash.toString(16).padStart(16, '0');
}



/**
 * Converts hash to name using hash tables - matches Python wad.py hex_to_name exactly
 * @param hashtables - Hash table dictionary
 * @param table_name - Name of the hash table to use
 * @param hash - Hash value to look up
 * @returns Name if found, otherwise the hash value
 */
export function hex_to_name(hashtables: Record<string, Record<string, string>> | undefined, table_name: string, hash: string): string {
  return hashtables?.[table_name]?.[hash] || hash;
}

/**
 * Enum representing different compression types in WAD files - matches Python wad.py WADCompressionType exactly
 */
export enum WADCompressionType {
  Raw = 0,
  Gzip = 1,
  Satellite = 2,
  Zstd = 3,
  ZstdChunked = 4
}

// Helper function to get WADCompressionType name for JSON serialization
export function wadCompressionTypeToJson(compressionType: WADCompressionType): string {
  for (const [key, value] of Object.entries(WADCompressionType)) {
    if (value === compressionType && isNaN(Number(key))) {
      return key;
    }
  }
  return compressionType.toString();
}

/**
 * Represents a chunk in a WAD file - matches Python wad.py WADChunk exactly
 * Uses __slots__ equivalent structure with snake_case properties
 */
export class WADChunk {
  id?: number;
  hash?: string;
  offset?: number;
  compressed_size?: number;
  decompressed_size?: number;
  compression_type?: WADCompressionType;
  duplicated?: boolean;
  subchunk_start?: number;
  subchunk_count?: number;
  checksum?: number;
  data?: Uint8Array;
  extension?: string;

  constructor(
    id?: number,
    hash?: string,
    offset?: number,
    compressed_size?: number,
    decompressed_size?: number,
    compression_type?: WADCompressionType,
    duplicated?: boolean,
    subchunk_start?: number,
    subchunk_count?: number,
    checksum?: number,
    data?: Uint8Array,
    extension?: string
  ) {
    this.id = id;
    this.hash = hash;
    this.offset = offset;
    this.compressed_size = compressed_size;
    this.decompressed_size = decompressed_size;
    this.compression_type = compression_type;
    this.duplicated = duplicated;
    this.subchunk_start = subchunk_start;
    this.subchunk_count = subchunk_count;
    this.checksum = checksum;
    this.data = data;
    this.extension = extension;
  }

  /**
   * Creates a default WAD chunk - matches Python wad.py WADChunk.default exactly
   */
  static default(options: {
    id?: number;
    hash?: string;
    offset?: number;
    compressed_size?: number;
    decompressed_size?: number;
    compression_type?: WADCompressionType;
    duplicated?: boolean;
    subchunk_start?: number;
    subchunk_count?: number;
    checksum?: number;
  } = {}): WADChunk {
    const chunk = new WADChunk();
    chunk.id = options.id ?? 0;
    chunk.hash = options.hash ?? '';
    chunk.offset = options.offset ?? 0;
    chunk.compressed_size = options.compressed_size ?? 0;
    chunk.decompressed_size = options.decompressed_size ?? 0;
    chunk.compression_type = options.compression_type ?? WADCompressionType.Raw;
    chunk.duplicated = options.duplicated ?? false;
    chunk.subchunk_start = options.subchunk_start ?? 0;
    chunk.subchunk_count = options.subchunk_count ?? 0;
    chunk.checksum = options.checksum ?? 0;
    return chunk;
  }

  /**
   * Frees the data from memory - matches Python wad.py WADChunk.free_data exactly
   */
  free_data(): void {
    this.data = undefined;
  }

  /**
   * Reads and decompresses chunk data - matches Python wad.py WADChunk.read_data exactly
   * @param bs - Binary stream to read from
   */
  async read_data(bs: BinStream): Promise<void> {
    if (this.offset === undefined || this.compressed_size === undefined) {
      throw new StreamError('Chunk offset and compressed size must be set', 'read_data');
    }

    // Read data and decompress
    bs.seek(this.offset);
    const raw = new Uint8Array(bs.read(this.compressed_size));

    if (this.compression_type === WADCompressionType.Raw) {
      this.data = raw;
    } else if (this.compression_type === WADCompressionType.Gzip) {
      this.data = this.decompressGzip(raw);
    } else if (this.compression_type === WADCompressionType.Satellite) {
      // Satellite is not supported
      this.data = undefined;
    } else if (this.compression_type === WADCompressionType.Zstd) {
      this.data = await this.decompressZstd(raw);
    } else if (this.compression_type === WADCompressionType.ZstdChunked) {
      if (raw.length >= 4 && raw[0] === 0x28 && raw[1] === 0xb5 &&
        raw[2] === 0x2f && raw[3] === 0xfd) {
        this.data = await this.decompressZstd(raw);
      } else {
        this.data = raw;
      }
    }

    // Guess extension
    if (this.extension === undefined && this.data) {
      this.extension = guess_extension(this.data);
    }
  }

  /**
   * Writes chunk data with compression - matches Python wad.py WADChunk.write_data exactly
   * @param bs - Binary stream to write to
   * @param chunk_id - ID of the chunk
   * @param chunk_hash - Hash of the chunk
   * @param chunk_data - Raw data to write
   * @param options - Options object containing previous_chunks
   */
  async write_data(
    bs: BinStream,
    chunk_id: number,
    chunk_hash: string,
    chunk_data: Uint8Array,
    options: { previous_chunks?: WADChunk[] } = {}
  ): Promise<void> {
    const { previous_chunks } = options;

    this.hash = chunk_hash;

    // Choose compression based on file type
    this.extension = guess_extension(chunk_data);
    if (this.extension === 'bnk' || this.extension === 'wpk') {
      this.data = chunk_data;
      this.compression_type = WADCompressionType.Raw;
    } else {
      this.data = await this.compressZstd(chunk_data);
      this.compression_type = WADCompressionType.Zstd;
    }

    this.compressed_size = this.data.length;
    this.decompressed_size = chunk_data.length;
    this.checksum = await this.calculateXXH3(this.data);

    // Check duplicated data
    if (previous_chunks) {
      let duped_id = -1;
      let duped_chunk: WADChunk | undefined;

      for (let id = 0; id < previous_chunks.length; id++) {
        const chunk = previous_chunks[id];
        if (chunk.checksum === this.checksum &&
          chunk.compressed_size === this.compressed_size &&
          chunk.decompressed_size === this.decompressed_size) {
          duped_id = id;
          duped_chunk = chunk;
          break;
        }
      }

      if (duped_chunk) {
        // If there is a duped chunk in previous
        if (!duped_chunk.duplicated) {
          // If the chunk was not a duped chunk
          // Rewrite the duplicated value for the previous chunk
          duped_chunk.duplicated = true;
          bs.seek(272 + duped_id * 32 + 21);
          bs.write_b(duped_chunk.duplicated);
        }
        // Set this chunk as duplicated and copy the offset from duped chunk
        this.duplicated = true;
        this.offset = duped_chunk.offset;
      }
    }

    if (!this.duplicated) {
      // If its duplicated dont need to write data
      // Go to end file, save data offset and write chunk data
      bs.seek(0, 2);
      this.offset = bs.tell();
      bs.write(this.data);
    }

    // Go to this chunk offset and write stuffs
    // Hack: the first chunk start at 272 (because we write version 3.3)
    this.id = chunk_id;
    const chunk_offset = 272 + chunk_id * 32;
    bs.seek(chunk_offset);
    bs.write_u64(Number(await wad_name_or_hex_to_hash(chunk_hash)));
    bs.write_u32(
      this.offset!,
      this.compressed_size,
      this.decompressed_size
    );
    bs.write_u8(this.compression_type);
    bs.write_b(this.duplicated || false);
    bs.write_u16(0);
    bs.write_u64(this.checksum);
  }

  /**
   * JSON representation - matches Python wad.py WADChunk.__json__ exactly
   */
  __json__(): Record<string, any> {
    const slots = [
      'id', 'hash', 'offset', 'compressed_size', 'decompressed_size',
      'compression_type', 'duplicated', 'subchunk_start', 'subchunk_count',
      'checksum', 'extension'
    ];

    const result: Record<string, any> = {};
    for (const key of slots) {
      const value = (this as any)[key];
      if (value !== undefined) {
        result[key] = value;
      }
    }

    return result;
  }

  // Compression helper methods
  private decompressGzip(data: Uint8Array): Uint8Array {
    try {
      return pako.inflate(data);
    } catch (error) {
      throw new CompressionError(`Gzip decompression failed: ${error}`, 'Gzip');
    }
  }

  private compressGzip(data: Uint8Array): Uint8Array {
    try {
      return pako.deflate(data);
    } catch (error) {
      throw new CompressionError(`Gzip compression failed: ${error}`, 'Gzip');
    }
  }

  private async decompressZstd(data: Uint8Array): Promise<Uint8Array> {
    try {
      const zstd = new ZstdCodec();
      await zstd.init();
      return zstd.decompress(data);
    } catch (error) {
      throw new CompressionError(`Zstd decompression failed: ${error}`, 'Zstd');
    }
  }

  private async compressZstd(data: Uint8Array): Promise<Uint8Array> {
    try {
      const zstd = new ZstdCodec();
      await zstd.init();
      return zstd.compress(data);
    } catch (error) {
      throw new CompressionError(`Zstd compression failed: ${error}`, 'Zstd');
    }
  }

  private async calculateXXH3(data: Uint8Array): Promise<number> {
    return await xxh3_64(data);
  }
}

/**
 * Main WAD class for reading and writing WAD archive files - matches Python wad.py WAD exactly
 * Uses __slots__ equivalent structure with snake_case properties
 */
export class WAD {
  signature?: string;
  version?: number;
  chunks?: WADChunk[];

  constructor(signature?: string, version?: number, chunks?: WADChunk[]) {
    this.signature = signature;
    this.version = version;
    this.chunks = chunks;
  }

  /**
   * JSON representation - matches Python wad.py WAD.__json__ exactly
   */
  __json__(): Record<string, any> {
    const slots = ['signature', 'version', 'chunks'];
    const result: Record<string, any> = {};

    for (const key of slots) {
      const value = (this as any)[key];
      if (value !== undefined) {
        result[key] = value;
      }
    }

    return result;
  }

  /**
   * Creates a BinStream for WAD operations - matches Python wad.py WAD.stream exactly
   * @param path - File path (used for error messages)
   * @param mode - Stream mode ('rb' for read, 'wb' for write)
   * @param raw - Raw data or boolean flag for empty stream
   * @returns BinStream instance
   */
  stream(path: string, mode: 'rb' | 'wb', raw?: ArrayBuffer | Uint8Array | Buffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        // Create empty writable stream - matches Python BinStream(BytesIO())
        return new BinStream(undefined, true);
      } else {
        // Convert input to appropriate format for BinStream
        return new BinStream(raw as ArrayBuffer | Uint8Array | Buffer, mode === 'wb');
      }
    }

    // For file operations, we need to handle this differently in browser vs Node.js
    throw new Error('File path operations not supported in this implementation. Use raw parameter instead.');
  }

  /**
   * Reads WAD file from path or raw data - matches Python wad.py WAD.read exactly
   * @param path - File path or ArrayBuffer/Uint8Array data
   * @param raw - Raw data buffer (optional)
   */
  read(path: string | ArrayBuffer | Uint8Array, raw?: ArrayBuffer | Uint8Array): void {
    let bs: BinStream;

    if (typeof path === 'string') {
      bs = this.stream(path, 'rb', raw);
    } else {
      bs = new BinStream(path);
    }

    try {
      // Read header
      this.signature = bs.read_s(2)[0];
      if (this.signature !== 'RW') {
        throw new WrongFileSignatureError(
          'WAD',
          typeof path === 'string' ? path : 'buffer',
          this.signature || 'unknown'
        );
      }

      const [major, minor] = bs.read_u8(2);
      this.version = parseFloat(`${major}.${minor}`);

      if (major > 3) {
        throw new UnsupportedFileVersionError(
          'WAD',
          typeof path === 'string' ? path : 'buffer',
          this.version
        );
      }

      let wad_checksum = 0;
      if (major === 2) {
        const ecdsa_len = bs.read_u8()[0];
        bs.pad(83);
        wad_checksum = bs.read_u64()[0];
      } else if (major === 3) {
        bs.pad(256);
        wad_checksum = bs.read_u64()[0];
      }

      if (major === 1 || major === 2) {
        const [toc_start_offset, toc_file_entry_size] = bs.read_u16(2);
      }

      // Read chunks
      const chunk_count = bs.read_u32()[0];
      this.chunks = [];

      for (let chunk_id = 0; chunk_id < chunk_count; chunk_id++) {
        const chunk = new WADChunk();
        chunk.id = chunk_id;
        chunk.hash = hash_to_hex(bs.read_u64()[0]);

        const [offset, compressed_size, decompressed_size] = bs.read_u32(3);
        chunk.offset = offset;
        chunk.compressed_size = compressed_size;
        chunk.decompressed_size = decompressed_size;

        chunk.compression_type = bs.read_u8()[0] & 15;
        chunk.duplicated = bs.read_b()[0];
        chunk.subchunk_start = bs.read_u16()[0];
        chunk.subchunk_count = chunk.compression_type >> 4;
        chunk.checksum = major >= 2 ? bs.read_u64()[0] : 0;

        this.chunks.push(chunk);
      }
    } finally {
      bs.close();
    }
  }

  /**
   * Writes WAD file to path or returns raw data - matches Python wad.py WAD.write exactly
   * @param path - File path (not used in this implementation)
   * @param raw - Raw data flag or buffer
   * @returns ArrayBuffer if raw is true, otherwise void
   */
  async write(path: string, raw?: boolean | ArrayBuffer | Uint8Array): Promise<ArrayBuffer | void> {
    const bs = this.stream(path, 'wb', raw ?? true);

    try {
      // Write header
      bs.write_s('RW'); // signature
      bs.write_u8(3, 3); // version 3.3
      bs.write(new Uint8Array(256)); // pad 256 bytes
      bs.write_u64(0); // wad checksum
      bs.write_u32(this.chunks?.length || 0);

      // Write chunks
      if (this.chunks) {
        for (const chunk of this.chunks) {
          bs.write_u64(Number(await wad_name_or_hex_to_hash(chunk.hash || '')));
          bs.write_u32(
            chunk.offset || 0,
            chunk.compressed_size || 0,
            chunk.decompressed_size || 0
          );
          bs.write_u8(chunk.compression_type || WADCompressionType.Raw);
          bs.write_b(chunk.duplicated || false);
          bs.write_u16(chunk.subchunk_start || 0);
          bs.write_u64(chunk.checksum || 0);
        }
      }

      return raw ? bs.raw() : undefined;
    } finally {
      bs.close();
    }
  }

  /**
   * Resolves hashes to names using hash tables - matches Python wad.py WAD.un_hash exactly
   * @param hashtables - Hash table dictionary (optional)
   */
  un_hash(hashtables?: Record<string, Record<string, string>>): void {
    if (!hashtables || !this.chunks) {
      return;
    }

    for (const chunk of this.chunks) {
      if (chunk.hash) {
        chunk.hash = hex_to_name(hashtables, 'hashes.game.txt', chunk.hash);
        if (chunk.hash.includes('.') && chunk.extension === undefined) {
          chunk.extension = parse_extension(chunk.hash);
        }
      }
    }

    // Sort chunks by hash
    this.chunks.sort((a, b) => (a.hash || '').localeCompare(b.hash || ''));
  }
}