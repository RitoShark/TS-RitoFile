// BIN file format handler
import { Vector, Quaternion, Matrix4 } from '../structs';
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError, StreamError, FileOperationError } from '../errors';
import { fnv1a, hashToHex, hexToHash, nameToHash, nameOrHexToHash } from '../hash';

// Hash utility functions to match Python bin.py
function hash_to_hex(hash: number): string {
  return hash.toString(16).padStart(8, '0');
}

function hex_to_hash(hex: string): number {
  return parseInt(hex, 16);
}

function name_to_hash(name: string): number {
  return fnv1a(name);
}

function hex_to_name(hashtables: Record<string, Record<string, string>>, table_name: string, hash: string): string {
  return hashtables[table_name]?.[hash] || hash;
}

export function name_to_hex(name: string): string {
  return hash_to_hex(name_to_hash(name));
}

function name_or_hex_to_hash(value: string): number {
  try {
    return hex_to_hash(value);
  } catch {
    return name_to_hash(value);
  }
}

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

// Add toJSON method to BINType enum values - TypeScript enums don't have prototypes
// This functionality will be handled in the toJSON methods of classes that use BINType

/**
 * Represents a field in a BIN file with type information and data
 */
export class BINField {
  // __slots__ equivalent properties
  hash?: string;
  type?: BINType;
  hash_type?: string;
  key_type?: BINType;
  value_type?: BINType;
  data?: any;

  constructor(
    hash?: string,
    type?: BINType,
    hash_type?: string,
    key_type?: BINType,
    value_type?: BINType,
    data?: any
  ) {
    this.hash = hash;
    this.type = type;
    this.hash_type = hash_type;
    this.key_type = key_type;
    this.value_type = value_type;
    this.data = data;
  }

  /**
   * Converts the field to a JSON representation matching Python __json__
   */
  toJSON(): Record<string, any> {
    const slots = ['hash', 'type', 'hash_type', 'key_type', 'value_type', 'data'];
    const dic: Record<string, any> = {};
    
    // Get all slot properties
    for (const key of slots) {
      dic[key] = (this as any)[key];
    }

    // Filter properties based on field type (matching Python logic)
    if (this.type === BINType.List || this.type === BINType.List2) {
      delete dic.key_type;
      delete dic.hash_type;
    } else if (this.type === BINType.Pointer || this.type === BINType.Embed) {
      delete dic.key_type;
      delete dic.value_type;
    } else if (this.type === BINType.Map) {
      delete dic.hash_type;
    } else {
      delete dic.key_type;
      delete dic.hash_type;
      delete dic.value_type;
    }

    return dic;
  }
}

/**
 * Represents a patch entry in a BIN file
 */
export class BINPatch {
  // __slots__ equivalent properties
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
   * Converts the patch to a JSON representation matching Python __json__
   */
  toJSON(): Record<string, any> {
    const slots = ['hash', 'path', 'type', 'data'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      result[key] = (this as any)[key];
    }
    
    return result;
  }
}

/**
 * Represents an entry in a BIN file
 */
export class BINEntry {
  // __slots__ equivalent properties
  hash?: string;
  type?: string;
  data?: BINField[];

  constructor(hash?: string, type?: string, data?: BINField[]) {
    this.hash = hash;
    this.type = type;
    this.data = data;
  }

  /**
   * Converts the entry to a JSON representation matching Python __json__
   */
  toJSON(): Record<string, any> {
    const slots = ['hash', 'type', 'data'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      result[key] = (this as any)[key];
    }
    
    return result;
  }
}

/**
 * Helper class for BIN file operations
 */
export class BINHelper {
  public static legacy_read = false;

  /**
   * Fix type for legacy BIN files
   */
  static fix_type(bin_type: number): BINType {
    if (BINHelper.legacy_read) {
      if (bin_type >= 129) {
        bin_type += 1;
      }
    }
    return bin_type as BINType;
  }

