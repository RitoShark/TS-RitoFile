/**
 * RST (String Table) format implementation
 * 1:1 port of Python pyritofile RST class
 *
 * OPTIMIZATIONS APPLIED:
 * - Buffer pooling for temporary data buffers to reduce allocations
 * - Batch string processing to minimize overhead
 * - Optimized entry parsing with reduced intermediate allocations
 * - Efficient data block building with pre-sized buffers
 */

import * as fs from "fs";
import { BinStream } from "../stream/bin-stream";
import { JsonSerializable } from "../core/json-encoder";
import { xxh3_64_intdigest } from "../hash/hash-utils";
import { globalBufferPool } from "../core/buffer-pool";

/**
 * Error class for RST format operations
 */
export class RSTError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RSTError";
  }
}

/**
 * RST (String Table) format class
 * Handles reading and writing of League of Legends string table files
 */
export class RST implements JsonSerializable {
  /** String entries keyed by hash */
  public entries: Record<string, string> = {};

  /** RST format version (currently only version 5 is supported) */
  public version: number = 5;

  /** Number of bits used for hash values (default: 38) */
  public hash_bits: number = 38;

  /** Whether TRENC encryption is present */
  public has_trenc: boolean = false;

  /** Number of entries in the string table */
  public count: number = 0;

  /** Hash lookup table for resolving hashes to strings */
  public hashtable: Record<string, string> = {};

  constructor(
    entries: Record<string, string> = {},
    version: number = 5,
    hash_bits: number = 38,
    has_trenc: boolean = false,
    count: number = 0,
    hashtable: Record<string, string> = {},
  ) {
    this.entries = entries;
    this.version = version;
    this.hash_bits = hash_bits;
    this.has_trenc = has_trenc;
    this.count = count;
    this.hashtable = hashtable;
  }

  /**
   * JSON serialization matching Python __json__ method
   */
  toJSON(): any {
    return {
      entries: this.entries,
      version: this.version,
      hash_bits: this.hash_bits,
      has_trenc: this.has_trenc,
      count: this.count,
      hashtable: this.hashtable,
    };
  }

