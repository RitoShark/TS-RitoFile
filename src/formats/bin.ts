// BIN file format handler
import { Vector, Quaternion, Matrix4 } from '../structs';
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError, StreamError } from '../errors';
import { fnv1a, hashToHex, hexToHash, nameToHash, nameOrHexToHash } from '../hash';

/**
 * Enum representing different data types in BIN files
 */
export enum BINType {
  // Basic types
  Empty = 0,
  Bool = 1,
  I8 = 2,
  U8 = 3,
  I16 = 4,
  U16 = 5,
  I32 = 6,
  U32 = 7,
  I64 = 8,
  U64 = 9,
  F32 = 10,
  Vec2 = 11,
  Vec3 = 12,
  Vec4 = 13,
  Mtx4 = 14,
  RGBA = 15,
  String = 16,
  Hash = 17,
  File = 18,
  // Complex types
  List = 128,
  List2 = 129,
  Pointer = 130,
  Embed = 131,
  Link = 132,
  Option = 133,
  Map = 134,
  Flag = 135
}

/**
 * Represents a field in a BIN file with type information and data
 */
export class BINField {
  hash?: string;
  type?: BINType;
  hashType?: string;
  keyType?: BINType;
  valueType?: BINType;
  data?: any;

  constructor(
    hash?: string,
    type?: BINType,
    hashType?: string,
    keyType?: BINType,
    valueType?: BINType,
    data?: any
  ) {
    this.hash = hash;
    this.type = type;
    this.hashType = hashType;
    this.keyType = keyType;
    this.valueType = valueType;
    this.data = data;
  }

  /**
   * Converts the field to a JSON representation
   */
  toJSON(): Record<string, any> {
    const result: Record<string, any> = {
      hash: this.hash,
      type: this.type !== undefined ? BINType[this.type] : undefined,
      data: this.data
    };

    // Include type-specific properties based on field type
    if (this.type === BINType.List || this.type === BINType.List2) {
      result.valueType = this.valueType !== undefined ? BINType[this.valueType] : undefined;
    } else if (this.type === BINType.Pointer || this.type === BINType.Embed) {
      result.hashType = this.hashType;
    } else if (this.type === BINType.Map) {
      result.keyType = this.keyType !== undefined ? BINType[this.keyType] : undefined;
      result.valueType = this.valueType !== undefined ? BINType[this.valueType] : undefined;
    } else if (this.type === BINType.Option) {
      result.valueType = this.valueType !== undefined ? BINType[this.valueType] : undefined;
    }

    // Remove undefined properties
    Object.keys(result).forEach(key => {
      if (result[key] === undefined) {
        delete result[key];
      }
    });

    return result;
  }
}

/**
 * Represents a patch entry in a BIN file
 */
export class BINPatch {
  hash?: string;
  path?: string;
  type?: BINType;
  data?: any;

  constructor(hash?: string, path?: string, type?: BINType, data?: any) {
    this.hash = hash;
    this.path = path;
    this.type = type;
    this.data = data;
  }

  /**
   * Converts the patch to a JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      hash: this.hash,
      path: this.path,
      type: this.type !== undefined ? BINType[this.type] : undefined,
      data: this.data
    };
  }
}

/**
 * Represents an entry in a BIN file
 */
export class BINEntry {
  hash?: string;
  type: string;
  data?: BINField[];

  constructor(hash?: string, type?: string, data?: BINField[]) {
    this.hash = hash;
    
    // Ensure type is always a string, never undefined
    if (type === undefined || type === null) {
      this.type = '';
    } else if (typeof type !== 'string') {
      throw new Error('BINEntry type must be a string');
    } else {
      this.type = type;
    }
    
    this.data = data || [];
  }

  /**
   * Converts the entry to a JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      hash: this.hash,
      type: this.type, // Always included as it's guaranteed to be a string
      data: this.data?.map(field => field.toJSON())
    };
  }
}

/**
 * Helper class for BIN file operations
 */
export class BINHelper {
  public static legacyRead = false;

  /**
   * Fix type for legacy BIN files
   */
  static fixType(binType: number): BINType {
    if (BINHelper.legacyRead) {
      if (binType >= 129) {
        binType += 1;
      }
    }
    return binType as BINType;
  }

