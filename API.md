# API Documentation

## Python Compatibility

This TypeScript library maintains 1:1 API compatibility with the Python pyritofile library. All method names, property names, and behaviors match the Python implementation exactly.

### Key Changes for Python Alignment

1. **Method Names**: All methods now use Python snake_case naming:
   - `readU8()` → `read_u8()`
   - `writeString()` → `write_s()`
   - `readVec3()` → `read_vec3()`

2. **Property Names**: All properties use Python snake_case naming:
   - `binHash` → `bin_hash`
   - `vertexStart` → `vertex_start`
   - `boundingBox` → `bounding_box`

3. **Function Names**: Module-level functions use Python snake_case:
   - `readSkn()` → `read_skn()`
   - `writeJson()` → `write_json()`

4. **Backward Compatibility**: All old camelCase names remain available as deprecated aliases.

## Core Classes

### File Format Classes

All file format classes implement the same interface with enhanced streaming support:

```typescript
interface FileHandler {
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void;
  write(path: string, raw?: boolean): ArrayBuffer | void;
  stream(path: string, mode: 'r' | 'w', raw?: ArrayBuffer | boolean): BinStream;
  toJSON(): Record<string, any>;
}
```

#### SKN - Skin Mesh Files

```typescript
class SKN {
  signature?: string;
  version?: number;
  flags?: number;
  bounding_box?: BoundingBox;        // Python: bounding_box
  bounding_sphere?: BoundingSphere;  // Python: bounding_sphere
  vertex_type?: SKNVertexType;       // Python: vertex_type
  vertex_size?: number;              // Python: vertex_size
  submeshes: SKNSubmesh[];
  indices: number[];
  vertices: SKNVertex[];
}

class SKNSubmesh {
  name?: string;
  vertex_start?: number;             // Python: vertex_start
  vertex_count?: number;             // Python: vertex_count
  index_start?: number;              // Python: index_start
  index_count?: number;              // Python: index_count
  bin_hash?: string;                 // Python: bin_hash
}

enum SKNVertexType {
  BASIC = 0,
  COLOR = 1,
  TANGENT = 2
}
```

#### SKL - Skeleton Files

```typescript
class SKL {
  signature?: string;
  version?: number;
  flags?: number;
  joints: SKLJoint[];
}

class SKLJoint {
  name?: string;
  parent?: number;
  hash?: number;
  radius?: number;
  localTransform?: Matrix4;
  inverseGlobalTransform?: Matrix4;
  globalTransform?: Matrix4;
}
```

#### BIN - Binary Data Files

```typescript
class BIN {
  signature?: string;           // NEW: File signature ('PROP' or 'PTCH')
  version?: number;            // NEW: File version number
  isPatch: boolean;            // NEW: True for PTCH files
  links: string[];             // ENHANCED: Properly populated for version >= 2
  entries: BINEntry[];         // EXISTING: Enhanced population
  patches: BINPatch[];         // NEW: Patch entries for PTCH files with version >= 3
  
  // NEW: Streaming support
  stream(path: string, mode: 'r' | 'w', raw?: ArrayBuffer | boolean): BinStream;
  
  // EXISTING: Enhanced implementations
  read(path: string, raw?: ArrayBuffer): void;
  write(path: string, raw?: boolean | ArrayBuffer): ArrayBuffer | void;
  unHash(hashtables?: Record<string, Record<string, string>>): void;
  toJSON(): Record<string, any>;
}

class BINEntry {
  path?: string;
  type: string;                // ENHANCED: Always a string, never undefined
  value?: any;
}

class BINPatch {
  path?: string;
  value?: any;
}
```

#### WAD - Archive Files