  /**
   * Find item in array using comparison function
   */
  static find_item<T, R = T>(options: {
    items?: T[];
    compare_func?: (item: T) => boolean;
    return_func?: (item: T) => R;
  }): R | undefined {
    const { items = [], compare_func, return_func } = options;
    if (compare_func && items.length > 0) {
      for (const item of items) {
        if (compare_func(item)) {
          return return_func ? return_func(item) : (item as unknown as R);
        }
      }
    }
    return undefined;
  }

  // Read related dictionaries
  static read_value_dict: Record<BINType, (bs: BinStream) => any> = {
    [BINType.Empty]: (bs: BinStream) => bs.read_u16(3),
    [BINType.Bool]: (bs: BinStream) => bs.read_b()[0],
    [BINType.I8]: (bs: BinStream) => bs.read_i8()[0],
    [BINType.U8]: (bs: BinStream) => bs.read_u8()[0],
    [BINType.I16]: (bs: BinStream) => bs.read_i16()[0],
    [BINType.U16]: (bs: BinStream) => bs.read_u16()[0],
    [BINType.I32]: (bs: BinStream) => bs.read_i32()[0],
    [BINType.U32]: (bs: BinStream) => bs.read_u32()[0],
    [BINType.I64]: (bs: BinStream) => bs.read_i64()[0],
    [BINType.U64]: (bs: BinStream) => bs.read_u64()[0],
    [BINType.F32]: (bs: BinStream) => bs.read_f32()[0],
    [BINType.Vec2]: (bs: BinStream) => bs.read_vec2()[0],
    [BINType.Vec3]: (bs: BinStream) => bs.read_vec3()[0],
    [BINType.Vec4]: (bs: BinStream) => bs.read_vec4()[0],
    [BINType.Mtx4]: (bs: BinStream) => bs.read_mtx4()[0],
    [BINType.RGBA]: (bs: BinStream) => bs.read_u8(4),
    [BINType.String]: (bs: BinStream) => bs.read_s_sized16('utf-8')[0],
    [BINType.Hash]: (bs: BinStream) => hash_to_hex(bs.read_u32()[0]),
    [BINType.File]: (bs: BinStream) => bs.read_u64()[0],
    [BINType.Pointer]: (bs: BinStream) => BINHelper.read_pointer_or_embed(bs, new BINField(undefined, BINType.Pointer)),
    [BINType.Embed]: (bs: BinStream) => BINHelper.read_pointer_or_embed(bs, new BINField(undefined, BINType.Embed)),
    [BINType.Link]: (bs: BinStream) => hash_to_hex(bs.read_u32()[0]),
    [BINType.Flag]: (bs: BinStream) => bs.read_u8()[0],
    [BINType.List]: (bs: BinStream) => { throw new Error('List type should not be called directly'); },
    [BINType.List2]: (bs: BinStream) => { throw new Error('List2 type should not be called directly'); },
    [BINType.Option]: (bs: BinStream) => { throw new Error('Option type should not be called directly'); },
    [BINType.Map]: (bs: BinStream) => { throw new Error('Map type should not be called directly'); }
  };

