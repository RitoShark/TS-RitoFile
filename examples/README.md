# Examples

This directory contains comprehensive examples demonstrating the Python-compatible API of ts-ritofile.

## 🚀 Quick Start

Run all examples:
```bash
npx ts-node examples/run-all-examples.ts
```

Run individual examples:
```bash
npx ts-node examples/basic-usage.ts
npx ts-node examples/python-compatibility.ts
npx ts-node examples/hash-caching.ts
npx ts-node examples/streaming-operations.ts
npx ts-node examples/compression-handling.ts
npx ts-node examples/error-handling.ts
```

## 📁 Example Files

### [basic-usage.ts](./basic-usage.ts)
**File reading and basic operations with Python-style API**

Demonstrates:
- Reading SKN, SKL, BIN, and WAD files
- Using Python-compatible function names (`read_skn`, `write_json`)
- Accessing Python-style properties (`vertex_type`, `bin_hash`)
- Working with ArrayBuffers in browser/Node.js
- JSON serialization with identical output to Python

### [python-compatibility.ts](./python-compatibility.ts)
**Side-by-side Python/TypeScript usage examples**

Shows identical code patterns:
- File reading operations
- Binary stream operations
- Hash functions
- Mathematical operations
- JSON serialization
- Error handling

Every example includes both Python and TypeScript code that produces identical results.

### [hash-caching.ts](./hash-caching.ts)
**Performance optimization with CACHED_BIN_HASHES**

Demonstrates:
- Automatic hash caching for performance
- Dictionary-like operations
- Performance comparisons
- Memory usage optimization
- Real-world usage scenarios

### [streaming-operations.ts](./streaming-operations.ts)
**Memory-efficient processing of large files**

Shows:
- Loading metadata without full file data
- Processing WAD chunks on demand
- Memory management with `free_data()`
- Compression support detection
- Error handling in streaming operations

### [compression-handling.ts](./compression-handling.ts)
**Working with compressed WAD files and different compression types**

Demonstrates:
- Compression type detection and support checking
- Safe chunk data reading with compression support
- Installation requirements for compression libraries
- Batch processing with error recovery
- Memory-efficient processing of large compressed archives

### [error-handling.ts](./error-handling.ts)
**Robust error handling and recovery patterns**

Covers:
- File format validation
- Compression error handling
- Stream operation errors
- Graceful degradation
- Batch processing with error recovery

### [run-all-examples.ts](./run-all-examples.ts)
**Master script to run all examples**

Executes all examples with:
- Proper timing and separation
- Error reporting
- Summary statistics
- Usage instructions

## 🐍 Python Compatibility

All examples demonstrate **1:1 compatibility** with Python pyritofile:

```python
# Python
from pyritofile import read_skn, write_json
skn = read_skn('champion.skn')
print(f"Vertex type: {skn.vertex_type}")
write_json('output.json', skn)
```

```typescript
// TypeScript (identical)
import { read_skn, write_json } from 'ts-ritofile';
const skn = read_skn('champion.skn');
console.log(`Vertex type: ${skn.vertex_type}`);
write_json('output.json', skn);
```

## 📋 Requirements

### Node.js Examples
- Node.js 14.0.0 or higher
- TypeScript (for ts-node)

### Optional Dependencies
For full WAD compression support:
```bash
npm install pako @types/pako          # Gzip compression
npm install @bokuweb/zstd-wasm        # Zstd compression
```

### Test Files
Some examples reference test files in `test_files/` directory. Replace these paths with actual League of Legends game files:

- `test_files/champion.skn` - Skin mesh file
- `test_files/champion.skl` - Skeleton file  
- `test_files/data.bin` - Binary data file
- `test_files/archive.wad` - WAD archive file

## 🔧 Usage Patterns

### Basic File Reading
```typescript
import { read_skn, read_bin, read_wad } from 'ts-ritofile';

const skn = read_skn('champion.skn');
const bin = read_bin('data.bin');
const wad = read_wad('archive.wad');
```

### Stream Operations
```typescript
import { BinStream } from 'ts-ritofile';

const bs = new BinStream(data);
const values = bs.read_u8(4);        // [1, 2, 3, 4]
const position = bs.read_vec3()[0];  // Vector(x, y, z)
```

### Hash Caching
```typescript
import { CACHED_BIN_HASHES } from 'ts-ritofile';

const cache = new CACHED_BIN_HASHES();
const hash1 = cache['file.txt'];  // Computes and caches
const hash2 = cache['file.txt'];  // Returns cached (faster)
```

### Error Handling
```typescript
import { read_skn, WrongFileSignatureError } from 'ts-ritofile';

try {
    const skn = read_skn('file.skn');
} catch (error) {
    if (error instanceof WrongFileSignatureError) {
        console.log(`Wrong signature: ${error.expected} vs ${error.actual}`);
    }
}
```

## 🎯 Key Features Demonstrated

- ✅ **Python API Compatibility**: Identical method and property names
- ✅ **Snake_case Naming**: All Python-style names (`read_u8`, `vertex_type`)
- ✅ **Identical JSON Output**: Same serialization as Python PRFEncoder
- ✅ **Hash Caching**: Performance optimization with CACHED_BIN_HASHES
- ✅ **Memory Efficiency**: Streaming operations for large files
- ✅ **Error Handling**: Comprehensive error types and recovery
- ✅ **Backward Compatibility**: Old camelCase names still work (deprecated)

## 📚 Related Documentation

- **[../API.md](../API.md)** - Complete API reference
- **[../MIGRATION.md](../MIGRATION.md)** - Migration from old API
- **[../PYTHON_COMPATIBILITY.md](../PYTHON_COMPATIBILITY.md)** - Detailed Python examples
- **[../TROUBLESHOOTING.md](../TROUBLESHOOTING.md)** - Common issues and solutions

## 🤝 Contributing

When adding new examples:

1. Follow the existing pattern of showing Python/TypeScript side-by-side
2. Include actual working code that can be executed
3. Add comprehensive comments explaining the functionality
4. Update this README with the new example
5. Add the new example to `run-all-examples.ts`

## 💡 Tips

- Start with `basic-usage.ts` to understand the fundamentals
- Use `python-compatibility.ts` to see exact Python equivalents
- Check `error-handling.ts` for robust production patterns
- Use `hash-caching.ts` for performance optimization
- Use `streaming-operations.ts` for memory-efficient processing

## 🐛 Troubleshooting

If examples fail:

1. **Missing test files**: Replace file paths with actual game files
2. **Missing dependencies**: Install optional compression libraries
3. **Node.js version**: Ensure Node.js 14.0.0 or higher
4. **TypeScript errors**: Run `npm install` to ensure dependencies

For more help, see [../TROUBLESHOOTING.md](../TROUBLESHOOTING.md).