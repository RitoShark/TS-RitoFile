# API Reference

Complete API documentation for ts-ritofile v2.0.

## Table of Contents

- [Performance Configuration](#performance-configuration)
- [Buffer Pool](#buffer-pool)
- [BIN Format](#bin-format)
- [WAD Format](#wad-format)
- [SKL Format](#skl-format)
- [SKN Format](#skn-format)
- [ANM Format](#anm-format)
- [Hash Functions](#hash-functions)
- [Binary Stream](#binary-stream)

## Performance Configuration

### `setPerformanceConfig(config: Partial<PerformanceConfig>): void`

Configure performance settings for the library.

```typescript
import { setPerformanceConfig } from 'ts-ritofile';

setPerformanceConfig({
  bufferPool: {
    maxPoolSize: 128 * 1024 * 1024  // 128MB
  },
  streaming: {
    parallelWorkers: 8
  }
});
```

### `getPerformanceConfig(): PerformanceConfig`

Get the current performance configuration.

```typescript
import { getPerformanceConfig } from 'ts-ritofile';

const config = getPerformanceConfig();
console.log('Pool size:', config.bufferPool.maxPoolSize);
```

### `resetPerformanceConfig(): void`

Reset performance configuration to defaults.

```typescript
import { resetPerformanceConfig } from 'ts-ritofile';

resetPerformanceConfig();
```

### `PerformanceConfig` Interface

```typescript
interface PerformanceConfig {
  bufferPool: {
    enabled: boolean;           // Enable buffer pooling (default: true)
    maxPoolSize: number;        // Max total pool size (default: 64MB)
    maxBufferSize: number;      // Max individual buffer (default: 16MB)
    minBufferSize: number;      // Min buffer to pool (default: 4KB)
    enableStats: boolean;       // Track statistics (default: false)
  };
  streaming: {
    chunkSize: number;          // Chunk size (default: 4MB)
    enableParallel: boolean;    // Enable parallel (default: true)
    parallelWorkers: number;    // Worker count (default: 4)
  };
  compression: {
    reuseContexts: boolean;     // Reuse contexts (default: true)
    zstdLevel: number;          // Zstd level 1-22 (default: 3)
    enableParallel: boolean;    // Parallel compression (default: true)
  };
  hash: {
    warmCache: boolean;         // Pre-warm cache (default: true)
    cacheSize: number;          // Max cache entries (default: 100000)
  };
  debug: {
    enableStats: boolean;       // Track stats (default: false)
    logPerformance: boolean;    // Log warnings (default: false)
  };
}
```

## Buffer Pool

### `globalBufferPool: BufferPool`

Global buffer pool instance used throughout the library.

```typescript
import { globalBufferPool } from 'ts-ritofile';

// Get statistics
const stats = globalBufferPool.getStats();
console.log('Hit rate:', stats.hits / (stats.hits + stats.misses));

// Clear pool
globalBufferPool.clear();
```

### `BufferPool` Class

#### `acquire(size: number): Buffer`

Acquire a buffer from the pool.

```typescript
const buffer = globalBufferPool.acquire(1024);
// Use buffer...
globalBufferPool.release(buffer);
```

#### `release(buffer: Buffer): void`

Return a buffer to the pool for reuse.

#### `clear(): void`

Clear all pooled buffers.

#### `getStats(): BufferPoolStats`

Get allocation statistics.

```typescript
interface BufferPoolStats {
  allocations: number;  // Total allocations
  hits: number;         // Pool hits
  misses: number;       // Pool misses
  totalSize: number;    // Total pooled bytes
}
```

## BIN Format

### `BIN` Class

Read and write BIN property files (version 1-3).

#### Constructor

```typescript
import { BIN } from 'ts-ritofile';

const bin = new BIN();
```

#### `read(path?: string, buffer?: Buffer): void`

Read BIN file from path or buffer.

```typescript
// From file
bin.read('file.bin');

// From buffer
const buffer = fs.readFileSync('file.bin');
bin.read(undefined, buffer);
```

#### `write(path?: string, rawBuffer?: boolean): Buffer | void`

Write BIN file to path or return as buffer.

```typescript
// To file
bin.write('output.bin');

// As buffer
const buffer = bin.write(undefined, true) as Buffer;
```

#### Properties

```typescript
class BIN {
  version: number;           // BIN version (1, 2, or 3)
  fields: BINField[];        // Array of fields
  linkedFiles: string[];     // Linked file paths (v2+)
  entryCount: number;        // Number of entries (v2+)
  patchEntries: BINEntry[];  // Patch entries (v2+)
}
```

### `BINField` Class

Represents a field in a BIN file.

```typescript
class BINField {
  constructor(
    nameHash: number,
    type: BINType,
    data: any
  );
  
  nameHash: number;    // FNV1a hash of field name
  type: BINType;       // Field type
  data: any;           // Field value
}
```

### `BINType` Enum

```typescript
enum BINType {
  None = 0,
  Bool = 1,
  S8 = 2,
  U8 = 3,
  S16 = 4,
  U16 = 5,
  S32 = 6,
  U32 = 7,
  S64 = 8,
  U64 = 9,
  Float = 10,
  Vec2 = 11,
  Vec3 = 12,
  Vec4 = 13,
  Matrix = 14,
  Color = 15,
  String = 16,
  Hash = 17,
  File = 18,
  List = 19,
  List2 = 20,
  Pointer = 21,
  Embed = 22,
  Link = 23,
  Option = 24,
  Map = 25,
  Flag = 26
}
```

## WAD Format

### `WAD` Class

Read and write WAD archive files.

#### Constructor

```typescript
import { WAD } from 'ts-ritofile';

const wad = new WAD();
```

#### `read(path: string): void`

Read WAD file (standard).

```typescript
wad.read('archive.wad.client');
```

#### `readStreaming(path: string): void`

Read WAD file with streaming (for large files).

```typescript
wad.readStreaming('large-archive.wad.client');
// Constant memory usage
```

#### `write(path: string): void`

Write WAD file (standard).

```typescript
wad.write('output.wad.client');
```

#### `writeOptimized(path: string): void`

Write WAD file with optimizations (pre-calculated offsets).

```typescript
wad.writeOptimized('output.wad.client');
// 4-6x faster
```

#### `extractAll(outputDir: string): Promise<void>`

Extract all files (sequential).

```typescript
await wad.extractAll('output/');
```

#### `extractEntriesParallel(entries: WADChunk[], outputDir: string, concurrency?: number): Promise<void>`

Extract files in parallel.

```typescript
await wad.extractEntriesParallel(wad.chunks, 'output/', 8);
// 3-5x faster with 8 workers
```

#### `extractChunk(chunk: WADChunk): Buffer`

Extract a single chunk.

```typescript
const chunk = wad.chunks.find(c => c.pathHash === 0x12345678);
if (chunk) {
  const data = wad.extractChunk(chunk);
  fs.writeFileSync('output.bin', data);
}
```

#### `addFile(path: string, data: Buffer): void`

Add a file to the archive.

```typescript
wad.addFile('path/to/file.bin', buffer);
```

#### Properties

```typescript
class WAD {
  signature: string;         // 'RW' or 'WR'
  version: number;           // WAD version
  chunks: WADChunk[];        // Array of chunks
}
```

### `WADChunk` Class

Represents a file in a WAD archive.

```typescript
class WADChunk {
  pathHash: bigint;              // xxHash64 of path
  offset: number;                // File offset
  compressedSize: number;        // Compressed size
  uncompressedSize: number;      // Uncompressed size
  type: WADChunkType;            // Compression type
  duplicate: boolean;            // Is duplicate
  checksum: bigint;              // SHA256 checksum
  data?: Buffer;                 // File data
}
```

### `WADChunkType` Enum

```typescript
enum WADChunkType {
  Uncompressed = 0,
  GZip = 1,
  FileRedirection = 2,
  Zstandard = 3
}
```

## SKL Format

### `SKL` Class

Read and write skeleton files.

#### Constructor

```typescript
import { SKL } from 'ts-ritofile';

const skl = new SKL();
```

#### `read(path?: string, buffer?: Buffer): void`

Read SKL file.

```typescript
skl.read('champion.skl');
```

#### `write(path?: string, rawBuffer?: boolean): Buffer | void`

Write SKL file.

```typescript
skl.write('output.skl');
```

#### Properties

```typescript
class SKL {
  version: number;           // SKL version
  bones: SKLBone[];          // Array of bones
  boneIndices: number[];     // Bone indices
  influences: SKLInfluence[]; // Bone influences
}
```

### `SKLBone` Class

```typescript
class SKLBone {
  name: string;              // Bone name
  parentId: number;          // Parent bone ID (-1 for root)
  scale: number;             // Bone scale
  matrix: number[][];        // 3x4 transform matrix
}
```

## SKN Format

### `SKN` Class

Read and write skin/mesh files.

#### Constructor

```typescript
import { SKN } from 'ts-ritofile';

const skn = new SKN();
```

#### `read(path?: string, buffer?: Buffer): void`

Read SKN file.

```typescript
skn.read('champion.skn');
```

#### `write(path?: string, rawBuffer?: boolean): Buffer | void`

Write SKN file.

```typescript
skn.write('output.skn');
```

#### Properties

```typescript
class SKN {
  version: number;           // SKN version
  submeshes: SKNSubmesh[];   // Array of submeshes
  vertices: SKNVertex[];     // Array of vertices
  indices: number[];         // Triangle indices
}
```

### `SKNSubmesh` Class

```typescript
class SKNSubmesh {
  name: string;              // Submesh name
  startVertex: number;       // First vertex index
  vertexCount: number;       // Number of vertices
  startIndex: number;        // First triangle index
  indexCount: number;        // Number of indices
}
```

### `SKNVertex` Class

```typescript
class SKNVertex {
  position: [number, number, number];     // XYZ position
  boneIndices: number[];                  // Bone indices (4)
  weights: number[];                      // Bone weights (4)
  normal: [number, number, number];       // Normal vector
  uv: [number, number];                   // Texture coordinates
}
```

## ANM Format

### `ANM` Class

Read and write animation files.

#### Constructor

```typescript
import { ANM } from 'ts-ritofile';

const anm = new ANM();
```

#### `read(path?: string, buffer?: Buffer): void`

Read ANM file.

```typescript
anm.read('animation.anm');
```

#### `write(path?: string, rawBuffer?: boolean): Buffer | void`

Write ANM file.

```typescript
anm.write('output.anm');
```

#### Properties

```typescript
class ANM {
  version: number;           // ANM version
  duration: number;          // Animation duration
  fps: number;               // Frames per second
  tracks: ANMTrack[];        // Animation tracks
}
```

### `ANMTrack` Class

```typescript
class ANMTrack {
  boneName: string;          // Target bone name
  boneHash: number;          // Bone name hash
  frames: ANMFrame[];        // Keyframes
}
```

### `ANMFrame` Class

```typescript
class ANMFrame {
  time: number;              // Frame time
  position?: [number, number, number];  // Position
  rotation?: [number, number, number, number];  // Quaternion
  scale?: [number, number, number];     // Scale
}
```

## Hash Functions

### `fnv1a(str: string): number`

Compute FNV-1a hash of a string.

```typescript
import { fnv1a } from 'ts-ritofile';

const hash = fnv1a('fieldName');
console.log(hash.toString(16));  // Hex string
```

### `xxHash64(str: string): bigint`

Compute xxHash64 of a string.

```typescript
import { xxHash64 } from 'ts-ritofile';

const hash = xxHash64('path/to/file.bin');
console.log(hash.toString(16));  // Hex string
```

### `BINHashCache` Class

Cache for hash-to-hex conversions.

```typescript
import { BINHashCache } from 'ts-ritofile';

const cache = new BINHashCache();

// Convert name or hex to hash
const hash = cache.nameOrHexToHash('fieldName');

// Convert hash to hex
const hex = cache.hashToHex(hash);

// Warm cache with common values
cache.warmCache(['field1', 'field2', 'field3']);
```

## Binary Stream

### `BinStream` Class

Low-level binary stream for reading/writing binary data.

#### Static Methods

```typescript
// Create from file
const bs = BinStream.fromFile('file.bin');

// Create from buffer
const bs = BinStream.fromBuffer(buffer);

// Create new (for writing)
const bs = BinStream.create();
```

#### Read Methods

```typescript
// Integers
const u8 = bs.read_u8();
const u16 = bs.read_u16();
const u32 = bs.read_u32();
const u64 = bs.read_u64();

// Fast-path (optimized)
const u32Fast = bs.read_u32_fast();
const f32Fast = bs.read_f32_fast();

// Floats
const [f32] = bs.read_f32();
const [f64] = bs.read_f64();

// Strings
const str = bs.readString(length);
const nullTermStr = bs.readNullTerminatedString();

// Buffers
const buf = bs.read(length);
```

#### Write Methods

```typescript
// Integers
bs.write_u8(value);
bs.write_u16(value);
bs.write_u32(value);
bs.write_u64(value);

// Batch (optimized)
bs.write_u32_batch([1, 2, 3, 4]);
bs.write_f32_batch([1.0, 2.0, 3.0]);

// Floats
bs.write_f32(value);
bs.write_f64(value);

// Strings
bs.writeString(str, length);
bs.writeNullTerminatedString(str);

// Buffers
bs.write(buffer);

// Flush write buffer
bs.flush();
```

#### Position Methods

```typescript
// Get/set position
const pos = bs.tell();
bs.seek(offset);

// Get buffer
const buffer = bs.getBuffer();

// Close stream
bs.close();
```

## Examples

### Complete BIN Workflow

```typescript
import { BIN, BINField, BINType } from 'ts-ritofile';

// Read
const bin = new BIN();
bin.read('input.bin');

// Modify
for (const field of bin.fields) {
  if (field.type === BINType.String) {
    field.data = field.data.toUpperCase();
  }
}

// Add new field
bin.fields.push(
  new BINField(0x12345678, BINType.U32, 100)
);

// Write
bin.write('output.bin');
```

### Complete WAD Workflow

```typescript
import { WAD } from 'ts-ritofile';

// Read
const wad = new WAD();
wad.readStreaming('input.wad.client');

// Extract specific file
const chunk = wad.chunks.find(c => c.pathHash === 0x12345678n);
if (chunk) {
  const data = wad.extractChunk(chunk);
  fs.writeFileSync('extracted.bin', data);
}

// Create new WAD
const newWad = new WAD();
newWad.addFile('file1.bin', buffer1);
newWad.addFile('file2.bin', buffer2);
newWad.writeOptimized('output.wad.client');
```

### Performance Tuning

```typescript
import { setPerformanceConfig, globalBufferPool } from 'ts-ritofile';

// Configure for high performance
setPerformanceConfig({
  bufferPool: {
    maxPoolSize: 256 * 1024 * 1024,
    enableStats: true
  },
  streaming: {
    parallelWorkers: 8
  },
  debug: {
    logPerformance: true
  }
});

// Process files
const bin = new BIN();
bin.read('large-file.bin');
bin.write('output.bin');

// Check statistics
const stats = globalBufferPool.getStats();
console.log('Buffer pool hit rate:', 
  (stats.hits / (stats.hits + stats.misses) * 100).toFixed(2) + '%'
);
```

## Type Definitions

All types are exported from the main module:

```typescript
import {
  // Classes
  BIN, WAD, SKL, SKN, ANM,
  BINField, BINEntry,
  WADChunk,
  SKLBone, SKLInfluence,
  SKNSubmesh, SKNVertex,
  ANMTrack, ANMFrame,
  BinStream,
  BufferPool,
  BINHashCache,
  
  // Enums
  BINType,
  WADChunkType,
  
  // Interfaces
  PerformanceConfig,
  BufferPoolStats,
  
  // Functions
  setPerformanceConfig,
  getPerformanceConfig,
  resetPerformanceConfig,
  fnv1a,
  xxHash64,
  
  // Globals
  globalBufferPool
} from 'ts-ritofile';
```

## Additional Resources

- [README.md](../README.md) - Getting started guide
- [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md) - Upgrading from v1.x
- [PERFORMANCE_GUIDE.md](PERFORMANCE_GUIDE.md) - Performance tuning
- [CHANGELOG.md](../CHANGELOG.md) - Version history
