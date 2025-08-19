// WAD file format handler
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError, StreamError, CompressionError } from '../errors';

// Import xxhash for hash functions
import xxhash from 'xxhash-wasm';
import type { XXHashAPI } from 'xxhash-wasm';

// Initialize xxhash - this will be a promise that resolves to the hash API
let xxhashAPI: Promise<XXHashAPI> | null = null;

async function getXXHashAPI(): Promise<XXHashAPI> {
  if (!xxhashAPI) {
    xxhashAPI = xxhash();
  }
  return xxhashAPI;
}

/**
 * Signature to extension mapping dictionary - matches Python wad.py signature_to_extension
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
 * Guesses file extension based on data signature - matches Python wad.py guess_extension
 * @param data - File data to analyze
 * @returns Guessed extension or undefined
 */
export function guess_extension(data: Uint8Array): string | undefined {
  if (data.length < 4) return undefined;

  // Special case: SKL files have a specific signature at offset 4-8
  if (data.length >= 8 && 
      arrayEquals(data.slice(4, 8), new Uint8Array([0xc3, 0x4f, 0xfd, 0x22]))) {
    return 'skl';
  }

  // Check for r3d2 variants (must be checked before other signatures)
  if (data.length >= 8) {
    const r3d2 = new Uint8Array([0x72, 0x33, 0x64, 0x32]); // 'r3d2'
    if (arrayEquals(data.slice(0, 4), r3d2)) {
      const next4 = data.slice(4, 8);
      if (arrayEquals(next4, new Uint8Array([0x4D, 0x65, 0x73, 0x68]))) return 'scb'; // 'Mesh'
      if (arrayEquals(next4, new Uint8Array([0x61, 0x6E, 0x6D, 0x64]))) return 'anm'; // 'anmd'
      if (arrayEquals(next4, new Uint8Array([0x63, 0x61, 0x6E, 0x6D]))) return 'anm'; // 'canm'
      if (arrayEquals(next4, new Uint8Array([0x73, 0x6B, 0x6C, 0x74]))) return 'skl'; // 'sklt'
      return 'wpk'; // Default r3d2
    }
  }

  // Define signature mappings based on Python implementation
  const signatures: Array<[Uint8Array, string]> = [
    // Binary signatures
    [new Uint8Array([0x4F, 0x67, 0x67, 0x53]), 'ogg'], // 'OggS'
    [new Uint8Array([0x00, 0x01, 0x00, 0x00]), 'ttf'],
    [new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]), 'webm'],
    [new Uint8Array([0x74, 0x72, 0x75, 0x65]), 'ttf'], // 'true'
    [new Uint8Array([0x4F, 0x54, 0x54, 0x4F, 0x00]), 'otf'], // 'OTTO\0'
    [new Uint8Array([0x44, 0x44, 0x53, 0x20]), 'dds'], // 'DDS '
    [new Uint8Array([0x50, 0x52, 0x4F, 0x50]), 'bin'], // 'PROP'
    [new Uint8Array([0x50, 0x54, 0x43, 0x48]), 'bin'], // 'PTCH'
    [new Uint8Array([0x42, 0x4B, 0x48, 0x44]), 'bnk'], // 'BKHD'
    [new Uint8Array([0x33, 0x22, 0x11, 0x00]), 'skn'],
    [new Uint8Array([0x4F, 0x45, 0x47, 0x4D]), 'mapgeo'], // 'OEGM'
    [new Uint8Array([0x54, 0x45, 0x58, 0x00]), 'tex'], // 'TEX\0'
    [new Uint8Array([0x52, 0x57]), 'wad'], // 'RW'
    [new Uint8Array([0x02, 0x3d, 0x00, 0x28]), 'troybin'], // troybin signature
    
    // Lua binary signatures
    [new Uint8Array([0x1b, 0x4c, 0x75, 0x61, 0x51, 0x00, 0x01, 0x04, 0x04]), 'luabin'], // '\x1bLuaQ\x00\x01\x04\x04'
    [new Uint8Array([0x1b, 0x4c, 0x75, 0x61, 0x51, 0x00, 0x01, 0x04, 0x08]), 'luabin64'], // '\x1bLuaQ\x00\x01\x04\x08'
  ];

  // Check binary signatures
  for (const [signature, extension] of signatures) {
    if (data.length >= signature.length && 
        arrayEquals(data.slice(0, signature.length), signature)) {
      return extension;
    }
  }

  // Check for text-based formats
  const textDecoder = new TextDecoder('utf-8', { fatal: false });
  try {
    // Use a larger sample for text detection to match Python behavior
    const sampleSize = Math.min(25, data.length);
    const text = textDecoder.decode(data.slice(0, sampleSize));
    
    // Text-based format detection (order matters - check longer patterns first)
    if (text.startsWith('PreLoadBuildingBlocks = {')) return 'preload';
    if (text.startsWith('<!-- Elements -->')) return 'template.html';
    if (text.startsWith('"use strict";')) return 'min.js';
    if (text.startsWith('<template ')) return 'template.html';
    if (text.startsWith('[ObjectBegin]')) return 'sco';
    if (text.startsWith('<svg')) return 'svg';
  } catch {
    // Ignore decode errors for binary data
  }

  return undefined;
}

