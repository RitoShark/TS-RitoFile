/**
 * BIN format implementation - 1:1 port of Python pyritofile BIN module
 * Handles League of Legends binary property files
 */

import * as fs from "fs";
import { BinStream } from "../stream/bin-stream";
import { JsonSerializable, RitoFloat } from "../core/json-encoder";
import { Vector } from "../structures/vector";
import { Matrix4 } from "../structures/matrix4";
import {
  hex_to_hash,
  name_to_hash,
  name_to_hex,
  hex_to_name,
} from "../hash/hash-utils";
import { binHashCache } from "../hash/bin-hash-cache";
import { BINSizeCalculator } from "./bin-size-calculator";
import { InvalidPropertyTypeException } from "../core/exceptions";
import { Validator } from "../core/validation";

export function hashToHex(hash: number): string {
  return binHashCache.hashToHex(hash);
}

export function hexToHash(hex: string): number {
  return hex_to_hash(hex);
}

export function nameToHash(name: string): number {
  return name_to_hash(name);
}

export function hexToName(
  hashtables: Record<string, Record<string, string>>,
  tableName: string,
  hash: string,
): string {
  return hex_to_name(hashtables, tableName, hash);
}

export function nameToHex(name: string): string {
  return name_to_hex(name);
}

export function nameOrHexToHash(value: string): number {
  return binHashCache.nameOrHexToHash(value);
}

export enum BINType {
  // basic types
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
  WadChunkLink = 18,
  File = 18, // Legacy alias for WadChunkLink
  // complex types
  List = 128,
  List2 = 129,
  Pointer = 130,
  Embed = 131,
  Link = 132,
  Option = 133,
  Map = 134,
  Flag = 135,
}

/**
 * The BIN value types whose components are IEEE-754 floats and therefore must be
 * serialized with a trailing ".0" to match pyritofile/ritobin JSON output.
 * (RGBA is excluded — it is four 0-255 byte channels, i.e. integers.)
 */
const FLOAT_BIN_TYPES = new Set<BINType>([
  BINType.F32,
  BINType.Vec2,
  BINType.Vec3,
  BINType.Vec4,
  BINType.Mtx4,
]);

/**
 * Wrap the float components of a single value (of the given leaf type) in
 * RitoFloat markers so the JSON encoder emits them with a decimal point.
 * Non-float types and unexpected shapes are returned unchanged.
 */
function markBinFloatValue(type: BINType, value: any): any {
  if (value === null || value === undefined) return value;
  if (type === BINType.F32) {
    return typeof value === "number" ? new RitoFloat(value) : value;
  }
  if (
    type === BINType.Vec2 ||
    type === BINType.Vec3 ||
    type === BINType.Vec4 ||
    type === BINType.Mtx4
  ) {
    // Stored as a Vector/Matrix instance or a plain number[]; normalize to an
    // array of components and wrap each.
    let arr: number[] | undefined;
    if (Array.isArray(value)) {
      arr = value as number[];
    } else if (typeof value.toArray === "function") {
      arr = value.toArray();
    } else if (typeof value.toJSON === "function") {
      const j = value.toJSON();
      if (Array.isArray(j)) arr = j;
    }
    if (arr) return arr.map((n) => new RitoFloat(n));
  }
  return value;
}

export class BINHelper {
  public static legacyRead: boolean = false;

  // Cached type handlers for fast lookups
  // These are initialized once and reused for all operations
  private static typeHandlersInitialized: boolean = false;

  // Reusable buffer for temporary operations to reduce allocations
  private static tempBuffer: Buffer = Buffer.allocUnsafe(1024);

  /**
   * Initialize type handler caches
   * Called automatically on first use
   */
  private static initializeTypeHandlers(): void {
    if (this.typeHandlersInitialized) return;

    // Type handlers are already defined as static dictionaries
    // This method ensures they're ready and can be extended in the future
    this.typeHandlersInitialized = true;
  }

  /**
   * Fast-path method for reading U32 values without handler lookup
   * OPTIMIZATION: Eliminates dictionary lookup overhead for common type
   */
  private static readU32Fast(bs: BinStream): number {
    return bs.read_u32()[0];
  }

  /**
   * Fast-path method for reading F32 values without handler lookup
   * OPTIMIZATION: Eliminates dictionary lookup overhead for common type
   */
  private static readF32Fast(bs: BinStream): number {
    return bs.read_f32()[0];
  }

  /**
   * Fast-path method for reading String values without handler lookup
   * OPTIMIZATION: Eliminates dictionary lookup overhead for common type
   */
  private static readStringFast(bs: BinStream): string {
    return bs.read_s_sized16("utf-8")[0];
  }

  /**
   * Fast-path method for reading Hash values without handler lookup
   * OPTIMIZATION: Eliminates dictionary lookup overhead for common type
   */
  private static readHashFast(bs: BinStream): string {
    return binHashCache.hashToHex(bs.read_u32()[0]);
  }

  /**
   * Batch read primitive array for better performance
   * OPTIMIZATION: Reads entire array in fewer operations
   *
   * @param bs - BinStream to read from
   * @param valueType - Type of values in the array
   * @param count - Number of values to read
   * @returns Array of values
   */
  private static readPrimitiveArrayBatch(
    bs: BinStream,
    valueType: BINType,
    count: number,
  ): any[] {
    if (count === 0) return [];

    // For primitive types, we can read in bulk
    switch (valueType) {
      case BINType.Bool:
      case BINType.U8:
      case BINType.Flag:
        return bs.read_u8(count);
      case BINType.I8:
        return bs.read_i8(count);
      case BINType.U16:
        return bs.read_u16(count);
      case BINType.I16:
        return bs.read_i16(count);
      case BINType.U32:
        return bs.read_u32(count);
      case BINType.I32:
        return bs.read_i32(count);
      case BINType.U64:
      case BINType.WadChunkLink:
        return bs.read_u64(count);
      case BINType.I64:
        return bs.read_i64(count);
      case BINType.F32:
        return bs.read_f32(count);
      case BINType.Vec2:
        return bs.read_vec2(count);
      case BINType.Vec3:
        return bs.read_vec3(count);
      case BINType.Vec4:
        return bs.read_vec4(count);
      case BINType.Hash:
      case BINType.Link:
        // Read all hashes at once, then convert
        return bs.read_u32(count).map((h) => binHashCache.hashToHex(h));
      default:
        // For non-primitive types, fall back to individual reads
        const result: any[] = [];
        for (let i = 0; i < count; i++) {
          result.push(BINHelper.readValue(bs, valueType));
        }
        return result;
    }
  }

