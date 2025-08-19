# Troubleshooting Guide

This guide helps you resolve common issues when using ts-ritofile, especially when migrating from the old API or ensuring Python compatibility.

## Common Issues

### 1. Method Not Found Errors

**Error:**
```
TypeError: stream.readU8 is not a function
```

**Cause:** Using old TypeScript method names instead of Python-style names.

**Solution:**
```typescript
// ❌ Old way (deprecated)
const value = stream.readU8();

// ✅ New way (Python-compatible)
const value = stream.read_u8()[0];  // Note: returns array, get first element
```

**Quick Fix:** Update all method names to snake_case:
- `readU8` → `read_u8`
- `writeString` → `write_s`
- `readVec3` → `read_vec3`

### 2. Property Not Found Errors

**Error:**
```
console.log(skn.vertexType);  // undefined
```

**Cause:** Using old TypeScript property names instead of Python-style names.

**Solution:**
```typescript
// ❌ Old way
console.log(skn.vertexType);

// ✅ New way (Python-compatible)
console.log(skn.vertex_type);
```

**Quick Fix:** Update all property names to snake_case:
- `vertexType` → `vertex_type`
- `boundingBox` → `bounding_box`
- `binHash` → `bin_hash`

### 3. Unexpected Array Returns

**Error:**
```typescript
const value = stream.read_u8();
if (value === 42) {  // This always fails
    // Never executes
}
```

**Cause:** Python-style methods always return arrays for consistency.

**Solution:**
```typescript
// ❌ Comparing array to number
const value = stream.read_u8();
if (value === 42) { ... }  // Always false

// ✅ Get first element for single values
const value = stream.read_u8()[0];
if (value === 42) { ... }  // Works correctly

// ✅ Or handle as array
const values = stream.read_u8(4);
values.forEach(v => console.log(v));
```

### 4. Function Import Errors

**Error:**
```
import { readSkn } from 'ts-ritofile';  // Error: readSkn is not exported
```

**Cause:** Using old function names in imports.

**Solution:**
```typescript
// ❌ Old import
import { readSkn, writeJson } from 'ts-ritofile';

// ✅ New import (Python-compatible)
import { read_skn, write_json } from 'ts-ritofile';
```

### 5. JSON Serialization Issues

**Error:**
```
TypeError: Converting circular structure to JSON
```

**Cause:** Not using the proper JSON encoder for file objects.

**Solution:**
```typescript
// ❌ Using standard JSON.stringify
const json = JSON.stringify(skn);  // May fail with circular references

// ✅ Using Python-compatible encoder
import { to_json, PRFEncoder } from 'ts-ritofile';

const json = to_json(skn);  // Handles file objects properly
// or
const json = JSON.stringify(skn, PRFEncoder.replacer, 4);
```

### 6. Binary Data Display Issues

**Error:**
```
// Binary data shows as: [object ArrayBuffer]
console.log(chunk.data);
```

**Cause:** ArrayBuffer doesn't have a meaningful string representation.

**Solution:**
```typescript
// ❌ Direct logging
console.log(chunk.data);  // [object ArrayBuffer]

// ✅ Convert to hex string (Python-compatible format)
import { PRFEncoder } from 'ts-ritofile';
const hexString = PRFEncoder.default(chunk.data);
console.log(hexString);  // "01 02 03 FF" (uppercase hex with spaces)

// ✅ Or get byte length
console.log(`Data size: ${chunk.data?.byteLength} bytes`);
```

### 7. File Path Issues in Browser

**Error:**
```
Error: write_json is only available in Node.js environment
```

**Cause:** Trying to use file system operations in browser.

**Solution:**
```typescript
// ❌ In browser
write_json('output.json', skn);  // Fails

// ✅ In browser - get JSON string instead
const jsonString = to_json(skn);
// Then handle the string (download, display, etc.)

// ✅ In Node.js - file operations work
write_json('output.json', skn);  // Works
```

### 8. Compression Library Missing

**Error:**
```
Error: Zstd compression not supported. Install @bokuweb/zstd-wasm
```

**Cause:** WAD file uses compression that requires optional dependencies.

**Solution:**
```bash
# Install required compression libraries
npm install pako @types/pako          # For Gzip compression
npm install @bokuweb/zstd-wasm        # For Zstd compression
```

**Check compression support:**
```typescript
import { WAD } from 'ts-ritofile';

const wad = new WAD();
wad.read('archive.wad');

wad.chunks.forEach(chunk => {
    const isSupported = chunk.isCompressionSupported(chunk.compression_type!);
    if (!isSupported) {
        const requirements = chunk.getCompressionRequirements(chunk.compression_type!);
        console.warn(`Unsupported compression: ${requirements}`);
    }
});
```

### 9. Memory Issues with Large Files

**Error:**
```
RangeError: Invalid array buffer length
```

**Cause:** Loading very large files into memory at once.

**Solution:**
```typescript
// ❌ Loading entire WAD into memory
const wad = new WAD();
wad.read('huge_archive.wad');
wad.chunks.forEach(chunk => {
    chunk.read_data(stream);  // Loads all chunks
});

// ✅ Process chunks on demand
const wad = new WAD();
wad.read('huge_archive.wad');  // Only loads metadata
const stream = wad.stream('huge_archive.wad', 'r');

wad.chunks.forEach(chunk => {
    chunk.read_data(stream);   // Load data
    // Process chunk...
    chunk.free_data();         // Free memory immediately
});
stream.close();
```

### 10. TypeScript Type Errors

**Error:**
```
Property 'vertex_type' does not exist on type 'SKN'
```

**Cause:** Using outdated type definitions or IDE cache.

