# Migration Guide: TypeScript to Python Compatibility

This guide helps you migrate from the old TypeScript-style API to the new Python-compatible API in ts-ritofile.

## Overview

The ts-ritofile library has been updated to maintain 1:1 compatibility with the Python pyritofile library. This means:

- All method names now use Python snake_case naming
- All property names use Python snake_case naming  
- All function signatures match Python exactly
- Return types and behaviors are identical to Python
- JSON serialization produces identical output

## Quick Reference

### Method Name Changes

| Old (TypeScript) | New (Python) | Notes |
|------------------|--------------|-------|
| `readU8()` | `read_u8()` | Always returns array |
| `readI16()` | `read_i16()` | Always returns array |
| `readF32()` | `read_f32()` | Always returns array |
| `readVec2()` | `read_vec2()` | Always returns array |
| `readVec3()` | `read_vec3()` | Always returns array |
| `readQuat()` | `read_quat()` | Always returns array |
| `readMat4()` | `read_mtx4()` | Always returns array |
| `readString()` | `read_s()` | String reading |
| `readCString()` | `read_c_until0()` | C-style string |
| `readLengthPrefixedString()` | `read_s_sized16()` | Length-prefixed |
| `writeU8()` | `write_u8()` | Write operations |
| `writeString()` | `write_s()` | String writing |

### Property Name Changes

| Old (TypeScript) | New (Python) | Class |
|------------------|--------------|-------|
| `binHash` | `bin_hash` | SKN, BIN |
| `vertexStart` | `vertex_start` | SKNSubmesh |
| `vertexCount` | `vertex_count` | SKNSubmesh |
| `indexStart` | `index_start` | SKNSubmesh |
| `indexCount` | `index_count` | SKNSubmesh |
| `boundingBox` | `bounding_box` | SKN |
| `boundingSphere` | `bounding_sphere` | SKN |
| `vertexType` | `vertex_type` | SKN |
| `vertexSize` | `vertex_size` | SKN |
| `hashType` | `hash_type` | BINField |
| `compressionType` | `compression_type` | WADChunk |

### Function Name Changes

| Old (TypeScript) | New (Python) |
|------------------|--------------|
| `readSkn()` | `read_skn()` |
| `writeSkn()` | `write_skn()` |
| `readBin()` | `read_bin()` |
| `writeBin()` | `write_bin()` |
| `readWad()` | `read_wad()` |
| `writeWad()` | `write_wad()` |
| `writeJson()` | `write_json()` |
| `toJson()` | `to_json()` |

## Step-by-Step Migration

### 1. Update Import Statements

**Before:**
```typescript
import { SKN, readSkn, writeJson } from 'ts-ritofile';
```

**After:**
```typescript
import { SKN, read_skn, write_json } from 'ts-ritofile';
```

### 2. Update Function Calls

**Before:**
```typescript
const skn = readSkn('champion.skn');
writeJson('output.json', skn);
```

**After:**
```typescript
const skn = read_skn('champion.skn');
write_json('output.json', skn);
```

### 3. Update Property Access

**Before:**
```typescript
console.log(skn.vertexType);
console.log(skn.boundingBox);
skn.submeshes.forEach(submesh => {
  console.log(submesh.vertexStart, submesh.vertexCount);
});
```

**After:**
```typescript
console.log(skn.vertex_type);
console.log(skn.bounding_box);
skn.submeshes.forEach(submesh => {
  console.log(submesh.vertex_start, submesh.vertex_count);
});
```

### 4. Update BinStream Usage

**Before:**
```typescript
const stream = new BinStream(data);
const value = stream.readU8();        // Returns number
const values = stream.readU8(4);      // Returns number[]
const position = stream.readVec3();   // Returns Vector
const text = stream.readString(10);   // Returns string

stream.writeU8(1, 2, 3);
stream.writeVec3(new Vector(1, 2, 3));
```

**After:**
```typescript
const stream = new BinStream(data);
const value = stream.read_u8()[0];    // Returns [number], get first element
const values = stream.read_u8(4);     // Returns number[]
const position = stream.read_vec3()[0]; // Returns [Vector], get first element
const text = stream.read_s(10);       // Returns string

stream.write_u8(1, 2, 3);
stream.write_vec3(new Vector(1, 2, 3));
```

### 5. Handle Return Type Changes

The Python-style methods always return arrays for consistency:

**Before:**
```typescript
// TypeScript methods return single values or arrays
const u8Value = stream.readU8();      // number
const u8Values = stream.readU8(4);    // number[]
const vec = stream.readVec3();        // Vector
const vecs = stream.readVec3(2);      // Vector[]
```

**After:**
```typescript
// Python methods always return arrays
const u8Value = stream.read_u8()[0];  // [number] → number
const u8Values = stream.read_u8(4);   // number[]
const vec = stream.read_vec3()[0];    // [Vector] → Vector
const vecs = stream.read_vec3(2);     // Vector[]
```

## Backward Compatibility

All old method names are still available as deprecated aliases:

```typescript
// These still work but show deprecation warnings
const skn = readSkn('file.skn');      // ⚠️ Deprecated
const value = stream.readU8();        // ⚠️ Deprecated
console.log(skn.vertexType);          // ⚠️ Deprecated

// Use these instead
const skn = read_skn('file.skn');     // ✅ Recommended
const value = stream.read_u8()[0];    // ✅ Recommended
console.log(skn.vertex_type);         // ✅ Recommended
```

