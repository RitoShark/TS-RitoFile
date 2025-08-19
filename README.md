# TS-RitoFile

A TypeScript library for reading and manipulating League of Legends game files. This is a complete TypeScript port of the original Python pyritofile library, maintaining **1:1 API compatibility** while providing full type safety and modern JavaScript features.

## 🔄 Python Compatibility

This library maintains **exact compatibility** with Python pyritofile:
- ✅ **Identical method names** using Python snake_case (`read_u8`, `write_s`, `read_vec3`)
- ✅ **Identical property names** using Python snake_case (`vertex_type`, `bin_hash`, `bounding_box`)
- ✅ **Identical function signatures** and return types
- ✅ **Identical JSON serialization** output
- ✅ **Identical hash functions** and mathematical operations
- ✅ **Backward compatibility** with old TypeScript camelCase names (deprecated)

## How It Works

TS-RitoFile provides a comprehensive toolkit for working with Riot Games' proprietary file formats used in League of Legends. The library operates by:

1. **Binary Parsing**: Each file format class contains specialized parsers that read binary data structures according to Riot's specifications
2. **Type Safety**: All data structures are fully typed, providing IntelliSense and compile-time error checking
3. **Cross-Platform**: Uses platform-agnostic APIs (ArrayBuffer, typed arrays) that work identically in Node.js and browsers
4. **Memory Efficient**: Processes files using streaming techniques and minimal memory allocations
5. **Hash-Based Lookups**: Implements Riot's hashing algorithms for efficient file identification and extraction from archives

The library abstracts away the complexity of binary file parsing while maintaining the exact same data structures and behavior as the original Python implementation.

## Features

- **Complete file format support**: SKN, SKL, BIN, WAD, TEX, ANM, SO, MAPGEO, BNK, WPK, RST
- **Full API parity**: 100% compatible with Python pyritofile
- **Enhanced streaming**: Memory-efficient operations for large files
- **Hash caching**: Automatic performance optimization for repeated operations
- **Comprehensive compression**: Support for Gzip, Zstd, and other WAD compression types
- **Enhanced error handling**: Specific error types with detailed context
- **Cross-platform**: Works in Node.js and browsers
- **TypeScript native**: Full type definitions included
- **Binary compatible**: Produces identical output to the Python version
- **Modern build system**: CommonJS and ES modules support
- **Zero dependencies**: No external runtime dependencies (compression libraries optional)

## Installation

```bash
npm install ts-ritofile
```

## Quick Start

### Python-Style API (Recommended)

```typescript
import { read_skn, read_skl, read_bin, read_wad, write_json } from 'ts-ritofile';

// Read files using Python-compatible functions
const skn = read_skn('champion.skn');
const skl = read_skl('champion.skl');
const bin = read_bin('data.bin');
const wad = read_wad('archive.wad');

// Access properties using Python names
console.log(`Vertices: ${skn.vertices.length}`);
console.log(`Vertex type: ${skn.vertex_type}`);
console.log(`Bounding box: ${skn.bounding_box}`);

// Export to JSON (identical to Python output)
write_json('champion.json', skn);
```

### Class-Based API

```typescript
import { SKN, SKL, BIN, WAD } from 'ts-ritofile';

// Read files using class instances
const skn = new SKN();
skn.read('champion.skn');

const skl = new SKL();
skl.read('champion.skl');

// Access Python-style properties
console.log(`Skeleton joints: ${skl.joints.length}`);
skl.joints.forEach(joint => {
    console.log(`Joint: ${joint.name} (parent: ${joint.parent})`);
});
```

### Node.js (CommonJS)

```javascript
const { read_skn, write_json } = require('ts-ritofile');

const skn = read_skn('path/to/file.skn');
console.log(`Loaded ${skn.vertices.length} vertices`);
write_json('output.json', skn);
```

### Browser Usage

