// RST file format handler
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError } from '../errors';

/**
 * Simple hash function to replace xxhash (for basic compatibility)
 * This is a simplified implementation and may not match xxhash exactly
 */
function simpleHash64(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  // Convert to positive number and extend to 64-bit range
  return Math.abs(hash) * 0x100000000 + Math.abs(hash);
}

/**
 * RST file format handler
 */
export class RST {
  entries: Record<string, string> = {};
  version: number = 5;
  hashBits: number = 38;
  hasTrenc: boolean = false;
  count: number = 0;
  hashtable: Record<string, string> = {};

  constructor(
    entries: Record<string, string> = {},
    version: number = 5,
    hashBits: number = 38,
    hasTrenc: boolean = false,
    count: number = 0,
    hashtable: Record<string, string> = {}
  ) {
    this.entries = entries;
    this.version = version;
    this.hashBits = hashBits;
    this.hasTrenc = hasTrenc;
    this.count = count;
    this.hashtable = hashtable;
  }

  /**
   * Reads RST data from a file or raw buffer
   * @param path - File path (ignored if raw is provided)
   * @param raw - Raw buffer data to read from
   */
  read(path: string, raw?: ArrayBuffer): void {
    const bs = new BinStream(raw);

    // Read magic and version
    const magic = bs.readString(3);
    this.version = bs.readU8() as number;

    if (magic !== 'RST') {
      throw new WrongFileSignatureError(0x545352, // 'RST' as number
        (magic.charCodeAt(2) << 16) | (magic.charCodeAt(1) << 8) | magic.charCodeAt(0));
    }

    if (this.version !== 5) {
      throw new UnsupportedFileVersionError(this.version.toString());
    }

    const hashMask = (1 << this.hashBits) - 1;
    this.count = bs.readU64() as number; // Using U64 for count
    const entries: Array<[number, number]> = [];

    // Read entries - handle 64-bit values more carefully
    for (let i = 0; i < this.count; i++) {
      // Read as two 32-bit values to avoid precision loss
      const low = bs.readU32() as number;
      const high = bs.readU32() as number;
      
      // Reconstruct the 64-bit value
      const v = high * 0x100000000 + low;
      
      // Extract offset and hash
      const offset = Math.floor(v / Math.pow(2, this.hashBits));
      const hash = v % Math.pow(2, this.hashBits);
      entries.push([offset, hash]);
    }

    // Read remaining data
    const remainingData = new Uint8Array(bs.remaining());
    for (let i = 0; i < remainingData.length; i++) {
      remainingData[i] = bs.readU8() as number;
    }

    // Process entries
    this.entries = {};
    for (const [offset, bHash] of entries) {
      // Find null terminator
      let end = offset;
      while (end < remainingData.length && remainingData[end] !== 0) {
        end++;
      }

      // Extract string
      const textBytes = remainingData.slice(offset, end);
      const text = new TextDecoder('utf-8').decode(textBytes);
      this.entries[bHash.toString()] = text;
    }
  }

  /**
   * Writes RST data to a file or returns raw buffer
   * @param path - File path (ignored if raw is true)
   * @param raw - Whether to return raw buffer instead of writing to file
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): ArrayBuffer | void {
    const bs = new BinStream(undefined, true);

    // Write magic and version
    bs.writeU8(0x52, 0x53, 0x54); // 'RST'
    bs.writeU8(this.version);
    bs.writeU64(Object.keys(this.entries).length);

    const entriesOrder: Array<[number, string]> = [];
    for (const [bHashStr, text] of Object.entries(this.entries)) {
      let hashInt: number;
      try {
        hashInt = parseInt(bHashStr, 10);
      } catch {
        hashInt = simpleHash64(bHashStr.toLowerCase()) & ((1 << this.hashBits) - 1);
      }
      entriesOrder.push([hashInt, text]);
    }

    const dataBlock: number[] = [];
    let currentOffset = 0;
    const entriesWithOffsets: Array<[number, number]> = [];

    for (const [hashInt, text] of entriesOrder) {
      const textBytes = new TextEncoder().encode(text + '\0');
      entriesWithOffsets.push([hashInt, currentOffset]);
      
      for (const byte of textBytes) {
        dataBlock.push(byte);
      }
      
      currentOffset += textBytes.length;
    }

    for (const [hashInt, offset] of entriesWithOffsets) {
      const combined = (offset * Math.pow(2, this.hashBits)) + (hashInt % Math.pow(2, this.hashBits));
      
      // Write as two 32-bit values to avoid precision issues
      const low = combined & 0xFFFFFFFF;
      const high = Math.floor(combined / 0x100000000);
      bs.writeU32(low);
      bs.writeU32(high);
    }

    // Write data block
    bs.writeU8(...dataBlock);

    if (raw) {
      return bs.getBuffer();
    }
    // File writing would be handled by the caller
  }

  /**
   * Reads RST data from JSON
   * @param path - File path (ignored if raw is provided)
   * @param raw - Raw JSON string data
   */
  readJson(path: string, raw?: string): void {
    if (raw) {
      this.entries = JSON.parse(raw);
    } else {
      // File reading would be handled by the caller
      throw new Error('File reading not implemented in browser environment');
    }
  }

  /**
   * Writes RST data to JSON
   * @param path - File path (ignored if raw is true)
   * @param raw - Whether to return raw JSON string instead of writing to file
   * @returns JSON string if raw is true, void otherwise
   */
  writeJson(path: string, raw?: boolean): string | void {
    const result = JSON.stringify(this.entries, null, 4);
    if (raw) {
      return result;
    }
    // File writing would be handled by the caller
  }

  /**
   * Un-hash entries using the hashtable
   */
  unHash(): void {
    const newEntries: Record<string, string> = {};
    for (const [h, value] of Object.entries(this.entries)) {
      if (h in this.hashtable) {
        newEntries[this.hashtable[h]] = value;
      } else {
        newEntries[h] = value;
      }
    }
    this.entries = newEntries;
  }

  /**
   * Converts the RST to a JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      entries: this.entries,
      version: this.version,
      hashBits: this.hashBits,
      hasTrenc: this.hasTrenc,
      count: this.count,
      hashtable: this.hashtable
    };
  }
}