```typescript
class WAD {
  signature?: string;          // NEW: File signature ('RW')
  version?: number;           // NEW: File version (e.g., 3.3)
  chunks: WADChunk[];         // EXISTING: Enhanced population
  
  // NEW: Streaming support
  stream(path: string, mode: 'r' | 'w', raw?: ArrayBuffer | boolean): BinStream;
  
  // EXISTING: Enhanced implementations
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void;
  write(path: string, raw?: boolean): ArrayBuffer | void;
  unHash(hashtables?: Record<string, Record<string, string>>): void;
  toJSON(): Record<string, any>;
}

class WADChunk {
  id?: number;
  hash?: string;
  offset?: number;
  compressedSize?: number;
  decompressedSize?: number;
  compressionType?: WADCompressionType;
  duplicated?: boolean;        // NEW: Indicates if chunk is duplicated
  subchunkStart?: number;      // NEW: Subchunk start position
  subchunkCount?: number;      // NEW: Number of subchunks
  checksum?: number;           // NEW: Chunk checksum
  data?: Uint8Array;
  extension?: string;          // ENHANCED: Automatically detected
  
  // NEW: Data reading method
  readData(bs: BinStream): void;
  
  // NEW: Compression support methods
  isCompressionSupported(compressionType: WADCompressionType): boolean;
  getCompressionRequirements(compressionType: WADCompressionType): string;
}

enum WADCompressionType {
  Raw = 0,
  Gzip = 1,
  Satellite = 2,           // Not supported
  Zstd = 3,
  ZstdChunked = 4
}
```

### Mathematical Structures

#### Vector

```typescript
class Vector {
  x: number;
  y: number;
  z?: number;
  w?: number;
  
  constructor(x: number, y: number, z?: number, w?: number);
  toJSON(): number[];
  static lerp(vec1: Vector, vec2: Vector, weight: number): Vector;
}
```

#### Quaternion

```typescript
class Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
  
  constructor(x: number, y: number, z: number, w: number);
  toJSON(): number[];
  static slerp(quat1: Quaternion, quat2: Quaternion, weight: number): Quaternion;
}
```

#### Matrix4

```typescript
class Matrix4 {
  a: number; b: number; c: number; d: number;
  e: number; f: number; g: number; h: number;
  i: number; j: number; k: number; l: number;
  m: number; n: number; o: number; p: number;
  
  constructor(...values: number[]);
  multiply(other: Matrix4): Matrix4;
  inverse(): Matrix4;
  decompose(): [Vector, Quaternion, Vector];
  toJSON(): number[];
}
```

### Binary Stream Processing

#### BinStream

The BinStream class provides both TypeScript camelCase methods and Python snake_case methods for compatibility:

```typescript
class BinStream {
  constructor(data?: ArrayBuffer | Uint8Array | Buffer);
  
  // Position management
  tell(): number;
  seek(position: number, whence?: number): void;
  
  // Python-style read operations (recommended)
  read_u8(count?: number): number[];        // Always returns array for Python compatibility
  read_u16(count?: number): number[];
  read_u32(count?: number): number[];
  read_u64(count?: number): number[];
  read_i8(count?: number): number[];
  read_i16(count?: number): number[];
  read_i32(count?: number): number[];
  read_i64(count?: number): number[];
  read_f32(count?: number): number[];
  read_f64(count?: number): number[];
  read_bool(count?: number): boolean[];
  
  // Python-style string operations
  read_s(length: number, encoding?: string): string;           // Python: read_s
  read_s_padded(length: number, encoding?: string): string;    // Python: read_s_padded
  read_s_sized16(encoding?: string): string;                   // Python: read_s_sized16
  read_s_sized32(encoding?: string): string;                   // Python: read_s_sized32
  read_c_until0(encoding?: string): string;                    // Python: read_c_until0
  read_c_sep_0(length: number, encoding?: string): string;     // Python: read_c_sep_0
  read_ul(): number;                                           // Python: read_ul (for RST)
  read_ull(): number;                                          // Python: read_ull (for RST)
  
  // Python-style vector operations
  read_vec2(count?: number): Vector[];      // Python: read_vec2
  read_vec3(count?: number): Vector[];      // Python: read_vec3
  read_vec4(count?: number): Vector[];      // Python: read_vec4
  read_quat(count?: number): Quaternion[];  // Python: read_quat
  read_mtx4(count?: number): Matrix4[];     // Python: read_mtx4
  
  // Python-style write operations
  write_u8(...values: number[]): void;
  write_u16(...values: number[]): void;
  write_u32(...values: number[]): void;
  write_u64(...values: number[]): void;
  write_i8(...values: number[]): void;
  write_i16(...values: number[]): void;
  write_i32(...values: number[]): void;
  write_i64(...values: number[]): void;
  write_f32(...values: number[]): void;
  write_f64(...values: number[]): void;
  write_bool(...values: boolean[]): void;
  
  // Python-style string write operations
  write_s(value: string, length?: number, encoding?: string): void;
  write_s_padded(value: string, length: number, encoding?: string): void;
  write_s_sized16(value: string, encoding?: string): void;
  write_s_sized32(value: string, encoding?: string): void;
  
  // Python-style vector write operations
  write_vec2(...vectors: Vector[]): void;
  write_vec3(...vectors: Vector[]): void;
  write_vec4(...vectors: Vector[]): void;
  write_quat(...quaternions: Quaternion[]): void;
  write_mtx4(...matrices: Matrix4[]): void;
  
  // Utility methods
  pad(length: number): void;                // Python: pad
  end(): void;                             // Python: end
  
  // Legacy TypeScript methods (deprecated but still available)
  readU8(count?: number): number | number[];    // Use read_u8 instead
  readString(size: number, encoding?: string): string;  // Use read_s instead
  readVec3(count?: number): Vector | Vector[];  // Use read_vec3 instead
  // ... other legacy methods
}
```