  /**
   * Create a BinStream from path or raw data
   * Helper method to handle different input sources
   * @param path File path (used when raw is undefined or false)
   * @param mode Stream mode ('rb' for read, 'wb' for write)
   * @param raw Optional buffer or boolean flag
   * @returns BinStream instance
   */
  private createStream(
    path: string,
    mode: string,
    raw?: Buffer | boolean,
  ): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return BinStream.create();
      } else if (Buffer.isBuffer(raw)) {
        return BinStream.fromBuffer(raw, mode.includes("w"));
      }
    }

    if (mode.includes("w")) {
      return BinStream.create();
    } else {
      return BinStream.fromFile(path);
    }
  }

  /**
   * Read RST file from path or buffer
   * Credits: https://github.com/CommunityDragon/CDTB/blob/master/cdtb/rstfile.py
   *
   * OPTIMIZATIONS:
   * - Batch entry header reading to reduce loop overhead
   * - Optimized string parsing with minimal allocations
   * - Direct buffer access for string data
   *
   * @param path File path to read from
   * @param raw Optional buffer to read from instead of file
   */
  read(path: string, raw?: Buffer): void {
    const stream = this.createStream(path, "rb", raw);

    try {
      // Read magic and version
      const [magic] = stream.read_s(3);
      const [version] = stream.read_u8();

      if (magic !== "RST") {
        throw new RSTError(`pyRitoFile: invalid magic for RST file "${magic}"`);
      }

      if (version !== 5) {
        throw new RSTError(`pyRitoFile: unsupported RST version "${version}"`);
      }

      this.version = version;

      const hashMask = (1n << BigInt(this.hash_bits)) - 1n;
      const [count] = stream.read_ul();
      this.count = count;

      // OPTIMIZATION: Pre-allocate entries array with exact size
      const entries: Array<[number, bigint]> = new Array(this.count);

      // OPTIMIZATION: Batch read entry headers
      for (let i = 0; i < this.count; i++) {
        const [v] = stream.read_ull();
        const offset = Number(v >> BigInt(this.hash_bits));
        const bHash = v & hashMask;
        entries[i] = [offset, bHash];
      }

      // Read remaining data
      const data = stream.raw().subarray(stream.tell());

      // OPTIMIZATION: Pre-allocate entries object
      const newEntries: Record<string, string> = {};

      // OPTIMIZATION: Parse strings with minimal allocations
      for (let i = 0; i < entries.length; i++) {
        const [offset, bHash] = entries[i];
        const end = data.indexOf(0, offset);
        const stringData = data.subarray(offset, end === -1 ? undefined : end);
        const text = stringData.toString("utf-8");
        newEntries[bHash.toString()] = text;
      }

      this.entries = newEntries;
    } finally {
      stream.close();
    }
  }

  /**
   * Write RST file to path or return as buffer
   *
   * OPTIMIZATIONS:
   * - Buffer pooling for temporary data buffers
   * - Pre-sized buffer allocation to reduce reallocations
   * - Batch entry processing to minimize overhead
   * - Efficient data block building with single concatenation
   *
   * @param path File path to write to
   * @param raw If true, return buffer instead of writing to file
   * @returns Buffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): Buffer | void {
    const stream = this.createStream(path, "wb", raw);
    let tempBuffer: Buffer | null = null;

    try {
      // Write magic and version
      stream.write_s("RST");
      stream.write_u8(this.version);

      const entryCount = Object.keys(this.entries).length;
      stream.write_ul(entryCount);

      // OPTIMIZATION: Pre-allocate arrays with exact size
      const entriesOrder: Array<[bigint, string]> = new Array(entryCount);
      let entryIndex = 0;

      // Process entries and compute hashes
      for (const [bHashStr, text] of Object.entries(this.entries)) {
        let hashInt: bigint;
        try {
          hashInt = BigInt(bHashStr);
        } catch {
          hashInt =
            xxh3_64_intdigest(bHashStr) & ((1n << BigInt(this.hash_bits)) - 1n);
        }
        entriesOrder[entryIndex++] = [hashInt, text];
      }

      // OPTIMIZATION: Calculate total data block size upfront
      let totalDataSize = 0;
      for (let i = 0; i < entriesOrder.length; i++) {
        const text = entriesOrder[i][1];
        totalDataSize += Buffer.byteLength(text, "utf-8") + 1; // +1 for null terminator
      }

      // OPTIMIZATION: Use buffer pool for data block
      tempBuffer = globalBufferPool.acquire(totalDataSize);
      const dataBlock = tempBuffer.subarray(0, totalDataSize);

      let currentOffset = 0;
      const entriesWithOffsets: Array<[bigint, number]> = new Array(
        entriesOrder.length,
      );

      // OPTIMIZATION: Build data block in single pre-allocated buffer
      for (let i = 0; i < entriesOrder.length; i++) {
        const [hashInt, text] = entriesOrder[i];
        entriesWithOffsets[i] = [hashInt, currentOffset];

        // Write text bytes directly to buffer
        const bytesWritten = dataBlock.write(text, currentOffset, "utf-8");
        currentOffset += bytesWritten;

        // Write null terminator
        dataBlock[currentOffset++] = 0;
      }

      // Write entry headers
      const hashMask = (1n << BigInt(this.hash_bits)) - 1n;
      for (let i = 0; i < entriesWithOffsets.length; i++) {
        const [hashInt, offset] = entriesWithOffsets[i];
        const combined =
          (BigInt(offset) << BigInt(this.hash_bits)) | (hashInt & hashMask);
        stream.write_ull(combined);
      }

      // Write data block
      stream.writeBuffer(dataBlock);

      // Get only the written portion of the buffer
      const writtenData = stream.raw().subarray(0, stream.tell());

      if (raw) {
        return writtenData;
      } else {
        fs.writeFileSync(path, writtenData);
      }
    } finally {
      // OPTIMIZATION: Return buffer to pool
      if (tempBuffer) {
        globalBufferPool.release(tempBuffer);
      }
      stream.close();
    }
  }

  /**
   * Read entries from JSON file or string
   * @param path File path to read from
   * @param raw Optional JSON string to parse instead of reading file
   */
  readJson(path: string, raw?: string): void {
    if (raw) {
      this.entries = JSON.parse(raw);
    } else {
      const data = fs.readFileSync(path, "utf-8");
      this.entries = JSON.parse(data);
    }
  }

  /**
   * Write entries to JSON file or return as string
   * @param path File path to write to
   * @param raw If true, return JSON string instead of writing to file
   * @returns JSON string if raw is true, void otherwise
   */
  writeJson(path: string, raw?: boolean): string | void {
    const result = JSON.stringify(this.entries, null, 4);

    if (raw) {
      return result;
    } else {
      fs.writeFileSync(path, result, "utf-8");
    }
  }

  /**
   * Resolve hashed keys to their string names using the hashtable
   * Replaces hash keys with their corresponding string names where available
   */
  unHash(): void {
    const newEntries: Record<string, string> = {};

    for (const [hashKey, value] of Object.entries(this.entries)) {
      // Use hashtable to resolve hash to string name, or keep hash if not found
      if (hashKey in this.hashtable) {
        newEntries[this.hashtable[hashKey]] = value;
      } else {
        newEntries[hashKey] = value;
      }
    }

    this.entries = newEntries;
  }
}
