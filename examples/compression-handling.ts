/**
 * Compression Handling Examples
 * 
 * This example demonstrates working with compressed WAD files and handling
 * different compression types. Shows identical usage patterns to Python pyritofile.
 */

import {
    read_wad, write_json,
    WAD, WADChunk, WADCompressionType,
    CompressionError, StreamError
} from '../src/index';

// Example WAD file path (replace with actual file path)
const WAD_FILE = 'test_files/compressed_archive.wad';

/**
 * Example 1: Basic Compression Detection (Identical Python/TypeScript)
 */
function compressionDetectionExample() {
    console.log('=== Compression Detection Example ===');

    console.log(`
Python Code:
-----------
from pyritofile import read_wad, WADCompressionType

# Read WAD file
wad = read_wad('archive.wad')

# Check compression types
for chunk in wad.chunks:
    compression_name = WADCompressionType(chunk.compression_type).name
    is_supported = chunk.is_compression_supported(chunk.compression_type)
    
    print(f"Chunk {chunk.hash}:")
    print(f"  Compression: {compression_name}")
    print(f"  Supported: {is_supported}")
    
    if not is_supported:
        requirements = chunk.get_compression_requirements(chunk.compression_type)
        print(f"  Requirements: {requirements}")

TypeScript Code (Identical):
---------------------------
import { read_wad, WADCompressionType } from 'ts-ritofile';

// Read WAD file (identical)
const wad = read_wad('archive.wad');

// Check compression types (identical)
wad.chunks.forEach(chunk => {
    const compressionName = WADCompressionType[chunk.compression_type!];
    const isSupported = chunk.is_compression_supported(chunk.compression_type!);
    
    console.log(\`Chunk \${chunk.hash}:\`);
    console.log(\`  Compression: \${compressionName}\`);
    console.log(\`  Supported: \${isSupported}\`);
    
    if (!isSupported) {
        const requirements = chunk.get_compression_requirements(chunk.compression_type!);
        console.log(\`  Requirements: \${requirements}\`);
    }
});
  `);

    // Demonstrate actual usage
    try {
        const wad = read_wad(WAD_FILE);

        console.log('Actual Results:');
        console.log(`WAD file contains ${wad.chunks.length} chunks`);

        // Group chunks by compression type
        const compressionStats: Record<string, number> = {};
        const supportedCount = { supported: 0, unsupported: 0 };

        wad.chunks.forEach(chunk => {
            const compressionName = WADCompressionType[chunk.compression_type!] || 'Unknown';
            compressionStats[compressionName] = (compressionStats[compressionName] || 0) + 1;

            const isSupported = chunk.is_compression_supported(chunk.compression_type!);
            if (isSupported) {
                supportedCount.supported++;
            } else {
                supportedCount.unsupported++;
            }
        });

        console.log('\nCompression Statistics:');
        Object.entries(compressionStats).forEach(([type, count]) => {
            console.log(`  ${type}: ${count} chunks`);
        });

        console.log(`\nSupport Status:`);
        console.log(`  Supported: ${supportedCount.supported} chunks`);
        console.log(`  Unsupported: ${supportedCount.unsupported} chunks`);

        // Show first few chunks with details
        console.log('\nFirst 3 chunks:');
        wad.chunks.slice(0, 3).forEach((chunk, i) => {
            const compressionName = WADCompressionType[chunk.compression_type!];
            const isSupported = chunk.is_compression_supported(chunk.compression_type!);

            console.log(`  Chunk ${i + 1}:`);
            console.log(`    Hash: ${chunk.hash}`);
            console.log(`    Extension: ${chunk.extension}`);
            console.log(`    Compression: ${compressionName} (${chunk.compression_type})`);
            console.log(`    Compressed size: ${chunk.compressed_size} bytes`);
            console.log(`    Decompressed size: ${chunk.decompressed_size} bytes`);
            console.log(`    Supported: ${isSupported ? '✅' : '❌'}`);

            if (!isSupported) {
                const requirements = chunk.get_compression_requirements(chunk.compression_type!);
                console.log(`    Requirements: ${requirements}`);
            }
        });

    } catch (error) {
        console.error('Error reading WAD file:', error);
        console.log('💡 Make sure the WAD file exists or update the file path');
    }
}

