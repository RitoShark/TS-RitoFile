/**
 * Error Handling Examples
 * 
 * This example demonstrates comprehensive error handling patterns.
 * Shows identical error handling to Python pyritofile.
 */

import { 
  read_skn, read_skl, read_bin, read_wad,
  SKN, SKL, BIN, WAD,
  BinStream,
  WrongFileSignatureError,
  UnsupportedFileVersionError,
  // CompressionError,  // Would be imported if available
  // StreamError        // Would be imported if available
} from '../src/index';

/**
 * Example 1: Basic File Reading Error Handling (Identical Python/TypeScript)
 */
function basicFileErrorHandlingExample() {
  console.log('=== Basic File Reading Error Handling ===');
  
  console.log(`
Python Code:
-----------
from pyritofile import read_skn, WrongFileSignatureError, UnsupportedFileVersionError

try:
    skn = read_skn('invalid_file.skn')
except WrongFileSignatureError as e:
    print(f"Wrong signature: expected {e.expected}, got {e.actual}")
except UnsupportedFileVersionError as e:
    print(f"Unsupported version: {e.version}")
except FileNotFoundError as e:
    print(f"File not found: {e}")
except Exception as e:
    print(f"Other error: {e}")

TypeScript Code (Identical):
---------------------------
import { read_skn, WrongFileSignatureError, UnsupportedFileVersionError } from 'ts-ritofile';

try {
    const skn = read_skn('invalid_file.skn');
} catch (error) {
    if (error instanceof WrongFileSignatureError) {
        console.log(\`Wrong signature: expected \${error.expected}, got \${error.actual}\`);
    } else if (error instanceof UnsupportedFileVersionError) {
        console.log(\`Unsupported version: \${error.version}\`);
    } else if (error.code === 'ENOENT') {
        console.log(\`File not found: \${error}\`);
    } else {
        console.log(\`Other error: \${error}\`);
    }
}
  `);
  
  // Demonstrate actual error handling
  console.log('\nActual Error Handling Examples:');
  
  // Test 1: Non-existent file
  try {
    const skn = read_skn('nonexistent_file.skn');
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.log('✅ File not found error handled correctly');
    } else {
      console.log(`❌ Unexpected error: ${error.message}`);
    }
  }
  
  // Test 2: Invalid file (create a fake file with wrong signature)
  try {
    const invalidData = new ArrayBuffer(16);
    const view = new DataView(invalidData);
    view.setUint32(0, 0x12345678, true); // Wrong signature
    
    const skn = read_skn('', invalidData);
  } catch (error: any) {
    if (error instanceof WrongFileSignatureError) {
      console.log('✅ Wrong signature error handled correctly');
      console.log(`   Expected: ${error.expected}, Got: ${error.actual}`);
    } else {
      console.log(`❌ Unexpected error: ${error.message}`);
    }
  }
}

/**
 * Example 2: WAD Compression Error Handling
 */
