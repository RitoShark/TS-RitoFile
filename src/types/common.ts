// Common type definitions and interfaces
// This is a placeholder to establish the directory structure

export interface FileHandler {
  read(path: string, raw?: ArrayBuffer): void;
  write(path: string, raw?: boolean): ArrayBuffer | void;
  toJSON(): Record<string, any>;
}

export interface JSONSerializable {
  toJSON(): any;
}

// Custom exception classes - will be implemented in task 5.1
export class PyritoFileError extends Error {
  // Implementation will be added in task 5.1
}

export class WrongFileSignatureError extends PyritoFileError {
  // Implementation will be added in task 5.1
}

export class UnsupportedFileVersionError extends PyritoFileError {
  // Implementation will be added in task 5.1
}