  /**
   * Fix and validate BIN type value
   *
   * Handles the legacy type encoding where types >= 129 need adjustment.
   * In modern mode, validates that the type is known to detect legacy files.
   *
   * @param binType - Raw type value from file
   * @returns Corrected BINType
   * @throws InvalidPropertyTypeException if type is invalid in modern mode
   */
  public static fixType(binType: number): BINType {
    if (BINHelper.legacyRead) {
      // Legacy mode: adjust type encoding
      if (binType >= 129) {
        binType += 1;
      }
    } else {
      // Modern mode: validate type is known
      // This helps detect when we need to fall back to legacy mode
      const validTypes = [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15,
        16,
        17,
        18, // basic types
        128,
        129,
        130,
        131,
        132,
        133,
        134,
        135, // complex types
      ];
      if (!validTypes.includes(binType)) {
        throw new InvalidPropertyTypeException(binType);
      }
    }
    return binType as BINType;
  }

  public static findItem<T>(options: {
    items?: T[];
    compareFunc?: (item: T) => boolean;
    returnFunc?: (item: T) => any;
  }): T | any | null {
    const { items = [], compareFunc, returnFunc } = options;

    if (compareFunc && items.length > 0) {
      for (const item of items) {
        if (compareFunc(item)) {
          if (returnFunc) {
            return returnFunc(item);
          } else {
            return item;
          }
        }
      }
    }
    return null;
  }

  // Read value functions
  private static readValueDict: Record<BINType, (bs: BinStream) => any> = {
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
    [BINType.String]: (bs: BinStream) => bs.read_s_sized16("utf-8")[0],
    [BINType.Hash]: (bs: BinStream) => binHashCache.hashToHex(bs.read_u32()[0]),
    [BINType.WadChunkLink]: (bs: BinStream) => bs.read_u64()[0], // Type 18 - handles both WadChunkLink and File (legacy alias)
    [BINType.Pointer]: (bs: BinStream) =>
      BINHelper.readPointerOrEmbed(bs, new BINField({ type: BINType.Pointer })),
    [BINType.Embed]: (bs: BinStream) =>
      BINHelper.readPointerOrEmbed(bs, new BINField({ type: BINType.Embed })),
    [BINType.Link]: (bs: BinStream) => binHashCache.hashToHex(bs.read_u32()[0]),
    [BINType.Flag]: (bs: BinStream) => bs.read_u8()[0],
    [BINType.List]: () => {
      throw new Error("List should be handled by readListOrList2");
    },
    [BINType.List2]: () => {
      throw new Error("List2 should be handled by readListOrList2");
    },
    [BINType.Option]: () => {
      throw new Error("Option should be handled by readOption");
    },
    [BINType.Map]: () => {
      throw new Error("Map should be handled by readMap");
    },
  };

  public static readValue(bs: BinStream, valueType: BINType): any {
    // Ensure handlers are initialized
    this.initializeTypeHandlers();

    // OPTIMIZATION: Fast-path for most common types to avoid dictionary lookup
    switch (valueType) {
      case BINType.U32:
        return this.readU32Fast(bs);
      case BINType.F32:
        return this.readF32Fast(bs);
      case BINType.Hash:
      case BINType.Link:
        return this.readHashFast(bs);
      case BINType.String:
        return this.readStringFast(bs);
    }

    // Use cached handler for other types
    const handler = this.readValueDict[valueType];
    if (!handler) {
      throw new Error(`No read handler for type: ${valueType}`);
    }
    return handler(bs);
  }

  /**
   * Read a basic (non-complex) field value
   *
   * Basic fields are simple types like numbers, strings, vectors, etc.
   * that don't contain nested structures.
   *
   * @param bs - BinStream to read from
   * @param field - Field to populate with data
   * @returns The populated field
   */
  public static readBasic(bs: BinStream, field: BINField): BINField {
    field.data = BINHelper.readValue(bs, field.type!);
    return field;
  }

  public static readListOrList2(bs: BinStream, field: BINField): BINField {
    field.valueType = BINHelper.fixType(bs.read_u8()[0]);
    bs.pad(4); // size
    const count = bs.read_u32()[0];

    // OPTIMIZATION: Use batch reading for primitive types
    if (this.isPrimitiveType(field.valueType)) {
      field.data = this.readPrimitiveArrayBatch(bs, field.valueType, count);
    } else {
      // For complex types, read individually
      field.data = [];
      for (let i = 0; i < count; i++) {
        field.data.push(BINHelper.readValue(bs, field.valueType));
      }
    }
    return field;
  }

  /**
   * Read a Pointer or Embed field
   *
   * Pointer/Embed fields contain nested structures with a type hash
   * and a list of sub-fields. If the type hash is 0, the field is null.
   *
   * @param bs - BinStream to read from
   * @param field - Field to populate with data
   * @returns The populated field
   */
  public static readPointerOrEmbed(bs: BinStream, field: BINField): BINField {
    field.hashType = binHashCache.hashToHex(bs.read_u32()[0]);
    if (field.hashType !== "00000000") {
      bs.pad(4); // size
      const count = bs.read_u16()[0];
      // OPTIMIZATION: Use batch field reading
      field.data = BINHelper.readFieldsBatch(bs, count);
    } else {
      field.data = null;
    }
    return field;
  }

  /**
   * Read an Optional field
   *
   * Optional fields may or may not contain a value. The count byte
   * indicates whether a value is present (1) or not (0).
   *
   * @param bs - BinStream to read from
   * @param field - Field to populate with data
   * @returns The populated field
   */
  public static readOption(bs: BinStream, field: BINField): BINField {
    field.valueType = BINHelper.fixType(bs.read_u8()[0]);
    const count = bs.read_u8()[0];
    if (count !== 0) {
      field.data = BINHelper.readValue(bs, field.valueType);
    } else {
      field.data = null;
    }
    return field;
  }

  /**
   * Read a Map field
   *
   * Map fields contain key-value pairs. We use an array of pairs
   * instead of a dictionary to preserve duplicate keys if present.
   *
   * @param bs - BinStream to read from
   * @param field - Field to populate with data
   * @returns The populated field
   */
  public static readMap(bs: BinStream, field: BINField): BINField {
    field.keyType = BINHelper.fixType(bs.read_u8()[0]);
    field.valueType = BINHelper.fixType(bs.read_u8()[0]);
    bs.pad(4); // size
    const count = bs.read_u32()[0];

    // Use list of key-value pairs (not dictionary) to preserve duplicates
    field.data = [];
    for (let i = 0; i < count; i++) {
      const key = BINHelper.readValue(bs, field.keyType);
      const value = BINHelper.readValue(bs, field.valueType);
      field.data.push([key, value]);
    }

    return field;
  }