function wadCompressionErrorHandlingExample() {
  console.log('\n=== WAD Compression Error Handling ===');
  
  console.log(`
Python Code:
-----------
from pyritofile import WAD, CompressionError

try:
    wad = WAD()
    wad.read('archive.wad')
    stream = wad.stream('archive.wad', 'r')
    
    for chunk in wad.chunks:
        try:
            if not chunk.is_compression_supported(chunk.compression_type):
                requirements = chunk.get_compression_requirements(chunk.compression_type)
                print(f"Unsupported compression: {requirements}")
                continue
                
            chunk.read_data(stream)
            # Process chunk...
            
        except CompressionError as e:
            print(f"Compression failed: {e.compression_type}")
            print(f"Install: {e.requirements}")
        except Exception as e:
            print(f"Chunk processing error: {e}")
        finally:
            chunk.free_data()
            
    stream.close()
    
except Exception as e:
    print(f"WAD reading error: {e}")

TypeScript Code (Identical):
---------------------------
import { WAD } from 'ts-ritofile';

try {
    const wad = new WAD();
    wad.read('archive.wad');
    const stream = wad.stream('archive.wad', 'r');
    
    try {
        wad.chunks.forEach(chunk => {
            try {
                if (!chunk.isCompressionSupported(chunk.compression_type!)) {
                    const requirements = chunk.getCompressionRequirements(chunk.compression_type!);
                    console.log(\`Unsupported compression: \${requirements}\`);
                    return;
                }
                
                chunk.read_data(stream);
                // Process chunk...
                
            } catch (error) {
                if (error instanceof CompressionError) {
                    console.log(\`Compression failed: \${error.compression_type}\`);
                    console.log(\`Install: \${error.requirements}\`);
                } else {
                    console.log(\`Chunk processing error: \${error}\`);
                }
            } finally {
                chunk.free_data();
            }
        });
    } finally {
        stream.close();
    }
    
} catch (error) {
    console.log(\`WAD reading error: \${error}\`);
}
  `);
  
  // Demonstrate compression support checking
  console.log('\nCompression Support Checking:');
  
  const compressionTypes = [
    { type: 0, name: 'Raw' },
    { type: 1, name: 'Gzip' },
    { type: 2, name: 'Satellite' },
    { type: 3, name: 'Zstd' },
    { type: 4, name: 'ZstdChunked' }
  ];
  
  // Create mock WAD and chunk for testing
  const mockWad = new WAD();
  
  compressionTypes.forEach(({ type, name }) => {
    console.log(`${name} (${type}): Testing support...`);
    
    // This would be the actual check in a real scenario
    try {
      // Mock compression support check
      let isSupported = false;
      let requirements = 'Unknown requirements';
      
      switch (type) {
        case 0: // Raw
          isSupported = true;
          break;
        case 1: // Gzip
          try {
            require('pako');
            isSupported = true;
          } catch {
            requirements = 'npm install pako @types/pako';
          }
          break;
        case 3: // Zstd
        case 4: // ZstdChunked
          try {
            require('@bokuweb/zstd-wasm');
            isSupported = true;
          } catch {
            requirements = 'npm install @bokuweb/zstd-wasm';
          }
          break;
        case 2: // Satellite
          requirements = 'Not supported (proprietary format)';
          break;
      }
      
      if (isSupported) {
        console.log(`  ✅ Supported`);
      } else {
        console.log(`  ❌ Not supported: ${requirements}`);
      }
      
    } catch (error) {
      console.log(`  ❓ Error checking support: ${error}`);
    }
  });
}

/**
 * Example 3: BinStream Error Handling
 */
function binStreamErrorHandlingExample() {
  console.log('\n=== BinStream Error Handling ===');
  
  console.log(`
Python Code:
-----------
from pyritofile.stream import BinStream, StreamError

try:
    bs = BinStream(data)
    
    # Check bounds before reading
    if bs.tell() + 4 > len(data):
        raise StreamError("Not enough data to read U32")
    
    value = bs.read_u32()[0]
    
except StreamError as e:
    print(f"Stream error: {e.operation}")
except Exception as e:
    print(f"Other stream error: {e}")

TypeScript Code (Identical):
---------------------------
import { BinStream } from 'ts-ritofile';

try {
    const bs = new BinStream(data);
    
    // Check bounds before reading (identical)
    if (bs.tell() + 4 > data.byteLength) {
        throw new StreamError("Not enough data to read U32", "read_u32");
    }
    
    const value = bs.read_u32()[0];
    
} catch (error) {
    if (error instanceof StreamError) {
        console.log(\`Stream error: \${error.operation}\`);
    } else {
        console.log(\`Other stream error: \${error}\`);
    }
}
  `);
  
  // Demonstrate actual stream error handling
  console.log('\nActual Stream Error Handling:');
  
  // Test 1: Reading beyond buffer bounds
  try {
    const smallData = new ArrayBuffer(4);
    const bs = new BinStream(smallData);
    
    // This should work
    const value1 = bs.read_u8()[0];
    console.log(`✅ Read U8: ${value1}`);
    
    // This should fail (trying to read 8 bytes from 4-byte buffer)
    bs.seek(0);
    const values = bs.read_u32(2); // Trying to read 2 U32s (8 bytes total)
    console.log(`❌ Should not reach here: ${values}`);
    
  } catch (error: any) {
    console.log(`✅ Buffer overflow error handled: ${error.message}`);
  }
  
  // Test 2: Invalid seek position
  try {
    const data = new ArrayBuffer(16);
    const bs = new BinStream(data);
    
    bs.seek(-1); // Invalid negative position
    console.log('❌ Should not reach here');
    
  } catch (error: any) {
    console.log(`✅ Invalid seek error handled: ${error.message}`);
  }
  
  // Test 3: Writing to read-only stream
  try {
    const data = new ArrayBuffer(16);
    const bs = new BinStream(data, false); // Read-only
    
    bs.write_u8(42); // Should fail
    console.log('❌ Should not reach here');
    
  } catch (error: any) {
    console.log(`✅ Read-only stream error handled: ${error.message}`);
  }
}

