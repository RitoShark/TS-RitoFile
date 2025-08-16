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
 * Represents a texture file from League of Legends
 * 
 * Fields:
 * - signature: A string that contains the hex value of the TEX signature
 * - width: Width of the texture in pixels
 * - height: Height of the texture in pixels
 * - format: The texture format (TEXFormat enum)
 * - unknown1: Unknown byte value (typically 1)
 * - unknown2: Unknown byte value (typically 0)
 * - mipmaps: Boolean indicating if the texture has mipmaps
 * - data: Array of Uint8Array containing texture data (one per mipmap level)
 */
export class TEX {
  signature?: string;
  width?: number;
  height?: number;
  format?: TEXFormat;
  unknown1?: number;
  unknown2?: number;
  mipmaps?: boolean;
  data: Uint8Array[] = [];

  constructor() {
    // Properties are initialized when reading from file
  }

  /**
   * Reads a TEX file and initializes all fields
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    if (!raw) {
      throw new Error('Raw data is required for reading TEX files');
    }

    const bs = new BinStream(raw);
    
    // Read signature
    const signature = bs.readU32() as number;
    if (signature !== 0x00584554) {
      throw new WrongFileSignatureError(0x00584554, signature);
    }
    this.signature = `0x${signature.toString(16).toUpperCase().padStart(8, '0')}`;

    // Read dimensions
    [this.width, this.height] = bs.readU16(2) as number[];
    
    // Read format info
    [this.unknown1, this.format, this.unknown2] = bs.readU8(3) as number[];
    
    // Validate format
    if (!Object.values(TEXFormat).includes(this.format)) {
      throw new Error(`Invalid TEX format: ${this.format}`);
    }
    
    // Read mipmaps flag
    this.mipmaps = bs.readBool() as boolean;
    
    // Read texture data
    this.data = [];
    
    if (this.mipmaps && [TEXFormat.DXT1, TEXFormat.DXT1_, TEXFormat.DXT5, TEXFormat.RGBA8].includes(this.format)) {
      // Handle mipmapped textures for supported formats
      let blockSize: number;
      let bytesPerBlock: number;
      
      if (this.format === TEXFormat.DXT1 || this.format === TEXFormat.DXT1_) {
        blockSize = 4;
        bytesPerBlock = 8;
      } else if (this.format === TEXFormat.DXT5) {
        blockSize = 4;
        bytesPerBlock = 16;
      } else { // RGBA8
        blockSize = 1;
        bytesPerBlock = 4;
      }
      
      // Calculate mipmap count - same logic as Python
      const maxDimension = Math.max(this.width, this.height);
      const binaryString = maxDimension.toString(2).padStart(32, '0');
      const mipmapCount = 32 - binaryString.split('1')[0].length;
      
      // Read mipmap levels from largest to smallest
      for (let i = mipmapCount - 1; i >= 0; i--) {
        const currentWidth = Math.max(Math.floor(this.width / (1 << i)), 1);
        const currentHeight = Math.max(Math.floor(this.height / (1 << i)), 1);
        const blockWidth = Math.floor((currentWidth + blockSize - 1) / blockSize);
        const blockHeight = Math.floor((currentHeight + blockSize - 1) / blockSize);
        const currentSize = bytesPerBlock * blockWidth * blockHeight;
        
        const mipData = bs.read(currentSize) as Uint8Array;
        this.data.push(mipData);
      }
    } else {
      // Read all remaining data as single texture
      const remainingBytes = bs.remaining();
      if (remainingBytes > 0) {
        const remainingData = bs.read(remainingBytes) as Uint8Array;
        this.data.push(remainingData);
      } else {
        this.data.push(new Uint8Array(0));
      }
    }
  }

  /**
   * Writes the TEX data to binary format
   * @param path - File path (used for error messages)
   * @param raw - If true, returns ArrayBuffer; if false, returns void
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): ArrayBuffer | void {
    const bs = new BinStream(undefined, true);
    
    // Write signature
    bs.writeU32(0x00584554);
    
    // Write dimensions
    bs.writeU16(this.width || 0, this.height || 0);
    
    // Write format info
    bs.writeU8(
      this.unknown1 !== undefined ? this.unknown1 : 1,
      this.format !== undefined ? this.format : TEXFormat.RGBA8,
      this.unknown2 !== undefined ? this.unknown2 : 0
    );
    
    // Write mipmaps flag
    bs.writeBool(this.mipmaps || false);
    
    // Write texture data
    if (this.mipmaps && [TEXFormat.DXT1, TEXFormat.DXT1_, TEXFormat.DXT5, TEXFormat.RGBA8].includes(this.format || TEXFormat.RGBA8)) {
      // Write mipmap data blocks
      for (const dataBlock of this.data) {
        bs.writeBytes(dataBlock);
      }
    } else {
      // Write single texture data block
      if (this.data.length > 0) {
        bs.writeBytes(this.data[0]);
      }
    }
    
    if (raw) {
      return bs.getUsedBuffer();
    }
    
    return undefined;
  }

  /**
   * Converts the TEX to a JSON representation
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    
    if (this.signature !== undefined) result.signature = this.signature;
    if (this.width !== undefined) result.width = this.width;
    if (this.height !== undefined) result.height = this.height;
    if (this.format !== undefined) result.format = TEXFormat[this.format];
    if (this.unknown1 !== undefined) result.unknown1 = this.unknown1;
    if (this.unknown2 !== undefined) result.unknown2 = this.unknown2;
    if (this.mipmaps !== undefined) result.mipmaps = this.mipmaps;
    
    // Convert binary data to hex strings for JSON serialization
    result.data = this.data.map(dataBlock => 
      Array.from(dataBlock).map(byte => byte.toString(16).padStart(2, '0')).join('')
    );
    
    return result;
  }
}