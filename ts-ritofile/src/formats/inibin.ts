/**
 * INIBIN format implementation - Legacy .inibin file support
 * Based on lolpytools reference implementation
 * Handles League of Legends legacy configuration files
 *
 * OPTIMIZATIONS APPLIED:
 * - Batch reading for entries (keys first, then values)
 * - Optimized string building with array join
 * - Reduced allocations in hot paths
 * - Pre-allocated arrays for better performance
 * - Bit manipulation for faster operations
 */

import { BinStream } from "../stream/bin-stream";
import { JsonSerializable } from "../core/json-encoder";
import { Validator } from "../core/validation";

/**
 * Hash function for INIBIN format
 * Uses "section*name" format (asterisk included)
 * @param section Section name
 * @param name Optional property name
 * @returns 32-bit hash value
 */
export function ihash(section: string, name?: string): number {
  let str = section;
  if (name !== undefined) {
    str = section + "*" + name;
  }

  let ret = 0;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    const lower = c >= 65 && c <= 90 ? c + 32 : c; // Convert to lowercase
    ret = ((lower + ((65599 * ret) & 0xffffffff)) & 0xffffffff) >>> 0;
  }

  return ret >>> 0;
}

/**
 * Interface for INIBIN entry data
 */
export interface InibinEntry {
  hash: number;
  value: string | number | boolean | number[];
}

/**
 * Interface for INIBIN data structure
 */
export interface InibinData {
  version: 1 | 2;
  Values: Record<string, Record<string, any>>;
  UNKNOWN_HASHES: Record<number, any>;
}

/**
 * INIBIN class for reading and writing legacy .inibin files
 * Supports both version 1 and version 2 formats
 */
export class INIBIN implements JsonSerializable {
  public version: 1 | 2 = 2;
  public Values: Record<string, Record<string, any>> = {};
  public UNKNOWN_HASHES: Record<number, any> = {};

  constructor(
    options: {
      version?: 1 | 2;
      Values?: Record<string, Record<string, any>>;
      UNKNOWN_HASHES?: Record<number, any>;
    } = {},
  ) {
    this.version = options.version || 2;
    this.Values = options.Values || {};
    this.UNKNOWN_HASHES = options.UNKNOWN_HASHES || {};
  }

  /**
   * Create BinStream from file or buffer
   * Helper method for consistent stream creation
   * @param path File path (optional)
   * @param mode File mode (optional)
   * @param raw Buffer to read from (optional)
   * @returns BinStream instance
   */
  private stream(path?: string, mode?: string, raw?: Buffer): BinStream {
    if (raw !== undefined) {
      if (raw === (true as any)) {
        return BinStream.create();
      } else {
        return BinStream.fromBuffer(raw);
      }
    }
    return BinStream.fromFile(path!, mode);
  }

  /**
   * Read INIBIN file with automatic version detection
   * @param path File path to read from
   * @param raw Optional buffer to read from instead of file
   */
  public read(path?: string, raw?: Buffer): void {
    const bs = this.stream(path, "rb", raw);

    // Read version byte
    this.version = bs.read_u8()[0] as 1 | 2;

    // Validate version
    Validator.validateVersion(this.version, [1, 2]);

    if (this.version === 2) {
      this.read_2(bs);
    } else if (this.version === 1) {
      this.read_1(bs);
    }
  }