/**
 * Example 4: File Validation and Recovery
 */
function fileValidationAndRecoveryExample() {
  console.log('\n=== File Validation and Recovery ===');
  
  console.log(`
Best Practices for File Validation:

1. Check file size before processing
2. Validate file signatures
3. Verify version compatibility
4. Handle partial/corrupted files gracefully
5. Provide meaningful error messages

Example validation function:
  `);
  
  console.log(`
function validateAndReadSKN(filePath: string): SKN | null {
    try {
        // Step 1: Check file exists and has reasonable size
        if (typeof require !== 'undefined') {
            const fs = require('fs');
            const stats = fs.statSync(filePath);
            
            if (stats.size === 0) {
                throw new Error('File is empty');
            }
            
            if (stats.size < 32) {
                throw new Error('File too small to be valid SKN');
            }
            
            if (stats.size > 100 * 1024 * 1024) { // 100MB
                console.warn('Very large SKN file, processing may be slow');
            }
        }
        
        // Step 2: Try to read the file
        const skn = read_skn(filePath);
        
        // Step 3: Validate basic properties
        if (!skn.signature) {
            throw new Error('Invalid SKN: missing signature');
        }
        
        if (!skn.version) {
            throw new Error('Invalid SKN: missing version');
        }
        
        if (skn.vertices.length === 0) {
            console.warn('SKN file has no vertices');
        }
        
        console.log(\`✅ Valid SKN: \${skn.signature} v\${skn.version}, \${skn.vertices.length} vertices\`);
        return skn;
        
    } catch (error) {
        if (error instanceof WrongFileSignatureError) {
            console.error(\`❌ Not an SKN file: \${error.message}\`);
        } else if (error instanceof UnsupportedFileVersionError) {
            console.error(\`❌ Unsupported SKN version: \${error.version}\`);
        } else {
            console.error(\`❌ Error reading SKN: \${error.message}\`);
        }
        
        return null;
    }
}
  `);
  
  // Demonstrate validation with mock data
  console.log('\nValidation Examples:');
  
  // Test 1: Valid data
  try {
    const validData = new ArrayBuffer(64);
    const view = new DataView(validData);
    
    // Write valid SKN signature and version
    view.setUint32(0, 0x00112233, true); // Mock signature
    view.setUint32(4, 4, true);          // Version 4
    view.setUint32(8, 1, true);          // 1 vertex
    
    console.log('Testing with valid-looking data...');
    // This would work with actual SKN format implementation
    
  } catch (error: any) {
    console.log(`Validation test: ${error.message}`);
  }
  
  // Test 2: File size validation
  const testSizes = [
    { size: 0, description: 'Empty file' },
    { size: 16, description: 'Too small' },
    { size: 1024, description: 'Normal size' },
    { size: 100 * 1024 * 1024, description: 'Very large' }
  ];
  
  testSizes.forEach(({ size, description }) => {
    console.log(`File size ${size} bytes (${description}): ${
      size === 0 ? '❌ Invalid' :
      size < 32 ? '❌ Too small' :
      size > 50 * 1024 * 1024 ? '⚠️  Very large' :
      '✅ OK'
    }`);
  });
}

/**
 * Example 5: Graceful Degradation
 */