  // Read field dispatch table
  private static readFieldDict: Record<
    BINType,
    (bs: BinStream, field: BINField) => BINField
  > = {
    [BINType.Empty]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.Bool]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.I8]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.U8]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.I16]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.U16]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.I32]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.U32]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.I64]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.U64]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.F32]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.Vec2]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.Vec3]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.Vec4]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.Mtx4]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.RGBA]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.String]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.Hash]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.WadChunkLink]: (bs, field) => BINHelper.readBasic(bs, field), // Type 18 - handles both WadChunkLink and File (legacy alias)
    [BINType.Link]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.Flag]: (bs, field) => BINHelper.readBasic(bs, field),
    [BINType.List]: (bs, field) => BINHelper.readListOrList2(bs, field),
    [BINType.List2]: (bs, field) => BINHelper.readListOrList2(bs, field),
    [BINType.Pointer]: (bs, field) => BINHelper.readPointerOrEmbed(bs, field),
    [BINType.Embed]: (bs, field) => BINHelper.readPointerOrEmbed(bs, field),
    [BINType.Option]: (bs, field) => BINHelper.readOption(bs, field),
    [BINType.Map]: (bs, field) => BINHelper.readMap(bs, field),
  };

  public static readField(bs: BinStream): BINField {
    // Ensure handlers are initialized
    this.initializeTypeHandlers();

    // OPTIMIZATION: Read hash and type in one operation using fast-path
    const hash = this.readHashFast(bs);
    const type = BINHelper.fixType(bs.read_u8()[0]);

    const field = new BINField({ hash, type });

    // Use cached handler for fast lookup
    const handler = this.readFieldDict[field.type!];
    if (!handler) {
      throw new Error(`No read handler for field type: ${field.type}`);
    }
    return handler(bs, field);
  }

  /**
   * Read multiple fields with optimized buffer access
   * OPTIMIZATION: Reduces overhead when reading many fields
   *
   * @param bs - BinStream to read from
   * @param count - Number of fields to read
   * @returns Array of fields
   */
  public static readFieldsBatch(bs: BinStream, count: number): BINField[] {
    // Ensure handlers are initialized
    this.initializeTypeHandlers();

    const fields: BINField[] = new Array(count);

    // Read all fields
    for (let i = 0; i < count; i++) {
      fields[i] = this.readField(bs);
    }

    return fields;
  }

  // Write value functions
  private static writeValueDict: Record<
    BINType,
    (bs: BinStream, value: any) => [null, number]
  > = {
    [BINType.Empty]: (bs: BinStream, value: any) => {
      // Empty writes 3 u16 values (6 bytes); report the real size so the entry
      // size header matches the bytes written (the Python reference reports 0
      // here, which would under-count the entry).
      bs.write_u16(...value);
      return [null, 6];
    },
    [BINType.Bool]: (bs: BinStream, value: any) => {
      bs.write_b(value);
      return [null, 1];
    },
    [BINType.I8]: (bs: BinStream, value: any) => {
      bs.write_i8(value);
      return [null, 1];
    },
    [BINType.U8]: (bs: BinStream, value: any) => {
      bs.write_u8(value);
      return [null, 1];
    },
    [BINType.I16]: (bs: BinStream, value: any) => {
      bs.write_i16(value);
      return [null, 2];
    },
    [BINType.U16]: (bs: BinStream, value: any) => {
      bs.write_u16(value);
      return [null, 2];
    },
    [BINType.I32]: (bs: BinStream, value: any) => {
      bs.write_i32(value);
      return [null, 4];
    },
    [BINType.U32]: (bs: BinStream, value: any) => {
      bs.write_u32(value);
      return [null, 4];
    },
    [BINType.I64]: (bs: BinStream, value: any) => {
      bs.write_i64(value);
      return [null, 8];
    },
    [BINType.U64]: (bs: BinStream, value: any) => {
      bs.write_u64(value);
      return [null, 8];
    },
    [BINType.F32]: (bs: BinStream, value: any) => {
      bs.write_f32(value);
      return [null, 4];
    },
    [BINType.Vec2]: (bs: BinStream, value: any) => {
      bs.write_vec2(value);
      return [null, 8];
    },
    [BINType.Vec3]: (bs: BinStream, value: any) => {
      bs.write_vec3(value);
      return [null, 12];
    },
    [BINType.Vec4]: (bs: BinStream, value: any) => {
      bs.write_vec4(value);
      return [null, 16];
    },
    [BINType.Mtx4]: (bs: BinStream, value: any) => {
      bs.write_mtx4(value);
      return [null, 64];
    },
    [BINType.RGBA]: (bs: BinStream, value: any) => {
      bs.write_u8(...value);
      return [null, 4];
    },
    [BINType.String]: (bs: BinStream, value: any) => {
      bs.write_s_sized16(value, "utf-8");
      return [null, Buffer.from(value, "utf-8").length + 2];
    },
    [BINType.Hash]: (bs: BinStream, value: any) => {
      bs.write_u32(binHashCache.nameOrHexToHash(value));
      return [null, 4];
    },
    [BINType.WadChunkLink]: (bs: BinStream, value: any) => {
      bs.write_u64(value);
      return [null, 8];
    }, // Type 18 - handles both WadChunkLink and File (legacy alias)
    [BINType.Pointer]: (bs: BinStream, value: any) =>
      BINHelper.writePointerOrEmbed(bs, value),
    [BINType.Embed]: (bs: BinStream, value: any) =>
      BINHelper.writePointerOrEmbed(bs, value),
    [BINType.Link]: (bs: BinStream, value: any) => {
      bs.write_u32(binHashCache.nameOrHexToHash(value));
      return [null, 4];
    },
    [BINType.Flag]: (bs: BinStream, value: any) => {
      bs.write_u8(value);
      return [null, 1];
    },
    [BINType.List]: () => {
      throw new Error("List should be handled by writeListOrList2");
    },
    [BINType.List2]: () => {
      throw new Error("List2 should be handled by writeListOrList2");
    },
    [BINType.Option]: () => {
      throw new Error("Option should be handled by writeOption");
    },
    [BINType.Map]: () => {
      throw new Error("Map should be handled by writeMap");
    },
  };

  public static writeValue(
    bs: BinStream,
    value: any,
    valueType: BINType,
    headerSize: boolean,
  ): number {
    // Ensure handlers are initialized
    this.initializeTypeHandlers();

    // Use cached handler for fast lookup
    const handler = this.writeValueDict[valueType];
    if (!handler) {
      throw new Error(`No write handler for type: ${valueType}`);
    }
    const size = handler(bs, value)[1];
    return headerSize ? size + 5 : size;
  }

  /**
   * Write a basic (non-complex) field value
   *
   * @param bs - BinStream to write to
   * @param field - Field to write
   * @returns [null, size] tuple (for consistency with other write methods)
   */
  public static writeBasic(bs: BinStream, field: BINField): [null, number] {
    return [null, BINHelper.writeValue(bs, field.data, field.type!, false)];
  }

  /**
   * Check if a type is a primitive that can be batch-serialized
   *
   * Primitive types are fixed-size types that can be read/written in bulk
   * for better performance. This includes all numeric types, vectors, and hashes.
   *
   * @param type - The BIN type to check
   * @returns true if the type is primitive, false otherwise
   */
  private static isPrimitiveType(type: BINType): boolean {
    return (
      type === BINType.Bool ||
      type === BINType.I8 ||
      type === BINType.U8 ||
      type === BINType.I16 ||
      type === BINType.U16 ||
      type === BINType.I32 ||
      type === BINType.U32 ||
      type === BINType.I64 ||
      type === BINType.U64 ||
      type === BINType.F32 ||
      type === BINType.Vec2 ||
      type === BINType.Vec3 ||
      type === BINType.Vec4 ||
      type === BINType.Hash ||
      type === BINType.Link ||
      type === BINType.Flag ||
      type === BINType.WadChunkLink
    );
  }

  /**
   * Serialize a primitive array efficiently using batch operations
   * OPTIMIZATION: Uses buffer pool for temporary buffers and minimizes write calls
   */
  private static serializePrimitiveArray(
    bs: BinStream,
    values: any[],
    type: BINType,
  ): number {
    const count = values.length;
    if (count === 0) return 0;

    let bytesWritten = 0;

    // OPTIMIZATION: For hash types, batch convert hashes first
    if (type === BINType.Hash || type === BINType.Link) {
      for (const value of values) {
        bs.write_u32(binHashCache.nameOrHexToHash(value));
        bytesWritten += 4;
      }
      return bytesWritten;
    }

    // Use batch write methods from BinStream for better performance
    switch (type) {
      case BINType.Bool:
      case BINType.I8:
      case BINType.U8:
      case BINType.Flag:
        for (const value of values) {
          bs.write_u8(value);
          bytesWritten += 1;
        }
        break;
      case BINType.I16:
        for (const value of values) {
          bs.write_i16(value);
          bytesWritten += 2;
        }
        break;
      case BINType.U16:
        for (const value of values) {
          bs.write_u16(value);
          bytesWritten += 2;
        }
        break;
      case BINType.I32:
        for (const value of values) {
          bs.write_i32(value);
          bytesWritten += 4;
        }
        break;
      case BINType.U32:
        for (const value of values) {
          bs.write_u32(value);
          bytesWritten += 4;
        }
        break;
      case BINType.I64:
        for (const value of values) {
          bs.write_i64(value);
          bytesWritten += 8;
        }
        break;
      case BINType.U64:
      case BINType.WadChunkLink:
        for (const value of values) {
          bs.write_u64(value);
          bytesWritten += 8;
        }
        break;
      case BINType.F32:
        for (const value of values) {
          bs.write_f32(value);
          bytesWritten += 4;
        }
        break;
      case BINType.Vec2:
        for (const value of values) {
          bs.write_vec2(value);
          bytesWritten += 8;
        }
        break;
      case BINType.Vec3:
        for (const value of values) {
          bs.write_vec3(value);
          bytesWritten += 12;
        }
        break;
      case BINType.Vec4:
        for (const value of values) {
          bs.write_vec4(value);
          bytesWritten += 16;
        }
        break;
      default:
        throw new Error(
          `Unsupported primitive type for batch serialization: ${type}`,
        );
    }

    return bytesWritten;
  }

  public static writeListOrList2(
    bs: BinStream,
    field: BINField,
    usePreCalculatedSizes: boolean = false,
  ): [null, number] {
    let size = 0;
    bs.write_u8(field.valueType!);

    if (usePreCalculatedSizes) {
      // Calculate content size (everything after the size field)
      let contentSize = 4; // count
      for (const value of field.data) {
        contentSize += BINSizeCalculator.calculateValueSize(
          value,
          field.valueType!,
        );
      }

      // Write actual size (not placeholder)
      bs.write_u32(contentSize);
      size += 1 + 4;

      // Write content
      bs.write_u32(field.data.length);

      // Use batch serialization for primitive types
      if (this.isPrimitiveType(field.valueType!)) {
        const bytesWritten = this.serializePrimitiveArray(
          bs,
          field.data,
          field.valueType!,
        );
        size += 4 + bytesWritten;
      } else {
        // Handle complex types individually
        for (const value of field.data) {
          // Handle Pointer/Embed values specially
          if (
            field.valueType === BINType.Pointer ||
            field.valueType === BINType.Embed
          ) {
            BINHelper.writePointerOrEmbed(bs, value, true);
          } else {
            BINHelper.writeValue(bs, value, field.valueType!, false);
          }
        }
        size += contentSize;
      }
    } else {
      // Legacy path with seeking
      const returnOffset = bs.tell();
      bs.write_u32(0); // values size placeholder
      size += 1 + 4;

      let contentSize = 4;
      bs.write_u32(field.data.length);

      // Use batch serialization for primitive types even in legacy mode
      if (this.isPrimitiveType(field.valueType!)) {
        contentSize += this.serializePrimitiveArray(
          bs,
          field.data,
          field.valueType!,
        );
      } else {
        for (const value of field.data) {
          contentSize += BINHelper.writeValue(
            bs,
            value,
            field.valueType!,
            false,
          );
        }
      }

      (bs as any).sizeOffsets = (bs as any).sizeOffsets || [];
      (bs as any).sizeOffsets.push([returnOffset, contentSize]);

      size += contentSize;
    }
    return [null, size];
  }

  public static writePointerOrEmbed(
    bs: BinStream,
    field: BINField,
    usePreCalculatedSizes: boolean = false,
  ): [null, number] {
    let size = 0;
    if (field.hashType === "00000000") {
      bs.write_u32(0);
      size += 4;
    } else {
      bs.write_u32(binHashCache.nameOrHexToHash(field.hashType!));
      size += 4;

      if (usePreCalculatedSizes) {
        // Calculate content size (everything after the size field)
        let contentSize = 2; // count
        for (const subField of field.data) {
          contentSize += BINSizeCalculator.calculateFieldSize(subField);
        }

        // Write actual size (not placeholder)
        bs.write_u32(contentSize);
        size += 4;

        // Write content
        bs.write_u16(field.data.length);
        for (const value of field.data) {
          BINHelper.writeField(bs, value, true, true);
        }
        size += contentSize;
      } else {
        // Legacy path with seeking
        const returnOffset = bs.tell();
        bs.write_u32(0); // size placeholder
        size += 4;

        let contentSize = 2;
        bs.write_u16(field.data.length);
        for (const value of field.data) {
          contentSize += BINHelper.writeField(bs, value, true);
        }
        (bs as any).sizeOffsets = (bs as any).sizeOffsets || [];
        (bs as any).sizeOffsets.push([returnOffset, contentSize]);

        size += contentSize;
      }
    }
    return [null, size];
  }

  public static writeOption(bs: BinStream, field: BINField): [null, number] {
    let size = 0;
    bs.write_u8(field.valueType!);
    const count = field.data === null ? 0 : 1;
    bs.write_u8(count);
    size += 1 + 1;
    if (count !== 0) {
      size += BINHelper.writeValue(bs, field.data, field.valueType!, false);
    }
    return [null, size];
  }

  public static writeMap(
    bs: BinStream,
    field: BINField,
    usePreCalculatedSizes: boolean = false,
  ): [null, number] {
    let size = 0;
    bs.write_u8(field.keyType!, field.valueType!);

    if (usePreCalculatedSizes) {
      // Calculate content size (everything after the size field)
      let contentSize = 4; // count
      for (const [key, value] of field.data) {
        const keySize = BINSizeCalculator.calculateValueSize(
          key,
          field.keyType!,
        );
        const valueSize = BINSizeCalculator.calculateValueSize(
          value,
          field.valueType!,
        );
        contentSize += keySize + valueSize;
      }

      // Write actual size (not placeholder)
      bs.write_u32(contentSize);
      size += 1 + 1 + 4;

      // Write content
      bs.write_u32(field.data.length);
      for (const [key, value] of field.data) {
        BINHelper.writeValue(bs, key, field.keyType!, false);

        // Handle Pointer/Embed values specially
        if (
          field.valueType === BINType.Pointer ||
          field.valueType === BINType.Embed
        ) {
          BINHelper.writePointerOrEmbed(bs, value, true);
        } else {
          BINHelper.writeValue(bs, value, field.valueType!, false);
        }
      }
      size += contentSize;
    } else {
      // Legacy path with seeking
      const returnOffset = bs.tell();
      bs.write_u32(0); // size placeholder
      size += 1 + 1 + 4;

      let contentSize = 4;
      bs.write_u32(field.data.length);
      for (const [key, value] of field.data) {
        contentSize += BINHelper.writeValue(bs, key, field.keyType!, false);
        contentSize += BINHelper.writeValue(bs, value, field.valueType!, false);
      }
      (bs as any).sizeOffsets = (bs as any).sizeOffsets || [];
      (bs as any).sizeOffsets.push([returnOffset, contentSize]);

      size += contentSize;
    }
    return [null, size];
  }

  // Write field dispatch table
  private static writeFieldDict: Record<
    BINType,
    (
      bs: BinStream,
      field: BINField,
      usePreCalculatedSizes: boolean,
    ) => [null, number]
  > = {
    [BINType.Empty]: (bs, field, _usePreCalc) =>
      BINHelper.writeBasic(bs, field),
    [BINType.Bool]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.I8]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.U8]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.I16]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.U16]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.I32]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.U32]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.I64]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.U64]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.F32]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.Vec2]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.Vec3]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.Vec4]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.Mtx4]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.RGBA]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.String]: (bs, field, _usePreCalc) =>
      BINHelper.writeBasic(bs, field),
    [BINType.Hash]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.WadChunkLink]: (bs, field, _usePreCalc) =>
      BINHelper.writeBasic(bs, field), // Type 18 - handles both WadChunkLink and File (legacy alias)
    [BINType.Link]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.Flag]: (bs, field, _usePreCalc) => BINHelper.writeBasic(bs, field),
    [BINType.List]: (bs, field, usePreCalc) =>
      BINHelper.writeListOrList2(bs, field, usePreCalc),
    [BINType.List2]: (bs, field, usePreCalc) =>
      BINHelper.writeListOrList2(bs, field, usePreCalc),
    [BINType.Pointer]: (bs, field, usePreCalc) =>
      BINHelper.writePointerOrEmbed(bs, field, usePreCalc),
    [BINType.Embed]: (bs, field, usePreCalc) =>
      BINHelper.writePointerOrEmbed(bs, field, usePreCalc),
    [BINType.Option]: (bs, field, _usePreCalc) =>
      BINHelper.writeOption(bs, field),
    [BINType.Map]: (bs, field, usePreCalc) =>
      BINHelper.writeMap(bs, field, usePreCalc),
  };

  public static writeField(
    bs: BinStream,
    field: BINField,
    headerSize: boolean,
    usePreCalculatedSizes: boolean = false,
  ): number {
    // Ensure handlers are initialized
    this.initializeTypeHandlers();

    bs.write_u32(binHashCache.nameOrHexToHash(field.hash!));
    bs.write_u8(field.type!);

    // Use cached handler for fast lookup
    const handler = this.writeFieldDict[field.type!];
    if (!handler) {
      throw new Error(`No write handler for field type: ${field.type}`);
    }
    const size = handler(bs, field, usePreCalculatedSizes)[1];
    return headerSize ? size + 5 : size;
  }

  /**
   * Write fields iteratively using a stack-based approach
   * This eliminates stack overflow risk for deeply nested structures
   *
   * @param bs - BinStream to write to
   * @param fields - Array of fields to write
   * @param usePreCalculatedSizes - Whether to use pre-calculated sizes
   */
  public static writeFieldsIterative(
    bs: BinStream,
    fields: BINField[],
    usePreCalculatedSizes: boolean = false,
  ): void {
    // Stack-based iterative processing to avoid recursion
    // Each stack entry contains: [field, phase]
    // phase 0: write field header and prepare nested fields
    // phase 1: write nested fields (for Pointer/Embed)

    interface StackEntry {
      field: BINField;
      phase: number;
      parentOffset?: number; // For tracking where to write size
    }

    const stack: StackEntry[] = [];

    // Push all top-level fields to stack in reverse order
    for (let i = fields.length - 1; i >= 0; i--) {
      stack.push({ field: fields[i], phase: 0 });
    }

    while (stack.length > 0) {
      const entry = stack.pop()!;
      const { field, phase } = entry;

      if (phase === 0) {
        // Write field header
        bs.write_u32(binHashCache.nameOrHexToHash(field.hash!));
        bs.write_u8(field.type!);

        // Write field data based on type
        if (field.type === BINType.Pointer || field.type === BINType.Embed) {
          // Handle Pointer/Embed specially for nested fields
          if (field.hashType === "00000000") {
            bs.write_u32(0);
          } else {
            bs.write_u32(binHashCache.nameOrHexToHash(field.hashType!));

            if (usePreCalculatedSizes) {
              // Calculate content size
              let contentSize = 2; // count
              for (const subField of field.data) {
                contentSize += BINSizeCalculator.calculateFieldSize(subField);
              }
              bs.write_u32(contentSize);
              bs.write_u16(field.data.length);

              // Push nested fields to stack in reverse order
              for (let i = field.data.length - 1; i >= 0; i--) {
                stack.push({ field: field.data[i], phase: 0 });
              }
            } else {
              // Legacy path with seeking
              const returnOffset = bs.tell();
              bs.write_u32(0); // size placeholder
              bs.write_u16(field.data.length);

              // Push nested fields to stack in reverse order
              for (let i = field.data.length - 1; i >= 0; i--) {
                stack.push({ field: field.data[i], phase: 0 });
              }

              // Track offset for later size update
              (bs as any).sizeOffsets = (bs as any).sizeOffsets || [];
              (bs as any).sizeOffsets.push([returnOffset, 2]); // Will be updated after nested fields
            }
          }
        } else {
          // For non-nested types, write directly
          BINHelper.writeFieldDict[field.type!](
            bs,
            field,
            usePreCalculatedSizes,
          );
        }
      }
    }
  }
}

