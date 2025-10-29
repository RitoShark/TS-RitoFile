/**
 * Custom exception types for ts-ritofile library
 *
 * These exceptions provide specific error types for common failure scenarios
 * when reading and writing League of Legends file formats.
 */

/**
 * Base class for all ts-ritofile exceptions
 * Provides optimized error creation with proper stack traces
 */
abstract class RitoFileException extends Error {
  constructor(message: string) {
    super(message);
    // Set the prototype explicitly for proper instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
    // Capture stack trace, excluding constructor call from stack
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Exception thrown when an invalid property type is encountered during BIN parsing
 * Used for legacy format detection and validation
 */
export class InvalidPropertyTypeException extends RitoFileException {
  public readonly type: number;

  constructor(type: number) {
    // Pre-construct message to avoid repeated string operations
    super(`Invalid property type: ${type}`);
    this.name = "InvalidPropertyTypeException";
    this.type = type;
  }
}

/**
 * Exception thrown when a file has an invalid signature
 * Common when reading corrupted or wrong file types
 */
export class InvalidFileSignatureException extends RitoFileException {
  public readonly expected: string;
  public readonly actual: string;

  constructor(expected: string, actual: string) {
    // Pre-construct message efficiently
    super(`Invalid file signature. Expected: ${expected}, Got: ${actual}`);
    this.name = "InvalidFileSignatureException";
    this.expected = expected;
    this.actual = actual;
  }
}

/**
 * Exception thrown when a file version is not supported
 * Helps identify when files need conversion or library updates
 */
export class InvalidFileVersionException extends RitoFileException {
  public readonly version: number;
  public readonly supported: readonly number[];

  constructor(version: number, supported: number[]) {
    // Pre-construct message with optimized array join
    const supportedStr =
      supported.length <= 3
        ? supported.join(", ")
        : `${supported.slice(0, 3).join(", ")}, ... (${supported.length} total)`;
    super(`Unsupported file version: ${version}. Supported: ${supportedStr}`);
    this.name = "InvalidFileVersionException";
    this.version = version;
    this.supported = supported;
  }
}

/**
 * Exception thrown when a value is out of expected range
 * Used for validation of numeric values in file formats
 */
export class RangeValidationException extends RitoFileException {
  public readonly fieldName: string;
  public readonly value: number;
  public readonly min: number;
  public readonly max: number;

  constructor(name: string, value: number, min: number, max: number) {
    // Pre-construct message efficiently
    super(`${name} value ${value} is out of range [${min}, ${max}]`);
    this.name = "RangeValidationException";
    this.fieldName = name;
    this.value = value;
    this.min = min;
    this.max = max;
  }
}

/**
 * Exception thrown when a buffer is too small for the operation
 * Indicates truncated or corrupted file data
 */
export class BufferTooSmallException extends RitoFileException {
  public readonly actual: number;
  public readonly required: number;

  constructor(actual: number, required: number) {
    // Pre-construct message efficiently
    super(
      `Buffer too small. Required: ${required} bytes, Got: ${actual} bytes`,
    );
    this.name = "BufferTooSmallException";
    this.actual = actual;
    this.required = required;
  }
}