## New Features

### 1. Hash Caching

Automatic performance optimization for repeated hash operations:

```typescript
import { CACHED_BIN_HASHES } from 'ts-ritofile';

const cache = new CACHED_BIN_HASHES();

// First access computes and caches
const hash1 = cache['myFile.txt'];     // Computes bin_hash('myFile.txt')
const hash2 = cache['anotherFile'];    // Computes bin_hash('anotherFile')

// Subsequent accesses return cached values (much faster)
const hash3 = cache['myFile.txt'];     // Returns cached value

// Dictionary-like operations
console.log(`Cache size: ${cache.size}`);
console.log(`Cached keys: ${cache.keys()}`);
```

### 2. Enhanced String Methods

New string reading methods matching Python exactly:

```typescript
const stream = new BinStream(data);

// Python-style string methods
const text1 = stream.read_s(10);                    // Read 10 characters
const text2 = stream.read_s_padded(16);             // Read padded string
const text3 = stream.read_s_sized16();              // Read length-prefixed (16-bit length)
const text4 = stream.read_s_sized32();              // Read length-prefixed (32-bit length)
const text5 = stream.read_c_until0();               // Read until null terminator
const text6 = stream.read_c_sep_0(20);              // Read with null separator

// RST format methods
const ul = stream.read_ul();                        // Read unsigned long
const ull = stream.read_ull();                      // Read unsigned long long
```

### 3. Exact JSON Serialization

JSON output now matches Python PRFEncoder exactly:

```typescript
import { write_json, to_json, PRFEncoder } from 'ts-ritofile';

// Identical JSON output to Python
const jsonString = to_json(skn);
write_json('output.json', skn);

// Custom encoding with binary data as hex strings
const customJson = JSON.stringify(obj, PRFEncoder.replacer, 4);
```

### 4. Compression Support (New Feature)

Full WAD compression support with automatic detection:

```typescript
import { WAD, WADCompressionType, CompressionError } from 'ts-ritofile';

const wad = new WAD();
wad.read('archive.wad');

// Check compression support before reading
wad.chunks.forEach(chunk => {
  if (chunk.is_compression_supported(chunk.compression_type!)) {
    const stream = wad.stream('archive.wad', 'r');
    try {
      chunk.read_data(stream);  // Automatically decompresses
      console.log(`Decompressed ${chunk.data?.length} bytes`);
      chunk.free_data();        // Free memory after processing
    } catch (error) {
      if (error instanceof CompressionError) {
        console.error(`Compression failed: ${error.compressionType}`);
      }
    } finally {
      stream.close();
    }
  } else {
    const requirements = chunk.get_compression_requirements(chunk.compression_type!);
    console.warn(`Install required: ${requirements}`);
  }
});
```

### 5. Enhanced BinStream Methods

New string reading methods for complete Python compatibility:

```typescript
const stream = new BinStream(data);

// RST format methods (new)
const ul = stream.read_ul();                        // Read unsigned long
const ull = stream.read_ull();                      // Read unsigned long long

// Enhanced string methods
const text1 = stream.read_c_sep_0(20);              // Read with null separator
const text2 = stream.read_s_padded(16, 'utf8');     // Read padded with encoding

// Write methods
stream.write_ul(12345);                             // Write unsigned long
stream.write_ull(1234567890);                       // Write unsigned long long
stream.write_c_sep_0("test");                       // Write with null separator
```

## Common Migration Issues

### Issue 1: Single Value vs Array Returns

**Problem:**
```typescript
// This breaks because read_u8() returns array
const value = stream.read_u8();  // [number] not number
if (value === 42) { ... }        // Always false
```

**Solution:**
```typescript
// Get first element for single values
const value = stream.read_u8()[0];  // number
if (value === 42) { ... }           // Works correctly
```

### Issue 2: Property Name Errors

**Problem:**
```typescript
// Property doesn't exist
console.log(skn.vertexType);  // undefined
```

**Solution:**
```typescript
// Use Python property name
console.log(skn.vertex_type);  // Works correctly
```

### Issue 3: Function Not Found

**Problem:**
```typescript
// Function doesn't exist
const skn = readSkn('file.skn');  // TypeError
```

**Solution:**
```typescript
// Use Python function name
const skn = read_skn('file.skn');  // Works correctly
```

## Testing Your Migration

1. **Check for deprecation warnings** in your TypeScript compiler output
2. **Run your existing tests** to ensure functionality is preserved
3. **Compare JSON output** with Python pyritofile if you have both
4. **Verify binary compatibility** by reading/writing the same files

## Performance Considerations

- **Hash caching**: Use `CACHED_BIN_HASHES` for repeated hash operations
- **Array returns**: Python-style methods return arrays, which may have slight overhead
- **Memory usage**: New methods maintain compatibility without significant memory impact

## Getting Help

If you encounter issues during migration:

1. Check the deprecation warnings for guidance
2. Refer to the Python pyritofile documentation for expected behavior
3. Use the compatibility examples in this guide
4. Test with small files first before migrating large codebases

## Timeline

- **Current**: Both old and new APIs are available
- **Future**: Old camelCase APIs will be removed in a major version update
- **Recommendation**: Migrate to Python-style APIs as soon as possible