  /**
   * Find item in array using comparison function
   */
  static findItem<T, R = T>(
    items: T[],
    compareFunc?: (item: T) => boolean,
    returnFunc?: (item: T) => R
  ): R | undefined {
    if (compareFunc && items.length > 0) {
      for (const item of items) {
        if (compareFunc(item)) {
          return returnFunc ? returnFunc(item) : (item as unknown as R);
        }
      }
    }
    return undefined;
  }

  /**
   * Read a value of the specified type from the stream
   */
  static readValue(bs: BinStream, valueType: BINType): any {
    switch (valueType) {
      case BINType.Empty:
        return bs.readU16(3);
      case BINType.Bool:
        return bs.readBool() as boolean;
      case BINType.I8:
        return bs.readI8() as number;
      case BINType.U8:
        return bs.readU8() as number;
      case BINType.I16:
        return bs.readI16() as number;
      case BINType.U16:
        return bs.readU16() as number;
      case BINType.I32:
        return bs.readI32() as number;
      case BINType.U32:
        return bs.readU32() as number;
      case BINType.I64:
        return bs.readI64() as number;
      case BINType.U64:
        return bs.readU64() as number;
      case BINType.F32:
        return bs.readF32() as number;
      case BINType.Vec2:
        return bs.readVec2() as Vector;
      case BINType.Vec3:
        return bs.readVec3() as Vector;
      case BINType.Vec4:
        return bs.readVec4() as Vector;
      case BINType.Mtx4:
        return bs.readMat4() as Matrix4;
      case BINType.RGBA:
        return bs.readU8(4);
      case BINType.String:
        return bs.readStringSized16('utf-8')[0];
      case BINType.Hash:
        return hashToHex(bs.readU32() as number);
      case BINType.File:
        return bs.readU64() as number;
      case BINType.Pointer:
        return BINHelper.readPointerOrEmbed(bs, new BINField(undefined, BINType.Pointer));
      case BINType.Embed:
        return BINHelper.readPointerOrEmbed(bs, new BINField(undefined, BINType.Embed));
      case BINType.Link:
        return hashToHex(bs.readU32() as number);
      case BINType.Flag:
        return bs.readU8() as number;
      default:
        throw new Error(`Unsupported value type: ${valueType}`);
    }
  }

  /**
   * Read a basic field from the stream
   */
  static readBasic(bs: BinStream, field: BINField): BINField {
    field.data = BINHelper.readValue(bs, field.type!);
    return field;
  }

  /**
   * Read a list or list2 field from the stream
   */
  static readListOrList2(bs: BinStream, field: BINField): BINField {
    field.valueType = BINHelper.fixType(bs.readU8() as number);
    bs.skip(4); // size
    const count = bs.readU32() as number;
    field.data = [];
    for (let i = 0; i < count; i++) {
      field.data.push(BINHelper.readValue(bs, field.valueType));
    }
    return field;
  }

  /**
   * Read a pointer or embed field from the stream
   */
  static readPointerOrEmbed(bs: BinStream, field: BINField): BINField {
    field.hashType = hashToHex(bs.readU32() as number);
    if (field.hashType !== '00000000') {
      bs.skip(4); // size
      const count = bs.readU16() as number;
      field.data = [];
      for (let i = 0; i < count; i++) {
        field.data.push(BINHelper.readField(bs));
      }
    } else {
      field.data = null;
    }
    return field;
  }

  /**
   * Read an option field from the stream
   */
  static readOption(bs: BinStream, field: BINField): BINField {
    field.valueType = BINHelper.fixType(bs.readU8() as number);
    const count = bs.readU8() as number;
    if (count !== 0) {
      field.data = BINHelper.readValue(bs, field.valueType);
    } else {
      field.data = null;
    }
    return field;
  }

  /**
   * Read a map field from the stream
   */
  static readMap(bs: BinStream, field: BINField): BINField {
    field.keyType = BINHelper.fixType(bs.readU8() as number);
    field.valueType = BINHelper.fixType(bs.readU8() as number);
    bs.skip(4); // size
    const count = bs.readU32() as number;
    
    // Store as array of key-value pairs to preserve order and duplicates
    field.data = [];
    for (let i = 0; i < count; i++) {
      const key = BINHelper.readValue(bs, field.keyType);
      const value = BINHelper.readValue(bs, field.valueType);
      field.data.push([key, value]);
    }
    
    return field;
  }

