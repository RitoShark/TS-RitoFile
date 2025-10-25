/**
 * BIN Size Calculator - Pre-calculates sizes to eliminate seeking during write operations
 * 
 * This module provides size calculation for all BIN format types, allowing the write
 * operation to pre-calculate all sizes before writing data. This eliminates the need
 * for seeking back to write size placeholders, which is a major performance bottleneck
 * for files with 30-40k fields.
 * 
 * Key benefits:
 * - Eliminates 30-40k seeking operations per large file
 * - Enables potential streaming writes in the future
 * - Maintains byte-identical output with existing implementation
 */

import { BINType, BINField, BINEntry } from './bin';

/**
 * Size calculator for BIN format
 * 
 * Provides methods to calculate the exact byte size of any BIN field, entry, or value
 * before writing it to disk. This allows the write operation to know all sizes upfront
 * and avoid seeking back to fill in size placeholders.
 */
export class BINSizeCalculator {
  /**
   * Calculate size of a basic value (no header)
   * 
   * @param value - The value to calculate size for
   * @param valueType - The BIN type of the value
   * @returns Size in bytes
   */
  static calculateValueSize(value: any, valueType: BINType): number {
    switch (valueType) {
      case BINType.Empty:
        return 2; // u16
      case BINType.Bool:
      case BINType.I8:
      case BINType.U8:
      case BINType.Flag:
        return 1;
      case BINType.I16:
      case BINType.U16:
        return 2;
      case BINType.I32:
      case BINType.U32:
      case BINType.Hash:
      case BINType.Link:
        return 4;
      case BINType.I64:
      case BINType.U64:
      case BINType.WadChunkLink:
      case BINType.File:
        return 8;
      case BINType.F32:
        return 4;
      case BINType.Vec2:
        return 8; // 2 * f32
      case BINType.Vec3:
        return 12; // 3 * f32
      case BINType.Vec4:
        return 16; // 4 * f32
      case BINType.Mtx4:
        return 64; // 16 * f32
      case BINType.RGBA:
        return 4; // 4 * u8
      case BINType.String:
        return 2 + Buffer.from(value, 'utf-8').length; // u16 length + string bytes
      case BINType.Pointer:
      case BINType.Embed:
        // For Pointer/Embed values in Lists/Maps, value is a BINField
        return this.calculatePointerSize(value);
      case BINType.List:
      case BINType.List2:
        throw new Error('List types should use calculateListSize');
      case BINType.Option:
        throw new Error('Option type should use calculateOptionSize');
      case BINType.Map:
        throw new Error('Map type should use calculateMapSize');
      default:
        throw new Error(`Unknown BINType: ${valueType}`);
    }
  }

  /**
   * Calculate size of a List or List2 field (including header)
   * 
   * Format:
   * - u8: value_type
   * - u32: size (content size)
   * - u32: count
   * - values...
   * 
   * @param field - The list field
   * @returns Size in bytes
   */
  static calculateListSize(field: BINField): number {
    let size = 1 + 4; // value_type + size placeholder
    
    // Content size
    let contentSize = 4; // count
    for (const value of field.data) {
      contentSize += this.calculateValueSize(value, field.valueType!);
    }
    
    size += contentSize;
    return size;
  }

  /**
   * Calculate size of a Pointer or Embed field (no field header)
   * 
   * Format:
   * - u32: hash_type
   * - if hash_type != 0:
   *   - u32: size (content size)
   *   - u16: count
   *   - fields...
   * 
   * @param field - The pointer/embed field
   * @returns Size in bytes
   */
  static calculatePointerSize(field: BINField): number {
    if (field.hashType === '00000000') {
      return 4; // Just the hash_type
    }
    
    let size = 4 + 4; // hash_type + size placeholder
    
    // Content size
    let contentSize = 2; // count
    for (const subField of field.data) {
      contentSize += this.calculateFieldSize(subField);
    }
    
    size += contentSize;
    return size;
  }

  /**
   * Calculate size of an Option field (including header)
   * 
   * Format:
   * - u8: value_type
   * - u8: count (0 or 1)
   * - if count == 1: value
   * 
   * @param field - The option field
   * @returns Size in bytes
   */
  static calculateOptionSize(field: BINField): number {
    let size = 1 + 1; // value_type + count
    
    if (field.data !== null) {
      size += this.calculateValueSize(field.data, field.valueType!);
    }
    
    return size;
  }

  /**
   * Calculate size of a Map field (including header)
   * 
   * Format:
   * - u8: key_type
   * - u8: value_type
   * - u32: size (content size)
   * - u32: count
   * - key-value pairs...
   * 
   * @param field - The map field
   * @returns Size in bytes
   */
  static calculateMapSize(field: BINField): number {
    let size = 1 + 1 + 4; // key_type + value_type + size placeholder
    
    // Content size
    let contentSize = 4; // count
    for (const [key, value] of field.data) {
      contentSize += this.calculateValueSize(key, field.keyType!);
      contentSize += this.calculateValueSize(value, field.valueType!);
    }
    
    size += contentSize;
    return size;
  }

  /**
   * Calculate size of a complete field (including field header)
   * 
   * Field header:
   * - u32: hash
   * - u8: type
   * - type-specific data...
   * 
   * @param field - The field to calculate size for
   * @returns Size in bytes
   */
  static calculateFieldSize(field: BINField): number {
    let size = 4 + 1; // hash + type
    
    switch (field.type) {
      case BINType.List:
      case BINType.List2:
        size += this.calculateListSize(field);
        break;
      case BINType.Pointer:
      case BINType.Embed:
        size += this.calculatePointerSize(field);
        break;
      case BINType.Option:
        size += this.calculateOptionSize(field);
        break;
      case BINType.Map:
        size += this.calculateMapSize(field);
        break;
      default:
        // Basic types
        size += this.calculateValueSize(field.data, field.type!);
        break;
    }
    
    return size;
  }

  /**
   * Calculate size of a complete entry (including entry header)
   * 
   * Entry format:
   * - u32: size (content size)
   * - u32: hash
   * - u16: field_count
   * - fields...
   * 
   * @param entry - The entry to calculate size for
   * @returns Size in bytes
   */
  static calculateEntrySize(entry: BINEntry): number {
    let size = 4; // size placeholder
    
    // Content size
    let contentSize = 4 + 2; // hash + field_count
    for (const field of entry.data) {
      contentSize += this.calculateFieldSize(field);
    }
    
    size += contentSize;
    return size;
  }
}