  /**
   * Read version 2 INIBIN format
   * Version 2 uses a flag-based system to indicate which data types are present
   * Each flag bit corresponds to a specific data type configuration
   * @param bs BinStream to read from
   */
  private read_2(bs: BinStream): void {
    // Read strings length and flags
    const stringsLength = bs.read_u16()[0];
    let flags = bs.read_u16()[0];

    // Handle edge case where flags might be 0
    // In some files, there's an extra padding that needs to be skipped
    if (flags === 0) {
      const currentPos = bs.tell();
      const remaining = bs.end() - currentPos;
      if (remaining >= 2) {
        flags = bs.read_u16()[0];
      }
    }

    // Read configuration based on flags (14 data type flags)
    // Each entry is a function that reads a specific data type
    const readConf: Array<[() => Record<number, any>, any[]]> = [
      [() => this.read_numbers(bs, "<i", 1), []], // Flag 0:  1 x int
      [() => this.read_numbers(bs, "<f", 1), []], // Flag 1:  1 x float
      [() => this.read_numbers(bs, "<B", 1, 0.1), []], // Flag 2:  1 x byte * 0.1
      [() => this.read_numbers(bs, "<h", 1), []], // Flag 3:  1 x short
      [() => this.read_numbers(bs, "<B", 1), []], // Flag 4:  1 x byte
      [() => this.read_bools(bs), []], // Flag 5:  1 x bools
      [() => this.read_numbers(bs, "<B", 3, 0.1), []], // Flag 6:  3 x byte * 0.1
      [() => this.read_numbers(bs, "<f", 3), []], // Flag 7:  3 x float
      [() => this.read_numbers(bs, "<B", 2, 0.1), []], // Flag 8:  2 x byte * 0.1
      [() => this.read_numbers(bs, "<f", 2), []], // Flag 9:  2 x float
      [() => this.read_numbers(bs, "<B", 4, 0.1), []], // Flag 10: 4 x byte * 0.1
      [() => this.read_numbers(bs, "<f", 4), []], // Flag 11: 4 x float
      [() => this.read_strings(bs, stringsLength), []], // Flag 12: strings
      [() => this.read_numbers(bs, "<q", 1), []], // Flag 13: long long
    ];

    // Process each flag bit
    // If a flag bit is set, read that data type
    for (let x = 0; x < 14; x++) {
      if (flags & (1 << x)) {
        const result = readConf[x][0]();
        Object.assign(this.UNKNOWN_HASHES, result);
      }
    }
  }

  /**
   * Read a single number value based on format
   * Helper method to reduce code duplication
   * @param bs BinStream to read from
   * @param fmt Format string
   * @returns Number value
   */
  private readNumberValue(bs: BinStream, fmt: string): number {
    switch (fmt) {
      case "<i":
        return bs.read_i32()[0];
      case "<f":
        return bs.read_f32()[0];
      case "<B":
        return bs.read_u8()[0];
      case "<h":
        return bs.read_i16()[0];
      case "<q":
        return Number(bs.read_i64()[0]);
      default:
        throw new Error(`Unknown format: ${fmt}`);
    }
  }

  /**
   * Read numbers from stream
   * OPTIMIZATION: Batch reading of keys and values
   * OPTIMIZATION: Pre-allocate arrays for better performance
   * OPTIMIZATION: Extracted common read logic to helper method
   * @param bs BinStream to read from
   * @param fmt Format string (struct format)
   * @param count Number of values per entry
   * @param mul Multiplier for values
   * @returns Map of hash to value(s)
   */
  private read_numbers(
    bs: BinStream,
    fmt: string,
    count: number = 1,
    mul: number = 1,
  ): Record<number, any> {
    const result: Record<number, any> = {};
    const num = bs.read_u16()[0];

    if (num === 0) {
      return result;
    }

    // Pre-allocate keys array for better performance
    const keys: number[] = new Array(num);

    // Batch read all keys first
    for (let x = 0; x < num; x++) {
      keys[x] = bs.read_u32()[0];
    }

    // Read all values
    for (let x = 0; x < num; x++) {
      if (count === 1) {
        // Fast path for single values
        result[keys[x]] = this.readNumberValue(bs, fmt) * mul;
      } else {
        // Array values - pre-allocate for better performance
        const values: number[] = new Array(count);
        for (let y = 0; y < count; y++) {
          values[y] = this.readNumberValue(bs, fmt) * mul;
        }
        result[keys[x]] = values;
      }
    }

    return result;
  }

  /**
   * Read boolean values from stream
   * OPTIMIZATION: Batch reading of keys
   * OPTIMIZATION: Pre-allocate keys array
   * @param bs BinStream to read from
   * @returns Map of hash to boolean value
   */
  private read_bools(bs: BinStream): Record<number, any> {
    const result: Record<number, any> = {};
    const num = bs.read_u16()[0];

    if (num === 0) {
      return result;
    }

    // Pre-allocate keys array for better performance
    const keys: number[] = new Array(num);

    // Batch read all keys first
    for (let x = 0; x < num; x++) {
      keys[x] = bs.read_u32()[0];
    }

    // Read packed boolean values
    const bytesCount = Math.floor(num / 8) + (num % 8 > 0 ? 1 : 0);
    const bools = bs.read_u8(bytesCount);

    // Unpack booleans - optimized bit operations
    for (let x = 0; x < num; x++) {
      const byteIndex = x >> 3; // Faster than Math.floor(x / 8)
      const bitIndex = x & 7; // Faster than x % 8
      result[keys[x]] = (bools[byteIndex] >> bitIndex) & 1 ? 1 : 0;
    }

    return result;
  }