  /**
   * Read a field from the stream
   */
  static readField(bs: BinStream): BINField {
    const field = new BINField(
      hashToHex(bs.readU32() as number),
      BINHelper.fixType(bs.readU8() as number)
    );

    switch (field.type) {
      case BINType.List:
      case BINType.List2:
        return BINHelper.readListOrList2(bs, field);
      case BINType.Pointer:
      case BINType.Embed:
        return BINHelper.readPointerOrEmbed(bs, field);
      case BINType.Option:
        return BINHelper.readOption(bs, field);
      case BINType.Map:
        return BINHelper.readMap(bs, field);
      default:
        return BINHelper.readBasic(bs, field);
    }
  }

  /**
   * Write a value of the specified type to the stream
   */
  static writeValue(bs: BinStream, value: any, valueType: BINType, headerSize: boolean = false): number {
    let size = 0;
    
    switch (valueType) {
      case BINType.Empty:
        bs.writeU16(...value);
        size = 6; // 3 * 2 bytes
        break;
      case BINType.Bool:
        bs.writeBool(value);
        size = 1;
        break;
      case BINType.I8:
        bs.writeI8(value);
        size = 1;
        break;
      case BINType.U8:
        bs.writeU8(value);
        size = 1;
        break;
      case BINType.I16:
        bs.writeI16(value);
        size = 2;
        break;
      case BINType.U16:
        bs.writeU16(value);
        size = 2;
        break;
      case BINType.I32:
        bs.writeI32(value);
        size = 4;
        break;
      case BINType.U32:
        bs.writeU32(value);
        size = 4;
        break;
      case BINType.I64:
        bs.writeI64(value);
        size = 8;
        break;
      case BINType.U64:
        bs.writeU64(value);
        size = 8;
        break;
      case BINType.F32:
        bs.writeF32(value);
        size = 4;
        break;
      case BINType.Vec2:
        bs.writeVec2(value);
        size = 8;
        break;
      case BINType.Vec3:
        bs.writeVec3(value);
        size = 12;
        break;
      case BINType.Vec4:
        bs.writeVec4(value);
        size = 16;
        break;
      case BINType.Mtx4:
        bs.writeMat4(value);
        size = 64;
        break;
      case BINType.RGBA:
        bs.writeU8(...value);
        size = 4;
        break;
      case BINType.String:
        bs.writeStringSized16(value, 'utf-8');
        size = new TextEncoder().encode(value).length + 2;
        break;
      case BINType.Hash:
        bs.writeU32(nameOrHexToHash(value));
        size = 4;
        break;
      case BINType.File:
        bs.writeU64(value);
        size = 8;
        break;
      case BINType.Pointer:
      case BINType.Embed:
        size = BINHelper.writePointerOrEmbed(bs, value);
        break;
      case BINType.Link:
        bs.writeU32(nameOrHexToHash(value));
        size = 4;
        break;
      case BINType.Flag:
        bs.writeU8(value);
        size = 1;
        break;
      default:
        throw new Error(`Unsupported value type: ${valueType}`);
    }
    
    return headerSize ? size + 5 : size;
  }

  /**
   * Write a basic field to the stream
   */
  static writeBasic(bs: BinStream, field: BINField): number {
    return BINHelper.writeValue(bs, field.data, field.type!, false);
  }

  /**
   * Write a list or list2 field to the stream
   */
  static writeListOrList2(bs: BinStream, field: BINField): number {
    let size = 0;
    bs.writeU8(field.valueType!);
    
    const returnOffset = bs.tell();
    bs.writeU32(0); // values size placeholder
    size += 1 + 4;
    
    let contentSize = 4;
    bs.writeU32(field.data.length);
    for (const value of field.data) {
      contentSize += BINHelper.writeValue(bs, value, field.valueType!, false);
    }
    
    // Store offset for later size writing
    (bs as any).sizeOffsets = (bs as any).sizeOffsets || [];
    (bs as any).sizeOffsets.push([returnOffset, contentSize]);
    
    size += contentSize;
    return size;
  }

  /**
   * Write a pointer or embed field to the stream
   */
  static writePointerOrEmbed(bs: BinStream, field: BINField): number {
    let size = 0;
    if (field.hashType === '00000000') {
      bs.writeU32(0);
      size += 4;
    } else {
      bs.writeU32(nameOrHexToHash(field.hashType!));
      size += 4;
      
      const returnOffset = bs.tell();
      bs.writeU32(0); // size placeholder
      size += 4;
      
      let contentSize = 2;
      bs.writeU16(field.data.length);
      for (const value of field.data) {
        contentSize += BINHelper.writeField(bs, value, true);
      }
      
      // Store offset for later size writing
      (bs as any).sizeOffsets = (bs as any).sizeOffsets || [];
      (bs as any).sizeOffsets.push([returnOffset, contentSize]);
      
      size += contentSize;
    }
    return size;
  }

