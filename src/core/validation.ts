/**
 * Validation utilities for file format parsing
 * Provides comprehensive input validation with specific error types
 * Optimized with caching, fast-path validation, and batch operations
 */

import {
  InvalidFileSignatureException,
  InvalidFileVersionException,
  RangeValidationException,
  BufferTooSmallException,
} from "./exceptions";

/**
 * Cached version validation sets for fast lookup
 * Key: comma-separated sorted version numbers
 * Value: Set of supported versions
 */
const versionSetCache = new Map<string, Set<number>>();

/**
 * Cached signature validation results
 * Key: signature string
 * Value: signature length
 */
const signatureLengthCache = new Map<string, number>();

/**
 * Common validation types for fast-path optimization
 */
type ValidationType =
  | "positive"
  | "non-negative"
  | "uint8"
  | "uint16"
  | "uint32"
  | "int8"
  | "int16"
  | "int32";

/**
 * Pre-computed validation ranges for common types
 */
const VALIDATION_RANGES: Record<ValidationType, { min: number; max: number }> =
  {
    positive: { min: 1, max: Number.MAX_SAFE_INTEGER },
    "non-negative": { min: 0, max: Number.MAX_SAFE_INTEGER },
    uint8: { min: 0, max: 255 },
    uint16: { min: 0, max: 65535 },
    uint32: { min: 0, max: 4294967295 },
    int8: { min: -128, max: 127 },
    int16: { min: -32768, max: 32767 },
    int32: { min: -2147483648, max: 2147483647 },
  };

/**
 * Validator class with static methods for common validation operations
 * Optimized for performance with caching and fast-path validation
 */
export class Validator {
  /**
   * Validates that a buffer starts with the expected file signature
   * Uses cached signature lengths for faster validation
   * @param buffer - Buffer to validate
   * @param expected - Expected signature string
   * @throws {InvalidFileSignatureException} If signature doesn't match
   */
  static validateFileSignature(buffer: Buffer, expected: string): void {
    // Fast-path: Use cached signature length
    let expectedLength = signatureLengthCache.get(expected);
    if (expectedLength === undefined) {
      expectedLength = expected.length;
      signatureLengthCache.set(expected, expectedLength);
    }

    if (buffer.length < expectedLength) {
      throw new BufferTooSmallException(buffer.length, expectedLength);
    }

    // Fast comparison: Compare bytes directly without creating intermediate string
    for (let i = 0; i < expectedLength; i++) {
      if (buffer[i] !== expected.charCodeAt(i)) {
        // Only create string for error message
        const actual = buffer.slice(0, expectedLength).toString("ascii");
        throw new InvalidFileSignatureException(expected, actual);
      }
    }
  }

  /**
   * Validates that a version number is in the list of supported versions
   * Uses cached Set for O(1) lookup instead of O(n) array search
   * @param version - Version number to validate
   * @param supported - Array of supported version numbers
   * @throws {InvalidFileVersionException} If version is not supported
   */
  static validateVersion(version: number, supported: number[]): void {
    // Fast-path: Single version check
    if (supported.length === 1) {
      if (version !== supported[0]) {
        throw new InvalidFileVersionException(version, supported);
      }
      return;
    }

    // Create cache key from sorted version array
    const cacheKey = supported
      .slice()
      .sort((a, b) => a - b)
      .join(",");

    // Get or create cached Set
    let versionSet = versionSetCache.get(cacheKey);
    if (!versionSet) {
      versionSet = new Set(supported);
      versionSetCache.set(cacheKey, versionSet);
    }

    // O(1) lookup in Set
    if (!versionSet.has(version)) {
      throw new InvalidFileVersionException(version, supported);
    }
  }

  /**
   * Validates that a value is within the specified range (inclusive)
   * @param value - Value to validate
   * @param min - Minimum allowed value (inclusive)
   * @param max - Maximum allowed value (inclusive)
   * @param name - Name of the value for error messages
   * @throws {RangeValidationException} If value is out of range
   */
  static validateRange(
    value: number,
    min: number,
    max: number,
    name: string,
  ): void {
    if (value < min || value > max) {
      throw new RangeValidationException(name, value, min, max);
    }
  }

  /**
   * Fast-path validation for common types
   * Optimized for frequently used validation patterns
   * @param value - Value to validate
   * @param type - Validation type
   * @param name - Name of the value for error messages
   * @throws {RangeValidationException} If value is out of range
   */
  static validateType(value: number, type: ValidationType, name: string): void {
    const range = VALIDATION_RANGES[type];
    if (value < range.min || value > range.max) {
      throw new RangeValidationException(name, value, range.min, range.max);
    }
  }

