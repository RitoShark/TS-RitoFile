/**
 * Basic Usage Examples
 * 
 * This example demonstrates basic file reading operations using the Python-compatible API.
 * All examples show identical usage patterns to Python pyritofile.
 */

import { 
  read_skn, read_skl, read_bin, read_wad, 
  write_json, to_json,
  SKN, SKL, BIN, WAD 
} from '../src/index';

// Example file paths (replace with actual file paths)
const SKN_FILE = 'test_files/champion.skn';
const SKL_FILE = 'test_files/champion.skl';
const BIN_FILE = 'test_files/data.bin';
const WAD_FILE = 'test_files/archive.wad';

/**
 * Example 1: Reading SKN files (Python-compatible)
 */
function readSknExample() {
  console.log('=== SKN File Reading Example ===');
  
  try {
    // Method 1: Using convenience function (identical to Python)
    const skn = read_skn(SKN_FILE);
    
    // Method 2: Using class directly (identical to Python)
    const skn2 = new SKN();
    skn2.read(SKN_FILE);
    
    // Access properties using Python names
    console.log(`Signature: ${skn.signature}`);
    console.log(`Version: ${skn.version}`);
    console.log(`Vertex count: ${skn.vertices.length}`);
    console.log(`Vertex type: ${skn.vertex_type}`);        // Python: vertex_type
    console.log(`Vertex size: ${skn.vertex_size}`);        // Python: vertex_size
    console.log(`Bounding box: ${skn.bounding_box}`);      // Python: bounding_box
    console.log(`Bounding sphere: ${skn.bounding_sphere}`); // Python: bounding_sphere
    
    // Process submeshes (identical to Python)
    console.log(`Submeshes: ${skn.submeshes.length}`);
    skn.submeshes.forEach((submesh, i) => {
      console.log(`  Submesh ${i}:`);
      console.log(`    Name: ${submesh.name}`);
      console.log(`    Vertex start: ${submesh.vertex_start}`);    // Python: vertex_start
      console.log(`    Vertex count: ${submesh.vertex_count}`);    // Python: vertex_count
      console.log(`    Index start: ${submesh.index_start}`);      // Python: index_start
      console.log(`    Index count: ${submesh.index_count}`);      // Python: index_count
      console.log(`    Bin hash: ${submesh.bin_hash}`);            // Python: bin_hash
    });
    
    // Export to JSON (identical output to Python)
    const jsonString = to_json(skn);
    console.log('JSON export successful');
    
    // Write to file (Node.js only)
    if (typeof require !== 'undefined') {
      write_json('output/champion.json', skn);
      console.log('JSON file written');
    }
    
  } catch (error) {
    console.error('Error reading SKN file:', error);
  }
}

/**
 * Example 2: Reading SKL files (Python-compatible)
 */
function readSklExample() {
  console.log('\n=== SKL File Reading Example ===');
  
  try {
    // Read skeleton file (identical to Python)
    const skl = read_skl(SKL_FILE);
    
    console.log(`Signature: ${skl.signature}`);
    console.log(`Version: ${skl.version}`);
    console.log(`Joint count: ${skl.joints.length}`);
    
    // Process joints (identical to Python)
    skl.joints.forEach((joint, i) => {
      console.log(`  Joint ${i}:`);
      console.log(`    Name: ${joint.name}`);
      console.log(`    Parent: ${joint.parent}`);
      console.log(`    Hash: ${joint.hash}`);
      console.log(`    Radius: ${joint.radius}`);
      // Transform matrices are available as Matrix4 objects
      console.log(`    Has local transform: ${joint.localTransform !== undefined}`);
      console.log(`    Has global transform: ${joint.globalTransform !== undefined}`);
    });
    
  } catch (error) {
    console.error('Error reading SKL file:', error);
  }
}

/**
 * Example 3: Reading BIN files (Python-compatible)
 */
function readBinExample() {
  console.log('\n=== BIN File Reading Example ===');
  
  try {
    // Read binary data file (identical to Python)
    const bin = read_bin(BIN_FILE);
    
    // Access enhanced metadata (new in Python-compatible version)
    console.log(`Signature: ${bin.signature}`);    // 'PROP' or 'PTCH'
    console.log(`Version: ${bin.version}`);
    console.log(`Is patch: ${bin.isPatch}`);       // true for PTCH files
    console.log(`Links: ${bin.links.length}`);
    console.log(`Entries: ${bin.entries.length}`);
    console.log(`Patches: ${bin.patches.length}`); // For PTCH files
    
    // Process entries (identical to Python)
    bin.entries.slice(0, 5).forEach((entry, i) => { // Show first 5 entries
      console.log(`  Entry ${i}:`);
      console.log(`    Path: ${entry.path}`);
      console.log(`    Type: ${entry.type}`);
      console.log(`    Value type: ${typeof entry.value}`);
    });
    
    // Process patches if available (identical to Python)
    if (bin.patches.length > 0) {
      console.log('Patch entries:');
      bin.patches.slice(0, 3).forEach((patch, i) => {
        console.log(`  Patch ${i}:`);
        console.log(`    Path: ${patch.path}`);
        console.log(`    Value type: ${typeof patch.value}`);
      });
    }
    
  } catch (error) {
    console.error('Error reading BIN file:', error);
  }
}