export class BINField implements JsonSerializable {
  public hash?: string;
  public type?: BINType;
  public hashType?: string;
  public keyType?: BINType;
  public valueType?: BINType;
  public data?: any;

  constructor(
    options: {
      hash?: string;
      type?: BINType;
      hashType?: string;
      keyType?: BINType;
      valueType?: BINType;
      data?: any;
    } = {},
  ) {
    this.hash = options.hash;
    this.type = options.type;
    this.hashType = options.hashType;
    this.keyType = options.keyType;
    this.valueType = options.valueType;
    this.data = options.data;
  }

  /**
   * Create a BINField from JSON data
   * Handles mapping of snake_case JSON fields to camelCase properties
   * Recursively converts nested fields in data arrays
   */
  static fromJSON(json: any): BINField {
    let data = json.data;

    // Recursively convert nested fields for Pointer/Embed types
    if (data !== undefined && data !== null) {
      if (Array.isArray(data)) {
        data = data.map((item: any) => {
          // If item looks like a BINField (has a type property), convert it recursively
          if (typeof item === "object" && item !== null && "type" in item) {
            return BINField.fromJSON(item);
          }
          // For Map types, handle [key, value] pairs where value might be a field
          if (Array.isArray(item) && item.length === 2) {
            const [key, value] = item;
            if (
              typeof value === "object" &&
              value !== null &&
              "type" in value
            ) {
              return [key, BINField.fromJSON(value)];
            }
          }
          return item;
        });
      }
    }

    return new BINField({
      hash: json.hash,
      type: json.type,
      hashType: json.hash_type,
      keyType: json.key_type,
      valueType: json.value_type,
      data: data,
    });
  }

