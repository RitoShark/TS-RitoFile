# Requirements Document

## Introduction

The TypeScript library pyritofile is a port of a Python library for reading and manipulating League of Legends game files. The TypeScript version currently has build errors and missing functionality that need to be fixed by referencing the Python implementation. The library should provide the same API and functionality as the Python version while being properly typed and buildable.

## Requirements

### Requirement 1

**User Story:** As a developer, I want the TypeScript library to build successfully without any compilation errors, so that I can use it in my projects.

#### Acceptance Criteria

1. WHEN the build command is executed THEN the TypeScript compiler SHALL complete without any type errors
2. WHEN the build command is executed THEN all output files SHALL be generated in the dist directory
3. WHEN the build command is executed THEN both CommonJS and ESM modules SHALL be created successfully

### Requirement 2

**User Story:** As a developer, I want the TypeScript library to have the same API surface as the Python library, so that I can port Python code easily.

#### Acceptance Criteria

1. WHEN comparing the TypeScript exports THEN all Python classes SHALL have corresponding TypeScript classes
2. WHEN comparing the TypeScript exports THEN all Python module-level functions SHALL have corresponding TypeScript functions
3. WHEN comparing method signatures THEN TypeScript methods SHALL accept the same parameter types as Python methods
4. WHEN comparing return types THEN TypeScript methods SHALL return equivalent types to Python methods

### Requirement 3

**User Story:** As a developer, I want proper TypeScript type definitions for all classes and methods, so that I get accurate IntelliSense and type checking.

#### Acceptance Criteria

1. WHEN using any exported class THEN all properties SHALL have explicit type annotations
2. WHEN using any exported method THEN all parameters SHALL have explicit type annotations
3. WHEN using any exported method THEN return types SHALL be explicitly defined
4. WHEN importing the library THEN TypeScript SHALL provide accurate autocompletion

### Requirement 4

**User Story:** As a developer, I want the stream handling functionality to work correctly with both Node.js Buffer and browser ArrayBuffer, so that the library works in both environments.

#### Acceptance Criteria

1. WHEN providing an ArrayBuffer to BinStream THEN it SHALL be handled correctly
2. WHEN providing a Node.js Buffer to BinStream THEN it SHALL be handled correctly
3. WHEN using BinStream methods THEN they SHALL work consistently across environments
4. WHEN calling missing methods like pad() or end() THEN they SHALL be implemented and functional

### Requirement 5

**User Story:** As a developer, I want all file format classes to have consistent read/write methods that match the Python implementation, so that I can process files reliably.

#### Acceptance Criteria

1. WHEN calling read methods THEN they SHALL accept both file paths and raw data like the Python version
2. WHEN calling write methods THEN they SHALL return the correct types (void or ArrayBuffer based on raw parameter)
3. WHEN using format-specific methods THEN they SHALL have the same signatures as Python equivalents
4. WHEN handling errors THEN appropriate exceptions SHALL be thrown with meaningful messages

### Requirement 6

**User Story:** As a developer, I want the JSON serialization functionality to work identically to the Python version, so that I can interchange data between Python and TypeScript implementations.

#### Acceptance Criteria

1. WHEN serializing objects to JSON THEN the output format SHALL match the Python PRFEncoder output
2. WHEN handling binary data THEN it SHALL be encoded as hex strings like the Python version
3. WHEN using writeJson function THEN it SHALL create files with the same structure as Python
4. WHEN using toJson function THEN it SHALL return strings identical to Python dumps() output

### Requirement 7

**User Story:** As a developer, I want proper error handling that matches the Python implementation, so that I can handle exceptions consistently.

#### Acceptance Criteria

1. WHEN encountering invalid file signatures THEN WrongFileSignatureError SHALL be thrown with correct parameters
2. WHEN encountering unsupported versions THEN UnsupportedFileVersionError SHALL be thrown
3. WHEN encountering general errors THEN PyritoFileError SHALL be the base exception type
4. WHEN exporting error classes THEN there SHALL be no naming conflicts or duplicate exports