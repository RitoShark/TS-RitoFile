# Design Document

## Overview

This design outlines the complete 1:1 conversion of the Python pyritofile library to TypeScript. The conversion will maintain identical functionality, algorithms, and API surface while leveraging TypeScript's type system for improved developer experience. The project involves converting 13 Python modules with complex binary parsing, mathematical operations, and file format handling.

The existing TypeScript project has a foundation with some basic structures and partial implementations. This design will build upon that foundation while ensuring complete feature parity with the Python version.

## Architecture

### Core Architecture Principles

1. **1:1 API Compatibility**: Every Python class, method, and function will have an exact TypeScript equivalent
2. **Identical Algorithms**: Mathematical operations, parsing logic, and data transformations will produce identical results
3. **Type Safety**: Full TypeScript type definitions while maintaining runtime compatibility
4. **Modular Design**: Mirror the Python module structure for easy cross-reference
5. **Quality Control**: Each conversion task includes validation subtasks

### Module Structure

The TypeScript library follows the same modular structure as Python:

```
src/
├── core/              # Core utilities and convenience functions
│   ├── version.ts     # Version information
│   ├── json-encoder.ts # PRFEncoder equivalent
│   ├── file-utils.ts  # File I/O utilities
│   ├── readers.ts     # Convenience read functions
│   └── writers.ts     # Convenience write functions
├── formats/           # File format implementations
│   ├── skl.ts         # Skeleton files
│   ├── skn.ts         # Skin mesh files
│   ├── so.ts          # Static object files
│   ├── anm.ts         # Animation files
│   ├── mapgeo.ts      # Map geometry files
│   ├── bin.ts         # Binary property files
│   ├── bnk.ts         # Wwise sound bank files
│   ├── wpk.ts         # Wwise package files
│   ├── tex.ts         # Texture files
│   ├── wad.ts         # Archive files
│   └── rst.ts         # String table files
├── structures/        # Mathematical and data structures
│   ├── vector.ts      # Vector2/3/4 implementation
│   ├── quaternion.ts  # Quaternion with slerp
│   ├── matrix4.ts     # 4x4 matrix with operations
│   ├── bounding-box.ts    # Bounding box
│   └── bounding-sphere.ts # Bounding sphere
├── stream/            # Binary stream handling
│   └── bin-stream.ts  # BinStream class
├── hash/              # Hashing utilities
│   └── hash-utils.ts  # FNV1, FNV1a, and utility functions
└── index.ts           # Main exports
```

## Components and Interfaces

### 1. Binary Stream Component (stream/bin-stream.ts)

**Purpose**: Handle all binary file I/O operations with exact Python compatibility.

**Key Features**:
- Little-endian binary reading/writing
- Support for all primitive types (bool, int8-64, uint8-64, float32/64)
- Complex type support (Vector, Quaternion, Matrix4)
- String handling with various encodings
- Stream positioning and padding

**Critical Implementation Details**:
- Must use Node.js Buffer for binary operations
- Endianness must match Python struct module exactly
- String encoding/decoding must preserve character sets
- Error handling for malformed data

### 2. Mathematical Structures Component (structures/)

**Purpose**: Provide identical mathematical operations and data structures.

**Vector Class**:
- Support for 2D, 3D, and 4D vectors
- Linear interpolation (lerp) with identical algorithm
- JSON serialization matching Python format
- String representation with 4 decimal places

**Quaternion Class**:
- Spherical linear interpolation (slerp) with exact algorithm
- Mathematical operations (multiplication, etc.)
- Normalization and conversion operations

**Matrix4 Class**:
- 4x4 matrix operations
- Matrix multiplication
- Inverse calculation with identical algorithm
- Decomposition into translation, rotation, scale
- Support for transformation operations

### 3. Hash Utilities Component (hash/hash-utils.ts)

**Purpose**: Provide identical hashing functions for file names and data.

**Key Functions**:
- FNV1 and FNV1a hash implementations
- name_to_hex conversion functions
- CACHED_BIN_HASHES equivalent functionality
- Hash table lookup utilities

### 4. File Format Components (formats/)

Each file format component follows the same pattern:

**Class Structure**:
- Main class (e.g., SKL, BIN, WAD) with identical properties
- Supporting classes (e.g., SKLJoint, BINEntry) with same structure
- Enum types (e.g., BINType, SOFlag) with identical values

