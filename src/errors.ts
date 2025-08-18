/**
 * Base error class for all pyritofile-related errors
 */
export class PyritoFileError extends Error {
  public readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'PyritoFileError';
    this.code = code;
    
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, PyritoFileError);
    }
  }
}

/**
 * Error thrown when a file has an incorrect signature/magic number
 */
export class WrongFileSignatureError extends PyritoFileError {
  public readonly expected: string | number;
  public readonly actual: string | number;

  constructor(expected: string | number, actual: string | number) {
    let message: string;
    
    if (typeof expected === 'string' && typeof actual === 'string') {
      message = `Wrong file signature: expected '${expected}', got '${actual}'`;
    } else if (typeof expected === 'number' && typeof actual === 'number') {
      const expectedHex = expected.toString(16).toUpperCase().padStart(8, '0');
      const actualHex = actual.toString(16).toUpperCase().padStart(8, '0');
      message = `Wrong file signature: expected 0x${expectedHex}, got 0x${actualHex}`;
    } else {
      // Mixed types - convert to string representation
      const expectedStr = typeof expected === 'string' ? `'${expected}'` : `0x${expected.toString(16).toUpperCase().padStart(8, '0')}`;
      const actualStr = typeof actual === 'string' ? `'${actual}'` : `0x${actual.toString(16).toUpperCase().padStart(8, '0')}`;
      message = `Wrong file signature: expected ${expectedStr}, got ${actualStr}`;
    }
    
    super(message, 'WRONG_FILE_SIGNATURE');
    this.name = 'WrongFileSignatureError';
    this.expected = expected;
    this.actual = actual;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, WrongFileSignatureError);
    }
  }
}

/**
 * Error thrown when a file version is not supported
 */
export class UnsupportedFileVersionError extends PyritoFileError {
  public readonly version: string | number;

  constructor(version: string | number) {
    const message = `Unsupported file version: ${version}`;
    
    super(message, 'UNSUPPORTED_FILE_VERSION');
    this.name = 'UnsupportedFileVersionError';
    this.version = version;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, UnsupportedFileVersionError);
    }
  }
}

/**
 * Error thrown when stream operations fail
 */
export class StreamError extends PyritoFileError {
  public readonly operation: string;

  constructor(message: string, operation: string) {
    const fullMessage = `Stream error during ${operation}: ${message}`;
    
    super(fullMessage, 'STREAM_ERROR');
    this.name = 'StreamError';
    this.operation = operation;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, StreamError);
    }
  }
}

/**
 * Error thrown when compression/decompression operations fail
 */
export class CompressionError extends PyritoFileError {
  public readonly compressionType: string;

  constructor(message: string, compressionType: string) {
    const fullMessage = `Compression error (${compressionType}): ${message}`;
    
    super(fullMessage, 'COMPRESSION_ERROR');
    this.name = 'CompressionError';
    this.compressionType = compressionType;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, CompressionError);
    }
  }
}

/**
 * Error thrown when hash-related operations fail
 */
export class HashError extends PyritoFileError {
  public readonly hashValue?: string;

  constructor(message: string, hashValue?: string) {
    const fullMessage = `Hash error${hashValue ? ` for ${hashValue}` : ''}: ${message}`;
    
    super(fullMessage, 'HASH_ERROR');
    this.name = 'HashError';
    this.hashValue = hashValue;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, HashError);
    }
  }
}