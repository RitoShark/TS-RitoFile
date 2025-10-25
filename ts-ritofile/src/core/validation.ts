/**
 * Validation utilities for file format parsing
 * Provides comprehensive input validation with specific error types
 */

import {
  InvalidFileSignatureException,
  InvalidFileVersionException,
  RangeValidationException,
  BufferTooSmallException,
} from './exceptions';

/**
 * Validator class with static methods for common validation operations
 */
export class Validator {
  /**
   * Validates that a buffer starts with the expected file signature
   * @param buffer - Buffer to validate
   * @param expected - Expected signature string
   * @throws {InvalidFileSignatureException} If signature doesn't match
   */
  static validateFileSignature(buffer: Buffer, expected: string): void {
    if (buffer.length < expected.length) {
      throw new BufferTooSmallException(buffer.length, expected.length);
    }
    
    const actual = buffer.slice(0, expected.length).toString('ascii');
    if (actual !== expected) {
      throw new InvalidFileSignatureException(expected, actual);
    }
  }

  /**
   * Validates that a version number is in the list of supported versions
   * @param version - Version number to validate
   * @param supported - Array of supported version numbers
   * @throws {InvalidFileVersionException} If version is not supported
   */
  static validateVersion(version: number, supported: number[]): void {
    if (!supported.includes(version)) {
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
  static validateRange(value: number, min: number, max: number, name: string): void {
    if (value < min || value > max) {
      throw new RangeValidationException(name, value, min, max);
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
}
