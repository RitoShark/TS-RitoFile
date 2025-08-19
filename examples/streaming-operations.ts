/**
 * Streaming Operations Examples
 * 
 * This example demonstrates memory-efficient streaming operations for large files.
 * Shows identical usage patterns to Python pyritofile.
 */

import { 
  WAD, BIN, SKN,
  read_wad, read_bin,
  BinStream,
  WADCompressionType
} from '../src/index';

/**
 * Example 1: Basic Streaming Operations (Identical Python/TypeScript)
 */
function basicStreamingExample() {
  console.log('=== Basic Streaming Operations Example ===');
  
  console.log(`
Python Code:
-----------
from pyritofile import WAD

# Read WAD metadata only (doesn't load chunk data)
wad = WAD()
wad.read('large_archive.wad')  # Only loads metadata

# Create stream for reading chunk data on demand
stream = wad.stream('large_archive.wad', 'r')

for chunk in wad.chunks:
    # Load chunk data only when needed
    chunk.read_data(stream)
    
    # Process chunk data...
    print(f"Processing {chunk.extension} file: {len(chunk.data)} bytes")
    
    # Free memory immediately after processing
    chunk.free_data()

stream.close()

TypeScript Code (Identical):
---------------------------
import { WAD } from 'ts-ritofile';

// Read WAD metadata only (identical)
const wad = new WAD();
wad.read('large_archive.wad');  // Only loads metadata

// Create stream for reading chunk data on demand (identical)
const stream = wad.stream('large_archive.wad', 'r');

wad.chunks.forEach(chunk => {
    // Load chunk data only when needed (identical)
    chunk.read_data(stream);
    
    // Process chunk data...
    console.log(\`Processing \${chunk.extension} file: \${chunk.data?.length} bytes\`);
    
    // Free memory immediately after processing (identical)
    chunk.free_data();
});

stream.close();
  `);
}

/**
 * Example 2: Memory-Efficient WAD Processing
 */
function memoryEfficientWadProcessingExample() {
  console.log('\n=== Memory-Efficient WAD Processing Example ===');
  
  // Simulate a large WAD file processing scenario
  console.log('Simulating large WAD file processing...');
  
  try {
    // This would work with a real WAD file
    const wadFile = 'test_files/large_archive.wad';
    
    console.log(`
Processing Strategy:
1. Load only metadata initially
2. Process chunks one by one
3. Free memory after each chunk
4. Track memory usage

Example Implementation:
    `);
    
    console.log(`
// Memory-efficient processing
function processLargeWad(wadPath: string) {
    const wad = new WAD();
    wad.read(wadPath);  // Only metadata loaded
    
    console.log(\`WAD contains \${wad.chunks.length} chunks\`);
    
    const stream = wad.stream(wadPath, 'r');
    let processedCount = 0;
    let totalBytes = 0;
    
    for (const chunk of wad.chunks) {
        // Check if we can handle this compression type
        if (!chunk.isCompressionSupported(chunk.compression_type!)) {
            console.warn(\`Skipping unsupported compression: \${chunk.compression_type}\`);
            continue;
        }
        
        // Load chunk data (memory allocated here)
        chunk.read_data(stream);
        
        // Process the chunk
        if (chunk.data) {
            totalBytes += chunk.data.length;
            
            // Your processing logic here...
            // e.g., extract files, convert formats, etc.
            
            processedCount++;
        }
        
        // Free memory immediately (important for large files)
        chunk.free_data();
        
        // Optional: Progress reporting
        if (processedCount % 100 === 0) {
            console.log(\`Processed \${processedCount} chunks...\`);
        }
    }
    
    stream.close();
    
    console.log(\`Completed: \${processedCount} chunks, \${totalBytes} bytes total\`);
}
    `);
    
  } catch (error) {
    console.log('Note: This example requires actual WAD files to demonstrate');
  }
}