  // Write related dictionaries  
  static write_value_dict: Record<BINType, (bs: BinStream, value: any) => [void, number]> = {
    [BINType.Empty]: (bs: BinStream, value: any) => [bs.write_u16(...value), 6],
    [BINType.Bool]: (bs: BinStream, value: any) => [bs.write_b(value), 1],
    [BINType.I8]: (bs: BinStream, value: any) => [bs.write_i8(value), 1],
    [BINType.U8]: (bs: BinStream, value: any) => [bs.write_u8(value), 1],
    [BINType.I16]: (bs: BinStream, value: any) => [bs.write_i16(value), 2],
    [BINType.U16]: (bs: BinStream, value: any) => [bs.write_u16(value), 2],
    [BINType.I32]: (bs: BinStream, value: any) => [bs.write_i32(value), 4],
    [BINType.U32]: (bs: BinStream, value: any) => [bs.write_u32(value), 4],
    [BINType.I64]: (bs: BinStream, value: any) => [bs.write_i64(value), 8],
    [BINType.U64]: (bs: BinStream, value: any) => [bs.write_u64(value), 8],
    [BINType.F32]: (bs: BinStream, value: any) => [bs.write_f32(value), 4],
    [BINType.Vec2]: (bs: BinStream, value: any) => [bs.write_vec2(value), 8],
    [BINType.Vec3]: (bs: BinStream, value: any) => [bs.write_vec3(value), 12],
    [BINType.Vec4]: (bs: BinStream, value: any) => [bs.write_vec4(value), 16],
    [BINType.Mtx4]: (bs: BinStream, value: any) => [bs.write_mtx4(value), 64],
    [BINType.RGBA]: (bs: BinStream, value: any) => [bs.write_u8(...value), 4],
    [BINType.String]: (bs: BinStream, value: any) => [bs.write_s_sized16(value, 'utf-8'), new TextEncoder().encode(value).length + 2],
    [BINType.Hash]: (bs: BinStream, value: any) => [bs.write_u32(name_or_hex_to_hash(value)), 4],
    [BINType.File]: (bs: BinStream, value: any) => [bs.write_u64(value), 8],
    [BINType.Pointer]: (bs: BinStream, value: any) => BINHelper.write_pointer_or_embed(bs, value),
    [BINType.Embed]: (bs: BinStream, value: any) => BINHelper.write_pointer_or_embed(bs, value),
    [BINType.Link]: (bs: BinStream, value: any) => [bs.write_u32(name_or_hex_to_hash(value)), 4],
    [BINType.Flag]: (bs: BinStream, value: any) => [bs.write_u8(value), 1],
    [BINType.List]: (bs: BinStream, value: any) => { throw new Error('List type should not be called directly'); },
    [BINType.List2]: (bs: BinStream, value: any) => { throw new Error('List2 type should not be called directly'); },
    [BINType.Option]: (bs: BinStream, value: any) => { throw new Error('Option type should not be called directly'); },
    [BINType.Map]: (bs: BinStream, value: any) => { throw new Error('Map type should not be called directly'); }
  };

  static read_field_dict: Record<BINType, (bs: BinStream, field: BINField) => BINField>;
  static write_field_dict: Record<BINType, (bs: BinStream, field: BINField) => [void, number]>;

  /**
   * Read a value of the specified type from the stream
   */
  static read_value(bs: BinStream, value_type: BINType): any {
    return BINHelper.read_value_dict[value_type](bs);
  }

  /**
   * Read a basic field from the stream
   */
  static read_basic(bs: BinStream, field: BINField): BINField {
    field.data = BINHelper.read_value(bs, field.type!);
    return field;
  }

  /**
   * Read a list or list2 field from the stream
   */
  static read_list_or_list2(bs: BinStream, field: BINField): BINField {
    field.value_type = BINHelper.fix_type(bs.read_u8()[0]);
    bs.pad(4); // size
    const count = bs.read_u32()[0];
    field.data = [];
    for (let i = 0; i < count; i++) {
      field.data.push(BINHelper.read_value(bs, field.value_type));
    }
    return field;
  }

  /**
   * Read a pointer or embed field from the stream
   */
  static read_pointer_or_embed(bs: BinStream, field: BINField): BINField {
    field.hash_type = hash_to_hex(bs.read_u32()[0]);
    if (field.hash_type !== '00000000') {
      bs.pad(4); // size
      const count = bs.read_u16()[0];
      field.data = [];
      for (let i = 0; i < count; i++) {
        field.data.push(BINHelper.read_field(bs));
      }
    } else {
      field.data = null;
    }
    return field;
  }

  /**
   * Read an option field from the stream
   */
  static read_option(bs: BinStream, field: BINField): BINField {
    field.value_type = BINHelper.fix_type(bs.read_u8()[0]);
    const count = bs.read_u8()[0];
    if (count !== 0) {
      field.data = BINHelper.read_value(bs, field.value_type);
    } else {
      field.data = null;
    }
    return field;
  }