  toJSON(): any {
    const result: any = {
      hash: this.hash !== undefined ? this.hash : null,
      type: this.type,
    };

    // Include value_type for List, List2, and Option types
    if (
      this.type === BINType.List ||
      this.type === BINType.List2 ||
      this.type === BINType.Option
    ) {
      result.value_type = this.valueType;

      // Special case for Python prop format compatibility:
      // List of Pointer/Embed types (e.g., list[pointer]) need each item to be
      // serialized as a full BINField with hash_type and nested data structure.
      // This matches ritobin's output format where:
      //   complexEmitterDefinitionData: list[pointer] = {
      //     VfxEmitterDefinitionData { ... }
      //   }
      if (
        (this.type === BINType.List || this.type === BINType.List2) &&
        (this.valueType === BINType.Pointer || this.valueType === BINType.Embed)
      ) {
        // Each item in the list is a BINField with Pointer/Embed structure
        // Explicitly serialize each BINField item through its toJSON method
        result.data = Array.isArray(this.data)
          ? this.data.map((item: any) =>
              item instanceof BINField ? item.toJSON() : item,
            )
          : this.data;
      } else if (
        this.valueType !== undefined &&
        FLOAT_BIN_TYPES.has(this.valueType) &&
        Array.isArray(this.data)
      ) {
        // List/List2/Option of a float type: mark each element's components.
        result.data = this.data.map((item: any) =>
          markBinFloatValue(this.valueType!, item),
        );
      } else {
        result.data = this.data;
      }
    } else if (this.type === BINType.Pointer || this.type === BINType.Embed) {
      result.hash_type = this.hashType;
      result.data = this.data;
    } else if (this.type === BINType.Map) {
      result.key_type = this.keyType;
      result.value_type = this.valueType;
      // Mark float values in the map (keys are hashes/strings/ints, never float).
      if (
        this.valueType !== undefined &&
        FLOAT_BIN_TYPES.has(this.valueType) &&
        this.data &&
        typeof this.data === "object"
      ) {
        const marked: any = Array.isArray(this.data) ? [] : {};
        const vt = this.valueType;
        for (const [k, v] of Object.entries(this.data)) {
          marked[k] = markBinFloatValue(vt, v);
        }
        result.data = marked;
      } else {
        result.data = this.data;
      }
    } else if (this.type !== undefined && FLOAT_BIN_TYPES.has(this.type)) {
      // Scalar float leaf types (F32, Vec2/3/4, Mtx4).
      result.data = markBinFloatValue(this.type, this.data);
    } else {
      // For all other basic types, only include hash, type, and data
      result.data = this.data;
    }

    return result;
  }

