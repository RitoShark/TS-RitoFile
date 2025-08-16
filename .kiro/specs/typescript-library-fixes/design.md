# Design Document

## Overview

The TypeScript library pyritofile needs to be fixed to match the functionality and API of the Python reference implementation. The main issues are:

1. **Build Errors**: Multiple TypeScript compilation errors preventing successful builds
2. **Missing Methods**: BinStream class missing key methods like `pad()`, `end()`, and `readMtx4()`
3. **Type Mismatches**: Incorrect parameter and return types causing compilation failures
4. **Duplicate Exports**: Error classes being exported from multiple modules causing conflicts
5. **API Inconsistencies**: Method signatures not matching the Python implementation

The design will systematically address each category of issues while maintaining compatibility with both Node.js and browser environments.

## Architecture

### Core Components

1. **BinStream Class** (`src/stream.ts`)
   - Primary binary I/O handler
   - Must support both ArrayBuffer and Node.js Buffer
   - Needs missing methods: `pad()`, `end()`, `readMtx4()`
   - Should match Python BinStream API exactly

2. **Error Classes** (`src/errors.ts`)
   - Centralized error handling
   - Remove duplicate exports from `src/types/common.ts`
   - Match Python exception hierarchy

3. **Format Classes** (`src/formats/`)
   - Individual file format handlers (SKL, SKN, BIN, etc.)
   - Fix method signatures to match Python implementation
   - Correct parameter types and return values

4. **Struct Classes** (`src/structs.ts`)
   - Vector, Quaternion, Matrix4 implementations
   - Fix type safety issues with optional properties
   - Ensure proper decompose() method implementation

5. **Main Entry Point** (`src/index.ts`)
   - Export consolidation and convenience functions
   - Remove duplicate exports
   - Match Python module-level API

## Components and Interfaces

### BinStream Enhancements

```typescript
class BinStream {
  // Missing methods to add:
  pad(length: number): void;
  end(): number;
  readMtx4(): Matrix4;  // Alias for readMat4()
  
  // Fix constructor to handle Buffer properly
  constructor(data?: ArrayBuffer | Uint8Array | Buffer, writable?: boolean);
}
```

### Error Class Consolidation

```typescript
// Only in src/errors.ts
export class PyritoFileError extends Error;
export class WrongFileSignatureError extends PyritoFileError;
export class UnsupportedFileVersionError extends PyritoFileError;

// Remove from src/types/common.ts to eliminate duplicates
```

### Format Class Fixes

```typescript
// Fix method signatures to match Python
class SO {
  readSCO(path: string, raw?: ArrayBuffer): void;  // Fix parameter types
  writeSCO(path: string, raw?: boolean): ArrayBuffer | void;  // Fix return type
}

class MAPGEO {
  write(path: string, version: number, raw?: boolean): ArrayBuffer | void;  // Add version parameter
}

class BNK {
  write(path: string, wemDatas: Uint8Array[], raw?: boolean): ArrayBuffer | void;  // Fix array type
}
```

### Type Safety Improvements

```typescript
// Fix Matrix4 decompose method
class Matrix4 {
  decompose(): { translate: Vector; rotate: Quaternion; scale: Vector } {
    // Ensure scale.z is never undefined before division
    const scale = this.calculateScale();
    if (scale.z === undefined) {
      scale.z = 1.0;  // Default value
    }
    // ... rest of implementation
  }
}
```

## Data Models

### File Format Support Matrix

| Format | Read | Write | JSON Export | Status |
|--------|------|-------|-------------|---------|
| SKL    | ✓    | ✓     | ✓          | Fix signatures |
| SKN    | ✓    | ✓     | ✓          | Fix signatures |
| SO     | ✓    | ✓     | ✓          | Fix method names |
| ANM    | ✓    | ✓     | ✓          | Working |
| MAPGEO | ✓    | ✓     | ✓          | Fix write method |
| BIN    | ✓    | ✓     | ✓          | Fix helper access |
| BNK    | ✓    | ✓     | ✓          | Fix array types |
| WPK    | ✓    | ✓     | ✓          | Fix array types |
| TEX    | ✓    | ✗     | ✓          | Working |
| WAD    | ✓    | ✓     | ✓          | Working |
| RST    | ✓    | ✗     | ✓          | Working |

### Stream Data Types

```typescript
// Supported data types in BinStream
type SupportedInputTypes = ArrayBuffer | Uint8Array | Buffer;
type PrimitiveTypes = number | boolean;
type VectorTypes = Vector | Quaternion | Matrix4;
type StringEncodings = 'utf-8' | 'ascii' | 'latin1' | 'utf-16le';
```

## Error Handling

### Exception Hierarchy

```
PyritoFileError (base)
├── WrongFileSignatureError
└── UnsupportedFileVersionError
```

### Error Context

- **WrongFileSignatureError**: Include expected vs actual signature values
- **UnsupportedFileVersionError**: Include version information
- **PyritoFileError**: Generic base for other file-related errors

## Testing Strategy

### Unit Tests Structure

1. **BinStream Tests**
   - Constructor with different input types
   - Read/write operations for all data types
   - Missing method functionality (`pad`, `end`, `readMtx4`)
   - Buffer expansion and capacity management

2. **Format Class Tests**
   - Read/write round-trip tests for each format
   - Error handling for invalid files
   - JSON serialization compatibility with Python

3. **Error Handling Tests**
   - Proper exception throwing
   - Error message formatting
   - Stack trace preservation

4. **Integration Tests**
   - Cross-format compatibility
   - Node.js vs Browser environment differences
   - Memory usage and performance

### Test Data Requirements

- Sample files for each supported format
- Invalid files for error testing
- Large files for performance testing
- Python-generated JSON outputs for comparison

## Implementation Phases

### Phase 1: Core Infrastructure Fixes
- Fix BinStream constructor and missing methods
- Resolve error class export conflicts
- Fix basic type issues

### Phase 2: Format Class Corrections
- Update method signatures to match Python
- Fix parameter and return types
- Resolve compilation errors

### Phase 3: API Consistency
- Ensure all convenience functions work correctly
- Match Python module-level API exactly
- Fix JSON serialization compatibility

### Phase 4: Quality Assurance
- Comprehensive testing
- Performance optimization
- Documentation updates

## Cross-Platform Considerations

### Node.js Specific
- Buffer support in BinStream constructor
- File system operations for read/write methods
- Native module dependencies (if any)

### Browser Specific
- ArrayBuffer-only operations
- No file system access (in-memory only)
- Web Worker compatibility

### Shared Functionality
- All binary data operations
- JSON serialization
- Format parsing and generation

## Performance Considerations

### Memory Management
- Efficient buffer handling in BinStream
- Minimize memory copies during operations
- Proper cleanup of large data structures

### Processing Efficiency
- Lazy loading for large files
- Streaming operations where possible
- Optimized binary data access patterns

## Security Considerations

### Input Validation
- Bounds checking for all read operations
- Signature validation for file formats
- Safe string encoding/decoding

### Buffer Safety
- Prevent buffer overflows
- Validate array indices
- Safe type conversions