/**
 * Example 3: Streaming with Compression Support Detection
 */
function compressionSupportExample() {
  console.log('\n=== Compression Support Detection Example ===');
  
  console.log(`
Python Code:
-----------
# Check compression support before processing
for chunk in wad.chunks:
    if chunk.is_compression_supported(chunk.compression_type):
        chunk.read_data(stream)
        # Process chunk...
        chunk.free_data()
    else:
        requirements = chunk.get_compression_requirements(chunk.compression_type)
        print(f"Unsupported: {requirements}")

TypeScript Code (Identical):
---------------------------
// Check compression support before processing (identical)
wad.chunks.forEach(chunk => {
    if (chunk.isCompressionSupported(chunk.compression_type!)) {
        chunk.read_data(stream);
        // Process chunk...
        chunk.free_data();
    } else {
        const requirements = chunk.getCompressionRequirements(chunk.compression_type!);
        console.log(\`Unsupported: \${requirements}\`);
    }
});
  `);
  
  // Demonstrate compression type handling
  console.log('\nCompression Type Support:');
  
  const compressionTypes = [
    { type: WADCompressionType.Raw, name: 'Raw' },
    { type: WADCompressionType.Gzip, name: 'Gzip' },
    { type: WADCompressionType.Zstd, name: 'Zstd' },
    { type: WADCompressionType.ZstdChunked, name: 'ZstdChunked' },
    { type: WADCompressionType.Satellite, name: 'Satellite' }
  ];
  
  // Create a mock chunk to test compression support
  const mockWad = new WAD();
  const mockChunk = new (mockWad.chunks.constructor as any)();
  
  compressionTypes.forEach(({ type, name }) => {
    try {
      const isSupported = mockChunk.isCompressionSupported?.(type) ?? false;
      const requirements = mockChunk.getCompressionRequirements?.(type) ?? 'Unknown';
      
      console.log(`${name} (${type}): ${isSupported ? '✅ Supported' : '❌ Not supported'}`);
      if (!isSupported) {
        console.log(`  Requirements: ${requirements}`);
      }
    } catch (error) {
      console.log(`${name} (${type}): ❓ Unknown`);
    }
  });
}

/**
 * Example 4: BinStream Streaming Operations
 */
function binStreamStreamingExample() {
  console.log('\n=== BinStream Streaming Operations Example ===');
  
  console.log(`
Python Code:
-----------
from pyritofile.stream import BinStream

# Create stream from large data
bs = BinStream(large_data)

# Process data in chunks
while bs.tell() < len(large_data):
    # Read a chunk of data
    chunk_size = min(1024, len(large_data) - bs.tell())
    
    # Read various data types
    if chunk_size >= 4:
        values = bs.read_u32(chunk_size // 4)
        # Process values...
    
    # Move to next chunk
    bs.seek(bs.tell() + chunk_size)

TypeScript Code (Identical):
---------------------------
import { BinStream } from 'ts-ritofile';

// Create stream from large data (identical)
const bs = new BinStream(largeData);

// Process data in chunks (identical)
while (bs.tell() < largeData.byteLength) {
    // Read a chunk of data (identical)
    const chunkSize = Math.min(1024, largeData.byteLength - bs.tell());
    
    // Read various data types (identical)
    if (chunkSize >= 4) {
        const values = bs.read_u32(Math.floor(chunkSize / 4));
        // Process values...
    }
    
    // Move to next chunk (identical)
    bs.seek(bs.tell() + chunkSize);
}
  `);
  
  // Demonstrate with actual data
  console.log('\nActual BinStream Example:');
  
  // Create sample data
  const sampleSize = 1024;
  const sampleData = new ArrayBuffer(sampleSize);
  const view = new DataView(sampleData);
  
  // Fill with sample data
  for (let i = 0; i < sampleSize; i += 4) {
    view.setUint32(i, i / 4, true); // Little endian
  }
  
  const bs = new BinStream(sampleData);
  let chunksProcessed = 0;
  let totalValues = 0;
  
  console.log(`Processing ${sampleSize} bytes in chunks...`);
  
  while (bs.tell() < sampleSize) {
    const chunkSize = Math.min(256, sampleSize - bs.tell());
    
    if (chunkSize >= 4) {
      const values = bs.read_u32(Math.floor(chunkSize / 4));
      totalValues += values.length;
      
      // Show first few values of first chunk
      if (chunksProcessed === 0) {
        console.log(`First chunk values: [${values.slice(0, 4).join(', ')}...]`);
      }
    }
    
    chunksProcessed++;
    
    // Move to next chunk boundary
    const nextPosition = Math.min(bs.tell() + chunkSize, sampleSize);
    bs.seek(nextPosition);
  }
  
  console.log(`Processed ${chunksProcessed} chunks, ${totalValues} values total`);
}

