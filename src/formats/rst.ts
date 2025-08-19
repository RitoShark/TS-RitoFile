// RST file format handler
import { BinStream } from '../stream';
import { RSTError } from '../errors';

// Import hash functions from hash.ts
import { xxh3_64_string } from '../hash';

/**
 * RST file format handler matching Python rst.py exactly
 */
export class RST {
  entries: Record<string, string> = {};
  version: number = 5;
  hash_bits: number = 38;
  has_trenc: boolean = false;
  count: number = 0;
  hashtable: Record<string, string> = {};

  constructor(
    entries: Record<string, string> = {},
    version: number = 5,
    hash_bits: number = 38,
    has_trenc: boolean = false,
    count: number = 0,
    hashtable: Record<string, string> = {}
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
  __json__(): Record<string, any> {
    return {
      entries: this.entries,
      version: this.version,
      hash_bits: this.hash_bits,
      has_trenc: this.has_trenc,
      count: this.count,
      hashtable: this.hashtable
    };
  }

  /**
   * Stream method matching Python exactly
   */
  stream(path: string, mode: string, raw?: ArrayBuffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return new BinStream(undefined, mode.includes('w'));
      } else if (raw instanceof ArrayBuffer) {
        return new BinStream(raw, mode.includes('w'));
      }
    }
    // In browser environment, we can't open files directly
    // This would be handled by the caller providing raw data
    throw new Error('File operations not supported in browser environment. Use raw parameter.');
  }

  /**
   * Reads RST data from a file or raw buffer - matches Python read method exactly
   * Credits: https://github.com/CommunityDragon/CDTB/blob/master/cdtb/rstfile.py
   * @param path - File path (ignored if raw is provided)
   * @param raw - Raw buffer data to read from
   */
  read(path: string | ArrayBuffer, raw?: ArrayBuffer): void {
    let data: ArrayBuffer;
    let actualPath: string;
    
    if (typeof path === 'string') {
      data = raw || new ArrayBuffer(0);
      actualPath = path;
    } else {
      data = path;
      actualPath = '';
    }

    const bs = new BinStream(data);

    // Read magic and version
    const [magic] = bs.read_s(3);
    const [version] = bs.read_u8();
    this.version = version;

    if (magic !== 'RST') {
      throw new RSTError(`pyRitoFile: invalid magic for RST file "${magic}"`);
    }

    if (this.version !== 5) {
      throw new RSTError(`pyRitoFile: unsupported RST version "${this.version}"`);
    }

    const hash_mask = Math.pow(2, this.hash_bits) - 1;
    const [count] = bs.read_ul();
    this.count = count;
    const entries: Array<[number, number]> = [];

    // Read entries - what is this bro ;-;
    for (let i = 0; i < this.count; i++) {
      const [v] = bs.read_ull();
      const offset = Math.floor(v / Math.pow(2, this.hash_bits));  // Use division instead of bit shift for large values
      const b_hash = v % Math.pow(2, this.hash_bits);
      entries.push([offset, b_hash]);
    }

    // Read remaining data - equivalent to f.stream.read() in Python
    const current_pos = bs.tell();
    const remaining_data = bs.raw().slice(current_pos);
    const data_bytes = new Uint8Array(remaining_data);
    
    this.entries = {};
    for (const [offset, b_hash] of entries) {
      // Find null terminator
      let end = offset;
      while (end < data_bytes.length && data_bytes[end] !== 0) {
        end++;
      }
      
      // Extract string
      const text_bytes = data_bytes.slice(offset, end);
      const text = new TextDecoder('utf-8').decode(text_bytes);
      this.entries[b_hash.toString()] = text;
    }
  }

  /**
   * Writes RST data to a file or returns raw buffer - matches Python write method exactly
   * @param path - File path (ignored if raw is provided)
   * @param raw - Raw buffer data or boolean flag
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  async write(path: string, raw?: ArrayBuffer | boolean): Promise<ArrayBuffer | void> {
    const bs = new BinStream(undefined, true);

    // Write magic and version
    bs.write_s('RST');
    bs.write_u8(this.version);
    bs.write_ul(Object.keys(this.entries).length);

    const entries_order: Array<[number, string]> = [];
    
    for (const [b_hash_str, text] of Object.entries(this.entries)) {
      let hash_int: number;
      try {
        hash_int = parseInt(b_hash_str, 10);
      } catch {
        // Use xxh3_64 hash like Python
        const hash_result = await xxh3_64_string(b_hash_str);
        hash_int = hash_result % Math.pow(2, this.hash_bits);
      }
      entries_order.push([hash_int, text]);
    }

    // Build data block first
    const data_block: number[] = [];
    let current_offset = 0;
    const entries_with_offsets: Array<[number, number]> = [];

    for (const [hash_int, text] of entries_order) {
      // Encode text with null terminator - matching Python exactly
      const text_bytes = new TextEncoder().encode(text + '\0');
      entries_with_offsets.push([hash_int, current_offset]);
      
      for (const byte of text_bytes) {
        data_block.push(byte);
      }
      
      current_offset += text_bytes.length;
    }

    // Write entry headers
    const hash_mask = Math.pow(2, this.hash_bits) - 1;
    for (const [hash_int, offset] of entries_with_offsets) {
      const combined = (offset * Math.pow(2, this.hash_bits)) + (hash_int % Math.pow(2, this.hash_bits));
      bs.write_ull(combined);
    }

    // Write data block - equivalent to bs.stream.write(data_block) in Python
    bs.write_u8(...data_block);

    if (raw === true) {
      return bs.raw();
    }
    // File writing would be handled by the caller in Node.js environment
  }

  /**
   * Reads RST data from JSON - matches Python read_json method exactly
   * @param path - File path (ignored if raw is provided)
   * @param raw - Raw JSON string data
   */
  read_json(path: string, raw?: string): void {
    if (raw) {
      this.entries = JSON.parse(raw);
    } else {
      // In Node.js environment, this would read from file
      // For browser compatibility, raw parameter is required
      throw new Error('File reading not implemented in browser environment. Use raw parameter.');
    }
  }

  /**
   * Writes RST data to JSON - matches Python write_json method exactly
   * @param path - File path (ignored if raw is true)
   * @param raw - Whether to return raw JSON string instead of writing to file
   * @returns JSON string if raw is true, void otherwise
   */
  write_json(path: string, raw?: boolean): string | void {
    const result = JSON.stringify(this.entries, null, 4);
    if (raw) {
      return result;
    }
    // In Node.js environment, this would write to file
    // For browser compatibility, use raw=true to get the JSON string
  }

  /**
   * Un-hash entries using the hashtable - matches Python un_hash method exactly
   */
  un_hash(): void {
    const new_entries: Record<string, string> = {};
    for (const [h, value] of Object.entries(this.entries)) {
      if (h in this.hashtable) {
        new_entries[this.hashtable[h]] = value;
      } else {
        new_entries[h] = value;
      }
    }
    this.entries = new_entries;
  }
}