  /**
   * Write an option field to the stream
   */
  static writeOption(bs: BinStream, field: BINField): number {
    let size = 0;
    bs.writeU8(field.valueType!);
    const count = field.data === null ? 0 : 1;
    bs.writeU8(count);
    size += 1 + 1;
    if (count !== 0) {
      size += BINHelper.writeValue(bs, field.data, field.valueType!, false);
    }
    return size;
  }

  /**
   * Write a map field to the stream
   */
  static writeMap(bs: BinStream, field: BINField): number {
    let size = 0;
    bs.writeU8(field.keyType!);
    bs.writeU8(field.valueType!);
    
    const returnOffset = bs.tell();
    bs.writeU32(0); // size placeholder
    size += 1 + 1 + 4;
    
    let contentSize = 4;
    bs.writeU32(field.data.length);
    for (const [key, value] of field.data) {
      contentSize += BINHelper.writeValue(bs, key, field.keyType!, false);
      contentSize += BINHelper.writeValue(bs, value, field.valueType!, false);
    }
    
    // Store offset for later size writing
    (bs as any).sizeOffsets = (bs as any).sizeOffsets || [];
    (bs as any).sizeOffsets.push([returnOffset, contentSize]);
    
    size += contentSize;
    return size;
  }

  /**
   * Write a field to the stream
   */
  static writeField(bs: BinStream, field: BINField, headerSize: boolean): number {
    bs.writeU32(nameOrHexToHash(field.hash!));
    bs.writeU8(field.type!);
    
    let size: number;
    switch (field.type) {
      case BINType.List:
      case BINType.List2:
        size = BINHelper.writeListOrList2(bs, field);
        break;
      case BINType.Pointer:
      case BINType.Embed:
        size = BINHelper.writePointerOrEmbed(bs, field);
        break;
      case BINType.Option:
        size = BINHelper.writeOption(bs, field);
        break;
      case BINType.Map:
        size = BINHelper.writeMap(bs, field);
        break;
      default:
        size = BINHelper.writeBasic(bs, field);
        break;
    }
    
    return headerSize ? size + 5 : size;
  }
}

/**
 * Main BIN class for reading and writing BIN files
 */
export class BIN {
  signature?: string;
  version?: number;
  isPatch: boolean = false;
  links: string[] = [];
  entries: BINEntry[] = [];
  patches: BINPatch[] = [];

  constructor(
    signature?: string,
    version?: number,
    isPatch: boolean = false,
    links?: string[],
    entries?: BINEntry[],
    patches?: BINPatch[]
  ) {
    this.signature = signature;
    this.version = version;
    this.isPatch = isPatch;
    this.links = links || [];
    this.entries = entries || [];
    this.patches = patches || [];
  }

  /**
   * Converts the BIN to a JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      signature: this.signature,
      version: this.version,
      isPatch: this.isPatch,
      links: this.links,
      entries: this.entries.map(entry => entry.toJSON()),
      patches: this.patches.map(patch => patch.toJSON())
    };
  }

  /**
   * Creates a BinStream from various input types
   * @param path - File path or identifier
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
   * Creates a BinStream from various input types (private helper)
   */
  private createStream(path: string, mode: 'r' | 'w', raw?: ArrayBuffer | boolean): BinStream {
    return this.stream(path, mode, raw);
  }

