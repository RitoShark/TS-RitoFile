# Requirements Document

## Introduction

This project involves creating a complete 1:1 TypeScript port of the Python pyritofile library. The pyritofile library is a comprehensive tool for reading and writing League of Legends game file formats including SKL, SKN, SO, ANM, MAPGEO, BIN, BNK, WPK, TEX, WAD, and RST files. The TypeScript version must maintain identical functionality, API surface, algorithms, and behavior while adapting to TypeScript's type system and JavaScript runtime environment.

## Requirements

### Requirement 1

**User Story:** As a TypeScript developer, I want to use the same file format parsing capabilities as the Python version, so that I can work with League of Legends game files in JavaScript/TypeScript environments.

#### Acceptance Criteria

1. WHEN I import the TypeScript library THEN I SHALL have access to all the same classes and functions as the Python version
2. WHEN I call any function with the same parameters as Python THEN I SHALL get equivalent results
3. WHEN I parse a file using the TypeScript version THEN the output SHALL be structurally identical to the Python version
4. WHEN I serialize data back to files THEN the binary output SHALL be byte-for-byte identical to the Python version

### Requirement 2

**User Story:** As a developer, I want comprehensive binary stream handling capabilities, so that I can read and write complex binary file formats accurately.

#### Acceptance Criteria

1. WHEN I use the BinStream class THEN I SHALL have all the same read/write methods as the Python version
2. WHEN I read primitive types (integers, floats, booleans) THEN the endianness and byte ordering SHALL match Python exactly
3. WHEN I read complex types (vectors, quaternions, matrices) THEN the mathematical operations SHALL produce identical results
4. WHEN I handle string encoding/decoding THEN the character encoding SHALL be preserved correctly

### Requirement 3

**User Story:** As a developer, I want identical mathematical structures and operations, so that geometric calculations produce the same results as the Python version.

#### Acceptance Criteria

1. WHEN I use Vector, Quaternion, or Matrix4 classes THEN all mathematical operations SHALL produce identical results to Python
2. WHEN I perform interpolation operations (lerp, slerp) THEN the algorithms SHALL match Python implementation exactly
3. WHEN I decompose matrices THEN the translation, rotation, and scale components SHALL be identical
4. WHEN I serialize mathematical objects to JSON THEN the format SHALL match Python's JSONEncoder output

### Requirement 4

**User Story:** As a developer, I want all file format parsers to work identically, so that I can process the same files with the same results across languages.

#### Acceptance Criteria

1. WHEN I parse any supported file format THEN the resulting object structure SHALL be identical to Python
2. WHEN I access properties on parsed objects THEN the property names and values SHALL match exactly
3. WHEN I modify parsed objects and write them back THEN the output files SHALL be functionally equivalent
4. WHEN I use convenience functions (read_skl, write_bin, etc.) THEN they SHALL behave identically to Python

### Requirement 5

**User Story:** As a developer, I want proper TypeScript type definitions, so that I can benefit from static type checking while maintaining API compatibility.

#### Acceptance Criteria

1. WHEN I use the library in TypeScript THEN I SHALL have complete type definitions for all classes and methods
2. WHEN I pass incorrect types to methods THEN TypeScript SHALL provide compile-time errors
3. WHEN I access object properties THEN TypeScript SHALL provide accurate autocompletion
4. WHEN I use generic types THEN they SHALL be properly constrained and inferred

### Requirement 6

**User Story:** As a developer, I want comprehensive quality control validation using actual game files, so that I can be confident the conversion is accurate and complete.

#### Acceptance Criteria

1. WHEN I complete each conversion task THEN I SHALL test with actual game files from the test-files folder
2. WHEN I parse game files with TypeScript THEN the output SHALL match Python's output exactly
3. WHEN I compare Python and TypeScript outputs on real files THEN they SHALL be structurally and functionally identical
4. WHEN I test with files like ashe_skin63.skl, ashe_skin63.skn, and SirDexal-Archer-Ashe-Custom-Root.bin THEN both versions SHALL produce identical results

### Requirement 7

**User Story:** As a developer, I want proper error handling and edge case management, so that the TypeScript version is as robust as the Python version.

#### Acceptance Criteria

1. WHEN invalid data is encountered THEN the TypeScript version SHALL throw equivalent errors to Python
2. WHEN file I/O operations fail THEN error messages SHALL be informative and consistent
3. WHEN parsing malformed files THEN the behavior SHALL match Python's error handling
4. WHEN memory or performance constraints are hit THEN the library SHALL degrade gracefully

### Requirement 8

**User Story:** As a developer, I want the same hashing and utility functions, so that I can perform identical operations on file names and data.

#### Acceptance Criteria

1. WHEN I use hash functions (bin_hash, wad_hash) THEN the output SHALL be identical to Python
2. WHEN I use utility functions (guess_extension, name_to_hex) THEN the behavior SHALL match exactly
3. WHEN I use the CACHED_BIN_HASHES functionality THEN caching behavior SHALL be equivalent
4. WHEN I serialize objects to JSON THEN the PRFEncoder behavior SHALL be replicated exactly