```html
<script type="module">
import { SKN, readSKN } from 'https://unpkg.com/ts-ritofile/dist/esm/index.js';

// Using class instance
const skn = new SKN();
skn.read(null, arrayBuffer); // Pass ArrayBuffer directly

// Using utility function
const sknData = readSKN('', arrayBuffer);
console.log(sknData.toJSON());
</script>
```

## API Reference

### File Format Classes

All file format classes follow the same pattern:

```typescript
class FileFormat {
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void;
  write(path: string, raw?: boolean): ArrayBuffer | void;
  toJSON(): Record<string, any>;
}
```

#### SKN (Skin Mesh)
```typescript
import { SKN, SKNVertexType } from 'ts-ritofile';

const skn = new SKN();
skn.read('model.skn');

console.log(`Vertices: ${skn.vertices.length}`);
console.log(`Submeshes: ${skn.submeshes.length}`);
console.log(`Vertex Type: ${SKNVertexType[skn.vertexType!]}`);
```

#### SKL (Skeleton)
```typescript
import { SKL } from 'ts-ritofile';

const skl = new SKL();
skl.read('skeleton.skl');

console.log(`Joints: ${skl.joints.length}`);
skl.joints.forEach((joint, i) => {
  console.log(`Joint ${i}: ${joint.name}`);
});
```

#### BIN (Binary Data)
```typescript
import { BIN } from 'ts-ritofile';

const bin = new BIN();
bin.read('data.bin');

// Enhanced properties available
console.log(`Signature: ${bin.signature}`); // 'PROP' or 'PTCH'
console.log(`Version: ${bin.version}`);
console.log(`Is Patch: ${bin.isPatch}`);
console.log(`Links: ${bin.links.length}`);
console.log(`Entries: ${bin.entries.length}`);
console.log(`Patches: ${bin.patches.length}`);

bin.entries.forEach(entry => {
  console.log(`${entry.path}: ${entry.type}`); // type is always a string
});
```

#### WAD (Archive)
```typescript
import { WAD, WADCompressionType } from 'ts-ritofile';

const wad = new WAD();
wad.read('archive.wad');

// Enhanced properties available
console.log(`Signature: ${wad.signature}`); // 'RW'
console.log(`Version: ${wad.version}`);     // e.g., 3.3
console.log(`Files: ${wad.chunks.length}`);

// Memory-efficient chunk processing
const stream = wad.stream('archive.wad', 'r');
wad.chunks.forEach(chunk => {
  console.log(`${chunk.hash}: ${chunk.extension} (${WADCompressionType[chunk.compressionType!]})`);
  
  // Check compression support before reading
  if (chunk.isCompressionSupported(chunk.compressionType!)) {
    chunk.readData(stream); // Load data on demand
    // Process chunk.data...
    chunk.freeData(); // Free memory after processing
  } else {
    console.warn(`Unsupported: ${chunk.getCompressionRequirements(chunk.compressionType!)}`);
  }
});
stream.close();
```

### Utility Functions

The library provides utility functions for common operations:

```typescript
import { 
  readSKN, writeSKN,
  readSKL, writeSKL,
  readBIN, writeBIN,
  readWAD, writeWAD,
  // ... other formats
} from 'ts-ritofile';

// Read files directly
const sknData = readSKN('model.skn');
const sklData = readSKL('skeleton.skl');

// Write files
writeSKN('output.skn', sknData);
writeSKL('output.skl', sklData);
```

### Mathematical Structures

```typescript
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from 'ts-ritofile';

// 3D Vector
const position = new Vector(1.0, 2.0, 3.0);
const direction = new Vector(0.0, 1.0, 0.0);
const interpolated = Vector.lerp(position, direction, 0.5);

// Quaternion for rotations
const rotation = new Quaternion(0, 0, 0, 1);
const rotated = Quaternion.slerp(rotation, new Quaternion(0, 0, 0.707, 0.707), 0.5);

// 4x4 Transformation Matrix
const transform = new Matrix4(
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1
);
const [translation, rotation2, scale] = transform.decompose();
```

