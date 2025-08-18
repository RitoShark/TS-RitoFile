// WAD file format handler
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError, StreamError, CompressionError } from '../errors';

/**
 * Enum representing different compression types in WAD files
 */
export enum WADCompressionType {
  Raw = 0,
  Gzip = 1,
  Satellite = 2,
  Zstd = 3,
  ZstdChunked = 4
}

/**
 * Represents a chunk in a WAD file with compression and metadata
 */
export class WADChunk {
  id?: number;
  hash?: string;
  offset?: number;
  compressedSize?: number;
  decompressedSize?: number;
  compressionType?: WADCompressionType;
  duplicated?: boolean;
  subchunkStart?: number;
  subchunkCount?: number;
  checksum?: number;
  data?: Uint8Array;
  extension?: string;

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
    checksum?: number,
    data?: Uint8Array,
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
   * Creates a default WAD chunk with specified parameters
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
    checksum?: number;
  } = {}): WADChunk {
    return new WADChunk(
      options.id ?? 0,
      options.hash ?? '',
      options.offset ?? 0,
      options.compressedSize ?? 0,
      options.decompressedSize ?? 0,
      options.compressionType ?? WADCompressionType.Raw,
      options.duplicated ?? false,
      options.subchunkStart ?? 0,
      options.subchunkCount ?? 0,
      options.checksum ?? 0
    );
  }

  /**
   * Frees the data from memory
   */
  freeData(): void {
    this.data = undefined;
  }

  /**
   * Checks if compression libraries are available for the specified compression type
   * @param compressionType - The compression type to check
   * @returns True if the required library is available
   */
  isCompressionSupported(compressionType: WADCompressionType): boolean {
    switch (compressionType) {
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
   * @param compressionType - The compression type
   * @returns Human-readable message about library requirements
   */
  getCompressionRequirements(compressionType: WADCompressionType): string {
    switch (compressionType) {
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
        return `Unknown compression type: ${compressionType}`;
    }
  }

  /**
   * Reads and decompresses chunk data from the stream
   * @param bs - Binary stream to read from
   */
  readData(bs: BinStream): void {
    if (this.offset === undefined || this.compressedSize === undefined) {
      throw new StreamError('Chunk offset and compressed size must be set before reading data', 'readData');
    }

    try {
      bs.seek(this.offset);
      const raw = bs.read(this.compressedSize);

      switch (this.compressionType) {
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
          console.warn('Satellite compression is not supported, chunk data will be undefined');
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
            `Unsupported compression type: ${this.compressionType}`,
            `Unknown(${this.compressionType})`
          );
      }

      // Guess extension if not set and data is available
      if (this.extension === undefined && this.data) {
        try {
          this.extension = this.guessExtension(this.data);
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
        'readData'
      );
    }
  }

  /**
   * Writes chunk data with compression
   * @param bs - Binary stream to write to
   * @param chunkId - ID of the chunk
   * @param chunkHash - Hash of the chunk
   * @param chunkData - Raw data to write
   * @param previousChunks - Previous chunks for deduplication
   */
  writeData(
    bs: BinStream,
    chunkId: number,
    chunkHash: string,
    chunkData: Uint8Array,
    previousChunks?: WADChunk[]
  ): void {
    this.hash = chunkHash;
    this.extension = this.guessExtension(chunkData);

    // Choose compression based on file type
    if (this.extension === 'bnk' || this.extension === 'wpk') {
      this.data = chunkData;
      this.compressionType = WADCompressionType.Raw;
    } else {
      this.data = this.compressZstd(chunkData);
      this.compressionType = WADCompressionType.Zstd;
    }

    this.compressedSize = this.data.length;
    this.decompressedSize = chunkData.length;
    this.checksum = this.calculateXXH3(this.data);

    // Check for duplicated data
    if (previousChunks) {
      let dupedChunk: WADChunk | undefined;
      let dupedId = -1;

      for (let i = 0; i < previousChunks.length; i++) {
        const chunk = previousChunks[i];
        if (chunk.checksum === this.checksum && 
            chunk.compressedSize === this.compressedSize && 
            chunk.decompressedSize === this.decompressedSize) {
          dupedChunk = chunk;
          dupedId = i;
          break;
        }
      }

      if (dupedChunk) {
        // Mark previous chunk as duplicated if not already
        if (!dupedChunk.duplicated) {
          dupedChunk.duplicated = true;
          bs.seek(272 + dupedId * 32 + 21);
          bs.writeBool(dupedChunk.duplicated);
        }

        // Mark this chunk as duplicated and copy offset
        this.duplicated = true;
        this.offset = dupedChunk.offset;
      }
    }

    // Write data if not duplicated
    if (!this.duplicated) {
      bs.seek(0, 2); // Seek to end
      this.offset = bs.tell();
      bs.writeBytes(this.data);
    }

    // Write chunk metadata
    this.id = chunkId;
    const chunkOffset = 272 + chunkId * 32;
    bs.seek(chunkOffset);
    
    bs.writeU64(this.nameOrHexToHash(chunkHash));
    bs.writeU32(
      this.offset!,
      this.compressedSize,
      this.decompressedSize
    );
    bs.writeU8(this.compressionType);
    bs.writeBool(this.duplicated || false);
    bs.writeU16(0); // subchunk_start
    bs.writeU64(this.checksum);
  }

  /**
   * Converts the chunk to a JSON representation (excluding data)
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    
    if (this.id !== undefined) result.id = this.id;
    if (this.hash !== undefined) result.hash = this.hash;
    if (this.offset !== undefined) result.offset = this.offset;
    if (this.compressedSize !== undefined) result.compressedSize = this.compressedSize;
    if (this.decompressedSize !== undefined) result.decompressedSize = this.decompressedSize;
    if (this.compressionType !== undefined) result.compressionType = WADCompressionType[this.compressionType];
    if (this.duplicated !== undefined) result.duplicated = this.duplicated;
    if (this.subchunkStart !== undefined) result.subchunkStart = this.subchunkStart;
    if (this.subchunkCount !== undefined) result.subchunkCount = this.subchunkCount;
    if (this.checksum !== undefined) result.checksum = this.checksum;
    if (this.extension !== undefined) result.extension = this.extension;
    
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
   * Calculates XXH3-64 hash
   * @param data - Data to hash
   * @returns Hash value
   */
  private calculateXXH3(data: Uint8Array): number {
    // For now, return a simple hash
    // In a real implementation, you would use xxhash library
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      hash = ((hash << 5) - hash + data[i]) & 0xffffffff;
    }
    return hash;
  }

  /**
   * Converts name or hex string to hash
   * @param value - Name or hex string
   * @returns Hash value
   */
  private nameOrHexToHash(value: string): number {
    try {
      return parseInt(value, 16);
    } catch {
      // Simple hash for names - in real implementation use xxhash
      let hash = 0;
      const str = value.toLowerCase();
      for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash + str.charCodeAt(i)) & 0xffffffff;
      }
      return hash;
    }
  }

  /**
   * Guesses file extension based on data signature
   * @param data - File data
   * @returns Guessed extension
   */
  private guessExtension(data: Uint8Array): string | undefined {
    if (data.length < 4) return undefined;

    // Special case: SKL files have a specific signature at offset 4-8
    if (data.length >= 8 && 
        this.arrayEquals(data.slice(4, 8), new Uint8Array([0xc3, 0x4f, 0xfd, 0x22]))) {
      return 'skl';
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

    // Check for r3d2 variants (must be checked before other signatures)
    if (data.length >= 8) {
      const r3d2 = new Uint8Array([0x72, 0x33, 0x64, 0x32]); // 'r3d2'
      if (this.arrayEquals(data.slice(0, 4), r3d2)) {
        const next4 = data.slice(4, 8);
        if (this.arrayEquals(next4, new Uint8Array([0x4D, 0x65, 0x73, 0x68]))) return 'scb'; // 'Mesh'
        if (this.arrayEquals(next4, new Uint8Array([0x61, 0x6E, 0x6D, 0x64]))) return 'anm'; // 'anmd'
        if (this.arrayEquals(next4, new Uint8Array([0x63, 0x61, 0x6E, 0x6D]))) return 'anm'; // 'canm'
        if (this.arrayEquals(next4, new Uint8Array([0x73, 0x6B, 0x6C, 0x74]))) return 'skl'; // 'sklt'
        return 'wpk'; // Default r3d2
      }
    }

    // Check binary signatures
    for (const [signature, extension] of signatures) {
      if (data.length >= signature.length && 
          this.arrayEquals(data.slice(0, signature.length), signature)) {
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
   * Compares two Uint8Arrays for equality
   */
  private arrayEquals(a: Uint8Array, b: Uint8Array): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }
}

/**
 * Hash utility functions for WAD files
 */
export class WADHashUtils {
  /**
   * Converts hash number to hex string
   */
  static hashToHex(hash: number): string {
    return hash.toString(16).padStart(16, '0');
  }

  /**
   * Converts hex string to hash number
   */
  static hexToHash(hex: string): number {
    return parseInt(hex, 16);
  }

  /**
   * Converts name to hash using simple hash function
   * In real implementation, use xxhash library
   */
  static nameToHash(name: string): number {
    let hash = 0;
    const str = name.toLowerCase();
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) & 0xffffffff;
    }
    return hash;
  }

  /**
   * Converts name to hex string
   */
  static nameToHex(name: string): string {
    return WADHashUtils.hashToHex(WADHashUtils.nameToHash(name));
  }

  /**
   * Converts name or hex string to hash
   */
  static nameOrHexToHash(value: string): number {
    // Check if it's a valid hex string
    if (/^[0-9a-fA-F]+$/.test(value)) {
      const parsed = parseInt(value, 16);
      if (!isNaN(parsed)) {
        return parsed;
      }
    }
    return WADHashUtils.nameToHash(value);
  }

  /**
   * Converts hash to name using hash tables
   */
  static hexToName(hashtables: Record<string, Record<string, string>> | undefined, tableName: string, hash: string): string {
    return hashtables?.[tableName]?.[hash] || hash;
  }
}