  /**
   * Read a map field from the stream
   */
  static read_map(bs: BinStream, field: BINField): BINField {
    field.key_type = BINHelper.fix_type(bs.read_u8()[0]);
    field.value_type = BINHelper.fix_type(bs.read_u8()[0]);
    bs.pad(4); // size
    const count = bs.read_u32()[0];
    
    // Store as array of key-value pairs to preserve order and duplicates
    field.data = [];
    for (let i = 0; i < count; i++) {
      const key = BINHelper.read_value(bs, field.key_type);
      const value = BINHelper.read_value(bs, field.value_type);
      field.data.push([key, value]);
    }
    
    return field;
  }

  /**
   * Read a field from the stream
   */
  static read_field(bs: BinStream): BINField {
    const field = new BINField(
      hash_to_hex(bs.read_u32()[0]),
      BINHelper.fix_type(bs.read_u8()[0])
    );

    return BINHelper.read_field_dict[field.type!](bs, field);
  }

  /**
   * Write a value of the specified type to the stream
   */
  static write_value(bs: BinStream, value: any, value_type: BINType, header_size: boolean): number {
    const size = BINHelper.write_value_dict[value_type](bs, value)[1];
    return header_size ? size + 5 : size;
  }

  /**
   * Write a basic field to the stream
   */
  static write_basic(bs: BinStream, field: BINField): [void, number] {
    return [undefined, BINHelper.write_value(bs, field.data, field.type!, false)];
  }

  /**
   * Write a list or list2 field to the stream
   */
  static write_list_or_list2(bs: BinStream, field: BINField): [void, number] {
    let size = 0;
    bs.write_u8((field.value_type as any).value || field.value_type);
    
    const return_offset = bs.tell();
    bs.write_u32(0); // values size placeholder
    size += 1 + 4;
    
    let content_size = 4;
    bs.write_u32(field.data.length);
    for (const value of field.data) {
      content_size += BINHelper.write_value(bs, value, field.value_type!, false);
    }
    
    // Store offset for later size writing
    (bs as any).size_offsets = (bs as any).size_offsets || [];
    (bs as any).size_offsets.push([return_offset, content_size]);
    
    size += content_size;
    return [undefined, size];
  }

  /**
   * Write a pointer or embed field to the stream
   */
  static write_pointer_or_embed(bs: BinStream, field: BINField): [void, number] {
    let size = 0;
    if (field.hash_type === '00000000') {
      bs.write_u32(0);
      size += 4;
    } else {
      bs.write_u32(name_or_hex_to_hash(field.hash_type!));
      size += 4;
      
      const return_offset = bs.tell();
      bs.write_u32(0); // size placeholder
      size += 4;
      
      let content_size = 2;
      bs.write_u16(field.data.length);
      for (const value of field.data) {
        content_size += BINHelper.write_field(bs, value, true);
      }
      
      // Store offset for later size writing
      (bs as any).size_offsets = (bs as any).size_offsets || [];
      (bs as any).size_offsets.push([return_offset, content_size]);
      
      size += content_size;
    }
    return [undefined, size];
  }

  /**
   * Write an option field to the stream
   */
  static write_option(bs: BinStream, field: BINField): [void, number] {
    let size = 0;
    bs.write_u8((field.value_type as any).value || field.value_type);
    const count = field.data === null ? 0 : 1;
    bs.write_u8(count);
    size += 1 + 1;
    if (count !== 0) {
      size += BINHelper.write_value(bs, field.data, field.value_type!, false);
    }
    return [undefined, size];
  }

  /**
   * Write a map field to the stream
   */
  static write_map(bs: BinStream, field: BINField): [void, number] {
    let size = 0;
    bs.write_u8(
      (field.key_type as any).value || field.key_type,
      (field.value_type as any).value || field.value_type
    );
    
    const return_offset = bs.tell();
    bs.write_u32(0); // size placeholder
    size += 1 + 1 + 4;
    
    let content_size = 4;
    bs.write_u32(field.data.length);
    for (const [key, value] of field.data) {
      content_size += BINHelper.write_value(bs, key, field.key_type!, false);
      content_size += BINHelper.write_value(bs, value, field.value_type!, false);
    }
    
    // Store offset for later size writing
    (bs as any).size_offsets = (bs as any).size_offsets || [];
    (bs as any).size_offsets.push([return_offset, content_size]);
    
    size += content_size;
    return [undefined, size];
  }