### Utility Functions

#### Hash Functions

```typescript
// Core hash functions
function elf(s: string): number;
function fnv1(s: string): number;
function fnv1a(s: string): number;
function nameToHex(name: string): string;
function nameToHash(name: string): number;
function nameOrHexToHash(value: string): number;

// File-specific hash functions
function binHash(name: string): string;              // Uses FNV1a for BIN files
function wadHash(name: string): string;              // Uses xxHash64 for WAD files
function wadHashValue(name: string): number;         // Returns numeric hash value

// NEW: Hash caching utility with automatic computation
class CACHED_BIN_HASHES {
  constructor();
  
  // Dictionary-like access with automatic hash computation
  [key: string]: string;
  
  // Cache management methods
  keys(): string[];
  values(): string[];
  entries(): [string, string][];
  size: number;
  clear(): void;
  has(key: string): boolean;
  set(key: string, value: string): void;
  get(key: string): string;
  delete(key: string): boolean;
  
  // Iteration support
  [Symbol.iterator](): Iterator<[string, string]>;
  toString(): string;
  toJSON(): Record<string, string>;
}
```

#### File Operations

```typescript
// SKN operations
function readSKN(path: string, raw?: ArrayBuffer): SKN;
function writeSKN(path: string, skn: SKN, raw?: boolean): ArrayBuffer | void;

// SKL operations
function readSKL(path: string, raw?: ArrayBuffer): SKL;
function writeSKL(path: string, skl: SKL, raw?: boolean): ArrayBuffer | void;

// BIN operations
function readBIN(path: string, raw?: ArrayBuffer): BIN;
function writeBIN(path: string, bin: BIN, raw?: boolean): ArrayBuffer | void;

// WAD operations
function readWAD(path: string, raw?: ArrayBuffer): WAD;
function writeWAD(path: string, wad: WAD, raw?: boolean): ArrayBuffer | void;

// Similar functions exist for all other formats...
```

### Error Handling

```typescript
// Base error class
class PyritoFileError extends Error {
  readonly code?: string;
  constructor(message: string, code?: string);
}

// File format errors
class WrongFileSignatureError extends PyritoFileError {
  readonly expected: string | number;
  readonly actual: string | number;
  constructor(expected: string | number, actual: string | number);
}

class UnsupportedFileVersionError extends PyritoFileError {
  readonly version: string | number;
  constructor(version: string | number);
}

// NEW: Enhanced error types
class StreamError extends PyritoFileError {
  readonly operation: string;
  constructor(message: string, operation: string);
}

class CompressionError extends PyritoFileError {
  readonly compressionType: string;
  constructor(message: string, compressionType: string);
}

class HashError extends PyritoFileError {
  readonly hashValue?: string;
  constructor(message: string, hashValue?: string);
}
```