  __json__(): any {
    return this.toJSON();
  }
}

export class BINPatch implements JsonSerializable {
  public hash?: string;
  public path?: string;
  public type?: BINType;
  public data?: any;

  constructor(
    options: {
      hash?: string;
      path?: string;
      type?: BINType;
      data?: any;
    } = {},
  ) {
    this.hash = options.hash;
    this.path = options.path;
    this.type = options.type;
    this.data = options.data;
  }

  toJSON(): any {
    return {
      hash: this.hash,
      path: this.path,
      type: this.type,
      data: this.data,
    };
  }

  __json__(): any {
    return this.toJSON();
  }
}

export class BINEntry implements JsonSerializable {
  public hash?: string;
  public type?: string;
  public data: BINField[] = [];

  constructor(
    options: {
      hash?: string;
      type?: string;
      data?: BINField[] | any[];
    } = {},
  ) {
    this.hash = options.hash;
    this.type = options.type;

    // Convert plain objects to BINField instances if needed
    if (options.data) {
      this.data = options.data.map((field) =>
        field instanceof BINField ? field : BINField.fromJSON(field),
      );
    } else {
      this.data = [];
    }
  }

  toJSON(): any {
    return {
      hash: this.hash,
      type: this.type,
      data: this.data,
    };
  }