  /**
   * Write a field to the stream
   */
  static write_field(bs: BinStream, field: BINField, header_size: boolean): number {
    bs.write_u32(name_or_hex_to_hash(field.hash!));
    bs.write_u8((field.type as any).value || field.type);
    
    const size = BINHelper.write_field_dict[field.type!](bs, field)[1];
    return header_size ? size + 5 : size;
  }
}

// Initialize the read_field_dict and write_field_dict
BINHelper.read_field_dict = {} as Record<BINType, (bs: BinStream, field: BINField) => BINField>;
BINHelper.write_field_dict = {} as Record<BINType, (bs: BinStream, field: BINField) => [void, number]>;

// Populate basic types
for (const [key, func] of Object.entries(BINHelper.read_value_dict)) {
  const binType = parseInt(key) as BINType;
  BINHelper.read_field_dict[binType] = (bs: BinStream, field: BINField) => BINHelper.read_basic(bs, field);
}

for (const [key, func] of Object.entries(BINHelper.write_value_dict)) {
  const binType = parseInt(key) as BINType;
  BINHelper.write_field_dict[binType] = (bs: BinStream, field: BINField) => BINHelper.write_basic(bs, field);
}

// Override complex types
BINHelper.read_field_dict[BINType.List] = (bs: BinStream, field: BINField) => BINHelper.read_list_or_list2(bs, field);
BINHelper.read_field_dict[BINType.List2] = (bs: BinStream, field: BINField) => BINHelper.read_list_or_list2(bs, field);
BINHelper.read_field_dict[BINType.Pointer] = (bs: BinStream, field: BINField) => BINHelper.read_pointer_or_embed(bs, field);
BINHelper.read_field_dict[BINType.Embed] = (bs: BinStream, field: BINField) => BINHelper.read_pointer_or_embed(bs, field);
BINHelper.read_field_dict[BINType.Option] = (bs: BinStream, field: BINField) => BINHelper.read_option(bs, field);
BINHelper.read_field_dict[BINType.Map] = (bs: BinStream, field: BINField) => BINHelper.read_map(bs, field);

BINHelper.write_field_dict[BINType.List] = (bs: BinStream, field: BINField) => BINHelper.write_list_or_list2(bs, field);
BINHelper.write_field_dict[BINType.List2] = (bs: BinStream, field: BINField) => BINHelper.write_list_or_list2(bs, field);
BINHelper.write_field_dict[BINType.Pointer] = (bs: BinStream, field: BINField) => BINHelper.write_pointer_or_embed(bs, field);
BINHelper.write_field_dict[BINType.Embed] = (bs: BinStream, field: BINField) => BINHelper.write_pointer_or_embed(bs, field);
BINHelper.write_field_dict[BINType.Option] = (bs: BinStream, field: BINField) => BINHelper.write_option(bs, field);
BINHelper.write_field_dict[BINType.Map] = (bs: BinStream, field: BINField) => BINHelper.write_map(bs, field);

/**
 * Main BIN class for reading and writing BIN files
 */
export class BIN {
  // __slots__ equivalent properties
  signature?: string;
  version?: number;
  is_patch: boolean = false;
  links: string[] = [];
  entries: BINEntry[] = [];
  patches: BINPatch[] = [];

  constructor(
    signature?: string,
    version?: number,
    is_patch: boolean = false,
    links?: string[],
    entries?: BINEntry[],
    patches?: BINPatch[]
  ) {
    this.signature = signature;
    this.version = version;
    this.is_patch = is_patch;
    this.links = links || [];
    this.entries = entries || [];
    this.patches = patches || [];
  }