/**
 * Example 2: Safe Chunk Data Reading with Compression Support
 */
function safeChunkReadingExample() {
    console.log('\n=== Safe Chunk Reading Example ===');

    console.log(`
Python Code:
-----------
# Safe chunk reading with compression support
stream = wad.stream('archive.wad', 'r')

for chunk in wad.chunks:
    if chunk.is_compression_supported(chunk.compression_type):
        try:
            chunk.read_data(stream)
            print(f"Successfully read {len(chunk.data)} bytes")
            
            # Process chunk data here...
            
            # Free memory after processing
            chunk.free_data()
            
        except CompressionError as e:
            print(f"Compression error: {e}")
    else:
        print(f"Skipping unsupported compression: {chunk.compression_type}")

stream.close()

TypeScript Code (Identical):
---------------------------
// Safe chunk reading with compression support (identical)
const stream = wad.stream('archive.wad', 'r');

wad.chunks.forEach(chunk => {
    if (chunk.is_compression_supported(chunk.compression_type!)) {
        try {
            chunk.read_data(stream);
            console.log(\`Successfully read \${chunk.data?.length} bytes\`);
            
            // Process chunk data here...
            
            // Free memory after processing (identical)
            chunk.free_data();
            
        } catch (error) {
            if (error instanceof CompressionError) {
                console.log(\`Compression error: \${error}\`);
            }
        }
    } else {
        console.log(\`Skipping unsupported compression: \${chunk.compression_type}\`);
    }
});

stream.close();
  `);

    // Demonstrate actual usage
    try {
        const wad = read_wad(WAD_FILE);
        const stream = wad.stream(WAD_FILE, 'r');

        console.log('Actual Results:');

        let processedCount = 0;
        let skippedCount = 0;
        let errorCount = 0;

        wad.chunks.slice(0, 10).forEach((chunk, i) => { // Process first 10 chunks
            console.log(`\nProcessing chunk ${i + 1}:`);
            console.log(`  Hash: ${chunk.hash}`);
            console.log(`  Compression: ${WADCompressionType[chunk.compression_type!]}`);

            if (chunk.is_compression_supported(chunk.compression_type!)) {
                try {
                    chunk.read_data(stream);
                    console.log(`  ✅ Successfully read ${chunk.data?.length} bytes`);

                    // Simulate processing
                    if (chunk.data && chunk.data.length > 0) {
                        const firstBytes = Array.from(chunk.data.slice(0, 8))
                            .map(b => b.toString(16).padStart(2, '0').toUpperCase())
                            .join(' ');
                        console.log(`  First bytes: ${firstBytes}`);
                    }

                    // Free memory after processing
                    chunk.free_data();
                    console.log(`  Memory freed`);

                    processedCount++;

                } catch (error) {
                    console.log(`  ❌ Error: ${error}`);
                    errorCount++;
                }
            } else {
                const requirements = chunk.get_compression_requirements(chunk.compression_type!);
                console.log(`  ⚠️  Skipping: ${requirements}`);
                skippedCount++;
            }
        });

        stream.close();

        console.log(`\nProcessing Summary:`);
        console.log(`  Processed: ${processedCount} chunks`);
        console.log(`  Skipped: ${skippedCount} chunks`);
        console.log(`  Errors: ${errorCount} chunks`);

    } catch (error) {
        console.error('Error in safe chunk reading:', error);
    }
}

/**
 * Example 3: Compression Requirements and Installation Guide
 */