### Hash Functions (Python-Compatible)

```typescript
import { Elf, FNV1, FNV1a, bin_hash, wad_hash, name_to_hex, CACHED_BIN_HASHES } from 'ts-ritofile';

// Basic hash functions (Python names)
const hash1 = Elf('filename.txt');
const hash2 = FNV1('data/path');
const hash3 = FNV1a('asset.dds');

// File-specific hash functions (Python names)
const binHashValue = bin_hash('Characters/Ahri/Skins/Base');
const wadHashValue = wad_hash('assets/characters/ahri/ahri.skn');
const hexName = name_to_hex('SomeAssetName');

// ⚡ NEW: Performance-optimized hash caching (identical to Python)
const cache = new CACHED_BIN_HASHES();

// First access computes and caches
const hash4 = cache['myFile.txt'];     // Computes bin_hash('myFile.txt')
const hash5 = cache['anotherFile.bin']; // Computes bin_hash('anotherFile.bin')

// Subsequent accesses return cached values (much faster)
const hash6 = cache['myFile.txt'];     // Returns cached value

// Dictionary-like operations (identical to Python)
console.log(`Cache size: ${cache.size}`);
console.log(`Cached keys: ${cache.keys()}`);
console.log(`Has key: ${cache.has('myFile.txt')}`);

// Iteration support (identical to Python)
for (const [key, hash] of cache) {
  console.log(`${key}: ${hash}`);
}
```

## Supported File Formats

| Format | Description | Read | Write |
|--------|-------------|------|-------|
| SKN | Skin mesh files (3D models) | ✅ | ✅ |
| SKL | Skeleton files (bone hierarchies) | ✅ | ✅ |
| BIN | Binary data files | ✅ | ✅ |
| WAD | Archive files | ✅ | ✅ |
| TEX | Texture files | ✅ | ✅ |
| ANM | Animation files | ✅ | ✅ |
| SO | Static object files (SCO/SCB) | ✅ | ✅ |
| MAPGEO | Map geometry files | ✅ | ✅ |
| BNK | Audio bank files | ✅ | ✅ |
| WPK | Audio package files | ✅ | ✅ |
| RST | Additional format files | ✅ | ❌ |

## TypeScript Support

This library is written in TypeScript and includes complete type definitions:

```typescript
import { SKN, SKNVertex, SKNSubmesh, SKNVertexType } from 'ts-ritofile';

const skn: SKN = new SKN();
const vertex: SKNVertex = skn.vertices[0];
const vertexType: SKNVertexType = skn.vertexType!;
```

## Browser Compatibility

The library works in modern browsers that support:
- ES2020 features
- ArrayBuffer and typed arrays
- ES modules (for the ESM build)

For older browsers, use the CommonJS build with a bundler like Webpack or Rollup.

## Node.js Compatibility

- Node.js 14.0.0 or higher
- Works with both CommonJS and ES modules
- Full Buffer support for binary operations

## New Features & Enhancements

### Streaming Operations
Memory-efficient processing for large files:
```typescript
// Stream reading for large WAD files
const wad = new WAD();
wad.read('large-archive.wad'); // Loads metadata only
const stream = wad.stream('large-archive.wad', 'r');

for (const chunk of wad.chunks) {
  chunk.readData(stream); // Load data on demand
  // Process chunk...
  chunk.freeData(); // Free memory
}
stream.close();
```

### Hash Caching
Automatic performance optimization:
```typescript
const cache = new CACHED_BIN_HASHES();
const hash1 = cache['file1.txt']; // Computes and caches
const hash2 = cache['file1.txt']; // Returns cached (faster)
```

### 🗜️ Compression & Decompression Support

Full WAD archive support with multiple compression formats:

```typescript
import { WAD, WADCompressionType } from 'ts-ritofile';

const wad = new WAD();
wad.read('archive.wad');

// Check compression support for each chunk
wad.chunks.forEach(chunk => {
  const isSupported = chunk.isCompressionSupported(chunk.compressionType!);
  
  if (isSupported) {
    // Safe to decompress
    const stream = wad.stream('archive.wad', 'r');
    chunk.read_data(stream);  // Automatically decompresses
    console.log(`Decompressed ${chunk.data?.length} bytes`);
    chunk.free_data();        // Free memory after processing
    stream.close();
  } else {
    // Show installation requirements
    const requirements = chunk.getCompressionRequirements(chunk.compressionType!);
    console.warn(`Unsupported compression: ${requirements}`);
  }
});
```

**Supported Compression Types:**
- **Raw (0)**: No compression, always supported
- **Gzip (1)**: Requires `npm install pako @types/pako`
- **Zstd (3)**: Requires `npm install @bokuweb/zstd-wasm`
- **ZstdChunked (4)**: Requires `npm install @bokuweb/zstd-wasm`
- **Satellite (2)**: Not supported (legacy format)

### Enhanced Error Handling
Specific error types with context:
```typescript
try {
  chunk.read_data(stream);
} catch (error) {
  if (error instanceof CompressionError) {
    console.error(`Compression failed: ${error.compressionType}`);
    console.error(`Install: ${chunk.getCompressionRequirements(chunk.compressionType!)}`);
  } else if (error instanceof StreamError) {
    console.error(`Stream error: ${error.operation}`);
  }
}
```

### Compression Support
Optional compression libraries for full WAD support:
```bash
# Install for Gzip support
npm install pako @types/pako

# Install for Zstd support  
npm install @bokuweb/zstd-wasm
```

## Documentation

### 📚 Complete Documentation
- **[API Documentation](./API.md)** - Complete API reference with Python compatibility
- **[Migration Guide](./MIGRATION.md)** - Step-by-step migration from old API
- **[Python Compatibility](./PYTHON_COMPATIBILITY.md)** - Side-by-side Python/TypeScript examples
- **[Troubleshooting Guide](./TROUBLESHOOTING.md)** - Common issues and solutions

### 🔧 Supported File Formats
| Format | Description | Python Compatible |
|--------|-------------|-------------------|
| SKN | Skin mesh files (3D models) | ✅ |
| SKL | Skeleton files (bone hierarchies) | ✅ |
| BIN | Binary data files | ✅ |
| WAD | Archive files | ✅ |
| TEX | Texture files | ✅ |
| ANM | Animation files | ✅ |
| SO | Static object files (SCO/SCB) | ✅ |
| MAPGEO | Map geometry files | ✅ |
| BNK | Audio bank files | ✅ |
| WPK | Audio package files | ✅ |
| RST | Additional format files | ✅ |

### 💡 Examples

Comprehensive examples are available in the `examples/` directory:

- **[Basic Usage](./examples/basic-usage.ts)** - File reading with Python-style API
- **[Streaming Operations](./examples/streaming-operations.ts)** - Memory-efficient processing
- **[Hash Caching](./examples/hash-caching.ts)** - Performance optimization
- **[Compression Handling](./examples/compression-handling.ts)** - Working with compressed files
- **[Error Handling](./examples/error-handling.ts)** - Comprehensive error management
- **[Python Compatibility](./examples/python-compatibility.ts)** - Identical Python/TypeScript usage

Run all examples:
```bash
npx ts-node examples/run-all-examples.ts
```

## Performance

The library is optimized for performance:
- Efficient binary parsing using typed arrays
- Minimal memory allocations
- Streaming support for large files
- Automatic hash caching for repeated operations
- On-demand data loading for WAD chunks
- Zero runtime dependencies (compression libraries optional)

## Python Compatibility Examples

The TypeScript API is **identical** to the Python version:

### File Reading
```python
# Python
from pyritofile import read_skn, read_bin
skn = read_skn('champion.skn')
bin_data = read_bin('data.bin')
print(f"Vertex type: {skn.vertex_type}")
```

