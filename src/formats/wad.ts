// WAD file format handler
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError } from '../errors';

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
   * Reads and decompresses chunk data from the stream
   * @param bs - Binary stream to read from
   */
  readData(bs: BinStream): void {
    if (this.offset === undefined || this.compressedSize === undefined) {
      throw new Error('Chunk offset and compressed size must be set before reading data');
    }

    bs.seek(this.offset);
    const raw = bs.read(this.compressedSize);

    switch (this.compressionType) {
      case WADCompressionType.Raw:
        this.data = raw;
        break;
      case WADCompressionType.Gzip:
        this.data = this.decompressGzip(raw);
        break;
      case WADCompressionType.Satellite:
        // Satellite compression is not supported
        this.data = undefined;
        break;
      case WADCompressionType.Zstd:
        this.data = this.decompressZstd(raw);
        break;
      case WADCompressionType.ZstdChunked:
        // Check if it's actually Zstd compressed
        if (raw.length >= 4 && 
            raw[0] === 0x28 && raw[1] === 0xb5 && 
            raw[2] === 0x2f && raw[3] === 0xfd) {
          this.data = this.decompressZstd(raw);
        } else {
          this.data = raw;
        }
        break;
      default:
        throw new Error(`Unsupported compression type: ${this.compressionType}`);
    }

    // Guess extension if not set
    if (this.extension === undefined && this.data) {
      this.extension = this.guessExtension(this.data);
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
   * Decompresses Gzip data
   * @param data - Compressed data
   * @returns Decompressed data
   */
  private decompressGzip(data: Uint8Array): Uint8Array {
    // For now, throw an error as we need a Gzip implementation
    // In a real implementation, you would use a library like pako
    throw new Error('Gzip decompression not implemented. Use a library like pako.');
  }

  /**
   * Decompresses Zstd data
   * @param data - Compressed data
   * @returns Decompressed data
   */
  private decompressZstd(data: Uint8Array): Uint8Array {
    // For now, throw an error as we need a Zstd implementation
    // In a real implementation, you would use a library like @bokuweb/zstd-wasm
    throw new Error('Zstd decompression not implemented. Use a library like @bokuweb/zstd-wasm.');
  }

  /**
   * Compresses data using Zstd
   * @param data - Raw data to compress
   * @returns Compressed data
   */
  private compressZstd(data: Uint8Array): Uint8Array {
    // For now, throw an error as we need a Zstd implementation
    // In a real implementation, you would use a library like @bokuweb/zstd-wasm
    throw new Error('Zstd compression not implemented. Use a library like @bokuweb/zstd-wasm.');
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

    // Check for various file signatures
    const signatures: Array<[Uint8Array, string]> = [
      [new Uint8Array([0x4F, 0x67, 0x67, 0x53]), 'ogg'], // 'OggS'
      [new Uint8Array([0x00, 0x01, 0x00, 0x00]), 'ttf'],
      [new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]), 'webm'],
      [new Uint8Array([0x74, 0x72, 0x75, 0x65]), 'ttf'], // 'true'
      [new Uint8Array([0x4F, 0x54, 0x54, 0x4F]), 'otf'], // 'OTTO'
      [new Uint8Array([0x44, 0x44, 0x53, 0x20]), 'dds'], // 'DDS '
      [new Uint8Array([0x50, 0x52, 0x4F, 0x50]), 'bin'], // 'PROP'
      [new Uint8Array([0x50, 0x54, 0x43, 0x48]), 'bin'], // 'PTCH'
      [new Uint8Array([0x42, 0x4B, 0x48, 0x44]), 'bnk'], // 'BKHD'
      [new Uint8Array([0x33, 0x22, 0x11, 0x00]), 'skn'],
      [new Uint8Array([0x4F, 0x45, 0x47, 0x4D]), 'mapgeo'], // 'OEGM'
      [new Uint8Array([0x54, 0x45, 0x58, 0x00]), 'tex'], // 'TEX\0'
      [new Uint8Array([0x52, 0x57]), 'wad'] // 'RW'
    ];

    // Check for r3d2 variants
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

    // Check for SKL special case
    if (data.length >= 8 && 
        this.arrayEquals(data.slice(4, 8), new Uint8Array([0xc3, 0x4f, 0xfd, 0x22]))) {
      return 'skl';
    }

    // Check other signatures
    for (const [signature, extension] of signatures) {
      if (data.length >= signature.length && 
          this.arrayEquals(data.slice(0, signature.length), signature)) {
        return extension;
      }
    }

    // Check for text-based formats
    const textDecoder = new TextDecoder('utf-8', { fatal: false });
    try {
      const text = textDecoder.decode(data.slice(0, Math.min(20, data.length)));
      if (text.startsWith('"use strict";')) return 'min.js';
      if (text.startsWith('<template ')) return 'template.html';
      if (text.startsWith('<!-- Elements -->')) return 'template.html';
      if (text.startsWith('<svg')) return 'svg';
      if (text.startsWith('PreLoadBuildingBlocks = {')) return 'preload';
      if (text.startsWith('[ObjectBegin]')) return 'sco';
    } catch {
      // Ignore decode errors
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
   * Reads a WAD file from raw data
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    if (!raw) {
      throw new Error('Raw data is required for reading WAD files');
    }

    const bs = new BinStream(raw);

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
    const bs = new BinStream(undefined, true);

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