### Compression Support (New Feature)

```typescript
// WAD compression types (Python-compatible)
enum WADCompressionType {
  Raw = 0,          // Always supported
  Gzip = 1,         // Requires 'pako' library
  Satellite = 2,    // Not supported (legacy)
  Zstd = 3,         // Requires '@bokuweb/zstd-wasm'
  ZstdChunked = 4   // Requires '@bokuweb/zstd-wasm'
}

// WAD chunk with compression support methods
class WADChunk {
  compression_type?: WADCompressionType;  // Python: compression_type
  data?: Uint8Array;
  
  // NEW: Compression support detection (identical to Python)
  is_compression_supported(compressionType: WADCompressionType): boolean;
  get_compression_requirements(compressionType: WADCompressionType): string;
  
  // NEW: Memory-efficient data operations (identical to Python)
  read_data(stream: BinStream): void;     // Python: read_data
  free_data(): void;                      // Python: free_data
  
  // Existing methods
  toJSON(): Record<string, any>;
}

// Installation requirements for compression support
const compressionRequirements = {
  [WADCompressionType.Raw]: 'No additional dependencies required',
  [WADCompressionType.Gzip]: 'npm install pako @types/pako',
  [WADCompressionType.Satellite]: 'Not supported (legacy format)',
  [WADCompressionType.Zstd]: 'npm install @bokuweb/zstd-wasm',
  [WADCompressionType.ZstdChunked]: 'npm install @bokuweb/zstd-wasm'
};

// Usage example (identical to Python)
const wad = new WAD();
wad.read('archive.wad');

wad.chunks.forEach(chunk => {
  if (chunk.is_compression_supported(chunk.compression_type!)) {
    const stream = wad.stream('archive.wad', 'r');
    chunk.read_data(stream);  // Automatically decompresses
    // Process chunk.data...
    chunk.free_data();        // Free memory
    stream.close();
  } else {
    const requirements = chunk.get_compression_requirements(chunk.compression_type!);
    console.warn(`Unsupported: ${requirements}`);
  }
});
```

## Usage Examples

### Basic File Reading

```typescript
import { SKN, SKL, BIN, WAD } from 'pyritofile';

// Read a skin mesh
const skn = new SKN();
skn.read('champion.skn');
console.log(`Loaded ${skn.vertices.length} vertices`);

// Read a skeleton
const skl = new SKL();
skl.read('champion.skl');
console.log(`Loaded ${skl.joints.length} joints`);

// Read binary data with enhanced properties
const bin = new BIN();
bin.read('data.bin');
console.log(`Loaded ${bin.entries.length} entries`);
console.log(`File signature: ${bin.signature}, version: ${bin.version}`);
console.log(`Is patch file: ${bin.isPatch}`);

// Read WAD archive with enhanced properties
const wad = new WAD();
wad.read('archive.wad');
console.log(`Loaded ${wad.chunks.length} chunks`);
console.log(`File signature: ${wad.signature}, version: ${wad.version}`);
```

### NEW: Streaming Operations

```typescript
import { BIN, WAD, BinStream } from 'pyritofile';

// Stream reading for memory efficiency
const bin = new BIN();
const stream = bin.stream('large-file.bin', 'r');
// Process data incrementally without loading entire file
stream.close();

// Stream from ArrayBuffer
const arrayBuffer = await fetch('/data.bin').then(r => r.arrayBuffer());
const streamFromBuffer = bin.stream('', 'r', arrayBuffer);

// Create writable stream
const writeStream = bin.stream('output.bin', 'w', true);
// Write data incrementally
writeStream.close();

// WAD chunk data reading on demand
const wad = new WAD();
wad.read('archive.wad');
const chunk = wad.chunks[0];

// Read chunk data only when needed
const stream2 = wad.stream('archive.wad', 'r');
chunk.readData(stream2);
console.log(`Chunk extension: ${chunk.extension}`);
console.log(`Chunk data size: ${chunk.data?.length} bytes`);
stream2.close();
```

### Working with ArrayBuffers (Browser)