  /**
   * Converts the BIN to a JSON representation matching Python __json__
   */
  toJSON(): Record<string, any> {
    const slots = ['signature', 'version', 'is_patch', 'links', 'entries', 'patches'];
    const result: Record<string, any> = {};
    
    for (const key of slots) {
      result[key] = (this as any)[key];
    }
    
    return result;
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
      this.signature = bs.read_s(4, 'utf-8')[0];
      
      if (this.signature !== 'PROP' && this.signature !== 'PTCH') {
        throw new WrongFileSignatureError('BIN', path, this.signature);
      }
      
      if (this.signature === 'PTCH') {
        this.is_patch = true;
        bs.pad(8); // patch header
        const magic = bs.read_s(4, 'utf-8')[0];
        if (magic !== 'PROP') {
          throw new FileOperationError('Read', 'BIN', path, 'Missing PROP after PTCH signature.');
        }
      }
      
      this.version = bs.read_u32()[0];
      if (![1, 2, 3].includes(this.version)) {
        throw new UnsupportedFileVersionError('BIN', path, this.version);
      }
      
      // Read links
      if (this.version >= 2) {
        const link_count = bs.read_u32()[0];
        this.links = [];
        for (let i = 0; i < link_count; i++) {
          this.links.push(bs.read_s_sized16('utf-8')[0]);
        }
      }
      
      // Read entry types + entries
      const entry_count = bs.read_u32()[0];
      const entry_types = bs.read_u32(entry_count);
      
      const entry_offset = bs.tell();
      
      try {
        // Try to read as new BIN format
        this.entries = [];
        for (let entry_id = 0; entry_id < entry_count; entry_id++) {
          const entry = new BINEntry();
          entry.type = hash_to_hex(entry_types[entry_id]);
          bs.pad(4); // size
          entry.hash = hash_to_hex(bs.read_u32()[0]);
          const field_count = bs.read_u16()[0];
          entry.data = [];
          for (let i = 0; i < field_count; i++) {
            entry.data.push(BINHelper.read_field(bs));
          }
          this.entries.push(entry);
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes('ValueError')) {
          // Legacy BIN format, fall back
          bs.seek(entry_offset);
          BINHelper.legacy_read = true;
          
          this.entries = [];
          for (let entry_id = 0; entry_id < entry_count; entry_id++) {
            const entry = new BINEntry();
            entry.type = hash_to_hex(entry_types[entry_id]);
            bs.pad(4); // size
            entry.hash = hash_to_hex(bs.read_u32()[0]);
            const field_count = bs.read_u16()[0];
            entry.data = [];
            for (let i = 0; i < field_count; i++) {
              entry.data.push(BINHelper.read_field(bs));
            }
            this.entries.push(entry);
          }
          
          BINHelper.legacy_read = false;
        } else {
          // Re-throw other errors
          throw error;
        }
      }
      
      // Read patches
      if (this.is_patch && this.version >= 3) {
        const patch_count = bs.read_u32()[0];
        this.patches = [];
        for (let i = 0; i < patch_count; i++) {
          const patch = new BINPatch();
          patch.hash = hash_to_hex(bs.read_u32()[0]);
          bs.pad(4); // size
          patch.type = BINHelper.fix_type(bs.read_u8()[0]);
          patch.path = bs.read_s_sized16('utf-8')[0];
          patch.data = BINHelper.read_value(bs, patch.type);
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
      (bs as any).size_offsets = [];
      
      // Write header
      if (this.is_patch) {
        bs.write_s('PTCH', 'utf-8');
        bs.write_u32(1, 0); // patch header
      }
      bs.write_s('PROP', 'utf-8');
      bs.write_u32(3); // version
      
      // Write links
      bs.write_u32(this.links.length);
      for (const link of this.links) {
        bs.write_s_sized16(link, 'utf-8');
      }
      
      // Write entry types + entries
      bs.write_u32(this.entries.length);
      for (const entry of this.entries) {
        bs.write_u32(name_or_hex_to_hash(entry.type!));
      }
      
      for (const entry of this.entries) {
        const return_offset = bs.tell();
        bs.write_u32(0); // size placeholder
        let entry_size = 4 + 2; // hash + field count
        
        bs.write_u32(name_or_hex_to_hash(entry.hash!));
        bs.write_u16(entry.data!.length);
        for (const field of entry.data!) {
          entry_size += BINHelper.write_field(bs, field, true);
        }
        (bs as any).size_offsets.push([return_offset, entry_size]);
      }
      
      // Write patches
      if (this.is_patch) {
        bs.write_u32(this.patches.length);
        for (const patch of this.patches) {
          bs.write_u32(name_or_hex_to_hash(patch.hash!));
          
          const return_offset = bs.tell();
          bs.write_u32(0); // size placeholder
          let patch_size = 1 + 2 + patch.path!.length;
          
          bs.write_u8((patch.type as any).value || patch.type);
          bs.write_s_sized16(patch.path!, 'utf-8');
          patch_size += BINHelper.write_value(bs, patch.data, patch.type!, false);
          (bs as any).size_offsets.push([return_offset, patch_size]);
        }
      }
      
      // Write all the sizes
      for (const [offset, size] of (bs as any).size_offsets) {
        const current_pos = bs.tell();
        bs.seek(offset);
        bs.write_u32(size);
        bs.seek(current_pos);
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
  un_hash(hashtables?: Record<string, Record<string, string>>): void {
    if (!hashtables) {
      return;
    }

    const un_hash_value = (value: any, value_type: BINType): any => {
      if (value_type === BINType.Hash) {
        return hex_to_name(hashtables, 'hashes.binhashes.txt', value);
      } else if (value_type === BINType.Link) {
        return hex_to_name(hashtables, 'hashes.binentries.txt', value);
      } else if (value_type === BINType.List || value_type === BINType.List2) {
        value.data = value.data.map((v: any) => un_hash_value(v, value_type));
      } else if (value_type === BINType.Embed || value_type === BINType.Pointer) {
        if (value.hash_type !== '00000000') {
          value.hash_type = hex_to_name(hashtables, 'hashes.bintypes.txt', value.hash_type);
          for (const f of value.data) {
            un_hash_field(f);
          }
        }
      }
      return value;
    };

    const un_hash_field = (field: BINField): void => {
      field.hash = hex_to_name(hashtables, 'hashes.binfields.txt', field.hash!);
      field.type = hex_to_name(hashtables, 'hashes.bintypes.txt', field.type as any) as any;
      
      if (field.type === BINType.List || field.type === BINType.List2) {
        field.value_type = hex_to_name(hashtables, 'hashes.bintypes.txt', field.value_type as any) as any;
        field.data = field.data.map((v: any) => un_hash_value(v, field.value_type!));
      } else if (field.type === BINType.Embed || field.type === BINType.Pointer) {
        if (field.hash_type !== '00000000') {
          field.hash_type = hex_to_name(hashtables, 'hashes.bintypes.txt', field.hash_type!);
          for (const f of field.data) {
            un_hash_field(f);
          }
        }
      } else if (field.type === BINType.Map) {
        field.key_type = hex_to_name(hashtables, 'hashes.bintypes.txt', field.key_type as any) as any;
        field.value_type = hex_to_name(hashtables, 'hashes.bintypes.txt', field.value_type as any) as any;
        field.data = field.data.map(([key, value]: [any, any]) => [
          un_hash_value(key, field.key_type!),
          un_hash_value(value, field.value_type!)
        ]);
      } else {
        field.data = un_hash_value(field.data, field.type!);
      }
    };

    for (const entry of this.entries) {
      entry.hash = hex_to_name(hashtables, 'hashes.binentries.txt', entry.hash!);
      entry.type = hex_to_name(hashtables, 'hashes.bintypes.txt', entry.type!);
      for (const field of entry.data!) {
        un_hash_field(field);
      }
    }
  }
}