  /**
   * Reads a BIN file from path or raw data
   * @param path - File path (not implemented) or identifier
   * @param raw - Raw ArrayBuffer data to read from
   */
  read(path: string, raw?: ArrayBuffer): void {
    const bs = this.stream(path, 'r', raw);
    
    try {
      // Read header
      this.signature = bs.readString(4, 'utf-8');
      
      if (this.signature !== 'PROP' && this.signature !== 'PTCH') {
        throw new WrongFileSignatureError(
          'PROP'.charCodeAt(0) | ('PROP'.charCodeAt(1) << 8) | ('PROP'.charCodeAt(2) << 16) | ('PROP'.charCodeAt(3) << 24),
          this.signature.charCodeAt(0) | (this.signature.charCodeAt(1) << 8) | (this.signature.charCodeAt(2) << 16) | (this.signature.charCodeAt(3) << 24)
        );
      }
      
      if (this.signature === 'PTCH') {
        this.isPatch = true;
        bs.skip(8); // patch header
        const magic = bs.readString(4, 'utf-8');
        if (magic !== 'PROP') {
          throw new StreamError(`Missing PROP after PTCH signature. Got: ${magic}`, 'read_header');
        }
      }
      
      this.version = bs.readU32() as number;
      if (![1, 2, 3].includes(this.version)) {
        throw new UnsupportedFileVersionError(this.version.toString());
      }
      
      // Read links
      if (this.version >= 2) {
        const linkCount = bs.readU32() as number;
        this.links = [];
        for (let i = 0; i < linkCount; i++) {
          this.links.push(bs.readStringSized16('utf-8')[0]);
        }
      }
      
      // Read entry types + entries
      const entryCount = bs.readU32() as number;
      const entryTypes: number[] = [];
      for (let i = 0; i < entryCount; i++) {
        entryTypes.push(bs.readU32() as number);
      }
      
      const entryOffset = bs.tell();
      
      try {
        // Try to read as new BIN format
        this.entries = [];
        for (let entryId = 0; entryId < entryCount; entryId++) {
          const typeHash = hashToHex(entryTypes[entryId]);
          const entry = new BINEntry(undefined, typeHash);
          bs.skip(4); // size
          entry.hash = hashToHex(bs.readU32() as number);
          const fieldCount = bs.readU16() as number;
          entry.data = [];
          for (let i = 0; i < fieldCount; i++) {
            entry.data.push(BINHelper.readField(bs));
          }
          this.entries.push(entry);
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes('value')) {
          // Legacy BIN format, fall back
          bs.seek(entryOffset);
          BINHelper.legacyRead = true;
          
          this.entries = [];
          for (let entryId = 0; entryId < entryCount; entryId++) {
            const typeHash = hashToHex(entryTypes[entryId]);
            const entry = new BINEntry(undefined, typeHash);
            bs.skip(4); // size
            entry.hash = hashToHex(bs.readU32() as number);
            const fieldCount = bs.readU16() as number;
            entry.data = [];
            for (let i = 0; i < fieldCount; i++) {
              entry.data.push(BINHelper.readField(bs));
            }
            this.entries.push(entry);
          }
          
          (BINHelper as any).legacyRead = false;
        } else {
          // Re-throw other errors
          throw error;
        }
      }
      
      // Read patches
      if (this.isPatch && this.version >= 3) {
        const patchCount = bs.readU32() as number;
        this.patches = [];
        for (let i = 0; i < patchCount; i++) {
          const patch = new BINPatch();
          patch.hash = hashToHex(bs.readU32() as number);
          bs.skip(4); // size
          patch.type = BINHelper.fixType(bs.readU8() as number);
          patch.path = bs.readStringSized16('utf-8')[0];
          patch.data = BINHelper.readValue(bs, patch.type);
          this.patches.push(patch);
        }
      }
    } catch (error) {
      if (error instanceof WrongFileSignatureError || error instanceof UnsupportedFileVersionError || error instanceof StreamError) {
        throw error;
      }
      throw new StreamError(`Failed to read BIN file: ${error instanceof Error ? error.message : String(error)}`, 'read');
    } finally {
      // Stream cleanup would go here if needed
      // For now, BinStream doesn't require explicit cleanup
    }
  }