```typescript
import { SKN } from 'pyritofile';

// From file input
const fileInput = document.getElementById('file') as HTMLInputElement;
fileInput.addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) {
    const arrayBuffer = await file.arrayBuffer();
    const skn = new SKN();
    skn.read('', arrayBuffer);
    console.log(skn.toJSON());
  }
});

// From fetch
const response = await fetch('/assets/champion.skn');
const arrayBuffer = await response.arrayBuffer();
const skn = new SKN();
skn.read('', arrayBuffer);
```

### Mathematical Operations

```typescript
import { Vector, Quaternion, Matrix4 } from 'pyritofile';

// Vector interpolation
const start = new Vector(0, 0, 0);
const end = new Vector(10, 10, 10);
const middle = Vector.lerp(start, end, 0.5); // (5, 5, 5)

// Quaternion rotation
const identity = new Quaternion(0, 0, 0, 1);
const rotation = new Quaternion(0, 0, 0.707, 0.707); // 90° around Z
const halfway = Quaternion.slerp(identity, rotation, 0.5);

// Matrix decomposition
const transform = new Matrix4(/* 16 values */);
const [translation, rotation2, scale] = transform.decompose();
```

## Compression Library Integration

### Required Dependencies

For full WAD file support with compression, install the following optional dependencies:

```bash
# For Gzip compression support
npm install pako @types/pako

# For Zstd compression support  
npm install @bokuweb/zstd-wasm
```

### Compression Support Detection

```typescript
import { WAD, WADCompressionType } from 'pyritofile';

const wad = new WAD();
wad.read('archive.wad');

for (const chunk of wad.chunks) {
  // Check if compression is supported
  const isSupported = chunk.isCompressionSupported(chunk.compressionType!);
  
  if (!isSupported) {
    console.warn(`Unsupported compression: ${chunk.getCompressionRequirements(chunk.compressionType!)}`);
  } else {
    // Safe to read compressed data
    const stream = wad.stream('archive.wad', 'r');
    chunk.readData(stream);
    stream.close();
  }
}
```

### Compression Types

- **Raw (0)**: No compression, always supported
- **Gzip (1)**: Requires `pako` library
- **Satellite (2)**: Not supported (will return undefined data)
- **Zstd (3)**: Requires `@bokuweb/zstd-wasm` library
- **ZstdChunked (4)**: Requires `@bokuweb/zstd-wasm` library

## Python Compatibility Examples

### Side-by-Side Comparison

Here are examples showing identical usage between Python and TypeScript:

#### Reading Files

**Python:**
```python
from pyritofile import read_skn, read_bin, read_wad

# Read files
skn = read_skn('champion.skn')
bin_data = read_bin('data.bin')
wad = read_wad('archive.wad')

# Access properties
print(f"Vertices: {len(skn.vertices)}")
print(f"Vertex type: {skn.vertex_type}")
print(f"Bounding box: {skn.bounding_box}")
```

**TypeScript:**
```typescript
import { read_skn, read_bin, read_wad } from 'ts-ritofile';

// Read files (identical syntax)
const skn = read_skn('champion.skn');
const binData = read_bin('data.bin');
const wad = read_wad('archive.wad');

// Access properties (identical names)
console.log(`Vertices: ${skn.vertices.length}`);
console.log(`Vertex type: ${skn.vertex_type}`);
console.log(`Bounding box: ${skn.bounding_box}`);
```

#### Binary Stream Operations

**Python:**
```python
from pyritofile.stream import BinStream

# Create stream
bs = BinStream(data)

# Read data
values = bs.read_u8(4)        # Returns [1, 2, 3, 4]
position = bs.read_vec3()     # Returns [Vector(x, y, z)]
text = bs.read_s(10)          # Read 10-character string
matrix = bs.read_mtx4()       # Returns [Matrix4(...)]

# Write data
bs.write_u8(1, 2, 3, 4)
bs.write_vec3(Vector(1, 2, 3))
bs.write_s("hello", 10)
```

