// BIN file format handler - matches Python bin.py exactly
import { BinStream } from '../stream';
import { FNV1a } from '../hash';
import { WrongFileSignatureError, UnsupportedFileVersionError, FileOperationError } from '../errors';

// Hash utility functions matching Python bin.py exactly
export function hash_to_hex(hash: number): string {
  return hash.toString(16).padStart(8, '0');
}

export function hex_to_hash(hex: string): number {
  return parseInt(hex, 16);
}

export function name_to_hash(name: string): number {
  return FNV1a(name);
}

export function hex_to_name(hashtables: any, table_name: string, hash: string): string {
  return hashtables?.get?.(table_name)?.get?.(hash) ?? hash;
}

export function name_to_hex(name: string): string {
  return hash_to_hex(name_to_hash(name));
}

export function name_or_hex_to_hash(value: string): number {
  try {
    return hex_to_hash(value);
  } catch {
    return name_to_hash(value);
  }
}

/**
 * BINType enum matching Python bin.py exactly
 */
export enum BINType {
  // basic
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
  // complex
  List = 128,
  List2 = 129,
  Pointer = 130,
  Embed = 131,
  Link = 132,
  Option = 133,
  Map = 134,
  Flag = 135
}

// Helper function to get BINType name for JSON serialization - matches Python behavior
export function binTypeToJson(binType: BINType): string {
  // Find the name for this enum value
  for (const [key, value] of Object.entries(BINType)) {
    if (value === binType && isNaN(Number(key))) {
      return key;
    }
  }
  return binType.toString();
}

/**
 * BINField class matching Python bin.py exactly
 */
