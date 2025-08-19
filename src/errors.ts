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
 * Matches Python's Exception format: "pyRitoFile: Failed: Read {FORMAT} {path}: Wrong file signature: {signature}"
 */
export class WrongFileSignatureError extends PyritoFileError {
  public readonly format: string;
  public readonly path: string;
  public readonly signature: string | number;

  constructor(format: string, path: string, signature: string | number, expectedSignature?: string | number) {
    let signatureStr: string;
    
    if (typeof signature === 'string') {
      signatureStr = signature;
    } else if (typeof signature === 'number') {
      // Handle hex formatting like Python
      if (signature > 0xFFFF) {
        signatureStr = `0x${signature.toString(16).toUpperCase().padStart(8, '0')}`;
      } else {
        signatureStr = `0x${signature.toString(16).toUpperCase()}`;
      }
    } else {
      signatureStr = String(signature);
    }
    
    const message = `pyRitoFile: Failed: Read ${format} ${path}: Wrong file signature: ${signatureStr}`;
    
    super(message, 'WRONG_FILE_SIGNATURE');
    this.name = 'WrongFileSignatureError';
    this.format = format;
    this.path = path;
    this.signature = signature;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, WrongFileSignatureError);
    }
  }
}

/**
 * Error thrown when a file version is not supported
 * Matches Python's Exception format: "pyRitoFile: Failed: Read {FORMAT} {path}: Unsupported file version: {version}"
 */
export class UnsupportedFileVersionError extends PyritoFileError {
  public readonly format: string;
  public readonly path: string;
  public readonly version: string | number;

  constructor(format: string, path: string, version: string | number) {
    const message = `pyRitoFile: Failed: Read ${format} ${path}: Unsupported file version: ${version}`;
    
    super(message, 'UNSUPPORTED_FILE_VERSION');
    this.name = 'UnsupportedFileVersionError';
    this.format = format;
    this.path = path;
    this.version = version;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, UnsupportedFileVersionError);
    }
  }
}

/**
 * Error thrown when a method is used incorrectly
 * Matches Python's InvalidMethodUsage exception pattern
 */
export class InvalidMethodUsageError extends PyritoFileError {
  public readonly method: string;

  constructor(message: string, method?: string) {
    super(message, 'INVALID_METHOD_USAGE');
    this.name = 'InvalidMethodUsageError';
    this.method = method || 'unknown';

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, InvalidMethodUsageError);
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

/**
 * Error thrown for general file reading/writing failures
 * Matches Python's Exception format: "pyRitoFile: Failed: Read {FORMAT} {path}: {specific_message}"
 */
export class FileOperationError extends PyritoFileError {
  public readonly operation: 'Read' | 'Write';
  public readonly format: string;
  public readonly path: string;

  constructor(operation: 'Read' | 'Write', format: string, path: string, specificMessage: string) {
    const message = `pyRitoFile: Failed: ${operation} ${format} ${path}: ${specificMessage}`;
    
    super(message, 'FILE_OPERATION_ERROR');
    this.name = 'FileOperationError';
    this.operation = operation;
    this.format = format;
    this.path = path;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, FileOperationError);
    }
  }
}

/**
 * Error thrown for ANM-specific errors
 * Matches Python's Exception format for ANM files
 */
export class ANMError extends PyritoFileError {
  public readonly operation?: 'Read' | 'Write';
  public readonly path?: string;

  constructor(message: string, operation?: 'Read' | 'Write', path?: string) {
    let fullMessage: string;
    if (operation && path) {
      fullMessage = `pyRitoFile: Failed: ${operation} ANM${path ? ` ${path}` : ''}: ${message}`;
    } else if (operation) {
      fullMessage = `pyRitoFile: Failed: ${operation} ANM: ${message}`;
    } else {
      fullMessage = message;
    }
    
    super(fullMessage, 'ANM_ERROR');
    this.name = 'ANMError';
    this.operation = operation;
    this.path = path;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ANMError);
    }
  }
}

/**
 * Error thrown for RST-specific errors
 * Matches Python's Exception format: "pyRitoFile: invalid magic for RST file "{magic}""
 */
export class RSTError extends PyritoFileError {
  constructor(message: string) {
    super(message, 'RST_ERROR');
    this.name = 'RSTError';

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, RSTError);
    }
  }
}

/**
 * Error thrown when a file signature is wrong but uses different format than standard
 * Used for formats like WPK, SKN that use "Wrong signature file" instead of "Wrong file signature"
 */
export class WrongSignatureFileError extends PyritoFileError {
  public readonly format: string;
  public readonly path: string;
  public readonly signature: string | number;

  constructor(format: string, path: string, signature: string | number) {
    let signatureStr: string;
    
    if (typeof signature === 'string') {
      signatureStr = signature;
    } else if (typeof signature === 'number') {
      signatureStr = `0x${signature.toString(16)}`;
    } else {
      signatureStr = String(signature);
    }
    
    const message = `pyRitoFile: Failed: Read ${format} ${path}: Wrong signature file: ${signatureStr}`;
    
    super(message, 'WRONG_SIGNATURE_FILE');
    this.name = 'WrongSignatureFileError';
    this.format = format;
    this.path = path;
    this.signature = signature;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, WrongSignatureFileError);
    }
  }
}