**TypeScript:**
```typescript
import { BinStream, Vector, Matrix4 } from 'ts-ritofile';

// Create stream (identical)
const bs = new BinStream(data);

// Read data (identical syntax and return types)
const values = bs.read_u8(4);        // Returns [1, 2, 3, 4]
const position = bs.read_vec3();     // Returns [Vector(x, y, z)]
const text = bs.read_s(10);          // Read 10-character string
const matrix = bs.read_mtx4();       // Returns [Matrix4(...)]

// Write data (identical)
bs.write_u8(1, 2, 3, 4);
bs.write_vec3(new Vector(1, 2, 3));
bs.write_s("hello", 10);
```

#### Hash Functions

**Python:**
```python
from pyritofile import bin_hash, wad_hash, FNV1a, CACHED_BIN_HASHES

# Hash functions
bin_hash_value = bin_hash('Characters/Ahri/Skins/Base')
wad_hash_value = wad_hash('assets/characters/ahri.skn')
fnv_hash = FNV1a('some_string')

# Hash caching
cache = CACHED_BIN_HASHES()
hash1 = cache['file1.txt']  # Computes and caches
hash2 = cache['file1.txt']  # Returns cached value
```

**TypeScript:**
```typescript
import { bin_hash, wad_hash, FNV1a, CACHED_BIN_HASHES } from 'ts-ritofile';

// Hash functions (identical)
const binHashValue = bin_hash('Characters/Ahri/Skins/Base');
const wadHashValue = wad_hash('assets/characters/ahri.skn');
const fnvHash = FNV1a('some_string');

// Hash caching (identical)
const cache = new CACHED_BIN_HASHES();
const hash1 = cache['file1.txt'];  // Computes and caches
const hash2 = cache['file1.txt'];  // Returns cached value
```

#### JSON Serialization

**Python:**
```python
from pyritofile import write_json, to_json

# Write to file
write_json('output.json', skn)

# Convert to string
json_string = to_json(skn)
```

**TypeScript:**
```typescript
import { write_json, to_json } from 'ts-ritofile';

// Write to file (identical)
write_json('output.json', skn);

// Convert to string (identical)
const jsonString = to_json(skn);
```

## Migration Guide

### Upgrading from Previous Versions

#### Method Name Changes

The library now uses Python snake_case naming for all methods and properties:

```typescript
// OLD (TypeScript style) → NEW (Python style)

// BinStream methods
stream.readU8(4)           → stream.read_u8(4)
stream.readF32(2)          → stream.read_f32(2)
stream.readVec3()          → stream.read_vec3()
stream.readString(10)      → stream.read_s(10)
stream.readCString()       → stream.read_c_until0()

stream.writeU8(1, 2, 3)    → stream.write_u8(1, 2, 3)
stream.writeVec3(vec)      → stream.write_vec3(vec)
stream.writeString("hi")   → stream.write_s("hi")

// Module-level functions
readSkn('file.skn')        → read_skn('file.skn')
writeJson('out.json', obj) → write_json('out.json', obj)
toJson(obj)                → to_json(obj)

// Class properties
skn.binHash                → skn.bin_hash
skn.vertexStart            → skn.vertex_start
skn.boundingBox            → skn.bounding_box
```

#### Return Type Changes

Python-style methods return arrays consistently for compatibility:

```typescript
// OLD: Returns single value or array depending on count
const value = stream.readU8();     // Returns number
const values = stream.readU8(4);   // Returns number[]

// NEW: Always returns array for Python compatibility
const value = stream.read_u8();    // Returns [number]
const values = stream.read_u8(4);  // Returns number[]

// To get single value from Python-style methods:
const singleValue = stream.read_u8()[0];  // Get first element
```

#### New Properties Available

```typescript
// BIN files now expose additional metadata
const bin = new BIN();
bin.read('data.bin');

// NEW: Access file signature and version
console.log(bin.signature); // 'PROP' or 'PTCH'
console.log(bin.version);   // File version number
console.log(bin.isPatch);   // true for PTCH files
console.log(bin.links);     // Link strings for version >= 2
console.log(bin.patches);   // Patch entries for PTCH version >= 3

// WAD files now expose additional metadata
const wad = new WAD();
wad.read('archive.wad');

// NEW: Access file signature and version
console.log(wad.signature); // 'RW'
console.log(wad.version);   // e.g., 3.3
```