/**
 * Example 5: Streaming File Writing
 */
function streamingFileWritingExample() {
  console.log('\n=== Streaming File Writing Example ===');
  
  console.log(`
Python Code:
-----------
# Create writable stream
bs = BinStream()

# Write data in chunks
for chunk_data in large_dataset:
    bs.write_u32(*chunk_data)
    bs.write_f32(*chunk_data.positions)
    bs.write_s(chunk_data.name, 32)

# Get final data
final_data = bs.getvalue()

TypeScript Code (Identical):
---------------------------
// Create writable stream (identical)
const bs = new BinStream(undefined, true);

// Write data in chunks (identical)
for (const chunkData of largeDataset) {
    bs.write_u32(...chunkData.values);
    bs.write_f32(...chunkData.positions);
    bs.write_s(chunkData.name, 32);
}

// Get final data (identical concept)
const finalData = bs.getBuffer();
  `);
  
  // Demonstrate actual streaming write
  console.log('\nActual Streaming Write Example:');
  
  const bs = new BinStream(undefined, true);
  
  // Simulate writing large dataset in chunks
  const chunkCount = 10;
  const valuesPerChunk = 100;
  
  console.log(`Writing ${chunkCount} chunks of ${valuesPerChunk} values each...`);
  
  for (let chunk = 0; chunk < chunkCount; chunk++) {
    // Generate chunk data
    const values = Array.from({ length: valuesPerChunk }, (_, i) => chunk * valuesPerChunk + i);
    const positions = Array.from({ length: 3 }, (_, i) => chunk + i * 0.1);
    const name = `Chunk_${chunk.toString().padStart(3, '0')}`;
    
    // Write chunk data
    bs.write_u32(...values);
    bs.write_f32(...positions);
    bs.write_s(name, 32);
    
    if (chunk % 3 === 0) {
      console.log(`  Written chunk ${chunk}, stream position: ${bs.tell()}`);
    }
  }
  
  const finalSize = bs.tell();
  console.log(`Final stream size: ${finalSize} bytes`);
  
  // Verify by reading back
  bs.seek(0);
  const firstValues = bs.read_u32(5);
  console.log(`First 5 values read back: [${firstValues.join(', ')}]`);
}

/**
 * Example 6: Memory Usage Monitoring
 */