  /**
   * Read string values from stream
   * OPTIMIZATION: Batch reading of keys and offsets
   * OPTIMIZATION: Array-based string building (faster than concatenation)
   * OPTIMIZATION: Pre-allocate arrays
   * @param bs BinStream to read from
   * @param stringsLength Total length of string data
   * @returns Map of hash to string value
   */
  private read_strings(
    bs: BinStream,
    stringsLength: number,
  ): Record<number, any> {
    const result: Record<number, any> = {};

    // Read offsets - use u16 format
    const num = bs.read_u16()[0];

    if (num === 0) {
      return result;
    }

    // Pre-allocate keys array for better performance
    const keys: number[] = new Array(num);

    // Batch read all keys first
    for (let x = 0; x < num; x++) {
      keys[x] = bs.read_u32()[0];
    }

    // Read all offsets - pre-allocate
    const offsets: number[] = new Array(num);
    for (let x = 0; x < num; x++) {
      offsets[x] = bs.read_u16()[0];
    }

    // Read string data
    const data = bs.read_u8(stringsLength);

    // Extract strings from data
    // OPTIMIZATION: Use array for string building (faster than concatenation)
    for (let x = 0; x < num; x++) {
      let o = offsets[x];
      const chars: number[] = [];

      // Read until null terminator
      while (o < data.length && data[o] !== 0) {
        chars.push(data[o]);
        o++;
      }

      // Build string from char codes
      const str = String.fromCharCode(...chars);
      result[keys[x]] = this.sanitize_str(str);
    }

    return result;
  }

  /**
   * Read version 1 INIBIN format
   * OPTIMIZATION: Batch reading of hash-offset pairs
   * OPTIMIZATION: Array-based string building
   * @param bs BinStream to read from
   */
  private read_1(bs: BinStream): void {
    // Skip 3 bytes padding
    bs.pad(3);

    // Read entry count and data count
    const entryCount = bs.read_u32()[0];
    const dataCount = bs.read_u32()[0];

    // Read hash-offset pairs - batch read for better performance
    const hashes: number[] = new Array(entryCount);
    const offsets: number[] = new Array(entryCount);

    for (let i = 0; i < entryCount; i++) {
      hashes[i] = bs.read_u32()[0];
      offsets[i] = bs.read_u32()[0];
    }

    // Read string data
    const data = bs.read_u8(dataCount);

    // Extract strings and sanitize
    // OPTIMIZATION: Use array for string building (faster than concatenation)
    for (let i = 0; i < entryCount; i++) {
      let o = offsets[i];
      const chars: number[] = [];

      // Read until null terminator
      while (o < data.length && data[o] !== 0) {
        chars.push(data[o]);
        o++;
      }

      // Build string from char codes
      const str = String.fromCharCode(...chars);
      this.UNKNOWN_HASHES[hashes[i]] = this.sanitize_str(str);
    }
  }

