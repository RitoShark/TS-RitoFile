# Implementation Plan

- [x] 1. Fix BinStream core functionality





  - Add missing methods pad(), end(), and readMtx4() to match Python implementation
  - Fix constructor to properly handle Buffer type checking and ArrayBuffer conversion
  - Ensure all stream operations work consistently across Node.js and browser environments
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 2. Resolve error class export conflicts





  - Remove duplicate error class definitions from src/types/common.ts
  - Ensure error classes are only exported from src/errors.ts
  - Fix WrongFileSignatureError constructor to accept string parameters like Python version
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 3. Fix format class method signatures and types





- [x] 3.1 Fix SO class method signatures


  - Update readSCO and readSCB methods to accept proper parameter types
  - Fix writeSCO and writeSCB return types to match Python implementation
  - Ensure method names match Python (readSCO vs read_sco)
  - _Requirements: 2.2, 2.3, 5.1, 5.2_


- [x] 3.2 Fix MAPGEO class issues

  - Add missing pad() method calls or implement pad() method in BinStream
  - Fix readMtx4() method calls to use readMat4() or implement readMtx4() alias
  - Fix write method to accept version parameter like Python implementation
  - Resolve implicit any type issues in vertex description handling
  - _Requirements: 2.2, 2.3, 4.4, 5.1, 5.2_

- [x] 3.3 Fix BNK and WPK array type issues


  - Update write methods to accept Uint8Array[] instead of ArrayBuffer[]
  - Ensure parameter types match the actual usage in the methods
  - Fix any type conversion issues between ArrayBuffer and Uint8Array
  - _Requirements: 2.2, 2.3, 5.1, 5.2_

- [x] 3.4 Fix BIN class helper access issue


  - Make BINHelper.legacyRead property public or provide proper accessor method
  - Ensure the property can be set from external code as needed
  - Maintain compatibility with Python implementation behavior
  - _Requirements: 2.2, 2.3, 5.1, 5.2_

- [x] 4. Fix struct class type safety issues





  - Fix Matrix4 decompose method to handle undefined scale.z values
  - Add proper null checks and default values for optional Vector properties
  - Ensure all mathematical operations handle undefined values correctly
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 5. Fix SKL class compilation errors





  - Update WrongFileSignatureError constructor calls to use correct parameter types
  - Fix parent joint access to handle undefined values safely
  - Ensure all joint operations have proper null checking
  - _Requirements: 2.2, 2.3, 7.1, 7.2_

- [x] 6. Clean up main index.ts exports





  - Remove duplicate exports that cause naming conflicts
  - Ensure all convenience functions have correct parameter and return types
  - Fix method calls to use correct signatures (readSCO vs readSco)
  - Update function implementations to match Python module-level functions
  - _Requirements: 2.1, 2.2, 2.3, 5.1, 5.2_

- [x] 7. Verify build and fix remaining issues

















  - Run TypeScript compilation and fix any remaining type errors
  - Ensure all modules can be imported without conflicts
  - Test that both CommonJS and ESM builds work correctly
  - Validate that the library can be used in both Node.js and browser environments
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3_

- [x] 8. Validate JSON serialization compatibility





  - Test PRFEncoder output against Python PRFEncoder
  - Ensure binary data is encoded as hex strings consistently
  - Verify writeJson and toJson functions produce identical output to Python
  - Test all supported file format classes for JSON serialization
  - _Requirements: 6.1, 6.2, 6.3, 6.4_