/**
 * Main WAD class for reading and writing WAD archive files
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
   * Creates a BinStream for WAD file operations
   * @param path - File path (used for error messages)
   * @param mode - Stream mode ('r' for read, 'w' for write)
   * @param raw - Raw ArrayBuffer data or boolean flag for empty stream
   * @returns BinStream instance
   */
  stream(path: string, mode: 'r' | 'w', raw?: ArrayBuffer | boolean): BinStream {
    try {
      if (raw !== undefined) {
        if (raw === true) {
          // Create empty writable stream
          if (mode !== 'w') {
            throw new StreamError('Cannot create empty stream in read mode', 'stream_creation');
          }
          return new BinStream(undefined, true);
        } else if (raw instanceof ArrayBuffer) {
          // Use provided ArrayBuffer
          if (mode === 'r' && raw.byteLength === 0) {
            throw new StreamError('Cannot read from empty ArrayBuffer', 'stream_creation');
          }
          return new BinStream(raw, mode === 'w');
        }
      }
      
      // For file path, we would need Node.js fs module
      // For now, throw an error as we're focusing on raw buffer operations
      throw new StreamError('File path operations not implemented. Use raw ArrayBuffer instead.', 'stream_creation');
    } catch (error) {
      if (error instanceof StreamError) {
        throw error;
      }
      throw new StreamError(`Failed to create stream: ${error instanceof Error ? error.message : String(error)}`, 'stream_creation');
    }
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
   * Reads a WAD file from raw data
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    if (!raw) {
      throw new Error('Raw data is required for reading WAD files');
    }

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

    const bs = this.stream(path, 'r', arrayBuffer);

    // Read header
    this.signature = bs.readString(2, 'utf-8');
    if (this.signature !== 'RW') {
      throw new WrongFileSignatureError(
        'RW'.charCodeAt(0) | ('RW'.charCodeAt(1) << 8),
        this.signature.charCodeAt(0) | (this.signature.charCodeAt(1) << 8)
      );
    }

    const [major, minor] = bs.readU8(2) as number[];
    this.version = parseFloat(`${major}.${minor}`);
    
    if (major > 3) {
      throw new UnsupportedFileVersionError(`${major}.${minor}`);
    }

    let wadChecksum = 0;
    if (major === 2) {
      const ecdsaLen = bs.readU8() as number;
      bs.skip(83); // padding
      wadChecksum = bs.readU64() as number;
    } else if (major === 3) {
      bs.skip(256); // padding
      wadChecksum = bs.readU64() as number;
    }

    if (major === 1 || major === 2) {
      const [tocStartOffset, tocFileEntrySize] = bs.readU16(2) as number[];
    }

    // Read chunks
    const chunkCount = bs.readU32() as number;
    this.chunks = [];
    
    for (let chunkId = 0; chunkId < chunkCount; chunkId++) {
      const chunk = new WADChunk();
      chunk.id = chunkId;
      chunk.hash = WADHashUtils.hashToHex(bs.readU64() as number);
      
      const [offset, compressedSize, decompressedSize] = bs.readU32(3) as number[];
      chunk.offset = offset;
      chunk.compressedSize = compressedSize;
      chunk.decompressedSize = decompressedSize;
      
      const compressionByte = bs.readU8() as number;
      chunk.compressionType = (compressionByte & 15) as WADCompressionType;
      chunk.duplicated = bs.readBool() as boolean;
      chunk.subchunkStart = bs.readU16() as number;
      chunk.subchunkCount = compressionByte >> 4;
      chunk.checksum = major >= 2 ? (bs.readU64() as number) : 0;
      
      this.chunks.push(chunk);
    }
  }

  /**
   * Writes the WAD data to binary format
   * @param path - File path (used for error messages)
   * @param raw - If true, returns ArrayBuffer; if false, returns void
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): ArrayBuffer | void {
    const bs = this.stream(path, 'w', true);

    // Write header
    bs.writeString('RW', 2, 'utf-8'); // signature
    bs.writeU8(3, 3); // version 3.3
    bs.writeBytes(new Uint8Array(256)); // padding (256 zero bytes)
    bs.writeU64(0); // wad checksum (placeholder)
    bs.writeU32(this.chunks.length);

    // Write chunks metadata
    for (const chunk of this.chunks) {
      bs.writeU64(WADHashUtils.nameOrHexToHash(chunk.hash || ''));
      bs.writeU32(
        chunk.offset || 0,
        chunk.compressedSize || 0,
        chunk.decompressedSize || 0
      );
      bs.writeU8(chunk.compressionType || WADCompressionType.Raw);
      bs.writeBool(chunk.duplicated || false);
      bs.writeU16(chunk.subchunkStart || 0);
      bs.writeU64(chunk.checksum || 0);
    }

    if (raw) {
      return bs.getUsedBuffer();
    }
    
    return undefined;
  }

  /**
   * Extracts a chunk's data by reading and decompressing it
   * @param chunkIndex - Index of the chunk to extract
   * @param bs - Binary stream to read from (optional, for when reading from file)
   * @returns Decompressed chunk data
   */
  extractChunk(chunkIndex: number, bs?: BinStream): Uint8Array | undefined {
    if (chunkIndex < 0 || chunkIndex >= this.chunks.length) {
      throw new Error(`Chunk index ${chunkIndex} out of range`);
    }

    const chunk = this.chunks[chunkIndex];
    
    if (chunk.data) {
      return chunk.data;
    }

    if (bs) {
      chunk.readData(bs);
      return chunk.data;
    }

    throw new Error('No binary stream provided and chunk data not loaded');
  }

  /**
   * Extracts a chunk's data by hash
   * @param hash - Hash of the chunk to extract
   * @param bs - Binary stream to read from (optional)
   * @returns Decompressed chunk data
   */
  extractChunkByHash(hash: string, bs?: BinStream): Uint8Array | undefined {
    const chunkIndex = this.chunks.findIndex(chunk => chunk.hash === hash);
    if (chunkIndex === -1) {
      throw new Error(`Chunk with hash ${hash} not found`);
    }
    
    return this.extractChunk(chunkIndex, bs);
  }

  /**
   * Adds a new chunk to the archive
   * @param hash - Hash identifier for the chunk
   * @param data - Raw data to add
   * @param extension - Optional file extension
   * @returns The created chunk
   */
  addChunk(hash: string, data: Uint8Array, extension?: string): WADChunk {
    const chunk = new WADChunk();
    chunk.id = this.chunks.length;
    chunk.hash = hash;
    chunk.extension = extension;
    
    // Set up data and compression
    if (extension === 'bnk' || extension === 'wpk') {
      chunk.data = data;
      chunk.compressionType = WADCompressionType.Raw;
    } else {
      // For now, store as raw since we don't have compression libraries
      chunk.data = data;
      chunk.compressionType = WADCompressionType.Raw;
    }
    
    chunk.compressedSize = chunk.data.length;
    chunk.decompressedSize = data.length;
    chunk.duplicated = false;
    chunk.subchunkStart = 0;
    chunk.subchunkCount = 0;
    chunk.checksum = this.calculateSimpleChecksum(chunk.data);
    
    this.chunks.push(chunk);
    return chunk;
  }

  /**
   * Removes a chunk by index
   * @param chunkIndex - Index of the chunk to remove
   */
  removeChunk(chunkIndex: number): void {
    if (chunkIndex < 0 || chunkIndex >= this.chunks.length) {
      throw new Error(`Chunk index ${chunkIndex} out of range`);
    }
    
    this.chunks.splice(chunkIndex, 1);
    
    // Update chunk IDs
    for (let i = 0; i < this.chunks.length; i++) {
      this.chunks[i].id = i;
    }
  }

  /**
   * Removes a chunk by hash
   * @param hash - Hash of the chunk to remove
   */
  removeChunkByHash(hash: string): void {
    const chunkIndex = this.chunks.findIndex(chunk => chunk.hash === hash);
    if (chunkIndex === -1) {
      throw new Error(`Chunk with hash ${hash} not found`);
    }
    
    this.removeChunk(chunkIndex);
  }

  /**
   * Finds a chunk by hash
   * @param hash - Hash to search for
   * @returns The chunk if found, undefined otherwise
   */
  findChunk(hash: string): WADChunk | undefined {
    return this.chunks.find(chunk => chunk.hash === hash);
  }

  /**
   * Gets all chunk hashes
   * @returns Array of chunk hashes
   */
  getChunkHashes(): string[] {
    return this.chunks.map(chunk => chunk.hash || '');
  }

  /**
   * Converts hash values to names using hash tables
   * @param hashtables - Hash tables for converting hashes to names
   */
  unHash(hashtables?: Record<string, Record<string, string>>): void {
    if (!hashtables) {
      return;
    }

    for (const chunk of this.chunks) {
      if (chunk.hash) {
        chunk.hash = WADHashUtils.hexToName(hashtables, 'hashes.game.txt', chunk.hash);
        
        // If the hash now contains a dot and extension is not set, parse extension
        if (chunk.hash.includes('.') && chunk.extension === undefined) {
          chunk.extension = this.parseExtension(chunk.hash);
        }
      }
    }

    // Sort chunks by hash for consistency
    this.chunks.sort((a, b) => (a.hash || '').localeCompare(b.hash || ''));
  }

  /**
   * Converts the WAD to a JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      signature: this.signature,
      version: this.version,
      chunks: this.chunks.map(chunk => chunk.toJSON())
    };
  }

  /**
   * Calculates a simple checksum for data
   * @param data - Data to checksum
   * @returns Checksum value
   */
  private calculateSimpleChecksum(data: Uint8Array): number {
    let checksum = 0;
    for (let i = 0; i < data.length; i++) {
      checksum = ((checksum << 5) - checksum + data[i]) & 0xffffffff;
    }
    return checksum;
  }

  /**
   * Parses file extension from path
   * @param path - File path
   * @returns File extension or undefined
   */
  private parseExtension(path: string): string | undefined {
    if (path.endsWith('.wad.client')) {
      return 'wad';
    }
    
    const lastDot = path.lastIndexOf('.');
    if (lastDot === -1) {
      return undefined;
    }
    
    return path.substring(lastDot + 1);
  }
}