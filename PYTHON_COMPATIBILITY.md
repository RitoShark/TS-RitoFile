# Python Compatibility Examples

This document demonstrates the 1:1 compatibility between Python pyritofile and TypeScript ts-ritofile libraries.

## Basic File Operations

### Reading SKN Files

**Python:**
```python
from pyritofile import read_skn, SKN

# Method 1: Using convenience function
skn = read_skn('champion.skn')

# Method 2: Using class directly
skn = SKN()
skn.read('champion.skn')

# Access properties
print(f"Signature: {skn.signature}")
print(f"Version: {skn.version}")
print(f"Vertex count: {len(skn.vertices)}")
print(f"Vertex type: {skn.vertex_type}")
print(f"Bounding box: {skn.bounding_box}")

# Access submeshes
for i, submesh in enumerate(skn.submeshes):
    print(f"Submesh {i}:")
    print(f"  Name: {submesh.name}")
    print(f"  Vertex start: {submesh.vertex_start}")
    print(f"  Vertex count: {submesh.vertex_count}")
    print(f"  Bin hash: {submesh.bin_hash}")
```

**TypeScript:**
```typescript
import { read_skn, SKN } from 'ts-ritofile';

// Method 1: Using convenience function (identical)
const skn = read_skn('champion.skn');

// Method 2: Using class directly (identical)
const skn2 = new SKN();
skn2.read('champion.skn');

// Access properties (identical names)
console.log(`Signature: ${skn.signature}`);
console.log(`Version: ${skn.version}`);
console.log(`Vertex count: ${skn.vertices.length}`);
console.log(`Vertex type: ${skn.vertex_type}`);
console.log(`Bounding box: ${skn.bounding_box}`);

// Access submeshes (identical)
skn.submeshes.forEach((submesh, i) => {
    console.log(`Submesh ${i}:`);
    console.log(`  Name: ${submesh.name}`);
    console.log(`  Vertex start: ${submesh.vertex_start}`);
    console.log(`  Vertex count: ${submesh.vertex_count}`);
    console.log(`  Bin hash: ${submesh.bin_hash}`);
});
```

### Reading BIN Files

**Python:**
```python
from pyritofile import read_bin, BIN

# Read BIN file
bin_data = read_bin('data.bin')

# Access metadata
print(f"Signature: {bin_data.signature}")  # 'PROP' or 'PTCH'
print(f"Version: {bin_data.version}")
print(f"Is patch: {bin_data.isPatch}")
print(f"Links: {len(bin_data.links)}")
print(f"Entries: {len(bin_data.entries)}")

# Process entries
for entry in bin_data.entries:
    print(f"Path: {entry.path}")
    print(f"Type: {entry.type}")
    print(f"Value: {entry.value}")
```

**TypeScript:**
```typescript
import { read_bin, BIN } from 'ts-ritofile';

// Read BIN file (identical)
const binData = read_bin('data.bin');

// Access metadata (identical)
console.log(`Signature: ${binData.signature}`);  // 'PROP' or 'PTCH'
console.log(`Version: ${binData.version}`);
console.log(`Is patch: ${binData.isPatch}`);
console.log(`Links: ${binData.links.length}`);
console.log(`Entries: ${binData.entries.length}`);

// Process entries (identical)
binData.entries.forEach(entry => {
    console.log(`Path: ${entry.path}`);
    console.log(`Type: ${entry.type}`);
    console.log(`Value: ${entry.value}`);
});
```

### Reading WAD Archives

**Python:**
```python
from pyritofile import read_wad, WAD

# Read WAD archive
wad = read_wad('archive.wad')

# Access metadata
print(f"Signature: {wad.signature}")  # 'RW'
print(f"Version: {wad.version}")      # e.g., 3.3
print(f"Chunks: {len(wad.chunks)}")

# Process chunks with compression support
stream = wad.stream('archive.wad', 'r')
for chunk in wad.chunks:
    print(f"Hash: {chunk.hash}")
    print(f"Extension: {chunk.extension}")
    print(f"Compression: {chunk.compression_type}")
    
    # Check compression support before reading
    if chunk.is_compression_supported(chunk.compression_type):
        # Read chunk data on demand (automatically decompresses)
        chunk.read_data(stream)
        print(f"Data size: {len(chunk.data)} bytes")
        
        # Free memory after processing
        chunk.free_data()
    else:
        requirements = chunk.get_compression_requirements(chunk.compression_type)
        print(f"Unsupported compression: {requirements}")

stream.close()
```