#### Enhanced Streaming Support

```typescript
// OLD: Only basic read/write
const bin = new BIN();
bin.read('file.bin');

// NEW: Streaming support for memory efficiency
const stream = bin.stream('file.bin', 'r');
// Process data incrementally
stream.close();

// NEW: WAD chunk data reading on demand
const wad = new WAD();
wad.read('archive.wad');
const chunk = wad.chunks[0];
const wadStream = wad.stream('archive.wad', 'r');
chunk.readData(wadStream); // Loads and decompresses chunk data
wadStream.close();
```

#### Performance Improvements with Hash Caching

```typescript
// OLD: Repeated hash computations
const hash1 = binHash('file1');
const hash2 = binHash('file1'); // Recomputes same hash
const hash3 = binHash('file2');

// NEW: Automatic caching for better performance
const cache = new CACHED_BIN_HASHES();
const hash1 = cache['file1']; // Computes and caches
const hash2 = cache['file1']; // Returns cached value (faster)
const hash3 = cache['file2']; // Computes and caches
```

#### Enhanced Error Handling

```typescript
// OLD: Basic error handling
try {
  const wad = new WAD();
  wad.read('file.wad');
} catch (error) {
  console.error('Error reading file:', error);
}

// NEW: Specific error types for better handling
try {
  const wad = new WAD();
  wad.read('file.wad');
  
  const chunk = wad.chunks[0];
  const stream = wad.stream('file.wad', 'r');
  chunk.readData(stream);
  
} catch (error) {
  if (error instanceof CompressionError) {
    console.error(`Compression failed: ${error.compressionType}`);
    console.error('Install required library:', chunk.getCompressionRequirements(chunk.compressionType!));
  } else if (error instanceof StreamError) {
    console.error(`Stream operation failed: ${error.operation}`);
  }
  // ... handle other specific error types
}
```

### Backward Compatibility

All existing code continues to work without changes. New features are additive and don't break existing functionality:

- Existing properties and methods remain unchanged
- New properties have sensible defaults
- New methods are optional to use
- Error types are subclasses of existing errors

### NEW: Hash Caching for Performance

```typescript
import { CACHED_BIN_HASHES, binHash } from 'pyritofile';

// Create hash cache for improved performance
const hashCache = new CACHED_BIN_HASHES();

// First access computes and caches the hash
const hash1 = hashCache['myFileName'];     // Computes binHash('myFileName')
const hash2 = hashCache['anotherFile'];    // Computes binHash('anotherFile')

// Subsequent accesses return cached values (much faster)
const hash3 = hashCache['myFileName'];     // Returns cached value

// Dictionary-like operations
console.log(`Cache size: ${hashCache.size}`);
console.log(`Cached keys: ${hashCache.keys()}`);
console.log(`Has key: ${hashCache.has('myFileName')}`);

// Manual cache management
hashCache.set('customKey', 'customHash');
hashCache.delete('oldKey');
hashCache.clear();

// Iteration support
for (const [key, hash] of hashCache) {
  console.log(`${key}: ${hash}`);
}
```

### Enhanced Error Handling

```typescript
import { 
  SKN, WAD, 
  WrongFileSignatureError, 
  UnsupportedFileVersionError,
  StreamError,
  CompressionError 
} from 'pyritofile';

try {
  const wad = new WAD();
  wad.read('archive.wad');
  
  // Try to read compressed chunk data
  const chunk = wad.chunks[0];
  const stream = wad.stream('archive.wad', 'r');
  chunk.readData(stream);
  
} catch (error) {
  if (error instanceof WrongFileSignatureError) {
    console.error(`Invalid file signature: expected ${error.expected}, got ${error.actual}`);
  } else if (error instanceof UnsupportedFileVersionError) {
    console.error(`Unsupported version: ${error.version}`);
  } else if (error instanceof CompressionError) {
    console.error(`Compression error (${error.compressionType}): ${error.message}`);
  } else if (error instanceof StreamError) {
    console.error(`Stream error during ${error.operation}: ${error.message}`);
  } else {
    console.error('Unknown error:', error);
  }
}
```