function memoryUsageMonitoringExample() {
  console.log('\n=== Memory Usage Monitoring Example ===');
  
  console.log(`
Best Practices for Memory Management:

1. Load metadata first, data on demand
2. Process chunks individually
3. Free memory immediately after processing
4. Monitor memory usage in long-running processes
5. Use streaming for large files

Example monitoring code:
  `);
  
  console.log(`
function processWithMemoryMonitoring(wadPath: string) {
    const wad = new WAD();
    wad.read(wadPath);
    
    const stream = wad.stream(wadPath, 'r');
    let peakMemory = 0;
    
    wad.chunks.forEach((chunk, index) => {
        // Load chunk
        chunk.read_data(stream);
        
        // Monitor memory (Node.js)
        if (typeof process !== 'undefined') {
            const memUsage = process.memoryUsage();
            const currentMB = memUsage.heapUsed / 1024 / 1024;
            peakMemory = Math.max(peakMemory, currentMB);
            
            if (index % 100 === 0) {
                console.log(\`Chunk \${index}: \${currentMB.toFixed(1)}MB heap used\`);
            }
        }
        
        // Process chunk...
        
        // Free memory
        chunk.free_data();
    });
    
    stream.close();
    console.log(\`Peak memory usage: \${peakMemory.toFixed(1)}MB\`);
}
  `);
  
  // Show current memory usage if available
  if (typeof process !== 'undefined') {
    const memUsage = process.memoryUsage();
    console.log('\nCurrent Memory Usage:');
    console.log(`  Heap Used: ${(memUsage.heapUsed / 1024 / 1024).toFixed(1)}MB`);
    console.log(`  Heap Total: ${(memUsage.heapTotal / 1024 / 1024).toFixed(1)}MB`);
    console.log(`  External: ${(memUsage.external / 1024 / 1024).toFixed(1)}MB`);
  }
}

/**
 * Example 7: Error Handling in Streaming Operations
 */
function errorHandlingStreamingExample() {
  console.log('\n=== Error Handling in Streaming Operations ===');
  
  console.log(`
Python Code:
-----------
try:
    wad = WAD()
    wad.read('archive.wad')
    stream = wad.stream('archive.wad', 'r')
    
    for chunk in wad.chunks:
        try:
            chunk.read_data(stream)
            # Process chunk...
        except CompressionError as e:
            print(f"Compression error: {e}")
            continue
        except Exception as e:
            print(f"Chunk error: {e}")
            continue
        finally:
            chunk.free_data()
            
finally:
    if 'stream' in locals():
        stream.close()

TypeScript Code (Identical):
---------------------------
try {
    const wad = new WAD();
    wad.read('archive.wad');
    const stream = wad.stream('archive.wad', 'r');
    
    try {
        wad.chunks.forEach(chunk => {
            try {
                chunk.read_data(stream);
                // Process chunk...
            } catch (error) {
                if (error instanceof CompressionError) {
                    console.log(\`Compression error: \${error}\`);
                    return; // Continue to next chunk
                } else {
                    console.log(\`Chunk error: \${error}\`);
                    return; // Continue to next chunk
                }
            } finally {
                chunk.free_data();
            }
        });
    } finally {
        stream.close();
    }
} catch (error) {
    console.error('WAD processing error:', error);
}
  `);
}

/**
 * Run all streaming operations examples
 */
function runAllStreamingExamples() {
  console.log('🌊 Streaming Operations Examples');
  console.log('💾 Demonstrating memory-efficient file processing');
  console.log('=' .repeat(60));
  
  basicStreamingExample();
  memoryEfficientWadProcessingExample();
  compressionSupportExample();
  binStreamStreamingExample();
  streamingFileWritingExample();
  memoryUsageMonitoringExample();
  errorHandlingStreamingExample();
  
  console.log('\n✅ All streaming examples completed!');
  console.log('💡 Key takeaways:');
  console.log('   • Load metadata first, data on demand');
  console.log('   • Process chunks individually to minimize memory usage');
  console.log('   • Free memory immediately after processing');
  console.log('   • Check compression support before reading');
  console.log('   • Use proper error handling for robust processing');
  console.log('   • Monitor memory usage in long-running processes');
}

// Run examples if this file is executed directly
if (require.main === module) {
  runAllStreamingExamples();
}

export {
  basicStreamingExample,
  memoryEfficientWadProcessingExample,
  compressionSupportExample,
  binStreamStreamingExample,
  streamingFileWritingExample,
  memoryUsageMonitoringExample,
  errorHandlingStreamingExample,
  runAllStreamingExamples
};