**TypeScript:**
```typescript
import { read_wad, WAD } from 'ts-ritofile';

// Read WAD archive (identical)
const wad = read_wad('archive.wad');

// Access metadata (identical)
console.log(`Signature: ${wad.signature}`);  // 'RW'
console.log(`Version: ${wad.version}`);      // e.g., 3.3
console.log(`Chunks: ${wad.chunks.length}`);

// Process chunks with compression support (identical)
const stream = wad.stream('archive.wad', 'r');
wad.chunks.forEach(chunk => {
    console.log(`Hash: ${chunk.hash}`);
    console.log(`Extension: ${chunk.extension}`);
    console.log(`Compression: ${chunk.compression_type}`);
    
    // Check compression support before reading (identical)
    if (chunk.is_compression_supported(chunk.compression_type!)) {
        // Read chunk data on demand (automatically decompresses, identical)
        chunk.read_data(stream);
        console.log(`Data size: ${chunk.data?.length} bytes`);
        
        // Free memory after processing (identical)
        chunk.free_data();
    } else {
        const requirements = chunk.get_compression_requirements(chunk.compression_type!);
        console.log(`Unsupported compression: ${requirements}`);
    }
});

stream.close();
```

## Binary Stream Operations

### Reading Binary Data

**Python:**
```python
from pyritofile.stream import BinStream

# Create stream from file data
with open('data.bin', 'rb') as f:
    data = f.read()

bs = BinStream(data)

# Read various data types
u8_values = bs.read_u8(4)        # Returns [1, 2, 3, 4]
i16_values = bs.read_i16(2)      # Returns [100, -200]
f32_values = bs.read_f32(3)      # Returns [1.5, 2.5, 3.5]

# Read vectors and matrices
positions = bs.read_vec3(2)      # Returns [Vector(x,y,z), Vector(x,y,z)]
rotations = bs.read_quat(1)      # Returns [Quaternion(x,y,z,w)]
transforms = bs.read_mtx4(1)     # Returns [Matrix4(...)]

# Read strings
text1 = bs.read_s(10)            # Read 10 characters
text2 = bs.read_s_padded(16)     # Read padded string
text3 = bs.read_s_sized16()      # Read length-prefixed string
text4 = bs.read_c_until0()       # Read until null terminator

print(f"Position: {bs.tell()}")
bs.seek(0)  # Reset to beginning
```

**TypeScript:**
```typescript
import { BinStream } from 'ts-ritofile';
import * as fs from 'fs';

// Create stream from file data (identical concept)
const data = fs.readFileSync('data.bin');
const bs = new BinStream(data);

// Read various data types (identical)
const u8Values = bs.read_u8(4);        // Returns [1, 2, 3, 4]
const i16Values = bs.read_i16(2);      // Returns [100, -200]
const f32Values = bs.read_f32(3);      // Returns [1.5, 2.5, 3.5]

// Read vectors and matrices (identical)
const positions = bs.read_vec3(2);     // Returns [Vector(x,y,z), Vector(x,y,z)]
const rotations = bs.read_quat(1);     // Returns [Quaternion(x,y,z,w)]
const transforms = bs.read_mtx4(1);    // Returns [Matrix4(...)]

// Read strings (identical)
const text1 = bs.read_s(10);           // Read 10 characters
const text2 = bs.read_s_padded(16);    // Read padded string
const text3 = bs.read_s_sized16();     // Read length-prefixed string
const text4 = bs.read_c_until0();      // Read until null terminator

console.log(`Position: ${bs.tell()}`);
bs.seek(0);  // Reset to beginning (identical)
```