**Solution:**
1. **Update the library:**
   ```bash
   npm update ts-ritofile
   ```

2. **Clear TypeScript cache:**
   ```bash
   # VS Code
   Ctrl+Shift+P → "TypeScript: Restart TS Server"
   
   # Command line
   rm -rf node_modules/.cache
   ```

3. **Check import:**
   ```typescript
   // ✅ Correct import
   import { SKN } from 'ts-ritofile';
   
   const skn = new SKN();
   console.log(skn.vertex_type);  // Should work
   ```

## Debugging Tips

### 1. Enable Deprecation Warnings

Make sure you see deprecation warnings for old method names:

```typescript
// This should show a warning in TypeScript
const skn = readSkn('file.skn');  // ⚠️ Deprecated warning

// Use this instead
const skn = read_skn('file.skn');  // ✅ No warning
```

### 2. Compare with Python Output

If you have access to Python pyritofile, compare outputs:

```python
# Python
from pyritofile import read_skn, to_json
skn = read_skn('test.skn')
print(to_json(skn))
```

```typescript
// TypeScript
import { read_skn, to_json } from 'ts-ritofile';
const skn = read_skn('test.skn');
console.log(to_json(skn));
```

The JSON output should be identical.

### 3. Check Method Return Types

Use TypeScript's type system to understand return types:

```typescript
import { BinStream } from 'ts-ritofile';

const stream = new BinStream(data);

// Hover over these in your IDE to see return types
const oldValue = stream.readU8();     // number | number[]
const newValue = stream.read_u8();    // number[]

// Handle accordingly
const singleOld = Array.isArray(oldValue) ? oldValue[0] : oldValue;
const singleNew = newValue[0];
```

### 4. Validate File Formats

Check if files are valid before processing:

```typescript
import { SKN, WrongFileSignatureError } from 'ts-ritofile';

try {
    const skn = new SKN();
    skn.read('suspicious_file.skn');
    
    // Validate basic properties
    if (!skn.signature || !skn.version) {
        throw new Error('Invalid SKN file: missing signature or version');
    }
    
    console.log(`Valid SKN file: ${skn.signature} v${skn.version}`);
    
} catch (error) {
    if (error instanceof WrongFileSignatureError) {
        console.error(`Not an SKN file: expected signature, got ${error.actual}`);
    } else {
        console.error(`Error reading file: ${error.message}`);
    }
}
```

## Performance Issues

### 1. Slow Hash Operations

**Problem:** Repeated hash calculations are slow.

**Solution:** Use hash caching:

```typescript
// ❌ Slow - recalculates every time
const files = ['file1.txt', 'file2.txt', 'file1.txt', 'file3.txt'];
files.forEach(file => {
    const hash = bin_hash(file);  // Recalculates for file1.txt
    console.log(hash);
});

// ✅ Fast - uses caching
import { CACHED_BIN_HASHES } from 'ts-ritofile';
const cache = new CACHED_BIN_HASHES();

files.forEach(file => {
    const hash = cache[file];  // Cached after first calculation
    console.log(hash);
});
```

### 2. Memory Usage with Large WADs

**Problem:** High memory usage when processing WAD files.

**Solution:** Process chunks on demand:

```typescript
// ❌ High memory usage
const wad = new WAD();
wad.read('large.wad');
const stream = wad.stream('large.wad', 'r');

// Loads all chunks into memory
wad.chunks.forEach(chunk => chunk.read_data(stream));

// ✅ Low memory usage
wad.chunks.forEach(chunk => {
    chunk.read_data(stream);    // Load
    // Process chunk data...
    chunk.free_data();          // Free immediately
});
stream.close();
```

## Getting Help

### 1. Check Documentation

- **API Documentation:** `API.md`
- **Migration Guide:** `MIGRATION.md`
- **Python Compatibility:** `PYTHON_COMPATIBILITY.md`

### 2. Enable Verbose Logging

```typescript
// Add debugging to understand what's happening
console.log('Reading file...');
const skn = read_skn('file.skn');
console.log(`Loaded SKN: ${skn.signature} v${skn.version}`);
console.log(`Vertices: ${skn.vertices.length}`);
console.log(`Properties:`, Object.keys(skn));
```

### 3. Test with Small Files

Start with small, known-good files before processing large datasets:

```typescript
// Test with a simple file first
try {
    const testSkn = read_skn('simple_test.skn');
    console.log('Basic reading works');
    
    const json = to_json(testSkn);
    console.log('JSON serialization works');
    
    // Then try your actual files
    const realSkn = read_skn('complex_file.skn');
    
} catch (error) {
    console.error('Test failed:', error);
}
```

### 4. Compare File Sizes

Ensure files are reasonable sizes:

```typescript
import * as fs from 'fs';

const stats = fs.statSync('file.skn');
console.log(`File size: ${stats.size} bytes`);

if (stats.size === 0) {
    console.error('File is empty');
} else if (stats.size > 100 * 1024 * 1024) {  // 100MB
    console.warn('Very large file, consider streaming');
}
```

### 5. Validate Environment

Check your environment setup:

```typescript
console.log('Node.js version:', process.version);
console.log('Platform:', process.platform);
console.log('Architecture:', process.arch);

// Check if optional dependencies are available
try {
    require('pako');
    console.log('Gzip compression: available');
} catch {
    console.log('Gzip compression: not available');
}

try {
    require('@bokuweb/zstd-wasm');
    console.log('Zstd compression: available');
} catch {
    console.log('Zstd compression: not available');
}
```

If you continue to have issues after following this guide, please provide:
1. The exact error message
2. Your code snippet
3. File information (size, type)
4. Environment details (Node.js version, OS)
5. Library version (`npm list ts-ritofile`)