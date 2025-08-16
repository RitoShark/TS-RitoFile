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

// Error classes are exported from src/errors.ts to avoid conflicts