### Writing Binary Data

**Python:**
```python
from pyritofile.stream import BinStream
from pyritofile.structs import Vector, Quaternion, Matrix4

# Create writable stream
bs = BinStream()

# Write various data types
bs.write_u8(1, 2, 3, 4)
bs.write_i16(100, -200)
bs.write_f32(1.5, 2.5, 3.5)

# Write vectors and matrices
bs.write_vec3(Vector(1, 2, 3), Vector(4, 5, 6))
bs.write_quat(Quaternion(0, 0, 0, 1))
bs.write_mtx4(Matrix4.identity())

# Write strings
bs.write_s("hello", 10)          # Write with padding
bs.write_s_sized16("world")      # Write with length prefix
bs.write_s_padded("test", 8)     # Write with specific padding

# Get the data
data = bs.getvalue()
```

**TypeScript:**
```typescript
import { BinStream, Vector, Quaternion, Matrix4 } from 'ts-ritofile';

// Create writable stream (identical)
const bs = new BinStream(undefined, true);

// Write various data types (identical)
bs.write_u8(1, 2, 3, 4);
bs.write_i16(100, -200);
bs.write_f32(1.5, 2.5, 3.5);

// Write vectors and matrices (identical)
bs.write_vec3(new Vector(1, 2, 3), new Vector(4, 5, 6));
bs.write_quat(new Quaternion(0, 0, 0, 1));
bs.write_mtx4(Matrix4.identity());

// Write strings (identical)
bs.write_s("hello", 10);         // Write with padding
bs.write_s_sized16("world");     // Write with length prefix
bs.write_s_padded("test", 8);    // Write with specific padding

// Get the data (identical concept)
const data = bs.getBuffer();
```

## Hash Functions

### Basic Hash Operations

**Python:**
```python
from pyritofile import bin_hash, wad_hash, FNV1a, Elf

# File-specific hash functions
bin_hash_value = bin_hash('Characters/Ahri/Skins/Base')
wad_hash_value = wad_hash('assets/characters/ahri.skn')

# Raw hash functions
fnv_hash = FNV1a('some_string')
elf_hash = Elf('another_string')

print(f"BIN hash: {bin_hash_value}")
print(f"WAD hash: {wad_hash_value}")
print(f"FNV1a hash: {fnv_hash}")
print(f"Elf hash: {elf_hash}")
```

**TypeScript:**
```typescript
import { bin_hash, wad_hash, FNV1a, Elf } from 'ts-ritofile';

// File-specific hash functions (identical)
const binHashValue = bin_hash('Characters/Ahri/Skins/Base');
const wadHashValue = wad_hash('assets/characters/ahri.skn');

// Raw hash functions (identical)
const fnvHash = FNV1a('some_string');
const elfHash = Elf('another_string');

console.log(`BIN hash: ${binHashValue}`);
console.log(`WAD hash: ${wadHashValue}`);
console.log(`FNV1a hash: ${fnvHash}`);
console.log(`Elf hash: ${elfHash}`);
```

### Hash Caching

**Python:**
```python
from pyritofile import CACHED_BIN_HASHES

# Create hash cache
cache = CACHED_BIN_HASHES()

# First access computes and caches
hash1 = cache['myFile.txt']      # Computes bin_hash('myFile.txt')
hash2 = cache['anotherFile']     # Computes bin_hash('anotherFile')

# Subsequent accesses return cached values
hash3 = cache['myFile.txt']      # Returns cached value (faster)

# Dictionary operations
print(f"Cache size: {len(cache)}")
print(f"Keys: {list(cache.keys())}")
print(f"Has key: {'myFile.txt' in cache}")

# Iteration
for key, hash_value in cache.items():
    print(f"{key}: {hash_value}")
```

