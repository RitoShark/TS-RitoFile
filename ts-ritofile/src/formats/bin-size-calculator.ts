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
 *
 * OPTIMIZATIONS (inspired by LeagueToolkit/C# and wadtools/Rust):
 * - Caching for field and entry sizes to avoid redundant calculations
 * - Fast-path lookup table for primitive types (O(1) instead of switch statements)
 * - Batch size calculation for arrays of primitive types
 * - Separate content size calculation for cleaner code organization
 * - Pre-calculation methods to warm up caches before writing
 *
 * Reference Implementation Analysis:
 * - LeagueToolkit (C#): Uses GetSize() and GetContentSize() pattern with recursive calculation
 * - wadtools (Rust): Pre-calculates all sizes before writing to enable single-pass writes
 * - Both avoid seeking by knowing sizes upfront
 */

import { BINType, BINField, BINEntry } from "./bin";

/**
 * Size calculator for BIN format
 *
 * Provides methods to calculate the exact byte size of any BIN field, entry, or value
 * before writing it to disk. This allows the write operation to know all sizes upfront
 * and avoid seeking back to fill in size placeholders.
 *
 * OPTIMIZATION: Enhanced with WeakMap caching to avoid redundant calculations for the same fields.
 * WeakMaps allow garbage collection of fields when they're no longer referenced elsewhere.
 */
export class BINSizeCalculator {
  // OPTIMIZATION: Cache for field sizes to avoid redundant calculations
  // Using WeakMap allows automatic cleanup when fields are garbage collected
  private static fieldSizeCache: WeakMap<BINField, number> = new WeakMap();
  private static entrySizeCache: WeakMap<BINEntry, number> = new WeakMap();

  // OPTIMIZATION: Fast-path size lookup table for primitive types (compile-time constants)
  // This provides O(1) lookup instead of switch statements, inspired by LeagueToolkit's approach
  // Using numeric literals to avoid circular dependency issues with BINType enum
  private static readonly PRIMITIVE_SIZES: Readonly<Record<number, number>> = {
    0: 2, // Empty (3 u16 values)
    1: 1, // Bool
    2: 1, // I8
    3: 1, // U8
    4: 2, // I16
    5: 2, // U16
    6: 4, // I32
    7: 4, // U32
    8: 8, // I64
    9: 8, // U64
    10: 4, // F32
    11: 8, // Vec2 (2 * f32)
    12: 12, // Vec3 (3 * f32)
    13: 16, // Vec4 (4 * f32)
    14: 64, // Mtx4 (16 * f32)
    15: 4, // RGBA (4 * u8)
    17: 4, // Hash (u32)
    18: 8, // WadChunkLink / File (u64)
    132: 4, // Link (u32)
    135: 1, // Flag (u8)
  };

  /**
   * Clear all cached sizes
   * Call this when fields are modified to ensure accurate recalculation
   *
   * OPTIMIZATION: Allows cache invalidation when needed without affecting performance
   * of subsequent calculations
   */
  static clearCache(): void {
    this.fieldSizeCache = new WeakMap();
    this.entrySizeCache = new WeakMap();
  }
  /**
   * Calculate size of a basic value (no header)
   *
   * OPTIMIZATION: Uses fast-path lookup table for primitive types (O(1) instead of switch)
   * Inspired by LeagueToolkit's GetSize() pattern
   *
   * @param value - The value to calculate size for
   * @param valueType - The BIN type of the value
   * @returns Size in bytes
   */
  static calculateValueSize(value: any, valueType: BINType): number {
    // OPTIMIZATION: Fast-path for primitive types using lookup table
    // This avoids expensive switch statements for the most common types
    const primitiveSize = this.PRIMITIVE_SIZES[valueType];
    if (primitiveSize !== undefined) {
      return primitiveSize;
    }

    // Handle variable-size types
    switch (valueType) {
      case BINType.String:
        // String format: u16 length + UTF-8 bytes
        return 2 + Buffer.from(value, "utf-8").length;
      case BINType.Pointer:
      case BINType.Embed:
        // For Pointer/Embed values in Lists/Maps, value is a BINField
        return this.calculatePointerSize(value);
      case BINType.List:
      case BINType.List2:
        throw new Error("List types should use calculateListSize");
      case BINType.Option:
        throw new Error("Option type should use calculateOptionSize");
      case BINType.Map:
        throw new Error("Map type should use calculateMapSize");
      default:
        throw new Error(`Unknown BINType: ${valueType}`);
    }
  }

  /**
   * Calculate size of multiple values of the same type (batch calculation)
   *
   * OPTIMIZATION: Optimized for arrays of primitive types - single multiplication instead of loop
   * Inspired by wadtools' batch processing approach
   *
   * @param values - Array of values
   * @param valueType - Type of all values
   * @returns Total size in bytes
   */
  static calculateValueArraySize(values: any[], valueType: BINType): number {
    const count = values.length;
    if (count === 0) return 0;

    // OPTIMIZATION: For primitive types, multiply count by size (O(1) instead of O(n))
    // This is significantly faster for large arrays of primitives
    const primitiveSize = this.PRIMITIVE_SIZES[valueType];
    if (primitiveSize !== undefined) {
      return primitiveSize * count;
    }

    // For variable-size types (String, Pointer, Embed), calculate individually
    let totalSize = 0;
    for (const value of values) {
      totalSize += this.calculateValueSize(value, valueType);
    }
    return totalSize;
  }

  /**
   * Calculate size of a List or List2 field (including header)
   *
   * OPTIMIZATION: Uses batch calculation for arrays of primitive types
   * Follows LeagueToolkit's pattern of separating header and content size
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
    const headerSize = 1 + 4; // value_type + size field
    const contentSize = this.getListContentSize(field);
    return headerSize + contentSize;
  }

  /**
   * Calculate content size of a List (everything after the size field)
   *
   * OPTIMIZATION: Separated for clarity and potential reuse
   * Inspired by LeagueToolkit's GetContentSize() pattern
   *
   * @param field - The list field
   * @returns Content size in bytes
   */
  private static getListContentSize(field: BINField): number {
    let contentSize = 4; // count field

    // OPTIMIZATION: Use batch calculation for better performance
    // For primitive types, this is O(1) instead of O(n)
    contentSize += this.calculateValueArraySize(field.data, field.valueType!);

    return contentSize;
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
    if (field.hashType === "00000000") {
      return 4; // Just the hash_type (null pointer)
    }

    const headerSize = 4 + 4; // hash_type + size field
    const contentSize = this.getPointerContentSize(field);
    return headerSize + contentSize;
  }

  /**
   * Calculate content size of a Pointer/Embed (everything after the size field)
   *
   * OPTIMIZATION: Separated for clarity and consistency with LeagueToolkit pattern
   *
   * @param field - The pointer/embed field
   * @returns Content size in bytes
   */
  private static getPointerContentSize(field: BINField): number {
    let contentSize = 2; // count field

    // Sum sizes of all nested fields
    for (const subField of field.data) {
      contentSize += this.calculateFieldSize(subField);
    }

    return contentSize;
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
    const headerSize = 1 + 1; // value_type + count

    // If value is present, add its size
    if (field.data !== null) {
      return headerSize + this.calculateValueSize(field.data, field.valueType!);
    }

    return headerSize;
  }

  /**
   * Calculate size of a Map field (including header)
   *
   * OPTIMIZATION: Optimized for maps with primitive keys/values
   * Uses fast-path multiplication for primitive types instead of looping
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
    const headerSize = 1 + 1 + 4; // key_type + value_type + size field
    const contentSize = this.getMapContentSize(field);
    return headerSize + contentSize;
  }

  /**
   * Calculate content size of a Map (everything after the size field)
   *
   * OPTIMIZATION: Fast-path for primitive key/value types
   * Inspired by LeagueToolkit's efficient size calculation
   *
   * @param field - The map field
   * @returns Content size in bytes
   */
  private static getMapContentSize(field: BINField): number {
    let contentSize = 4; // count field

    // OPTIMIZATION: Fast-path for primitive key/value types
    // If both are primitive, we can calculate size with a single multiplication
    const keySize = this.PRIMITIVE_SIZES[field.keyType!];
    const valueSize = this.PRIMITIVE_SIZES[field.valueType!];

    if (keySize !== undefined && valueSize !== undefined) {
      // Both key and value are primitive - calculate in bulk (O(1) instead of O(n))
      contentSize += (keySize + valueSize) * field.data.length;
    } else {
      // At least one is variable-size - calculate individually
      for (const [key, value] of field.data) {
        contentSize += this.calculateValueSize(key, field.keyType!);
        contentSize += this.calculateValueSize(value, field.valueType!);
      }
    }

    return contentSize;
  }

  /**
   * Calculate size of a complete field (including field header)
   *
   * Field header:
   * - u32: hash
   * - u8: type
   * - type-specific data...
   *
   * OPTIMIZATION: Uses WeakMap cache to avoid redundant calculations
   * Cache hit rate should be very high for repeated calculations
   *
   * @param field - The field to calculate size for
   * @param useCache - Whether to use cached sizes (default: true)
   * @returns Size in bytes
   */
  static calculateFieldSize(field: BINField, useCache: boolean = true): number {
    // OPTIMIZATION: Check cache first to avoid redundant calculations
    if (useCache) {
      const cached = this.fieldSizeCache.get(field);
      if (cached !== undefined) {
        return cached;
      }
    }

    const FIELD_HEADER_SIZE = 4 + 1; // hash + type
    let size = FIELD_HEADER_SIZE;

    // Calculate type-specific size
    // OPTIMIZATION: Complex types use their own size calculation methods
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
        // Basic types - use fast-path value size calculation
        size += this.calculateValueSize(field.data, field.type!);
        break;
    }

    // OPTIMIZATION: Cache the result for future lookups
    if (useCache) {
      this.fieldSizeCache.set(field, size);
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
   * OPTIMIZATION: Uses WeakMap cache to avoid redundant calculations
   * Follows LeagueToolkit's pattern of separating header and content size
   *
   * @param entry - The entry to calculate size for
   * @param useCache - Whether to use cached sizes (default: true)
   * @returns Size in bytes
   */
  static calculateEntrySize(entry: BINEntry, useCache: boolean = true): number {
    // OPTIMIZATION: Check cache first to avoid redundant calculations
    if (useCache) {
      const cached = this.entrySizeCache.get(entry);
      if (cached !== undefined) {
        return cached;
      }
    }

    const headerSize = 4; // size field
    const contentSize = this.getEntryContentSize(entry, useCache);
    const size = headerSize + contentSize;

    // OPTIMIZATION: Cache the result for future lookups
    if (useCache) {
      this.entrySizeCache.set(entry, size);
    }

    return size;
  }

  /**
   * Calculate content size of an entry (everything after the size field)
   *
   * OPTIMIZATION: Separated for clarity and consistency with LeagueToolkit pattern
   *
   * @param entry - The entry to calculate content size for
   * @param useCache - Whether to use cached field sizes
   * @returns Content size in bytes
   */
  private static getEntryContentSize(
    entry: BINEntry,
    useCache: boolean = true,
  ): number {
    let contentSize = 4 + 2; // hash + field_count

    // Sum sizes of all fields
    for (const field of entry.data) {
      contentSize += this.calculateFieldSize(field, useCache);
    }

    return contentSize;
  }

  /**
   * Pre-calculate and cache sizes for all entries
   *
   * OPTIMIZATION: Warming up the cache before writing is more efficient than calculating on-demand
   * Inspired by wadtools' approach of pre-calculating all sizes before writing
   * This enables single-pass writing without seeking
   *
   * @param entries - Array of entries to pre-calculate sizes for
   */
  static preCalculateEntrySizes(entries: BINEntry[]): void {
    for (const entry of entries) {
      this.calculateEntrySize(entry, true);
    }
  }

  /**
   * Pre-calculate and cache sizes for all fields in an entry
   *
   * OPTIMIZATION: Recursively pre-calculates nested field sizes
   * This ensures the cache is fully populated before writing begins
   *
   * @param entry - Entry to pre-calculate field sizes for
   */
  static preCalculateFieldSizes(entry: BINEntry): void {
    for (const field of entry.data) {
      this.calculateFieldSize(field, true);

      // Recursively pre-calculate nested fields in Pointer/Embed types
      if (field.type === BINType.Pointer || field.type === BINType.Embed) {
        if (field.data && Array.isArray(field.data)) {
          for (const subField of field.data) {
            this.calculateFieldSize(subField, true);
          }
        }
      }
    }
  }

  /**
   * Check if a type is primitive (fixed-size)
   *
   * OPTIMIZATION: Helper method for determining if batch calculation can be used
   *
   * @param type - The BIN type to check
   * @returns true if the type is primitive, false otherwise
   */
  static isPrimitiveType(type: BINType): boolean {
    return this.PRIMITIVE_SIZES[type] !== undefined;
  }
}