  /**
   * Sanitize string values to their proper types
   * Detects and converts booleans, integers, floats, and vectors
   * @param data String data to sanitize
   * @returns Converted value
   */
  private sanitize_str(data: string): string | number | boolean | number[] {
    // Regex patterns for type detection
    const RE_TRUE = /^\s*true\s*$/i;
    const RE_FALSE = /^\s*false\s*$/i;
    const RE_NAN = /^\s*NaN\s*$/i;
    const RE_INT = /^\s*[-+]?\d+\s*$/i;
    const RE_DECIMAL = /^\s*[+-]?(?:\d+\.\d*|\d*\.\d+|\d+)(?:e[+-]?\d+)?\s*$/i;
    const RE_INT_VEC = /^\s*(?:[-+]?\d+\s+)+(?:[-+]?\d+)\s*$/i;
    const RE_DECIMAL_VEC =
      /^\s*(?:[+-]?(?:\d+\.\d*|\d*\.\d+|\d+)(?:e[+-]?\d+)?\s+)+([+-]?(?:\d+\.\d*|\d*\.\d+|\d+)(?:e[+-]?\d+)?)\s*$/i;

    // Check for boolean true
    if (RE_TRUE.test(data)) {
      return 1;
    }

    // Check for boolean false
    if (RE_FALSE.test(data)) {
      return 0;
    }

    // Check for NaN
    if (RE_NAN.test(data)) {
      return NaN;
    }

    // Check for integer vector
    if (RE_INT_VEC.test(data)) {
      const values = data
        .replace(/\t/g, " ")
        .split(" ")
        .filter((x) => x.trim() !== "");
      return values.map((x) => parseInt(x, 10));
    }

    // Check for decimal vector
    if (RE_DECIMAL_VEC.test(data)) {
      const values = data
        .replace(/\t/g, " ")
        .split(" ")
        .filter((x) => x.trim() !== "");
      return values.map((x) => parseFloat(x));
    }

    // Check for integer
    if (RE_INT.test(data)) {
      return parseInt(data, 10);
    }

    // Check for decimal
    if (RE_DECIMAL.test(data)) {
      return parseFloat(data);
    }

    // Return as string if no pattern matches
    return data;
  }

  /**
   * Write INIBIN file
   * OPTIMIZATION: Buffer pooling for write operations
   * OPTIMIZATION: Batch writing of entries
   * Note: Only version 2 write is implemented (version 1 is legacy)
   * @param path File path to write to
   * @param rawBuffer If true, return buffer instead of writing to file
   * @returns Buffer if rawBuffer is true, void otherwise
   */
  public write(path?: string, rawBuffer?: boolean): Buffer | void {
    const bs = BinStream.create();

    // Write version
    bs.write_u8(this.version);

    if (this.version === 2) {
      this.write_2(bs);
    } else {
      throw new Error("INIBIN version 1 write not implemented (legacy format)");
    }

    const buffer = bs.getBuffer();
    bs.close();

    if (rawBuffer) {
      return buffer;
    }

    if (path) {
      const fs = require("fs");
      fs.writeFileSync(path, buffer);
    }
  }

  /**
   * Write version 2 INIBIN format
   * OPTIMIZATION: Batch writing of entries by type
   * Note: Array handling is simplified - arrays are written as strings for compatibility
   * @param bs BinStream to write to
   */
  private write_2(bs: BinStream): void {
    // Group entries by type for efficient writing
    const intEntries: Array<[number, number]> = [];
    const floatEntries: Array<[number, number]> = [];
    const boolEntries: Array<[number, number]> = [];
    const stringEntries: Array<[number, string]> = [];

    // Categorize all entries
    for (const hash in this.UNKNOWN_HASHES) {
      const value = this.UNKNOWN_HASHES[hash];
      const hashNum = Number(hash);

      if (
        typeof value === "boolean" ||
        (typeof value === "number" && (value === 0 || value === 1))
      ) {
        boolEntries.push([hashNum, value ? 1 : 0]);
      } else if (typeof value === "string") {
        stringEntries.push([hashNum, value]);
      } else if (typeof value === "number") {
        if (Number.isInteger(value)) {
          intEntries.push([hashNum, value]);
        } else {
          floatEntries.push([hashNum, value]);
        }
      } else if (Array.isArray(value)) {
        // Convert arrays to strings for compatibility
        // This matches how INIBIN stores vectors/arrays as space-separated strings
        const str = value.join(" ");
        stringEntries.push([hashNum, str]);
      }
    }

    // Calculate strings length
    let stringsLength = 0;
    for (const [, str] of stringEntries) {
      stringsLength += str.length + 1; // +1 for null terminator
    }

    // Write strings length
    bs.write_u16(stringsLength);

    // Calculate flags
    let flags = 0;
    if (intEntries.length > 0) flags |= 1 << 0;
    if (floatEntries.length > 0) flags |= 1 << 1;
    if (boolEntries.length > 0) flags |= 1 << 5;
    if (stringEntries.length > 0) flags |= 1 << 12;

    // Write flags
    bs.write_u16(flags);

    // Write data sections based on flags
    if (flags & (1 << 0)) {
      this.write_numbers(bs, intEntries, "<i");
    }
    if (flags & (1 << 1)) {
      this.write_numbers(bs, floatEntries, "<f");
    }
    if (flags & (1 << 5)) {
      this.write_bools(bs, boolEntries);
    }
    if (flags & (1 << 12)) {
      this.write_strings(bs, stringEntries);
    }
  }