**TypeScript:**
```typescript
import { CACHED_BIN_HASHES } from 'ts-ritofile';

// Create hash cache (identical)
const cache = new CACHED_BIN_HASHES();

// First access computes and caches (identical)
const hash1 = cache['myFile.txt'];      // Computes bin_hash('myFile.txt')
const hash2 = cache['anotherFile'];     // Computes bin_hash('anotherFile')

// Subsequent accesses return cached values (identical)
const hash3 = cache['myFile.txt'];      // Returns cached value (faster)

// Dictionary operations (identical)
console.log(`Cache size: ${cache.size}`);
console.log(`Keys: ${cache.keys()}`);
console.log(`Has key: ${cache.has('myFile.txt')}`);

// Iteration (identical)
for (const [key, hashValue] of cache) {
    console.log(`${key}: ${hashValue}`);
}
```

## JSON Serialization

### Basic JSON Operations

**Python:**
```python
from pyritofile import write_json, to_json, read_skn

# Read a file
skn = read_skn('champion.skn')

# Convert to JSON string
json_string = to_json(skn)
print(json_string)

# Write to JSON file
write_json('output.json', skn)

# The JSON output includes binary data as hex strings
# Example: "data": "01 02 03 FF" (uppercase hex with spaces)
```

**TypeScript:**
```typescript
import { write_json, to_json, read_skn } from 'ts-ritofile';

// Read a file (identical)
const skn = read_skn('champion.skn');

// Convert to JSON string (identical)
const jsonString = to_json(skn);
console.log(jsonString);

// Write to JSON file (identical)
write_json('output.json', skn);

// The JSON output includes binary data as hex strings (identical)
// Example: "data": "01 02 03 FF" (uppercase hex with spaces)
```

### Custom JSON Encoding

**Python:**
```python
import json
from pyritofile import PRFEncoder

# Custom JSON encoding with PRFEncoder
json_string = json.dumps(obj, cls=PRFEncoder, indent=4)

# Binary data is automatically formatted as hex strings
# Arrays and objects are handled recursively
```

**TypeScript:**
```typescript
import { PRFEncoder } from 'ts-ritofile';

// Custom JSON encoding with PRFEncoder (identical behavior)
const jsonString = JSON.stringify(obj, PRFEncoder.replacer, 4);

// Binary data is automatically formatted as hex strings (identical)
// Arrays and objects are handled recursively (identical)
```

## Mathematical Operations

### Vector Operations

**Python:**
```python
from pyritofile.structs import Vector

# Create vectors
v1 = Vector(1.0, 2.0, 3.0)
v2 = Vector(4.0, 5.0, 6.0)

# Linear interpolation
result = Vector.lerp(v1, v2, 0.5)  # Returns Vector(2.5, 3.5, 4.5)

# JSON serialization
json_data = v1.__json__()  # Returns [1.0, 2.0, 3.0]
```

**TypeScript:**
```typescript
import { Vector } from 'ts-ritofile';

// Create vectors (identical)
const v1 = new Vector(1.0, 2.0, 3.0);
const v2 = new Vector(4.0, 5.0, 6.0);

// Linear interpolation (identical)
const result = Vector.lerp(v1, v2, 0.5);  // Returns Vector(2.5, 3.5, 4.5)

// JSON serialization (identical)
const jsonData = v1.toJSON();  // Returns [1.0, 2.0, 3.0]
```

### Quaternion Operations

**Python:**
```python
from pyritofile.structs import Quaternion

# Create quaternions
q1 = Quaternion(0, 0, 0, 1)      # Identity
q2 = Quaternion(0, 0, 0.707, 0.707)  # 90° rotation around Z

# Spherical interpolation
result = Quaternion.slerp(q1, q2, 0.5)

# JSON serialization
json_data = q1.__json__()  # Returns [0, 0, 0, 1]
```

**TypeScript:**
```typescript
import { Quaternion } from 'ts-ritofile';

// Create quaternions (identical)
const q1 = new Quaternion(0, 0, 0, 1);      // Identity
const q2 = new Quaternion(0, 0, 0.707, 0.707);  // 90° rotation around Z

// Spherical interpolation (identical)
const result = Quaternion.slerp(q1, q2, 0.5);

// JSON serialization (identical)
const jsonData = q1.toJSON();  // Returns [0, 0, 0, 1]
```