  /**
   * Writes a BIN file to path or returns raw data
   * @param path - File path (not implemented) or identifier
   * @param raw - If true, return ArrayBuffer; if ArrayBuffer, write to it; if false/undefined, write to file
   * @returns ArrayBuffer if raw=true, otherwise void
   */
  write(path: string, raw?: boolean | ArrayBuffer): ArrayBuffer | void {
    const bs = this.stream(path, 'w', raw === undefined ? true : raw);
    
    try {
      // Store size offsets for later writing
      (bs as any).sizeOffsets = [];
      
      // Write header
      if (this.isPatch) {
        bs.writeString('PTCH', 4, 'utf-8');
        bs.writeU32(1, 0); // patch header
      }
      bs.writeString('PROP', 4, 'utf-8');
      bs.writeU32(3); // version
      
      // Write links
      bs.writeU32(this.links.length);
      for (const link of this.links) {
        bs.writeStringSized16(link, 'utf-8');
      }
      
      // Write entry types + entries
      bs.writeU32(this.entries.length);
      for (const entry of this.entries) {
        bs.writeU32(nameOrHexToHash(entry.type!));
      }
      
      for (const entry of this.entries) {
        const returnOffset = bs.tell();
        bs.writeU32(0); // size placeholder
        let entrySize = 4 + 2; // hash + field count
        
        bs.writeU32(nameOrHexToHash(entry.hash!));
        bs.writeU16(entry.data!.length);
        for (const field of entry.data!) {
          entrySize += BINHelper.writeField(bs, field, true);
        }
        (bs as any).sizeOffsets.push([returnOffset, entrySize]);
      }
      
      // Write patches
      if (this.isPatch) {
        bs.writeU32(this.patches.length);
        for (const patch of this.patches) {
          bs.writeU32(nameOrHexToHash(patch.hash!));
          
          const returnOffset = bs.tell();
          bs.writeU32(0); // size placeholder
          let patchSize = 1 + 2 + new TextEncoder().encode(patch.path!).length;
          
          bs.writeU8(patch.type!);
          bs.writeStringSized16(patch.path!, 'utf-8');
          patchSize += BINHelper.writeValue(bs, patch.data, patch.type!, false);
          (bs as any).sizeOffsets.push([returnOffset, patchSize]);
        }
      }
      
      // Write all the sizes
      for (const [offset, size] of (bs as any).sizeOffsets) {
        const currentPos = bs.tell();
        bs.seek(offset);
        bs.writeU32(size);
        bs.seek(currentPos);
      }
      
      if (raw === true) {
        return bs.getUsedBuffer();
      }
      
      // For file writing, we would need Node.js fs module
      // For now, just return the buffer
      return bs.getUsedBuffer();
    } catch (error) {
      throw new StreamError(`Failed to write BIN file: ${error instanceof Error ? error.message : String(error)}`, 'write');
    } finally {
      // Stream cleanup would go here if needed
      // For now, BinStream doesn't require explicit cleanup
    }
  }

  /**
   * Un-hash function to convert hashes back to names using hash tables
   * @param hashtables - Hash tables for converting hashes to names
   */
  unHash(hashtables?: Record<string, Record<string, string>>): void {
    if (!hashtables) {
      return;
    }

    const hexToName = (tableName: string, hash: string): string => {
      return hashtables[tableName]?.[hash] || hash;
    };

    const unHashValue = (value: any, valueType: BINType): any => {
      if (valueType === BINType.Hash) {
        return hexToName('hashes.binhashes.txt', value);
      } else if (valueType === BINType.Link) {
        return hexToName('hashes.binentries.txt', value);
      } else if (valueType === BINType.List || valueType === BINType.List2) {
        return value.map((v: any) => unHashValue(v, valueType));
      } else if (valueType === BINType.Embed || valueType === BINType.Pointer) {
        if (value.hashType !== '00000000') {
          value.hashType = hexToName('hashes.bintypes.txt', value.hashType);
          for (const f of value.data) {
            unHashField(f);
          }
        }
      }
      return value;
    };

    const unHashField = (field: BINField): void => {
      field.hash = hexToName('hashes.binfields.txt', field.hash!);
      
      if (field.type === BINType.List || field.type === BINType.List2) {
        field.valueType = hexToName('hashes.bintypes.txt', BINType[field.valueType!]) as any;
        field.data = field.data.map((v: any) => unHashValue(v, field.valueType!));
      } else if (field.type === BINType.Embed || field.type === BINType.Pointer) {
        if (field.hashType !== '00000000') {
          field.hashType = hexToName('hashes.bintypes.txt', field.hashType!);
          for (const f of field.data) {
            unHashField(f);
          }
        }
      } else if (field.type === BINType.Map) {
        field.keyType = hexToName('hashes.bintypes.txt', BINType[field.keyType!]) as any;
        field.valueType = hexToName('hashes.bintypes.txt', BINType[field.valueType!]) as any;
        field.data = field.data.map(([key, value]: [any, any]) => [
          unHashValue(key, field.keyType!),
          unHashValue(value, field.valueType!)
        ]);
      } else {
        field.data = unHashValue(field.data, field.type!);
      }
    };

    for (const entry of this.entries) {
      entry.hash = hexToName('hashes.binentries.txt', entry.hash!);
      entry.type = hexToName('hashes.bintypes.txt', entry.type!);
      for (const field of entry.data!) {
        unHashField(field);
      }
    }
  }
}