function compressionRequirementsExample() {
    console.log('\n=== Compression Requirements Example ===');

    // Simulate different compression types and their requirements
    const compressionTypes = [
        WADCompressionType.Raw,
        WADCompressionType.Gzip,
        WADCompressionType.Zstd,
        WADCompressionType.ZstdChunked,
        WADCompressionType.Satellite
    ];

    console.log('Compression Support Matrix:');
    console.log('Type'.padEnd(15) + 'Supported'.padEnd(12) + 'Requirements');
    console.log('-'.repeat(60));

    compressionTypes.forEach(type => {
        // Create a dummy chunk to test compression support
        const dummyChunk = new WADChunk();
        dummyChunk.compression_type = type;

        const typeName = WADCompressionType[type];
        const isSupported = dummyChunk.is_compression_supported(type);
        const requirements = dummyChunk.get_compression_requirements(type);

        const supportedText = isSupported ? '✅ Yes' : '❌ No';

        console.log(
            typeName.padEnd(15) +
            supportedText.padEnd(12) +
            requirements
        );
    });

    console.log('\nInstallation Commands:');
    console.log('For Gzip support:');
    console.log('  npm install pako @types/pako');
    console.log('');
    console.log('For Zstd support:');
    console.log('  npm install @bokuweb/zstd-wasm');
    console.log('');
    console.log('Note: Raw compression is always supported (no additional dependencies)');
    console.log('Note: Satellite compression is not supported (legacy format)');
}

/**
 * Example 4: Batch Processing with Error Recovery
 */
function batchProcessingExample() {
    console.log('\n=== Batch Processing with Error Recovery ===');

    try {
        const wad = read_wad(WAD_FILE);
        const stream = wad.stream(WAD_FILE, 'r');

        console.log(`Processing ${wad.chunks.length} chunks with error recovery...`);

        const results = {
            processed: [] as WADChunk[],
            skipped: [] as WADChunk[],
            errors: [] as { chunk: WADChunk, error: Error }[]
        };

        wad.chunks.forEach((chunk, i) => {
            try {
                if (chunk.is_compression_supported(chunk.compression_type!)) {
                    // Attempt to read chunk data
                    chunk.read_data(stream);

                    // Simulate processing (validate data)
                    if (chunk.data && chunk.data.length > 0) {
                        // Process the chunk data here...
                        results.processed.push(chunk);

                        // Free memory immediately after processing
                        chunk.free_data();
                    } else {
                        throw new Error('Empty chunk data');
                    }
                } else {
                    results.skipped.push(chunk);
                }
            } catch (error) {
                results.errors.push({ chunk, error: error as Error });
            }

            // Progress indicator
            if ((i + 1) % 100 === 0 || i === wad.chunks.length - 1) {
                const progress = ((i + 1) / wad.chunks.length * 100).toFixed(1);
                console.log(`Progress: ${progress}% (${i + 1}/${wad.chunks.length})`);
            }
        });

        stream.close();

        // Report results
        console.log('\nBatch Processing Results:');
        console.log(`✅ Successfully processed: ${results.processed.length} chunks`);
        console.log(`⚠️  Skipped (unsupported): ${results.skipped.length} chunks`);
        console.log(`❌ Errors: ${results.errors.length} chunks`);

        // Show error details
        if (results.errors.length > 0) {
            console.log('\nError Details:');
            results.errors.slice(0, 5).forEach(({ chunk, error }, i) => {
                console.log(`  Error ${i + 1}: ${chunk.hash}`);
                console.log(`    ${error.message}`);
            });

            if (results.errors.length > 5) {
                console.log(`    ... and ${results.errors.length - 5} more errors`);
            }
        }

        // Show compression statistics
        const compressionStats: Record<string, number> = {};
        results.processed.forEach(chunk => {
            const type = WADCompressionType[chunk.compression_type!];
            compressionStats[type] = (compressionStats[type] || 0) + 1;
        });

        if (Object.keys(compressionStats).length > 0) {
            console.log('\nProcessed by Compression Type:');
            Object.entries(compressionStats).forEach(([type, count]) => {
                console.log(`  ${type}: ${count} chunks`);
            });
        }

    } catch (error) {
        console.error('Error in batch processing:', error);
    }
}

/**
 * Example 5: Memory-Efficient Processing of Large Archives
 */