  /**
   * Validates that a buffer has at least the minimum required size
   * @param buffer - Buffer to validate
   * @param minSize - Minimum required size in bytes
   * @throws {BufferTooSmallException} If buffer is too small
   */
  static validateBuffer(buffer: Buffer, minSize: number): void {
    if (buffer.length < minSize) {
      throw new BufferTooSmallException(buffer.length, minSize);
    }
  }

  /**
   * Batch validation for multiple values against the same range
   * More efficient than calling validateRange multiple times
   * @param values - Array of values to validate
   * @param min - Minimum allowed value (inclusive)
   * @param max - Maximum allowed value (inclusive)
   * @param name - Name of the values for error messages
   * @throws {RangeValidationException} If any value is out of range
   */
  static validateRangeBatch(
    values: number[],
    min: number,
    max: number,
    name: string,
  ): void {
    for (let i = 0; i < values.length; i++) {
      const value = values[i];
      if (value < min || value > max) {
        throw new RangeValidationException(`${name}[${i}]`, value, min, max);
      }
    }
  }

  /**
   * Batch validation for multiple values against a common type
   * More efficient than calling validateType multiple times
   * @param values - Array of values to validate
   * @param type - Validation type
   * @param name - Name of the values for error messages
   * @throws {RangeValidationException} If any value is out of range
   */
  static validateTypeBatch(
    values: number[],
    type: ValidationType,
    name: string,
  ): void {
    const range = VALIDATION_RANGES[type];
    for (let i = 0; i < values.length; i++) {
      const value = values[i];
      if (value < range.min || value > range.max) {
        throw new RangeValidationException(
          `${name}[${i}]`,
          value,
          range.min,
          range.max,
        );
      }
    }
  }

  /**
   * Validates multiple buffers have minimum required sizes
   * More efficient than calling validateBuffer multiple times
   * @param buffers - Array of buffers to validate
   * @param minSizes - Array of minimum sizes (one per buffer)
   * @throws {BufferTooSmallException} If any buffer is too small
   */
  static validateBufferBatch(buffers: Buffer[], minSizes: number[]): void {
    const count = Math.min(buffers.length, minSizes.length);
    for (let i = 0; i < count; i++) {
      const buffer = buffers[i];
      const minSize = minSizes[i];
      if (buffer.length < minSize) {
        throw new BufferTooSmallException(buffer.length, minSize);
      }
    }
  }

  /**
   * Non-throwing validation check for file signature
   * Useful for format detection without exception overhead
   * @param buffer - Buffer to check
   * @param expected - Expected signature string
   * @returns true if signature matches, false otherwise
   */
  static checkFileSignature(buffer: Buffer, expected: string): boolean {
    // Fast-path: Use cached signature length
    let expectedLength = signatureLengthCache.get(expected);
    if (expectedLength === undefined) {
      expectedLength = expected.length;
      signatureLengthCache.set(expected, expectedLength);
    }

    if (buffer.length < expectedLength) {
      return false;
    }

    // Fast comparison: Compare bytes directly
    for (let i = 0; i < expectedLength; i++) {
      if (buffer[i] !== expected.charCodeAt(i)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Non-throwing validation check for version
   * Useful for version detection without exception overhead
   * @param version - Version number to check
   * @param supported - Array of supported version numbers
   * @returns true if version is supported, false otherwise
   */
  static checkVersion(version: number, supported: number[]): boolean {
    // Fast-path: Single version check
    if (supported.length === 1) {
      return version === supported[0];
    }

    // Create cache key from sorted version array
    const cacheKey = supported
      .slice()
      .sort((a, b) => a - b)
      .join(",");

    // Get or create cached Set
    let versionSet = versionSetCache.get(cacheKey);
    if (!versionSet) {
      versionSet = new Set(supported);
      versionSetCache.set(cacheKey, versionSet);
    }

    return versionSet.has(version);
  }

  /**
   * Non-throwing validation check for range
   * Useful for conditional logic without exception overhead
   * @param value - Value to check
   * @param min - Minimum allowed value (inclusive)
   * @param max - Maximum allowed value (inclusive)
   * @returns true if value is in range, false otherwise
   */
  static checkRange(value: number, min: number, max: number): boolean {
    return value >= min && value <= max;
  }

  /**
   * Non-throwing validation check for type
   * Useful for conditional logic without exception overhead
   * @param value - Value to check
   * @param type - Validation type
   * @returns true if value is valid for type, false otherwise
   */
  static checkType(value: number, type: ValidationType): boolean {
    const range = VALIDATION_RANGES[type];
    return value >= range.min && value <= range.max;
  }

  /**
   * Clears all validation caches
   * Useful for testing or memory management
   */
  static clearCaches(): void {
    versionSetCache.clear();
    signatureLengthCache.clear();
  }
}

// Export validation types for external use
export type { ValidationType };