```typescript
// TypeScript (identical)
import { read_skn, read_bin } from 'ts-ritofile';
const skn = read_skn('champion.skn');
const binData = read_bin('data.bin');
console.log(`Vertex type: ${skn.vertex_type}`);
```

### Binary Stream Operations
```python
# Python
from pyritofile.stream import BinStream
bs = BinStream(data)
values = bs.read_u8(4)        # [1, 2, 3, 4]
position = bs.read_vec3()[0]  # Vector(x, y, z)
```

```typescript
// TypeScript (identical)
import { BinStream } from 'ts-ritofile';
const bs = new BinStream(data);
const values = bs.read_u8(4);        // [1, 2, 3, 4]
const position = bs.read_vec3()[0];  // Vector(x, y, z)
```

### JSON Serialization
```python
# Python
from pyritofile import write_json, to_json
write_json('output.json', skn)
json_string = to_json(skn)
```

```typescript
// TypeScript (identical)
import { write_json, to_json } from 'ts-ritofile';
write_json('output.json', skn);
const jsonString = to_json(skn);
```

## 🔄 Migration from Old TypeScript API

If you're upgrading from the old camelCase API, the library now uses **Python snake_case naming** for complete compatibility:

### Quick Migration Examples

```typescript
// ❌ Old (deprecated but still works)
import { readSkn, writeJson } from 'ts-ritofile';
const skn = readSkn('file.skn');
console.log(skn.vertexType);
console.log(skn.boundingBox);
skn.submeshes.forEach(submesh => {
  console.log(submesh.vertexStart, submesh.binHash);
});
writeJson('out.json', skn);

// ✅ New (Python-compatible)
import { read_skn, write_json } from 'ts-ritofile';
const skn = read_skn('file.skn');
console.log(skn.vertex_type);        // snake_case property
console.log(skn.bounding_box);       // snake_case property
skn.submeshes.forEach(submesh => {
  console.log(submesh.vertex_start, submesh.bin_hash);  // snake_case properties
});
write_json('out.json', skn);         // snake_case function
```

### BinStream Migration

```typescript
// ❌ Old (TypeScript style)
const stream = new BinStream(data);
const value = stream.readU8();        // Returns number
const values = stream.readU8(4);      // Returns number[]
const position = stream.readVec3();   // Returns Vector
stream.writeString("hello", 10);

// ✅ New (Python style)
const stream = new BinStream(data);
const value = stream.read_u8()[0];    // Returns [number], get first element
const values = stream.read_u8(4);     // Returns number[]
const position = stream.read_vec3()[0]; // Returns [Vector], get first element
stream.write_s("hello", 10);          // Python method name
```

### Hash Caching (New Feature)

```typescript
// ✅ New: Performance optimization with automatic caching
import { CACHED_BIN_HASHES } from 'ts-ritofile';

const cache = new CACHED_BIN_HASHES();
const hash1 = cache['file.txt'];  // Computes and caches
const hash2 = cache['file.txt'];  // Returns cached (much faster)
```

See [MIGRATION.md](./MIGRATION.md) for a complete migration guide with all method and property name changes.

## Contributing

Contributions are welcome! Please ensure:
- All tests pass (`npm test`)
- Code follows the existing style (`npm run lint`)
- TypeScript compiles without errors (`npm run typecheck`)

## License

MIT License - see LICENSE file for details.

## Credits

- Original Python library by [Tarngaina](https://github.com/tarngaina) from the [LtMAO](https://github.com/tarngaina/LtMAO) project
- Python package published by [GuiSaiUwU](https://github.com/GuiSaiUwU)
- TypeScript port maintains full compatibility with the original

## Related Projects

- [LeagueToolkit](https://github.com/LeagueToolkit/LeagueToolkit) - C# library for League of Legends files
- [LtMAO](https://github.com/tarngaina/LtMAO) - Original project containing the Python implementation