function memoryEfficientProcessingExample() {
    console.log('\n=== Memory-Efficient Processing Example ===');

    console.log(`
This example shows how to process large WAD archives without loading
all chunk data into memory at once. This is identical to Python behavior.

Python Code:
-----------
# Process chunks one at a time to minimize memory usage
stream = wad.stream('large_archive.wad', 'r')

for chunk in wad.chunks:
    if chunk.is_compression_supported(chunk.compression_type):
        # Load chunk data
        chunk.read_data(stream)
        
        # Process immediately
        process_chunk_data(chunk.data)
        
        # Free memory immediately
        chunk.free_data()
        
        # Chunk data is now None, memory is freed

stream.close()

TypeScript Code (Identical):
---------------------------
// Process chunks one at a time to minimize memory usage (identical)
const stream = wad.stream('large_archive.wad', 'r');

wad.chunks.forEach(chunk => {
    if (chunk.is_compression_supported(chunk.compression_type!)) {
        // Load chunk data (identical)
        chunk.read_data(stream);
        
        // Process immediately (identical)
        processChunkData(chunk.data);
        
        // Free memory immediately (identical)
        chunk.free_data();
        
        // Chunk data is now undefined, memory is freed
    }
});

stream.close();
  `);

    try {
        const wad = read_wad(WAD_FILE);
        const stream = wad.stream(WAD_FILE, 'r');

        console.log('Actual Memory-Efficient Processing:');

        let totalProcessed = 0;
        let totalBytes = 0;

        // Process chunks in batches to demonstrate memory efficiency
        const batchSize = 10;
        for (let i = 0; i < wad.chunks.length; i += batchSize) {
            const batch = wad.chunks.slice(i, i + batchSize);

            console.log(`\nProcessing batch ${Math.floor(i / batchSize) + 1} (chunks ${i + 1}-${Math.min(i + batchSize, wad.chunks.length)})`);

            batch.forEach((chunk, batchIndex) => {
                if (chunk.is_compression_supported(chunk.compression_type!)) {
                    try {
                        // Load chunk data
                        chunk.read_data(stream);

                        if (chunk.data) {
                            // Simulate processing
                            const chunkSize = chunk.data.length;
                            totalBytes += chunkSize;
                            totalProcessed++;

                            console.log(`  Processed chunk ${i + batchIndex + 1}: ${chunkSize} bytes`);

                            // Free memory immediately after processing
                            chunk.free_data();
                        }
                    } catch (error) {
                        console.log(`  Error processing chunk ${i + batchIndex + 1}: ${error}`);
                    }
                }
            });

            // Show memory usage would be constant here since we free data immediately
            console.log(`  Batch complete. Total processed: ${totalProcessed} chunks, ${totalBytes} bytes`);
        }

        stream.close();

        console.log(`\nMemory-Efficient Processing Complete:`);
        console.log(`  Total chunks processed: ${totalProcessed}`);
        console.log(`  Total bytes processed: ${totalBytes.toLocaleString()}`);
        console.log(`  Memory usage: Constant (data freed immediately after processing)`);

    } catch (error) {
        console.error('Error in memory-efficient processing:', error);
    }
}

/**
 * Run all compression handling examples
 */
function runAllCompressionExamples() {
    console.log('🗜️ Compression Handling Examples');
    console.log('📦 Demonstrating WAD compression support');
    console.log('='.repeat(60));

    compressionDetectionExample();
    safeChunkReadingExample();
    compressionRequirementsExample();
    batchProcessingExample();
    memoryEfficientProcessingExample();

    console.log('\n✅ All compression examples completed!');
    console.log('💡 Key takeaways:');
    console.log('   • Always check compression support before reading chunk data');
    console.log('   • Use chunk.read_data() and chunk.free_data() for memory efficiency');
    console.log('   • Handle CompressionError for graceful degradation');
    console.log('   • Install optional dependencies for full compression support');
    console.log('   • Process chunks in batches for large archives');
}

// Helper function for processing chunk data
function processChunkData(data: Uint8Array | undefined): void {
    if (!data) return;

    // Simulate some processing
    // In a real application, you might:
    // - Parse the data based on file extension
    // - Extract embedded files
    // - Convert formats
    // - Validate data integrity
    // etc.
}

// Run examples if this file is executed directly
if (require.main === module) {
    runAllCompressionExamples();
}

export {
    compressionDetectionExample,
    safeChunkReadingExample,
    compressionRequirementsExample,
    batchProcessingExample,
    memoryEfficientProcessingExample,
    runAllCompressionExamples
};