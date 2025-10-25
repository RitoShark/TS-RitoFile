/**
 * INIBIN format implementation - Legacy .inibin file support
 * Based on lolpytools reference implementation
 * Handles League of Legends legacy configuration files
 */

import { BinStream } from '../stream/bin-stream';
import { JsonSerializable } from '../core/json-encoder';
import { Validator } from '../core/validation';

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
    str = section + '*' + name;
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

  constructor(options: {
    version?: 1 | 2;
    Values?: Record<string, Record<string, any>>;
    UNKNOWN_HASHES?: Record<number, any>;
  } = {}) {
    this.version = options.version || 2;
    this.Values = options.Values || {};
    this.UNKNOWN_HASHES = options.UNKNOWN_HASHES || {};
  }

  private stream(path?: string, mode?: string, raw?: Buffer): BinStream {
    if (raw !== undefined) {
      if (raw === true as any) {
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
    const bs = this.stream(path, 'rb', raw);
    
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
   * @param bs BinStream to read from
   */
  private read_2(bs: BinStream): void {
    // Read strings length and flags
    const stringsLength = bs.read_u16()[0];
    let flags = bs.read_u16()[0];
    
    // Handle edge case where flags might be 0
    if (flags === 0) {
      const currentPos = bs.tell();
      const remaining = bs.end() - currentPos;
      if (remaining >= 2) {
        flags = bs.read_u16()[0];
      }
    }
    
    // Read configuration based on flags (14 data type flags)
    const readConf: Array<[() => Record<number, any>, any[]]> = [
      [() => this.read_numbers(bs, '<i', 1), []],          // 0  - 1 x int
      [() => this.read_numbers(bs, '<f', 1), []],          // 1  - 1 x float
      [() => this.read_numbers(bs, '<B', 1, 0.1), []],     // 2  - 1 x byte * 0.1
      [() => this.read_numbers(bs, '<h', 1), []],          // 3  - 1 x short
      [() => this.read_numbers(bs, '<B', 1), []],          // 4  - 1 x byte
      [() => this.read_bools(bs), []],                     // 5  - 1 x bools
      [() => this.read_numbers(bs, '<B', 3, 0.1), []],     // 6  - 3 x byte * 0.1
      [() => this.read_numbers(bs, '<f', 3), []],          // 7  - 3 x float
      [() => this.read_numbers(bs, '<B', 2, 0.1), []],     // 8  - 2 x byte * 0.1
      [() => this.read_numbers(bs, '<f', 2), []],          // 9  - 2 x float
      [() => this.read_numbers(bs, '<B', 4, 0.1), []],     // 10 - 4 x byte * 0.1
      [() => this.read_numbers(bs, '<f', 4), []],          // 11 - 4 x float
      [() => this.read_strings(bs, stringsLength), []],    // 12 - strings
      [() => this.read_numbers(bs, '<q', 1), []],          // 13 - long long
    ];
    
    // Process each flag
    for (let x = 0; x < 14; x++) {
      if (flags & (1 << x)) {
        const result = readConf[x][0]();
        Object.assign(this.UNKNOWN_HASHES, result);
      }
    }
  }

  /**
   * Read numbers from stream
   * @param bs BinStream to read from
   * @param fmt Format string (struct format)
   * @param count Number of values per entry
   * @param mul Multiplier for values
   * @returns Map of hash to value(s)
   */
  private read_numbers(bs: BinStream, fmt: string, count: number = 1, mul: number = 1): Record<number, any> {
    const result: Record<number, any> = {};
    const num = bs.read_u16()[0];
    const keys: number[] = [];
    
    // Read all keys first
    for (let x = 0; x < num; x++) {
      keys.push(bs.read_u32()[0]);
    }
    
    // Read all values
    for (let x = 0; x < num; x++) {
      const values: number[] = [];
      for (let y = 0; y < count; y++) {
        let value: number;
        switch (fmt) {
          case '<i':
            value = bs.read_i32()[0];
            break;
          case '<f':
            value = bs.read_f32()[0];
            break;
          case '<B':
            value = bs.read_u8()[0];
            break;
          case '<h':
            value = bs.read_i16()[0];
            break;
          case '<q':
            value = Number(bs.read_i64()[0]);
            break;
          default:
            throw new Error(`Unknown format: ${fmt}`);
        }
        values.push(value * mul);
      }
      
      result[keys[x]] = count === 1 ? values[0] : values;
    }
    
    return result;
  }

  /**
   * Read boolean values from stream
   * @param bs BinStream to read from
   * @returns Map of hash to boolean value
   */
  private read_bools(bs: BinStream): Record<number, any> {
    const result: Record<number, any> = {};
    const num = bs.read_u16()[0];
    const keys: number[] = [];
    
    // Read all keys first
    for (let x = 0; x < num; x++) {
      keys.push(bs.read_u32()[0]);
    }
    
    // Read packed boolean values
    const bytesCount = Math.floor(num / 8) + (num % 8 > 0 ? 1 : 0);
    const bools = bs.read_u8(bytesCount);
    
    // Unpack booleans
    for (let x = 0; x < num; x++) {
      const byteIndex = Math.floor(x / 8);
      const bitIndex = x % 8;
      result[keys[x]] = ((bools[byteIndex] >> bitIndex) & 1) ? 1 : 0;
    }
    
    return result;
  }

  /**
   * Read string values from stream
   * @param bs BinStream to read from
   * @param stringsLength Total length of string data
   * @returns Map of hash to string value
   */
  private read_strings(bs: BinStream, stringsLength: number): Record<number, any> {
    const result: Record<number, any> = {};
    
    // Read offsets - use u16 format
    const num = bs.read_u16()[0];
    const keys: number[] = [];
    
    // Read all keys first
    for (let x = 0; x < num; x++) {
      keys.push(bs.read_u32()[0]);
    }
    
    // Read all offsets
    const offsets: Record<number, number> = {};
    for (let x = 0; x < num; x++) {
      offsets[keys[x]] = bs.read_u16()[0];
    }
    
    // Read string data
    const data = bs.read_u8(stringsLength);
    
    // Extract strings from data
    for (const key in offsets) {
      let o = offsets[key];
      let str = '';
      while (o < data.length && data[o] !== 0) {
        str += String.fromCharCode(data[o]);
        o++;
      }
      result[Number(key)] = this.sanitize_str(str);
    }
    
    return result;
  }

  /**
   * Read version 1 INIBIN format
   * @param bs BinStream to read from
   */
  private read_1(bs: BinStream): void {
    // Skip 3 bytes padding
    bs.pad(3);
    
    // Read entry count and data count
    const entryCount = bs.read_u32()[0];
    const dataCount = bs.read_u32()[0];
    
    // Read hash-offset pairs
    const offsets: Record<number, number> = {};
    for (let i = 0; i < entryCount; i++) {
      const h = bs.read_u32()[0];
      const o = bs.read_u32()[0];
      offsets[h] = o;
    }
    
    // Read string data
    const data = bs.read_u8(dataCount);
    
    // Extract strings and sanitize
    for (const key in offsets) {
      let o = offsets[key];
      let str = '';
      while (o < data.length && data[o] !== 0) {
        str += String.fromCharCode(data[o]);
        o++;
      }
      this.UNKNOWN_HASHES[Number(key)] = this.sanitize_str(str);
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
    const RE_DECIMAL_VEC = /^\s*(?:[+-]?(?:\d+\.\d*|\d*\.\d+|\d+)(?:e[+-]?\d+)?\s+)+([+-]?(?:\d+\.\d*|\d*\.\d+|\d+)(?:e[+-]?\d+)?)\s*$/i;
    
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
      const values = data.replace(/\t/g, ' ').split(' ').filter(x => x.trim() !== '');
      return values.map(x => parseInt(x, 10));
    }
    
    // Check for decimal vector
    if (RE_DECIMAL_VEC.test(data)) {
      const values = data.replace(/\t/g, ' ').split(' ').filter(x => x.trim() !== '');
      return values.map(x => parseFloat(x));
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
   * @param path File path to write to
   */
  public write(path: string): void {
    throw new Error('INIBIN write not yet implemented');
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
      UNKNOWN_HASHES: this.UNKNOWN_HASHES
    };
  }

  /**
   * Create INIBIN from JSON data
   */
  public static fromJSON(json: any): INIBIN {
    return new INIBIN({
      version: json.version,
      Values: json.Values || {},
      UNKNOWN_HASHES: json.UNKNOWN_HASHES || {}
    });
  }

  public __json__(): any {
    return this.toJSON();
  }
}