function gracefulDegradationExample() {
  console.log('\n=== Graceful Degradation Example ===');
  
  console.log(`
Graceful degradation strategies:

1. Continue processing other files if one fails
2. Extract partial data from corrupted files
3. Provide fallback options for unsupported features
4. Log errors but don't crash the entire process

Example batch processing with error recovery:
  `);
  
  console.log(`
function processBatchFiles(filePaths: string[]) {
    const results = {
        successful: [] as string[],
        failed: [] as { path: string, error: string }[],
        warnings: [] as { path: string, warning: string }[]
    };
    
    filePaths.forEach(filePath => {
        try {
            // Try to process the file
            const data = read_skn(filePath);
            
            // Check for potential issues
            if (data.vertices.length === 0) {
                results.warnings.push({
                    path: filePath,
                    warning: 'File has no vertices'
                });
            }
            
            results.successful.push(filePath);
            
        } catch (error) {
            // Log error but continue with other files
            results.failed.push({
                path: filePath,
                error: error.message
            });
            
            // Try alternative processing if available
            if (error instanceof UnsupportedFileVersionError) {
                console.log(\`Trying legacy reader for \${filePath}...\`);
                // Implement legacy fallback here
            }
        }
    });
    
    // Report results
    console.log(\`Batch processing complete:\`);
    console.log(\`  Successful: \${results.successful.length}\`);
    console.log(\`  Failed: \${results.failed.length}\`);
    console.log(\`  Warnings: \${results.warnings.length}\`);
    
    return results;
}
  `);
  
  // Demonstrate batch processing simulation
  console.log('\nBatch Processing Simulation:');
  
  const mockFiles = [
    'valid_file1.skn',
    'valid_file2.skn',
    'corrupted_file.skn',
    'unsupported_version.skn',
    'valid_file3.skn'
  ];
  
  const results = {
    successful: [] as string[],
    failed: [] as { path: string, error: string }[],
    warnings: [] as { path: string, warning: string }[]
  };
  
  mockFiles.forEach(filePath => {
    try {
      // Simulate different outcomes
      if (filePath.includes('corrupted')) {
        throw new Error('File signature corrupted');
      } else if (filePath.includes('unsupported')) {
        throw new UnsupportedFileVersionError(999);
      } else {
        // Simulate successful processing
        results.successful.push(filePath);
        
        // Simulate warning
        if (filePath.includes('file2')) {
          results.warnings.push({
            path: filePath,
            warning: 'File has unusual vertex count'
          });
        }
      }
      
    } catch (error: any) {
      results.failed.push({
        path: filePath,
        error: error.message
      });
    }
  });
  
  console.log('Batch processing results:');
  console.log(`  ✅ Successful: ${results.successful.length}`);
  console.log(`  ❌ Failed: ${results.failed.length}`);
  console.log(`  ⚠️  Warnings: ${results.warnings.length}`);
  
  if (results.failed.length > 0) {
    console.log('\nFailed files:');
    results.failed.forEach(({ path, error }) => {
      console.log(`  ${path}: ${error}`);
    });
  }
  
  if (results.warnings.length > 0) {
    console.log('\nWarnings:');
    results.warnings.forEach(({ path, warning }) => {
      console.log(`  ${path}: ${warning}`);
    });
  }
}

/**
 * Example 6: Error Logging and Debugging
 */
function errorLoggingExample() {
  console.log('\n=== Error Logging and Debugging ===');
  
  console.log(`
Error logging best practices:

1. Include context information (file path, operation, position)
2. Log stack traces for debugging
3. Categorize errors by severity
4. Provide actionable error messages
5. Include system information when relevant

Example error logger:
  `);
  
  console.log(`
class ErrorLogger {
    static logError(error: Error, context: any = {}) {
        const timestamp = new Date().toISOString();
        const errorInfo = {
            timestamp,
            message: error.message,
            type: error.constructor.name,
            context,
            stack: error.stack
        };
        
        console.error('ERROR:', JSON.stringify(errorInfo, null, 2));
        
        // In production, you might send this to a logging service
        // logger.error(errorInfo);
    }
    
    static logWarning(message: string, context: any = {}) {
        const timestamp = new Date().toISOString();
        console.warn('WARNING:', { timestamp, message, context });
    }
}

// Usage in file processing
try {
    const skn = read_skn(filePath);
} catch (error) {
    ErrorLogger.logError(error, {
        operation: 'read_skn',
        filePath,
        fileSize: fs.statSync(filePath).size,
        nodeVersion: process.version
    });
}
  `);
}

/**
 * Run all error handling examples
 */
function runAllErrorHandlingExamples() {
  console.log('🚨 Error Handling Examples');
  console.log('🛡️  Demonstrating robust error handling patterns');
  console.log('=' .repeat(60));
  
  basicFileErrorHandlingExample();
  wadCompressionErrorHandlingExample();
  binStreamErrorHandlingExample();
  fileValidationAndRecoveryExample();
  gracefulDegradationExample();
  errorLoggingExample();
  
  console.log('\n✅ All error handling examples completed!');
  console.log('💡 Key takeaways:');
  console.log('   • Use specific error types for different failure modes');
  console.log('   • Validate files before processing');
  console.log('   • Handle compression support gracefully');
  console.log('   • Implement graceful degradation for batch processing');
  console.log('   • Log errors with sufficient context for debugging');
  console.log('   • Provide actionable error messages to users');
}

// Run examples if this file is executed directly
if (require.main === module) {
  runAllErrorHandlingExamples();
}

export {
  basicFileErrorHandlingExample,
  wadCompressionErrorHandlingExample,
  binStreamErrorHandlingExample,
  fileValidationAndRecoveryExample,
  gracefulDegradationExample,
  errorLoggingExample,
  runAllErrorHandlingExamples
};