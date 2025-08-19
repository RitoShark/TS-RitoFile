// TEX file format handler matching Python tex.py exactly
import { BinStream } from '../stream';
import { WrongFileSignatureError } from '../errors';

/**
 * Enum representing different texture formats in TEX files
 * Matches Python TEXFormat IntEnum exactly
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
 * Helper function to serialize TEXFormat enum to JSON matching Python __json__
 * Python: def __json__(self): return self.name
 */
export function texFormatToJSON(format: TEXFormat): string {
  return TEXFormat[format];
}

/**
 * TEX class matching Python tex.py exactly
 * Represents a texture file from League of Legends
 * 
 * __slots__ properties matching Python:
 * - signature: File signature (0x00584554)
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
  data?: ArrayBuffer[];

  constructor(signature?: number, width?: number, height?: number, format?: TEXFormat, unknown1?: number, unknown2?: number, mipmaps: boolean = false, data?: ArrayBuffer[]) {
    this.signature = signature;
    this.width = width;
    this.height = height;
    this.format = format;
    this.unknown1 = unknown1;
    this.unknown2 = unknown2;
    this.mipmaps = mipmaps;
    this.data = data;
  }

  /**
   * Creates a BinStream for file I/O operations matching Python stream method exactly
   * @param path - File path
   * @param mode - File mode ('rb' for read, 'wb' for write)
   * @param raw - Raw binary data (if true, creates empty stream; if ArrayBuffer/etc, uses that data)
   */
  stream(path: string, mode: string, raw?: boolean | ArrayBuffer | Uint8Array | Buffer): BinStream {
    if (raw !== undefined && raw !== null) {
      if (raw === true) {
        // Python: return BinStream(BytesIO())
        return new BinStream(undefined, true);
      } else {
        // Python: return BinStream(BytesIO(raw))
        return new BinStream(raw as ArrayBuffer | Uint8Array | Buffer);
      }
    }
    // Python: return BinStream(open(path, mode))
    // In browser/Node environment, we expect raw data to be provided
    throw new Error('File system access not available - raw data must be provided');
  }

  /**
   * Reads a TEX file and initializes all fields matching Python read method exactly
   * @param path - File path (used for error messages)
   * @param raw - Raw binary data as ArrayBuffer, Uint8Array, or Buffer
   */
  read(path: string | ArrayBuffer | Uint8Array | Buffer, raw?: ArrayBuffer | Uint8Array | Buffer): void {
    // Handle path parameter - if it's binary data, use it as raw
    let actualPath: string;
    let actualRaw: ArrayBuffer | Uint8Array | Buffer | undefined;
    
    if (typeof path === 'string') {
      actualPath = path;
      actualRaw = raw;
    } else {
      actualPath = 'buffer';
      actualRaw = path;
    }

    // Python: with self.stream(path, 'rb', raw) as bs:
    const bs = this.stream(actualPath, 'rb', actualRaw);
    
    try {
      // Python: read headers
      // self.signature, = bs.read_u32()
      [this.signature] = bs.read_u32();
      if (this.signature !== 0x00584554) {
        throw new WrongFileSignatureError(
          'TEX',
          actualPath,
          this.signature
        );
      }
      
      // Python: self.width, self.height = bs.read_u16(2)
      [this.width, this.height] = bs.read_u16(2);
      // Python: self.unknown1, self.format, self.unknown2 = bs.read_u8(3)
      [this.unknown1, this.format, this.unknown2] = bs.read_u8(3);
      // Python: self.format = TEXFormat(self.format)
      this.format = this.format as TEXFormat;
      // Python: self.mipmaps, = bs.read_b()
      [this.mipmaps] = bs.read_b();
      
      // Python: read data
      if (this.mipmaps && (this.format === TEXFormat.DXT1 || this.format === TEXFormat.DXT1_ || this.format === TEXFormat.DXT5 || this.format === TEXFormat.RGBA8)) {
        // Python: if mipmaps and supported format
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
        
        // Python: mipmap_count = 32 - len(f'{max(self.width, self.height):032b}'.split('1', 1)[0])
        const maxDimension = Math.max(this.width, this.height);
        const binaryString = maxDimension.toString(2).padStart(32, '0');
        const mipmap_count = 32 - binaryString.split('1')[0].length;
        
        this.data = [];
        // Python: for i in reversed(range(mipmap_count)):
        for (let i = mipmap_count - 1; i >= 0; i--) {
          const current_width = Math.max(Math.floor(this.width / (1 << i)), 1);
          const current_height = Math.max(Math.floor(this.height / (1 << i)), 1);
          const block_width = Math.floor((current_width + block_size - 1) / block_size);
          const block_height = Math.floor((current_height + block_size - 1) / block_size);
          const current_size = bytes_per_block * block_width * block_height;
          
          this.data.push(bs.read(current_size));
        }
      } else {
        // Python: self.data = [bs.read(-1)]
        // Read all remaining data
        const remainingBytes = bs.end() - bs.tell();
        this.data = [bs.read(remainingBytes)];
      }
    } finally {
      // Python context manager automatically closes
      bs.close();
    }
  }

  /**
   * Writes the TEX data to binary format matching Python write method exactly
   * @param path - File path (used for error messages)
   * @param raw - If provided, returns ArrayBuffer; otherwise returns void
   * @returns ArrayBuffer if raw is provided, void otherwise
   */
  write(path: string, raw?: boolean | ArrayBuffer | Uint8Array | Buffer): ArrayBuffer | void {
    // Python: with self.stream(path, 'wb', raw) as bs:
    const bs = this.stream(path, 'wb', raw !== undefined ? true : undefined);
    
    try {
      // Python: write headers
      // bs.write_u32(0x00584554)
      bs.write_u32(0x00584554);
      // bs.write_u16(self.width, self.height)
      bs.write_u16(this.width || 0, this.height || 0);
      // bs.write_u8(1, self.format.value, 0)  # unknown1, format, unknown2
      bs.write_u8(1, (this.format as TEXFormat)?.valueOf() || TEXFormat.RGBA8, 0);
      // bs.write_b(self.mipmaps)
      bs.write_b(this.mipmaps || false);
      
      // Python: write texture data
      if (this.mipmaps && this.format && (this.format === TEXFormat.DXT1 || this.format === TEXFormat.DXT1_ || this.format === TEXFormat.DXT5 || this.format === TEXFormat.RGBA8)) {
        // Python: for block_data in self.data:
        if (this.data) {
          for (const block_data of this.data) {
            bs.write(block_data);
          }
        }
      } else {
        // Python: bs.write(self.data[0])
        if (this.data && this.data.length > 0) {
          bs.write(this.data[0]);
        }
      }
      
      if (raw !== undefined) {
        return bs.getUsedBuffer();
      }
    } finally {
      // Python context manager automatically closes
      bs.close();
    }
  }

  /**
   * JSON serialization method matching Python __json__ exactly
   * Python: return {key: getattr(self, key) for key in self.__slots__}
   */
  __json__(): Record<string, any> {
    // Python __slots__ = ('signature', 'width', 'height', 'format', 'unknown1', 'unknown2', 'mipmaps', 'data')
    const slots = ['signature', 'width', 'height', 'format', 'unknown1', 'unknown2', 'mipmaps', 'data'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      let value = (this as any)[key];
      // Handle format enum serialization to match Python behavior
      if (key === 'format' && typeof value === 'number') {
        value = texFormatToJSON(value);
      }
      result[key] = value;
    }
    
    return result;
  }
}