  __json__(): any {
    return this.toJSON();
  }
}

export class BIN implements JsonSerializable {
  public signature?: string;
  public version?: number;
  public isPatch: boolean = false;
  public isLegacy: boolean = false;
  public links: string[] = [];
  public entries: BINEntry[] = [];
  public patches?: BINPatch[];

  constructor(
    options: {
      signature?: string;
      version?: number;
      isPatch?: boolean;
      isLegacy?: boolean;
      links?: string[];
      entries?: BINEntry[] | any[];
      patches?: BINPatch[];
    } = {},
  ) {
    this.signature = options.signature;
    this.version = options.version;
    this.isPatch = options.isPatch || false;
    this.isLegacy = options.isLegacy || false;
    this.links = options.links || [];

    // Convert plain objects to BINEntry instances if needed
    if (options.entries) {
      this.entries = options.entries.map((entry) =>
        entry instanceof BINEntry ? entry : new BINEntry(entry),
      );
    } else {
      this.entries = [];
    }

    this.patches = options.patches;
  }

  private stream(path?: string, mode?: string, raw?: Buffer): BinStream {
    if (raw !== undefined) {
      if (raw === (true as any)) {
        // the bool True value
        return BinStream.create();
      } else {
        return BinStream.fromBuffer(raw);
      }
    }
    return BinStream.fromFile(path!, mode);
  }

  public read(path?: string, raw?: Buffer): void {
    const bs = this.stream(path, "rb", raw);

    try {
      // header
      this.signature = bs.read_s(4, "utf-8")[0];

      // Validate file signature
      if (!["PROP", "PTCH"].includes(this.signature)) {
        throw new Error(
          `pyRitoFile: Failed: Read BIN ${path}: Wrong file signature: ${this.signature}`,
        );
      }

      if (this.signature === "PTCH") {
        this.isPatch = true;
        bs.pad(8); // patch header
        const magic = bs.read_s(4, "utf-8")[0];
        if (magic !== "PROP") {
          throw new Error(
            `pyRitoFile: Failed: Read BIN ${path}: Missing PROP after PTCH signature.`,
          );
        }
      }

      this.version = bs.read_u32()[0];

      // Validate version
      Validator.validateVersion(this.version, [1, 2, 3]);

      // links
      if (this.version >= 2) {
        const linkCount = bs.read_u32()[0];
        this.links = [];
        for (let i = 0; i < linkCount; i++) {
          this.links.push(bs.read_s_sized16("utf-8")[0]);
        }
      }

      // entry_types + entries
      const entryCount = bs.read_u32()[0];
      const entryTypes = bs.read_u32(entryCount);
      const entryOffset = bs.tell();

      try {
        // Try reading as modern bin format
        BINHelper.legacyRead = false;
        this.isLegacy = false;
        this.entries = [];

        // OPTIMIZATION: Pre-allocate entries array with known size
        this.entries = new Array(entryCount);

        for (let entryId = 0; entryId < entryCount; entryId++) {
          const entry = new BINEntry();
          entry.type = binHashCache.hashToHex(entryTypes[entryId]);
          bs.pad(4); // size
          entry.hash = binHashCache.hashToHex(bs.read_u32()[0]);
          const fieldCount = bs.read_u16()[0];

          // OPTIMIZATION: Use batch field reading for better performance
          entry.data = BINHelper.readFieldsBatch(bs, fieldCount);

          this.entries[entryId] = entry;
        }
      } catch (error) {
        if (error instanceof InvalidPropertyTypeException) {
          // Invalid property type detected - this is a legacy bin file
          // Fall back to legacy mode
          bs.seek(entryOffset);
          BINHelper.legacyRead = true;
          this.isLegacy = true;
          this.entries = [];

          // OPTIMIZATION: Pre-allocate entries array with known size
          this.entries = new Array(entryCount);

          for (let entryId = 0; entryId < entryCount; entryId++) {
            const entry = new BINEntry();
            entry.type = binHashCache.hashToHex(entryTypes[entryId]);
            bs.pad(4); // size
            entry.hash = binHashCache.hashToHex(bs.read_u32()[0]);
            const fieldCount = bs.read_u16()[0];

            // OPTIMIZATION: Use batch field reading for better performance
            entry.data = BINHelper.readFieldsBatch(bs, fieldCount);

            this.entries[entryId] = entry;
          }
          BINHelper.legacyRead = false;
        } else {
          // Re-throw any other errors
          throw error;
        }
      }

      // patches
      if (this.isPatch && this.version >= 3) {
        const patchCount = bs.read_u32()[0];
        this.patches = [];
        for (let i = 0; i < patchCount; i++) {
          const patch = new BINPatch();
          patch.hash = binHashCache.hashToHex(bs.read_u32()[0]);
          bs.pad(4); // size
          patch.type = BINHelper.fixType(bs.read_u8()[0]);
          patch.path = bs.read_s_sized16("utf-8")[0];
          patch.data = BINHelper.readValue(bs, patch.type);
          this.patches.push(patch);
        }
      }
    } finally {
      bs.close();
    }
  }

