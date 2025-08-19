// TEX file format handler
import { BinStream } from '../stream';
import { WrongFileSignatureError } from '../errors';

/**
 * Enum representing different texture formats in TEX files
 */
export enum TEXFormat {
  ETC1 = 1,
  ETC2 = 2,
  ETC2_EAC = 3,
  DXT1 = 10,
  DXT1_ = 11,
  DXT5 = 12,
  RGBA8 = 20
}

/**
 * Helper function to serialize TEXFormat enum to JSON (returns name)
 */
export function texFormatToJSON(format: TEXFormat): string {
  return TEXFormat[format];
}

/**
 * Represents a texture file from League of Legends
 * 
 * Fields:
 * - signature: A number that contains the TEX signature
 * - width: Width of the texture in pixels
 * - height: Height of the texture in pixels
 * - format: The texture format (TEXFormat enum)
 * - unknown1: Unknown byte value (typically 1)
 * - unknown2: Unknown byte value (typically 0)
 * - mipmaps: Boolean indicating if the texture has mipmaps
 * - data: Array of ArrayBuffer containing texture data (one per mipmap level)
 */
export class TEX {
  signature?: number;
  width?: number;
  height?: number;
  format?: TEXFormat;
  unknown1?: number;
  unknown2?: number;
  mipmaps?: boolean;
  data: ArrayBuffer[] = [];

  constructor(signature?: number, width?: number, height?: number, format?: TEXFormat, unknown1?: number, unknown2?: number, mipmaps: boolean = false, data?: ArrayBuffer[]) {
    this.signature = signature;
    this.width = width;
    this.height = height;
    this.format = format;
    this.unknown1 = unknown1;
    this.unknown2 = unknown2;
    this.mipmaps = mipmaps;
    this.data = data || [];
  }

  /**
   * Creates a BinStream for file I/O operations
   * @param path - File path
   * @param mode - File mode ('rb' for read, 'wb' for write)
   * @param raw - Raw binary data (if true, creates empty stream; if ArrayBuffer/etc, uses that data)
   */
  stream(path: string, mode: string, raw?: boolean | ArrayBuffer | Uint8Array | Buffer): BinStream {
    if (raw !== undefined && raw !== null) {
      if (raw === true) {
        return new BinStream(undefined, true);
      } else {
        return new BinStream(raw as ArrayBuffer | Uint8Array | Buffer);
      }
    }
    // In browser/Node environment, we expect raw data to be provided
    throw new Error('File system access not available - raw data must be provided');
  }

  /**
   * Reads a TEX file and initializes all fields
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    const bs = this.stream(path, 'rb', raw);
    
    // Read headers
    [this.signature] = bs.read_u32();
    if (this.signature !== 0x00584554) {
      throw new WrongFileSignatureError('TEX', path, this.signature);
    }
    
    [this.width, this.height] = bs.read_u16(2);
    [this.unknown1, this.format, this.unknown2] = bs.read_u8(3);
    this.format = this.format as TEXFormat;
    [this.mipmaps] = bs.read_b();
    
    // Read data
    if (this.mipmaps && [TEXFormat.DXT1, TEXFormat.DXT1_, TEXFormat.DXT5, TEXFormat.RGBA8].includes(this.format)) {
      // If mipmaps and supported format
      let block_size: number;
      let bytes_per_block: number;
      
      if (this.format === TEXFormat.DXT1 || this.format === TEXFormat.DXT1_) {
        block_size = 4;
        bytes_per_block = 8;
      } else if (this.format === TEXFormat.DXT5) {
        block_size = 4;
        bytes_per_block = 16;
      } else { // RGBA8
        block_size = 1;
        bytes_per_block = 4;
      }
      
      // Calculate mipmap count - exact Python logic
      const maxDimension = Math.max(this.width, this.height);
      const binaryString = maxDimension.toString(2).padStart(32, '0');
      const mipmap_count = 32 - binaryString.split('1')[0].length;
      
      this.data = [];
      // Read mipmap levels from largest to smallest (reversed range)
      for (let i = mipmap_count - 1; i >= 0; i--) {
        const current_width = Math.max(Math.floor(this.width / (1 << i)), 1);
        const current_height = Math.max(Math.floor(this.height / (1 << i)), 1);
        const block_width = Math.floor((current_width + block_size - 1) / block_size);
        const block_height = Math.floor((current_height + block_size - 1) / block_size);
        const current_size = bytes_per_block * block_width * block_height;
        
        this.data.push(bs.read(current_size));
      }
    } else {
      // Read all remaining data as single texture
      this.data = [bs.read(-1)];
    }
  }

  /**
   * Writes the TEX data to binary format
   * @param path - File path (used for error messages)
   * @param raw - If true, returns ArrayBuffer; if false, returns void
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): ArrayBuffer | void {
    const bs = this.stream(path, 'wb', true);
    
    // Write headers
    bs.write_u32(0x00584554);
    bs.write_u16(this.width || 0, this.height || 0);
    bs.write_u8(1, (this.format as TEXFormat)?.valueOf() || TEXFormat.RGBA8, 0); // unknown1, format, unknown2
    bs.write_b(this.mipmaps || false);
    
    // Write texture data
    if (this.mipmaps && this.format && [TEXFormat.DXT1, TEXFormat.DXT1_, TEXFormat.DXT5, TEXFormat.RGBA8].includes(this.format)) {
      for (const block_data of this.data) {
        bs.write(block_data);
      }
    } else {
      if (this.data.length > 0) {
        bs.write(this.data[0]);
      }
    }
    
    if (raw) {
      return bs.getUsedBuffer();
    }
    
    return undefined;
  }

  /**
   * Converts the TEX to a JSON representation matching Python __json__
   */
  toJSON(): Record<string, any> {
    const slots = ['signature', 'width', 'height', 'format', 'unknown1', 'unknown2', 'mipmaps', 'data'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      const value = (this as any)[key];
      if (value !== undefined) {
        if (key === 'format' && typeof value === 'number') {
          result[key] = texFormatToJSON(value);
        } else {
          result[key] = value;
        }
      }
    }
    
    return result;
  }
}