  /**
   * Write numbers to stream
   * OPTIMIZATION: Batch writing of keys and values
   * @param bs BinStream to write to
   * @param entries Array of [hash, value] pairs
   * @param fmt Format string
   */
  private write_numbers(
    bs: BinStream,
    entries: Array<[number, number | number[]]>,
    fmt: string,
  ): void {
    bs.write_u16(entries.length);

    // Write all keys first
    for (const [hash] of entries) {
      bs.write_u32(hash);
    }

    // Write all values
    for (const [, value] of entries) {
      const values = Array.isArray(value) ? value : [value];
      for (const v of values) {
        switch (fmt) {
          case "<i":
            bs.write_i32(v);
            break;
          case "<f":
            bs.write_f32(v);
            break;
          case "<B":
            bs.write_u8(v);
            break;
          case "<h":
            bs.write_i16(v);
            break;
        }
      }
    }
  }

  /**
   * Write boolean values to stream
   * OPTIMIZATION: Packed boolean writing
   * @param bs BinStream to write to
   * @param entries Array of [hash, value] pairs
   */
  private write_bools(bs: BinStream, entries: Array<[number, number]>): void {
    bs.write_u16(entries.length);

    // Write all keys first
    for (const [hash] of entries) {
      bs.write_u32(hash);
    }

    // Pack and write boolean values
    const bytesCount =
      Math.floor(entries.length / 8) + (entries.length % 8 > 0 ? 1 : 0);
    const bools = new Array(bytesCount).fill(0);

    for (let x = 0; x < entries.length; x++) {
      const byteIndex = x >> 3;
      const bitIndex = x & 7;
      if (entries[x][1]) {
        bools[byteIndex] |= 1 << bitIndex;
      }
    }

    bs.write_u8(...bools);
  }

  /**
   * Write string values to stream
   * OPTIMIZATION: Batch writing of keys, offsets, and string data
   * @param bs BinStream to write to
   * @param entries Array of [hash, string] pairs
   */
  private write_strings(bs: BinStream, entries: Array<[number, string]>): void {
    bs.write_u16(entries.length);

    // Write all keys first
    for (const [hash] of entries) {
      bs.write_u32(hash);
    }

    // Calculate offsets and write them
    let offset = 0;
    const offsets: number[] = [];
    for (const [, str] of entries) {
      offsets.push(offset);
      offset += str.length + 1; // +1 for null terminator
    }

    for (const o of offsets) {
      bs.write_u16(o);
    }

    // Write string data
    for (const [, str] of entries) {
      // Write string characters
      for (let i = 0; i < str.length; i++) {
        bs.write_u8(str.charCodeAt(i));
      }
      // Write null terminator
      bs.write_u8(0);
    }
  }

  /**
   * Get entry value by section and name
   * @param section Section name
   * @param name Property name
   * @param defaultValue Default value if not found
   * @returns Value or default
   */
  public get(section: string, name: string, defaultValue: any = null): any {
    if (section in this.Values && name in this.Values[section]) {
      return this.Values[section][name];
    } else {
      const h = ihash(section, name);
      return h in this.UNKNOWN_HASHES ? this.UNKNOWN_HASHES[h] : defaultValue;
    }
  }

  /**
   * Convert to JSON representation
   */
  public toJSON(): any {
    return {
      version: this.version,
      Values: this.Values,
      UNKNOWN_HASHES: this.UNKNOWN_HASHES,
    };
  }

  /**
   * Create INIBIN from JSON data
   */
  public static fromJSON(json: any): INIBIN {
    return new INIBIN({
      version: json.version,
      Values: json.Values || {},
      UNKNOWN_HASHES: json.UNKNOWN_HASHES || {},
    });
  }

  public __json__(): any {
    return this.toJSON();
  }
}