/**
 * Parses extension from file path - matches Python wad.py parse_extension
 * @param path - File path to analyze
 * @returns Parsed extension or undefined
 */
export function parse_extension(path: string): string | undefined {
  if (path.endsWith('.wad.client')) {
    return 'wad';
  }
  
  for (const extension of Object.values(signature_to_extension)) {
    if (path.endsWith(extension)) {
      return extension;
    }
  }
  
  return undefined;
}

// Import hash functions from hash.ts
import { wad_name_to_hash, wad_name_to_hex } from '../hash';

/**
 * WAD-specific hash functions that use xxh64 instead of FNV1a
 */

/**
 * Converts hash number to hex string - WAD version (16 chars) - matches Python wad.py hash_to_hex
 * @param hash - Hash value to convert
 * @returns 16-character lowercase hex string
 */
function wad_hash_to_hex(hash: number | bigint): string {
  if (typeof hash === 'bigint') {
    return hash.toString(16).padStart(16, '0');
  }
  return hash.toString(16).padStart(16, '0');
}

/**
 * Converts hex string to hash number - WAD version - matches Python wad.py hex_to_hash
 * @param hex - Hex string to convert
 * @returns Hash value as number
 */
function wad_hex_to_hash(hex: string): number {
  return parseInt(hex, 16);
}

/**
 * Converts name or hex string to hash - WAD version - matches Python wad.py name_or_hex_to_hash
 * @param value - Name string or hex string
 * @returns Hash value as number
 */
async function wad_name_or_hex_to_hash(value: string): Promise<number> {
  try {
    return wad_hex_to_hash(value);
  } catch {
    const hash = await wad_name_to_hash(value);
    return Number(hash);
  }
}

/**
 * Converts hash to name using hash tables - matches Python wad.py hex_to_name
 * @param hashtables - Hash table dictionary
 * @param table_name - Name of the hash table to use
 * @param hash - Hash value to look up
 * @returns Name if found, otherwise the hash value
 */
function wad_hex_to_name(hashtables: Record<string, Record<string, string>> | undefined, table_name: string, hash: string): string {
  return hashtables?.[table_name]?.[hash] || hash;
}

/**
 * Convert name to hex string using WAD hash - matches Python wad.py name_to_hex
 * @param name Name to hash
 * @returns 16-character lowercase hex string
 */
export async function name_to_hex(name: string): Promise<string> {
  return await wad_name_to_hex(name);
}

/**
 * Synchronous version of name_to_hex for WAD - fallback implementation
 * Note: This is a fallback - prefer the async version for exact Python compatibility
 * @param name Name to hash
 * @returns 16-character lowercase hex string
 */
