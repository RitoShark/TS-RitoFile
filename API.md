# API Documentation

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
  boundingBox?: BoundingBox;
  boundingSphere?: BoundingSphere;
  vertexType?: SKNVertexType;
  vertexSize?: number;
  submeshes: SKNSubmesh[];
  indices: number[];
  vertices: SKNVertex[];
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

```typescript
class BinStream {
  constructor(data?: ArrayBuffer | Uint8Array | Buffer);
  
  // Position management
  tell(): number;
  seek(position: number, whence?: number): void;
  
  // Read operations
  readU8(count?: number): number | number[];
  readU16(count?: number): number | number[];
  readU32(count?: number): number | number[];
  readU64(count?: number): number | number[];
  readI8(count?: number): number | number[];
  readI16(count?: number): number | number[];
  readI32(count?: number): number | number[];
  readI64(count?: number): number | number[];
  readF32(count?: number): number | number[];
  readF64(count?: number): number | number[];
  readBool(count?: number): boolean | boolean[];
  
  // NEW: Enhanced read operations
  read(count: number): Uint8Array;                    // Read raw bytes
  readStringSized16(encoding?: string): [string];     // Read length-prefixed string
  
  // Write operations
  writeU8(...values: number[]): void;
  writeU16(...values: number[]): void;
  writeU32(...values: number[]): void;
  writeU64(...values: number[]): void;
  writeI8(...values: number[]): void;
  writeI16(...values: number[]): void;
  writeI32(...values: number[]): void;
  writeI64(...values: number[]): void;
  writeF32(...values: number[]): void;
  writeF64(...values: number[]): void;
  writeBool(...values: boolean[]): void;
  
  // NEW: Enhanced write operations
  writeBytes(data: Uint8Array): void;                 // Write raw bytes
  writeStringSized16(value: string, encoding?: string): void; // Write length-prefixed string
  
  // Vector operations
  readVec2(count?: number): Vector | Vector[];
  readVec3(count?: number): Vector | Vector[];
  readVec4(count?: number): Vector | Vector[];
  writeVec2(...vectors: Vector[]): void;
  writeVec3(...vectors: Vector[]): void;
  writeVec4(...vectors: Vector[]): void;
  
  // String operations
  readString(size: number, encoding?: string): string;
  writeString(value: string, size?: number, encoding?: string): void;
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

## Migration Guide

### Upgrading from Previous Versions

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