### Matrix Operations

**Python:**
```python
from pyritofile.structs import Matrix4, Vector, Quaternion

# Create transformation matrix
transform = Matrix4(
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
)

# Decompose into components
translation, rotation, scale = transform.decompose()

# Matrix multiplication
result = transform.multiply(other_matrix)

# JSON serialization
json_data = transform.__json__()  # Returns array of 16 numbers
```

**TypeScript:**
```typescript
import { Matrix4, Vector, Quaternion } from 'ts-ritofile';

// Create transformation matrix (identical)
const transform = new Matrix4(
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
);

// Decompose into components (identical)
const [translation, rotation, scale] = transform.decompose();

// Matrix multiplication (identical)
const result = transform.multiply(otherMatrix);

// JSON serialization (identical)
const jsonData = transform.toJSON();  // Returns array of 16 numbers
```

## Error Handling

### File Format Errors

**Python:**
```python
from pyritofile import read_skn, WrongFileSignatureError, UnsupportedFileVersionError

try:
    skn = read_skn('invalid_file.skn')
except WrongFileSignatureError as e:
    print(f"Wrong signature: expected {e.expected}, got {e.actual}")
except UnsupportedFileVersionError as e:
    print(f"Unsupported version: {e.version}")
except Exception as e:
    print(f"Other error: {e}")
```

**TypeScript:**
```typescript
import { read_skn, WrongFileSignatureError, UnsupportedFileVersionError } from 'ts-ritofile';

try {
    const skn = read_skn('invalid_file.skn');
} catch (error) {
    if (error instanceof WrongFileSignatureError) {
        console.log(`Wrong signature: expected ${error.expected}, got ${error.actual}`);
    } else if (error instanceof UnsupportedFileVersionError) {
        console.log(`Unsupported version: ${error.version}`);
    } else {
        console.log(`Other error: ${error}`);
    }
}
```

## Complete Example: Processing a Champion

**Python:**
```python
from pyritofile import read_skn, read_skl, read_bin, write_json

def process_champion(base_path):
    # Read champion files
    skn = read_skn(f"{base_path}/champion.skn")
    skl = read_skl(f"{base_path}/champion.skl")
    bin_data = read_bin(f"{base_path}/data.bin")
    
    # Process SKN data
    print(f"Champion has {len(skn.vertices)} vertices")
    print(f"Vertex type: {skn.vertex_type}")
    
    for i, submesh in enumerate(skn.submeshes):
        print(f"Submesh {i}: {submesh.name}")
        print(f"  Vertices: {submesh.vertex_start} to {submesh.vertex_start + submesh.vertex_count}")
        print(f"  Hash: {submesh.bin_hash}")
    
    # Process SKL data
    print(f"Skeleton has {len(skl.joints)} joints")
    for joint in skl.joints:
        print(f"Joint: {joint.name} (parent: {joint.parent})")
    
    # Export to JSON
    write_json(f"{base_path}/champion.json", skn)
    write_json(f"{base_path}/skeleton.json", skl)
    write_json(f"{base_path}/data.json", bin_data)

process_champion("./champion_data")
```

**TypeScript:**
```typescript
import { read_skn, read_skl, read_bin, write_json } from 'ts-ritofile';

function processChampion(basePath: string): void {
    // Read champion files (identical)
    const skn = read_skn(`${basePath}/champion.skn`);
    const skl = read_skl(`${basePath}/champion.skl`);
    const binData = read_bin(`${basePath}/data.bin`);
    
    // Process SKN data (identical)
    console.log(`Champion has ${skn.vertices.length} vertices`);
    console.log(`Vertex type: ${skn.vertex_type}`);
    
    skn.submeshes.forEach((submesh, i) => {
        console.log(`Submesh ${i}: ${submesh.name}`);
        console.log(`  Vertices: ${submesh.vertex_start} to ${submesh.vertex_start! + submesh.vertex_count!}`);
        console.log(`  Hash: ${submesh.bin_hash}`);
    });
    
    // Process SKL data (identical)
    console.log(`Skeleton has ${skl.joints.length} joints`);
    skl.joints.forEach(joint => {
        console.log(`Joint: ${joint.name} (parent: ${joint.parent})`);
    });
    
    // Export to JSON (identical)
    write_json(`${basePath}/champion.json`, skn);
    write_json(`${basePath}/skeleton.json`, skl);
    write_json(`${basePath}/data.json`, binData);
}

processChampion("./champion_data");
```