export function name_to_hex_sync(name: string): string {
  // Simple fallback hash for synchronous usage
  // This won't match Python exactly but provides a consistent hash
  let hash = 0n;
  const bytes = new TextEncoder().encode(name.toLowerCase());
  
  for (let i = 0; i < bytes.length; i++) {
    hash = (hash * 31n + BigInt(bytes[i]!)) & 0xFFFFFFFFFFFFFFFFn;
  }
  
  return hash.toString(16).padStart(16, '0');
}

/**
 * Compares two Uint8Arrays for equality
 * @param a - First array
 * @param b - Second array
 * @returns True if arrays are equal
 */
function arrayEquals(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Enum representing different compression types in WAD files - matches Python wad.py WADCompressionType
 */
export enum WADCompressionType {
  Raw = 0,
  Gzip = 1,
  Satellite = 2,
  Zstd = 3,
  ZstdChunked = 4
}

// Note: Enum serialization is handled by PRFEncoder in index.ts

/**
 * Represents a chunk in a WAD file with compression and metadata - matches Python wad.py WADChunk
 * Uses snake_case properties to match Python __slots__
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
   * Creates a default WAD chunk with specified parameters - matches Python wad.py WADChunk.default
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
   * Frees the data from memory - matches Python wad.py WADChunk.free_data
   */
  free_data(): void {
    this.data = undefined;
  }

  /**
   * Checks if compression libraries are available for the specified compression type
   * @param compression_type - The compression type to check
   * @returns True if the required library is available
   */
  isCompressionSupported(compression_type: WADCompressionType): boolean {
    switch (compression_type) {
      case WADCompressionType.Raw:
        return true; // No library needed
      case WADCompressionType.Gzip:
        return this.isGzipAvailable();
      case WADCompressionType.Satellite:
        return false; // Not supported
      case WADCompressionType.Zstd:
      case WADCompressionType.ZstdChunked:
        return this.isZstdAvailable();
      default:
        return false; // Unknown compression type
    }
  }

  /**
   * Gets a descriptive message about compression library requirements
   * @param compression_type - The compression type
   * @returns Human-readable message about library requirements
   */
  getCompressionRequirements(compression_type: WADCompressionType): string {
    switch (compression_type) {
      case WADCompressionType.Raw:
        return 'No additional library required';
      case WADCompressionType.Gzip:
        return 'Requires pako library: npm install pako @types/pako';
      case WADCompressionType.Satellite:
        return 'Satellite compression is not supported';
      case WADCompressionType.Zstd:
      case WADCompressionType.ZstdChunked:
        return 'Requires Zstd library: npm install @bokuweb/zstd-wasm';
      default:
        return `Unknown compression type: ${compression_type}`;
    }
  }

  /**
   * Reads and decompresses chunk data from the stream - matches Python wad.py WADChunk.read_data
   * @param bs - Binary stream to read from
   */
  read_data(bs: BinStream): void {
    if (this.offset === undefined || this.compressed_size === undefined) {
      throw new StreamError('Chunk offset and compressed size must be set before reading data', 'read_data');
    }

    try {
      bs.seek(this.offset);
      const raw = bs.read(this.compressed_size);

      switch (this.compression_type) {
        case WADCompressionType.Raw:
          this.data = raw;
          break;
        case WADCompressionType.Gzip:
          try {
            this.data = this.decompressGzip(raw);
          } catch (error) {
            throw new CompressionError(
              `Failed to decompress Gzip data: ${error instanceof Error ? error.message : String(error)}`,
              'Gzip'
            );
          }
          break;
        case WADCompressionType.Satellite:
          // Satellite compression is not supported - handle gracefully
          this.data = undefined;
          break;
        case WADCompressionType.Zstd:
          try {
            this.data = this.decompressZstd(raw);
          } catch (error) {
            throw new CompressionError(
              `Failed to decompress Zstd data: ${error instanceof Error ? error.message : String(error)}`,
              'Zstd'
            );
          }
          break;
        case WADCompressionType.ZstdChunked:
          try {
            // Check if it's actually Zstd compressed
            if (raw.length >= 4 && 
                raw[0] === 0x28 && raw[1] === 0xb5 && 
                raw[2] === 0x2f && raw[3] === 0xfd) {
              this.data = this.decompressZstd(raw);
            } else {
              this.data = raw;
            }
          } catch (error) {
            throw new CompressionError(
              `Failed to decompress ZstdChunked data: ${error instanceof Error ? error.message : String(error)}`,
              'ZstdChunked'
            );
          }
          break;
        default:
          throw new CompressionError(
            `Unsupported compression type: ${this.compression_type}`,
            `Unknown(${this.compression_type})`
          );
      }

      // Guess extension if not set and data is available
      if (this.extension === undefined && this.data) {
        try {
          this.extension = guess_extension(this.data);
        } catch (error) {
          // Extension detection failure should not prevent data reading
          console.warn(`Failed to detect extension for chunk: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    } catch (error) {
      if (error instanceof CompressionError || error instanceof StreamError) {
        throw error;
      }
      throw new StreamError(
        `Failed to read chunk data: ${error instanceof Error ? error.message : String(error)}`,
        'read_data'
      );
    }
  }

  /**
   * Writes chunk data with compression - matches Python wad.py WADChunk.write_data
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
    this.extension = guess_extension(chunk_data);

    // Choose compression based on file type
    if (this.extension === 'bnk' || this.extension === 'wpk') {
      this.data = chunk_data;
      this.compression_type = WADCompressionType.Raw;
    } else {
      this.data = this.compressZstd(chunk_data);
      this.compression_type = WADCompressionType.Zstd;
    }

    this.compressed_size = this.data.length;
    this.decompressed_size = chunk_data.length;
    this.checksum = await this.calculateXXH3(this.data);

    // Check for duplicated data
    if (previous_chunks) {
      let duped_chunk: WADChunk | undefined;
      let duped_id = -1;

      for (let id = 0; id < previous_chunks.length; id++) {
        const chunk = previous_chunks[id];
        if (chunk.checksum === this.checksum && 
            chunk.compressed_size === this.compressed_size && 
            chunk.decompressed_size === this.decompressed_size) {
          duped_chunk = chunk;
          duped_id = id;
          break;
        }
      }

      if (duped_chunk) {
        // Mark previous chunk as duplicated if not already
        if (!duped_chunk.duplicated) {
          duped_chunk.duplicated = true;
          bs.seek(272 + duped_id * 32 + 21);
          bs.write_b(duped_chunk.duplicated);
        }

        // Mark this chunk as duplicated and copy offset
        this.duplicated = true;
        this.offset = duped_chunk.offset;
      }
    }

    // Write data if not duplicated
    if (!this.duplicated) {
      bs.seek(0, 2); // Seek to end
      this.offset = bs.tell();
      bs.writeBytes(this.data);
    }

    // Write chunk metadata
    this.id = chunk_id;
    const chunk_offset = 272 + chunk_id * 32;
    bs.seek(chunk_offset);
    
    bs.write_u64(await wad_name_or_hex_to_hash(chunk_hash));
    bs.write_u32(
      this.offset!,
      this.compressed_size,
      this.decompressed_size
    );
    bs.write_u8(this.compression_type);
    bs.write_b(this.duplicated || false);
    bs.write_u16(0); // subchunk_start
    bs.write_u64(this.checksum);
  }

  /**
   * Converts the chunk to a JSON representation (excluding data) - matches Python wad.py WADChunk.__json__
   */
  toJSON(): Record<string, any> {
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

  /**
   * Checks if Gzip compression library is available
   * @returns True if pako library is available and functional
   */
  private isGzipAvailable(): boolean {
    try {
      const pako = (globalThis as any).pako;
      return !!(pako && typeof pako.inflate === 'function' && typeof pako.deflate === 'function');
    } catch {
      return false;
    }
  }

  /**
   * Decompresses Gzip data
   * @param data - Compressed data
   * @returns Decompressed data
   * @throws CompressionError when Gzip library is not available or decompression fails
   */
  private decompressGzip(data: Uint8Array): Uint8Array {
    if (!this.isGzipAvailable()) {
      throw new Error('Gzip decompression requires the pako library. Install it with: npm install pako @types/pako');
    }

    try {
      const pako = (globalThis as any).pako;
      const result = pako.inflate(data);
      
      // Ensure we return a Uint8Array
      if (result instanceof Uint8Array) {
        return result;
      } else if (Array.isArray(result)) {
        return new Uint8Array(result);
      } else {
        throw new Error('Unexpected decompression result type');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // Provide more specific error messages based on common failure scenarios
      if (errorMessage.includes('incorrect header check')) {
        throw new Error('Invalid Gzip header - data may be corrupted or not Gzip compressed');
      } else if (errorMessage.includes('invalid distance')) {
        throw new Error('Gzip data corruption detected during decompression');
      } else if (errorMessage.includes('invalid literal/length code')) {
        throw new Error('Gzip data contains invalid compression codes');
      } else {
        throw new Error(`Gzip decompression failed: ${errorMessage}`);
      }
    }
  }

  /**
   * Checks if Zstd compression library is available
   * @returns True if Zstd library is available and functional
   */
  private isZstdAvailable(): boolean {
    try {
      const zstd = (globalThis as any).zstd;
      return !!(zstd && typeof zstd.decompress === 'function' && typeof zstd.compress === 'function');
    } catch {
      return false;
    }
  }

  /**
   * Decompresses Zstd data
   * @param data - Compressed data
   * @returns Decompressed data
   * @throws CompressionError when Zstd library is not available or decompression fails
   */
  private decompressZstd(data: Uint8Array): Uint8Array {
    if (!this.isZstdAvailable()) {
      throw new Error('Zstd decompression requires a Zstd library like @bokuweb/zstd-wasm. Install it with: npm install @bokuweb/zstd-wasm');
    }

    try {
      const zstd = (globalThis as any).zstd;
      const result = zstd.decompress(data);
      
      // Ensure we return a Uint8Array
      if (result instanceof Uint8Array) {
        return result;
      } else if (Array.isArray(result)) {
        return new Uint8Array(result);
      } else if (result && typeof result === 'object' && 'buffer' in result) {
        // Handle Buffer-like objects
        return new Uint8Array(result.buffer, result.byteOffset, result.byteLength);
      } else {
        throw new Error('Unexpected decompression result type');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // Provide more specific error messages based on common failure scenarios
      if (errorMessage.includes('magic number')) {
        throw new Error('Invalid Zstd magic number - data may be corrupted or not Zstd compressed');
      } else if (errorMessage.includes('corrupted')) {
        throw new Error('Zstd data corruption detected during decompression');
      } else if (errorMessage.includes('unsupported')) {
        throw new Error('Unsupported Zstd format or version');
      } else if (errorMessage.includes('memory')) {
        throw new Error('Insufficient memory for Zstd decompression');
      } else {
        throw new Error(`Zstd decompression failed: ${errorMessage}`);
      }
    }
  }

  /**
   * Compresses data using Zstd
   * @param data - Raw data to compress
   * @returns Compressed data
   * @throws CompressionError when Zstd library is not available or compression fails
   */
  private compressZstd(data: Uint8Array): Uint8Array {
    if (!this.isZstdAvailable()) {
      throw new Error('Zstd compression requires a Zstd library like @bokuweb/zstd-wasm. Install it with: npm install @bokuweb/zstd-wasm');
    }

    try {
      const zstd = (globalThis as any).zstd;
      const result = zstd.compress(data);
      
      // Ensure we return a Uint8Array
      if (result instanceof Uint8Array) {
        return result;
      } else if (Array.isArray(result)) {
        return new Uint8Array(result);
      } else if (result && typeof result === 'object' && 'buffer' in result) {
        // Handle Buffer-like objects
        return new Uint8Array(result.buffer, result.byteOffset, result.byteLength);
      } else {
        throw new Error('Unexpected compression result type');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // Provide more specific error messages based on common failure scenarios
      if (errorMessage.includes('memory')) {
        throw new Error('Insufficient memory for Zstd compression');
      } else if (errorMessage.includes('level')) {
        throw new Error('Invalid Zstd compression level');
      } else {
        throw new Error(`Zstd compression failed: ${errorMessage}`);
      }
    }
  }

  /**
   * Calculates XXH3-64 hash - matches Python wad.py xxh3_64 usage
   * @param data - Data to hash
   * @returns Hash value as number
   */
  private async calculateXXH3(data: Uint8Array): Promise<number> {
    // For now, use a simple hash until we can properly configure xxhash-wasm
    // This should be replaced with actual xxh3_64 implementation
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      hash = ((hash << 5) - hash + data[i]) & 0xffffffff;
    }
    return hash;
  }

  // Backward compatibility methods (deprecated - use snake_case versions)
  readData(bs: BinStream): void {
    return this.read_data(bs);
  }

  async writeData(
    bs: BinStream,
    chunkId: number,
    chunkHash: string,
    chunkData: Uint8Array,
    previousChunks?: WADChunk[]
  ): Promise<void> {
    return this.write_data(bs, chunkId, chunkHash, chunkData, { previous_chunks: previousChunks });
  }

  freeData(): void {
    return this.free_data();
  }

  // Backward compatibility properties (deprecated - use snake_case versions)
  get compressedSize(): number | undefined { return this.compressed_size; }
  set compressedSize(value: number | undefined) { this.compressed_size = value; }

  get decompressedSize(): number | undefined { return this.decompressed_size; }
  set decompressedSize(value: number | undefined) { this.decompressed_size = value; }

  get compressionType(): WADCompressionType | undefined { return this.compression_type; }
  set compressionType(value: WADCompressionType | undefined) { this.compression_type = value; }

  get subchunkStart(): number | undefined { return this.subchunk_start; }
  set subchunkStart(value: number | undefined) { this.subchunk_start = value; }

  get subchunkCount(): number | undefined { return this.subchunk_count; }
  set subchunkCount(value: number | undefined) { this.subchunk_count = value; }
}



/**
 * Main WAD class for reading and writing WAD archive files - matches Python wad.py WAD
 * Uses __slots__ equivalent structure
 */
export class WAD {
  signature?: string;
  version?: number;
  chunks: WADChunk[] = [];

  constructor(signature?: string, version?: number, chunks?: WADChunk[]) {
    this.signature = signature;
    this.version = version;
    this.chunks = chunks || [];
  }

  /**
   * JSON representation - matches Python wad.py WAD.__json__
   */
  toJSON(): Record<string, any> {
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
   * Creates a BinStream for WAD file operations - matches Python wad.py WAD.stream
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
        // Convert input to ArrayBuffer for streaming
        let arrayBuffer: ArrayBuffer;
        if (raw instanceof ArrayBuffer) {
          arrayBuffer = raw;
        } else if (raw instanceof Uint8Array) {
          if (raw.buffer instanceof ArrayBuffer) {
            arrayBuffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
          } else {
            // Handle SharedArrayBuffer case by creating a new ArrayBuffer
            const newBuffer = new ArrayBuffer(raw.byteLength);
            new Uint8Array(newBuffer).set(raw);
            arrayBuffer = newBuffer;
          }
        } else if (this.isBuffer(raw)) {
          // Node.js Buffer support
          const buffer = raw as Buffer;
          if (buffer.buffer instanceof ArrayBuffer) {
            arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
          } else {
            // Handle SharedArrayBuffer case by creating a new ArrayBuffer
            const newBuffer = new ArrayBuffer(buffer.byteLength);
            new Uint8Array(newBuffer).set(new Uint8Array(buffer));
            arrayBuffer = newBuffer;
          }
        } else {
          throw new Error('Unsupported data type. Expected ArrayBuffer, Uint8Array, or Buffer.');
        }
        
        return new BinStream(arrayBuffer, mode === 'wb');
      }
    }
    
    // For file path operations, we would need Node.js fs module
    // For now, throw an error as we're focusing on raw buffer operations
    throw new Error('File path operations not implemented. Use raw data instead.');
  }

  /**
   * Checks if the given object is a Node.js Buffer
   * @param obj - Object to check
   * @returns True if the object is a Buffer
   */
  private isBuffer(obj: any): obj is Buffer {
    return typeof Buffer !== 'undefined' && 
           obj != null && 
           obj.constructor != null && 
           typeof obj.constructor.isBuffer === 'function' && 
           obj.constructor.isBuffer(obj);
  }

  /**
   * Reads a WAD file from raw data - matches Python wad.py WAD.read
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    const bs = this.stream(path, 'rb', raw);

    // Read header
    this.signature = bs.read_s(2)[0];
    if (this.signature !== 'RW') {
      throw new WrongFileSignatureError('WAD', path, this.signature);
    }

    const [major, minor] = bs.read_u8(2);
    this.version = parseFloat(`${major}.${minor}`);
    
    if (major > 3) {
      throw new UnsupportedFileVersionError('WAD', path, this.version);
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
      chunk.hash = wad_hash_to_hex(bs.read_u64()[0]);
      
      const [offset, compressed_size, decompressed_size] = bs.read_u32(3);
      chunk.offset = offset;
      chunk.compressed_size = compressed_size;
      chunk.decompressed_size = decompressed_size;
      
      const compression_byte = bs.read_u8()[0];
      chunk.compression_type = (compression_byte & 15) as WADCompressionType;
      chunk.duplicated = bs.read_b()[0];
      chunk.subchunk_start = bs.read_u16()[0];
      chunk.subchunk_count = compression_byte >> 4;
      chunk.checksum = major >= 2 ? bs.read_u64()[0] : 0;
      
      this.chunks.push(chunk);
    }
  }

  /**
   * Writes the WAD data to binary format - matches Python wad.py WAD.write
   * @param path - File path (used for error messages)
   * @param raw - If true, returns ArrayBuffer; if false, returns void
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  async write(path: string, raw?: boolean): Promise<ArrayBuffer | void> {
    const bs = this.stream(path, 'wb', true);

    // Write header
    bs.write_s('RW'); // signature
    bs.write_u8(3, 3); // version 3.3
    bs.writeBytes(new Uint8Array(256)); // padding (256 zero bytes)
    bs.write_u64(0); // wad checksum (placeholder)
    bs.write_u32(this.chunks.length);

    // Write chunks metadata
    for (const chunk of this.chunks) {
      bs.write_u64(await wad_name_or_hex_to_hash(chunk.hash || ''));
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

    if (raw) {
      return bs.getUsedBuffer();
    }
    
    return undefined;
  }



  /**
   * Converts hash values to names using hash tables - matches Python wad.py WAD.un_hash
   * @param hashtables - Hash tables for converting hashes to names
   */
  un_hash(hashtables?: Record<string, Record<string, string>>): void {
    if (!hashtables) {
      return;
    }

    for (const chunk of this.chunks) {
      if (chunk.hash) {
        chunk.hash = wad_hex_to_name(hashtables, 'hashes.game.txt', chunk.hash);
        
        // If the hash now contains a dot and extension is not set, parse extension
        if (chunk.hash.includes('.') && chunk.extension === undefined) {
          chunk.extension = parse_extension(chunk.hash);
        }
      }
    }

    // Sort chunks by hash for consistency
    this.chunks.sort((a, b) => (a.hash || '').localeCompare(b.hash || ''));
  }

  // Backward compatibility methods (deprecated - use snake_case versions)
  unHash(hashtables?: Record<string, Record<string, string>>): void {
    return this.un_hash(hashtables);
  }


}