/**
 * Example 4: Reading WAD files (Python-compatible)
 */
function readWadExample() {
  console.log('\n=== WAD File Reading Example ===');
  
  try {
    // Read WAD archive (identical to Python)
    const wad = read_wad(WAD_FILE);
    
    // Access enhanced metadata (new in Python-compatible version)
    console.log(`Signature: ${wad.signature}`);    // 'RW'
    console.log(`Version: ${wad.version}`);        // e.g., 3.3
    console.log(`Chunks: ${wad.chunks.length}`);
    
    // Process chunks (identical to Python)
    console.log('First 5 chunks:');
    wad.chunks.slice(0, 5).forEach((chunk, i) => {
      console.log(`  Chunk ${i}:`);
      console.log(`    Hash: ${chunk.hash}`);
      console.log(`    Extension: ${chunk.extension}`);
      console.log(`    Compressed size: ${chunk.compressedSize}`);
      console.log(`    Decompressed size: ${chunk.decompressedSize}`);
      console.log(`    Compression type: ${chunk.compressionType}`);
      console.log(`    Duplicated: ${chunk.duplicated}`);
      
      // Check compression support (identical to Python)
      const isSupported = chunk.isCompressionSupported(chunk.compressionType!);
      if (!isSupported) {
        const requirements = chunk.getCompressionRequirements(chunk.compressionType!);
        console.log(`    ⚠️  Unsupported compression: ${requirements}`);
      } else {
        console.log(`    ✅ Compression supported`);
      }
    });
    
    // Example of reading chunk data on demand (identical to Python)
    if (wad.chunks.length > 0) {
      console.log('\nReading first chunk data:');
      const stream = wad.stream(WAD_FILE, 'r');
      const firstChunk = wad.chunks[0];
      
      try {
        firstChunk.read_data(stream);  // Python: read_data
        console.log(`Chunk data loaded: ${firstChunk.data?.length} bytes`);
        
        // Free memory after processing (identical to Python)
        firstChunk.free_data();        // Python: free_data
        console.log('Chunk data freed');
      } catch (error) {
        console.error('Error reading chunk data:', error);
      } finally {
        stream.close();
      }
    }
    
  } catch (error) {
    console.error('Error reading WAD file:', error);
  }
}

/**
 * Example 5: Working with ArrayBuffers (Browser/Node.js)
 */
function arrayBufferExample() {
  console.log('\n=== ArrayBuffer Example ===');
  
  // Simulate reading file as ArrayBuffer (browser scenario)
  if (typeof require !== 'undefined') {
    try {
      const fs = require('fs');
      const buffer = fs.readFileSync(SKN_FILE);
      const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
      
      // Read from ArrayBuffer (identical to Python with bytes)
      const skn = read_skn('', arrayBuffer);  // Empty path, data from ArrayBuffer
      
      console.log(`Loaded from ArrayBuffer: ${skn.vertices.length} vertices`);
      
    } catch (error) {
      console.error('ArrayBuffer example failed:', error);
    }
  } else {
    console.log('ArrayBuffer example (browser usage):');
    console.log(`
// In browser:
const fileInput = document.getElementById('file');
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  const arrayBuffer = await file.arrayBuffer();
  const skn = read_skn('', arrayBuffer);  // Identical to Python
  console.log(skn.toJSON());
});
    `);
  }
}

/**
 * Run all examples
 */
function runAllExamples() {
  console.log('🚀 Running Basic Usage Examples');
  console.log('📝 All examples use Python-compatible API');
  console.log('=' .repeat(50));
  
  // Note: These examples assume test files exist
  // In a real scenario, you would have actual game files
  console.log('⚠️  Note: Examples assume test files exist in test_files/ directory');
  console.log('   Replace file paths with actual League of Legends game files');
  console.log('');
  
  try {
    readSknExample();
    readSklExample();
    readBinExample();
    readWadExample();
    arrayBufferExample();
    
    console.log('\n✅ All examples completed successfully!');
    console.log('📚 See other example files for more advanced usage');
    
  } catch (error) {
    console.error('❌ Example failed:', error);
    console.log('💡 Make sure test files exist or update file paths');
  }
}

// Run examples if this file is executed directly
if (require.main === module) {
  runAllExamples();
}

export {
  readSknExample,
  readSklExample,
  readBinExample,
  readWadExample,
  arrayBufferExample,
  runAllExamples
};