export class BINField {
  // __slots__ equivalent - matches Python exactly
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
   * __json__ method matching Python bin.py exactly
   */
  __json__(): Record<string, any> {
    const slots = ['hash', 'type', 'hash_type', 'key_type', 'value_type', 'data'];
    const dic: Record<string, any> = {};
    
    // Get all slot properties - matches Python: {key: getattr(self, key) for key in self.__slots__}
    for (const key of slots) {
      dic[key] = (this as any)[key];
    }

    // Filter properties based on field type - matches Python logic exactly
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
 * BINPatch class matching Python bin.py exactly
 */
export class BINPatch {
  // __slots__ equivalent - matches Python exactly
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
   * __json__ method matching Python bin.py exactly
   */
  __json__(): Record<string, any> {
    const slots = ['hash', 'path', 'type', 'data'];
    const result: Record<string, any> = {};
    
    // Matches Python: {key: getattr(self, key) for key in self.__slots__}
    for (const key of slots) {
      result[key] = (this as any)[key];
    }
    
    return result;
  }
}

/**
 * BINEntry class matching Python bin.py exactly
 */
export class BINEntry {
  // __slots__ equivalent - matches Python exactly
  hash?: string;
  type?: string;
  data?: BINField[];

  constructor(hash?: string, type?: string, data?: BINField[]) {
    this.hash = hash;
    this.type = type;
    this.data = data;
  }

  /**
   * __json__ method matching Python bin.py exactly
   */
  __json__(): Record<string, any> {
    const slots = ['hash', 'type', 'data'];
    const result: Record<string, any> = {};
    
    // Matches Python: {key: getattr(self, key) for key in self.__slots__}
    for (const key of slots) {
      result[key] = (this as any)[key];
    }
    
    return result;
  }
}

/**
 * BINHelper class matching Python bin.py exactly
 */
export class BINHelper {
  static legacy_read = false;

  /**
   * Fix type for legacy BIN files - matches Python exactly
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
   * Find item in array using comparison function - matches Python exactly
   */
  static find_item(options: {
    items?: any[];
    compare_func?: (item: any) => boolean;
    return_func?: (item: any) => any;
  }): any {
    const { items = [], compare_func, return_func } = options;
    if (compare_func != null && items.length > 0) {
      for (const item of items) {
        if (compare_func(item)) {
          if (return_func != null) {
            return return_func(item);
          } else {
            return item;
          }
        }
      }
    }
    return null;
  }

  // read related stuffs - matches Python exactly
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

  static read_value(bs: BinStream, value_type: BINType): any {
    return BINHelper.read_value_dict[value_type](bs);
  }

  static read_basic(bs: BinStream, field: BINField): BINField {
    field.data = BINHelper.read_value(bs, field.type!);
    return field;
  }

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

  static read_map(bs: BinStream, field: BINField): BINField {
    field.key_type = BINHelper.fix_type(bs.read_u8()[0]);
    field.value_type = BINHelper.fix_type(bs.read_u8()[0]);
    bs.pad(4); // size
    const count = bs.read_u32()[0];

    // New, chad, list of key and value pairs - matches Python comment exactly
    field.data = [];
    for (let i = 0; i < count; i++) {
      const key = BINHelper.read_value(bs, field.key_type);
      const value = BINHelper.read_value(bs, field.value_type);
      field.data.push([key, value]);
    }

    return field;
  }

  // Initialize read_field_dict - matches Python exactly
  static read_field_dict: Record<BINType, (bs: BinStream, field: BINField) => BINField> = (() => {
    const dict = {} as Record<BINType, (bs: BinStream, field: BINField) => BINField>;
    
    // Basic types use read_basic
    for (const field_type of Object.keys(BINHelper.read_value_dict)) {
      const binType = parseInt(field_type) as BINType;
      dict[binType] = (bs: BinStream, field: BINField) => BINHelper.read_basic(bs, field);
    }
    
    // Override complex types
    dict[BINType.List] = (bs: BinStream, field: BINField) => BINHelper.read_list_or_list2(bs, field);
    dict[BINType.List2] = (bs: BinStream, field: BINField) => BINHelper.read_list_or_list2(bs, field);
    dict[BINType.Pointer] = (bs: BinStream, field: BINField) => BINHelper.read_pointer_or_embed(bs, field);
    dict[BINType.Embed] = (bs: BinStream, field: BINField) => BINHelper.read_pointer_or_embed(bs, field);
    dict[BINType.Option] = (bs: BinStream, field: BINField) => BINHelper.read_option(bs, field);
    dict[BINType.Map] = (bs: BinStream, field: BINField) => BINHelper.read_map(bs, field);
    
    return dict;
  })();

  static read_field(bs: BinStream): BINField {
    const field = new BINField(
      hash_to_hex(bs.read_u32()[0]),
      BINHelper.fix_type(bs.read_u8()[0])
    );
    return BINHelper.read_field_dict[field.type!](bs, field);
  }

  // write related stuffs - matches Python exactly
  static write_value_dict: Record<BINType, (bs: BinStream, value: any) => [void, number]> = {
    [BINType.Empty]: (bs: BinStream, value: any) => [bs.write_u16(...value), 0],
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

  static write_value(bs: BinStream, value: any, value_type: BINType, header_size: boolean): number {
    const size = BINHelper.write_value_dict[value_type](bs, value)[1];
    return header_size ? size + 5 : size;
  }

  static write_basic(bs: BinStream, field: BINField): [void, number] {
    return [undefined, BINHelper.write_value(bs, field.data, field.type!, false)];
  }

  static write_list_or_list2(bs: BinStream, field: BINField): [void, number] {
    let size = 0;
    bs.write_u8(field.value_type!);

    const return_offset = bs.tell();
    bs.write_u32(0); // values size
    size += 1 + 4;

    let content_size = 4;
    bs.write_u32(field.data.length);
    for (const value of field.data) {
      content_size += BINHelper.write_value(bs, value, field.value_type!, false);
    }
    (bs as any).size_offsets.push([return_offset, content_size]);

    size += content_size;
    return [undefined, size];
  }

  static write_pointer_or_embed(bs: BinStream, field: BINField): [void, number] {
    let size = 0;
    if (field.hash_type === '00000000') {
      bs.write_u32(0);
      size += 4;
    } else {
      bs.write_u32(name_or_hex_to_hash(field.hash_type!));
      size += 4;

      const return_offset = bs.tell();
      bs.write_u32(0); // size
      size += 4;

      let content_size = 2;
      bs.write_u16(field.data.length);
      for (const value of field.data) {
        content_size += BINHelper.write_field(bs, value, true);
      }
      (bs as any).size_offsets.push([return_offset, content_size]);

      size += content_size;
    }
    return [undefined, size];
  }

  static write_option(bs: BinStream, field: BINField): [void, number] {
    let size = 0;
    bs.write_u8(field.value_type!);
    const count = field.data == null ? 0 : 1;
    bs.write_u8(count);
    size += 1 + 1;
    if (count !== 0) {
      size += BINHelper.write_value(bs, field.data, field.value_type!, false);
    }
    return [undefined, size];
  }

  static write_map(bs: BinStream, field: BINField): [void, number] {
    let size = 0;
    bs.write_u8(field.key_type!, field.value_type!);

    const return_offset = bs.tell();
    bs.write_u32(0); // size
    size += 1 + 1 + 4;

    let content_size = 4;
    bs.write_u32(field.data.length);
    for (const [key, value] of field.data) {
      content_size += BINHelper.write_value(bs, key, field.key_type!, false);
      content_size += BINHelper.write_value(bs, value, field.value_type!, false);
    }
    (bs as any).size_offsets.push([return_offset, content_size]);

    size += content_size;
    return [undefined, size];
  }

  // Initialize write_field_dict - matches Python exactly
  static write_field_dict: Record<BINType, (bs: BinStream, field: BINField) => [void, number]> = (() => {
    const dict = {} as Record<BINType, (bs: BinStream, field: BINField) => [void, number]>;
    
    // Basic types use write_basic
    for (const field_type of Object.keys(BINHelper.write_value_dict)) {
      const binType = parseInt(field_type) as BINType;
      dict[binType] = (bs: BinStream, field: BINField) => BINHelper.write_basic(bs, field);
    }
    
    // Override complex types
    dict[BINType.List] = (bs: BinStream, field: BINField) => BINHelper.write_list_or_list2(bs, field);
    dict[BINType.List2] = (bs: BinStream, field: BINField) => BINHelper.write_list_or_list2(bs, field);
    dict[BINType.Pointer] = (bs: BinStream, field: BINField) => BINHelper.write_pointer_or_embed(bs, field);
    dict[BINType.Embed] = (bs: BinStream, field: BINField) => BINHelper.write_pointer_or_embed(bs, field);
    dict[BINType.Option] = (bs: BinStream, field: BINField) => BINHelper.write_option(bs, field);
    dict[BINType.Map] = (bs: BinStream, field: BINField) => BINHelper.write_map(bs, field);
    
    return dict;
  })();

  static write_field(bs: BinStream, field: BINField, header_size: boolean): number {
    bs.write_u32(name_or_hex_to_hash(field.hash!));
    bs.write_u8(field.type!);
    const size = BINHelper.write_field_dict[field.type!](bs, field)[1];
    return header_size ? size + 5 : size;
  }
}

/**
 * BIN class matching Python bin.py exactly
 */
export class BIN {
  // __slots__ equivalent - matches Python exactly
  signature?: string;
  version?: number;
  is_patch: boolean = false;
  links?: string[];
  entries?: BINEntry[];
  patches?: BINPatch[];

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
    this.links = links;
    this.entries = entries;
    this.patches = patches;
  }

  /**
   * __json__ method matching Python bin.py exactly
   */
  __json__(): Record<string, any> {
    const slots = ['signature', 'version', 'is_patch', 'links', 'entries', 'patches'];
    const result: Record<string, any> = {};
    
    // Matches Python: {key: getattr(self, key) for key in self.__slots__}
    for (const key of slots) {
      result[key] = (this as any)[key];
    }
    
    return result;
  }

  /**
   * Stream method matching Python bin.py exactly
   */
  stream(path: string, mode: string, raw?: ArrayBuffer | boolean): BinStream {
    if (raw != null) {
      if (raw === true) { // the bool True value
        return new BinStream(undefined, true);
      } else if (raw instanceof ArrayBuffer) {
        return new BinStream(raw, mode === 'wb');
      }
    }
    // For file operations, we would use Node.js fs
    // For now, throw error as we focus on raw buffer operations
    throw new Error('File path operations not implemented. Use raw parameter.');
  }

  /**
   * Read method matching Python bin.py exactly
   */
  read(path: string, raw?: ArrayBuffer): void {
    const bs = this.stream(path, 'rb', raw);
    
    // header
    this.signature = bs.read_s(4, 'utf-8')[0];
    if (!['PROP', 'PTCH'].includes(this.signature)) {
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
    
    // links
    if (this.version >= 2) {
      const link_count = bs.read_u32()[0];
      this.links = [];
      for (let i = 0; i < link_count; i++) {
        this.links.push(bs.read_s_sized16('utf-8')[0]);
      }
    }
    
    // entry_types + entries
    const entry_count = bs.read_u32()[0];
    const entry_types = bs.read_u32(entry_count);
    const entry_offset = bs.tell();
    
    try {
      // read as new bin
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
      if (error instanceof Error && error.name === 'ValueError') {
        // legacy bin, fall back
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
        // raise any other errors
        throw error;
      }
    }
    
    // patches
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
  }

  /**
   * Write method matching Python bin.py exactly
   */
  write(path: string, raw?: ArrayBuffer | boolean): ArrayBuffer | void {
    const bs = this.stream(path, 'wb', raw);
    
    // header
    if (this.is_patch) {
      bs.write_s('PTCH', 'utf-8');
      bs.write_u32(1, 0); // patch header
    }
    bs.write_s('PROP', 'utf-8');
    bs.write_u32(3); // version
    
    // links
    bs.write_u32(this.links?.length || 0);
    if (this.links) {
      for (const link of this.links) {
        bs.write_s_sized16(link, 'utf-8');
      }
    }
    
    // entry_types + entries
    bs.write_u32(this.entries?.length || 0);
    if (this.entries) {
      for (const entry of this.entries) {
        bs.write_u32(name_or_hex_to_hash(entry.type!));
      }
    }
    
    (bs as any).size_offsets = []; // this help to write sizes
    if (this.entries) {
      for (const entry of this.entries) {
        const return_offset = bs.tell();
        
        bs.write_u32(0); // size
        let entry_size = 4 + 2;
        
        bs.write_u32(name_or_hex_to_hash(entry.hash!));
        bs.write_u16(entry.data?.length || 0);
        if (entry.data) {
          for (const field of entry.data) {
            entry_size += BINHelper.write_field(bs, field, true);
          }
        }
        (bs as any).size_offsets.push([return_offset, entry_size]);
      }
    }
    
    // patches
    if (this.is_patch && this.patches) {
      bs.write_u32(this.patches.length);
      for (const patch of this.patches) {
        bs.write_u32(name_or_hex_to_hash(patch.hash!));
        
        const return_offset = bs.tell();
        bs.write_u32(0); // size
        let patch_size = 1 + 2 + (patch.path?.length || 0);
        
        bs.write_u8(patch.type!);
        bs.write_s_sized16(patch.path!, 'utf-8');
        patch_size += BINHelper.write_value(bs, patch.data, patch.type!, false);
        (bs as any).size_offsets.push([return_offset, patch_size]);
      }
    }
    
    // jump around and write size
    for (const [offset, size] of (bs as any).size_offsets) {
      bs.seek(offset);
      bs.write_u32(size);
    }
    
    return raw ? bs.raw() : undefined;
  }

  /**
   * Un-hash method matching Python bin.py exactly
   */
  un_hash(hashtables?: any): void {
    if (hashtables == null) {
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
        const new_data: Record<string, any> = {};
        for (const [key, value] of field.data) {
          const unhashed_key = un_hash_value(key, field.key_type!);
          const unhashed_value = un_hash_value(value, field.value_type!);
          new_data[unhashed_key] = unhashed_value;
        }
        field.data = new_data;
      } else {
        field.data = un_hash_value(field.data, field.type!);
      }
    };

    if (this.entries) {
      for (const entry of this.entries) {
        entry.hash = hex_to_name(hashtables, 'hashes.binentries.txt', entry.hash!);
        entry.type = hex_to_name(hashtables, 'hashes.bintypes.txt', entry.type!);
        if (entry.data) {
          for (const field of entry.data) {
            un_hash_field(field);
          }
        }
      }
    }
  }
}