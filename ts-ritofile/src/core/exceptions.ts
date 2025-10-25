/**
 * Custom exception types for BIN format handling
 */

/**
 * Exception thrown when an invalid property type is encountered during BIN parsing
 * Used for legacy format detection
 */
export class InvalidPropertyTypeException extends Error {
  constructor(type: number) {
    super(`Invalid property type: ${type}`);
    this.name = 'InvalidPropertyTypeException';
  }
}

/**
 * Exception thrown when a file has an invalid signature
 */
export class InvalidFileSignatureException extends Error {
  constructor(expected: string, actual: string) {
    super(`Invalid file signature. Expected: ${expected}, Got: ${actual}`);
    this.name = 'InvalidFileSignatureException';
  }
}

/**
 * Exception thrown when a file version is not supported
 */
export class InvalidFileVersionException extends Error {
  constructor(version: number, supported: number[]) {
    super(`Unsupported file version: ${version}. Supported: ${supported.join(', ')}`);
    this.name = 'InvalidFileVersionException';
  }
}

/**
 * Exception thrown when a value is out of expected range
 */
export class RangeValidationException extends Error {
  constructor(name: string, value: number, min: number, max: number) {
    super(`${name} value ${value} is out of range [${min}, ${max}]`);
    this.name = 'RangeValidationException';
  }
}

/**
 * Exception thrown when a buffer is too small for the operation
 */
export class BufferTooSmallException extends Error {
  constructor(actual: number, required: number) {
    super(`Buffer too small. Required: ${required} bytes, Got: ${actual} bytes`);
    this.name = 'BufferTooSmallException';
  }
}