**Methods**:
- `read(path, raw?)`: Parse file from path or buffer
- `write(path)`: Write to file
- `__json__()` equivalent: JSON serialization
- Static helper methods as needed

**Critical Requirements**:
- Binary parsing must produce identical object structures
- Property names and types must match exactly
- Serialization output must be byte-for-byte identical

### 5. Core Utilities Component (core/)

**JSON Encoder**:
- PRFEncoder equivalent for consistent JSON output
- Handle special types (bytes, custom objects)
- Maintain formatting compatibility

**Convenience Functions**:
- read_* functions for each format
- write_* functions for each format
- Identical parameter handling and return types

## Data Models

### Primary Data Models

Each file format has its own data model that must be preserved exactly:

1. **SKL (Skeleton)**:
   - SKL class with joints, influences, metadata
   - SKLJoint class with transformation matrices
   - Support for different SKL versions

2. **BIN (Binary Properties)**:
   - BIN class with entries and patches
   - BINEntry with type system and value handling
   - BINType enum with all supported types
   - Complex type handling (lists, maps, pointers)

3. **WAD (Archive)**:
   - WAD class with chunks and compression
   - WADChunk with file entries
   - Compression type handling

4. **And 8 more formats** with similar complexity

### Type System Integration

**TypeScript Enhancements**:
- Generic types for collections
- Union types for optional properties
- Interface definitions for complex structures
- Type guards for runtime validation

**Compatibility Layer**:
- Optional properties using `?` syntax
- Default values matching Python behavior
- Type coercion where necessary for API compatibility

## Error Handling

### Error Strategy

1. **Identical Error Types**: Match Python exception types with TypeScript Error subclasses
2. **Error Messages**: Preserve exact error message formatting
3. **Error Conditions**: Trigger errors under identical circumstances
4. **Graceful Degradation**: Handle edge cases the same way as Python

### Implementation Approach

```typescript
class BINParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BINParseError';
  }
}
```

## Testing Strategy

### Quality Control Approach

Each conversion task includes a mandatory quality control subtask:

1. **Structural Validation**: Verify all classes, methods, and properties exist
2. **Behavioral Testing**: Compare outputs between Python and TypeScript versions
3. **Edge Case Testing**: Test error conditions and boundary cases
4. **Performance Validation**: Ensure reasonable performance characteristics

### Test Data Strategy

1. **Reference Files**: Use actual League of Legends files for testing
2. **Round-trip Testing**: Parse → modify → write → parse again
3. **Cross-validation**: Compare Python and TypeScript outputs directly
4. **Binary Comparison**: Verify byte-for-byte output matching

### Automated Testing

```typescript
describe('SKL Format', () => {
  it('should parse identically to Python', () => {
    const pythonOutput = loadPythonReference('test.skl');
    const tsOutput = readSkl('test.skl');
    expect(tsOutput).toEqual(pythonOutput);
  });
});
```

## Implementation Phases

### Phase 1: Core Infrastructure
- Complete BinStream implementation
- Finalize mathematical structures
- Implement hash utilities
- Set up JSON encoding

### Phase 2: Simple Formats
- Complete RST (string tables)
- Complete TEX (textures)
- Validate basic parsing pipeline

### Phase 3: Complex Formats
- Complete BIN (most complex)
- Complete WAD (archive handling)
- Complete SKL/SKN (3D data)

### Phase 4: Audio Formats
- Complete BNK/WPK (audio files)
- Handle binary audio data

### Phase 5: Geometry Formats
- Complete SO (static objects)
- Complete ANM (animations)
- Complete MAPGEO (map geometry)

### Phase 6: Integration & Validation
- Complete convenience functions
- Final quality control pass
- Performance optimization

## Quality Control Integration

### Per-Task Quality Control

After each format conversion:

1. **API Surface Check**: Verify all public methods and properties
2. **Type Compatibility**: Ensure TypeScript types match Python behavior
3. **Functional Testing**: Test with real game files
4. **Output Validation**: Compare serialized output with Python
5. **Edge Case Coverage**: Test error conditions and malformed data

### Continuous Validation

- Automated tests run after each change
- Reference data comparison for regression detection
- Performance benchmarking to ensure reasonable speed
- Memory usage monitoring for large files

This design ensures a complete, accurate, and maintainable TypeScript port of the pyritofile library while providing the quality assurance needed for a 1:1 conversion.