  public write(path?: string, raw?: Buffer | boolean): Buffer | null {
    // Generate buffer using toBuffer()
    const buffer = this.toBuffer();

    // If raw mode, return the buffer
    if (raw) {
      return buffer;
    }

    // If path provided, write to file
    if (path) {
      fs.writeFileSync(path, buffer);
    }

    return null;
  }

  /**
   * Write BIN data to an in-memory buffer without disk I/O
   * This is more efficient than write() when you need a buffer
   * @returns Buffer containing the serialized BIN data
   */
  public toBuffer(): Buffer {
    const bs = BinStream.create();

    try {
      // header
      if (this.isPatch) {
        bs.write_s("PTCH", "utf-8");
        bs.write_u32(1, 0); // patch header
      }
      bs.write_s("PROP", "utf-8");
      const version = this.version || 3;
      bs.write_u32(version); // version

      // links (dependencies) - only for version >= 2
      if (version >= 2) {
        bs.write_u32(this.links.length);
        for (const link of this.links) {
          bs.write_s_sized16(link, "utf-8");
        }
      }

      // entry_types + entries
      bs.write_u32(this.entries.length);
      for (const entry of this.entries) {
        bs.write_u32(binHashCache.nameOrHexToHash(entry.type!));
      }

      // Pre-calculate all entry sizes to eliminate seeking
      const entrySizes: number[] = [];
      for (const entry of this.entries) {
        const entrySize = BINSizeCalculator.calculateEntrySize(entry);
        entrySizes.push(entrySize - 4); // Subtract the size field itself
      }

      // Write entries with pre-calculated sizes (no seeking needed)
      for (let i = 0; i < this.entries.length; i++) {
        const entry = this.entries[i];
        const entrySize = entrySizes[i];

        bs.write_u32(entrySize); // Write actual size (not placeholder)
        bs.write_u32(binHashCache.nameOrHexToHash(entry.hash!));
        bs.write_u16(entry.data.length);
        for (const field of entry.data) {
          BINHelper.writeField(bs, field, true, true); // Use pre-calculated sizes
        }
      }

      // patches
      if (this.isPatch && this.patches) {
        bs.write_u32(this.patches.length);

        // Pre-calculate patch sizes
        const patchSizes: number[] = [];
        for (const patch of this.patches) {
          const patchSize = 1 + 2 + Buffer.from(patch.path!, "utf-8").length;
          const valueSize = this.calculatePatchValueSize(
            patch.data,
            patch.type!,
          );
          patchSizes.push(patchSize + valueSize);
        }

        for (let i = 0; i < this.patches.length; i++) {
          const patch = this.patches[i];
          bs.write_u32(binHashCache.nameOrHexToHash(patch.hash!));
          bs.write_u32(patchSizes[i]); // Write actual size (not placeholder)
          bs.write_u8(patch.type!);
          bs.write_s_sized16(patch.path!, "utf-8");
          BINHelper.writeValue(bs, patch.data, patch.type!, false);
        }
      }

      // Get buffer up to current position
      const buffer = bs.raw();
      const finalBuffer = buffer.subarray(0, bs.tell());
      return finalBuffer;
    } finally {
      bs.close();
    }
  }

  /**
   * Calculate size of a patch value
   * Helper method for patch size pre-calculation
   */
  private calculatePatchValueSize(value: any, valueType: BINType): number {
    return BINSizeCalculator.calculateValueSize(value, valueType);
  }

  public unHash(hashtables?: Record<string, Record<string, string>>): void {
    if (!hashtables) {
      return;
    }

    const unHashValue = (value: any, valueType: BINType): any => {
      if (valueType === BINType.Hash) {
        return hexToName(hashtables, "hashes.binhashes.txt", value);
      } else if (valueType === BINType.Link) {
        return hexToName(hashtables, "hashes.binentries.txt", value);
      } else if (valueType === BINType.List || valueType === BINType.List2) {
        return value.data.map((v: any) => unHashValue(v, valueType));
      } else if (valueType === BINType.Embed || valueType === BINType.Pointer) {
        if (value.hashType !== "00000000") {
          value.hashType = hexToName(
            hashtables,
            "hashes.bintypes.txt",
            value.hashType,
          );
          for (const f of value.data) {
            unHashField(f);
          }
        }
      }
      return value;
    };

    const unHashField = (field: BINField): void => {
      field.hash = hexToName(hashtables, "hashes.binfields.txt", field.hash!);
      field.type = hexToName(
        hashtables,
        "hashes.bintypes.txt",
        field.type!.toString(),
      ) as any;

      if (field.type === BINType.List || field.type === BINType.List2) {
        field.valueType = hexToName(
          hashtables,
          "hashes.bintypes.txt",
          field.valueType!.toString(),
        ) as any;
        field.data = field.data.map((v: any) =>
          unHashValue(v, field.valueType!),
        );
      } else if (
        field.type === BINType.Embed ||
        field.type === BINType.Pointer
      ) {
        if (field.hashType !== "00000000") {
          field.hashType = hexToName(
            hashtables,
            "hashes.bintypes.txt",
            field.hashType!,
          );
          for (const f of field.data) {
            unHashField(f);
          }
        }
      } else if (field.type === BINType.Map) {
        field.keyType = hexToName(
          hashtables,
          "hashes.bintypes.txt",
          field.keyType!.toString(),
        ) as any;
        field.valueType = hexToName(
          hashtables,
          "hashes.bintypes.txt",
          field.valueType!.toString(),
        ) as any;
        const newData: Record<any, any> = {};
        for (const [key, value] of field.data) {
          const unHashedKey = unHashValue(key, field.keyType!);
          const unHashedValue = unHashValue(value, field.valueType!);
          newData[unHashedKey] = unHashedValue;
        }
        field.data = newData;
      } else {
        field.data = unHashValue(field.data, field.type!);
      }
    };

    for (const entry of this.entries) {
      entry.hash = hexToName(hashtables, "hashes.binentries.txt", entry.hash!);
      entry.type = hexToName(hashtables, "hashes.bintypes.txt", entry.type!);
      for (const field of entry.data) {
        unHashField(field);
      }
    }
  }

  toJSON(): any {
    return {
      signature: this.signature,
      version: this.version,
      is_patch: this.isPatch,
      is_legacy: this.isLegacy,
      links: this.links,
      entries: this.entries,
      patches: this.patches,
    };
  }

  __json__(): any {
    return this.toJSON();
  }
}

// Export bin_hash alias to match Python import
export { name_to_hex as bin_hash } from "../hash/hash-utils";