## Compression Handling

### WAD Compression Support

**Python:**
```python
from pyritofile import read_wad, WADCompressionType, CompressionError

# Read WAD with compression support
wad = read_wad('compressed_archive.wad')

# Check compression support for each chunk
for chunk in wad.chunks:
    compression_name = WADCompressionType(chunk.compression_type).name
    is_supported = chunk.is_compression_supported(chunk.compression_type)
    
    print(f"Chunk: {chunk.hash}")
    print(f"Compression: {compression_name} ({chunk.compression_type})")
    print(f"Supported: {is_supported}")
    
    if is_supported:
        try:
            stream = wad.stream('compressed_archive.wad', 'r')
            chunk.read_data(stream)  # Automatically decompresses
            print(f"Decompressed: {len(chunk.data)} bytes")
            chunk.free_data()        # Free memory
            stream.close()
        except CompressionError as e:
            print(f"Compression error: {e}")
    else:
        requirements = chunk.get_compression_requirements(chunk.compression_type)
        print(f"Install required: {requirements}")
```

**TypeScript:**
```typescript
import { read_wad, WADCompressionType, CompressionError } from 'ts-ritofile';

// Read WAD with compression support (identical)
const wad = read_wad('compressed_archive.wad');

// Check compression support for each chunk (identical)
wad.chunks.forEach(chunk => {
    const compressionName = WADCompressionType[chunk.compression_type!];
    const isSupported = chunk.is_compression_supported(chunk.compression_type!);
    
    console.log(`Chunk: ${chunk.hash}`);
    console.log(`Compression: ${compressionName} (${chunk.compression_type})`);
    console.log(`Supported: ${isSupported}`);
    
    if (isSupported) {
        try {
            const stream = wad.stream('compressed_archive.wad', 'r');
            chunk.read_data(stream);  // Automatically decompresses (identical)
            console.log(`Decompressed: ${chunk.data?.length} bytes`);
            chunk.free_data();        // Free memory (identical)
            stream.close();
        } catch (error) {
            if (error instanceof CompressionError) {
                console.log(`Compression error: ${error}`);
            }
        }
    } else {
        const requirements = chunk.get_compression_requirements(chunk.compression_type!);
        console.log(`Install required: ${requirements}`);
    }
});
```

### Memory-Efficient Batch Processing

**Python:**
```python
# Process large archives efficiently
stream = wad.stream('large_archive.wad', 'r')

processed_count = 0
for chunk in wad.chunks:
    if chunk.is_compression_supported(chunk.compression_type):
        # Load data
        chunk.read_data(stream)
        
        # Process immediately
        process_chunk_data(chunk.data)
        
        # Free memory immediately
        chunk.free_data()
        
        processed_count += 1

stream.close()
print(f"Processed {processed_count} chunks")
```

**TypeScript:**
```typescript
// Process large archives efficiently (identical)
const stream = wad.stream('large_archive.wad', 'r');

let processedCount = 0;
wad.chunks.forEach(chunk => {
    if (chunk.is_compression_supported(chunk.compression_type!)) {
        // Load data (identical)
        chunk.read_data(stream);
        
        // Process immediately (identical)
        processChunkData(chunk.data);
        
        // Free memory immediately (identical)
        chunk.free_data();
        
        processedCount++;
    }
});

stream.close();
console.log(`Processed ${processedCount} chunks`);
```

This demonstrates that the TypeScript and Python versions are functionally identical, with the same API, behavior, and output.