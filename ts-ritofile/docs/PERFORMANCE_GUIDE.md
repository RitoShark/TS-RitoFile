# Performance Guide

This guide explains the performance optimizations in ts-ritofile v2.0 and how to get the most out of them.

## Table of Contents

- [Overview](#overview)
- [Performance Improvements](#performance-improvements)
- [Native Dependencies](#native-dependencies)
- [Configuration Options](#configuration-options)
- [Best Practices](#best-practices)
- [Benchmarking](#benchmarking)
- [Troubleshooting](#troubleshooting)

## Overview

Version 2.0 introduces comprehensive performance optimizations that deliver:

- **5-10x faster** file operations
- **50-70% less memory** usage
- **Automatic optimizations** - no code changes required
- **Byte-identical output** - 100% compatible

### Key Technologies

1. **Buffer Pooling**: Reuses buffers to reduce allocations by 70%+
2. **Streaming I/O**: Constant memory usage for files of any size
3. **Native Libraries**: xxhash-wasm and zstd-napi for maximum speed
4. **Pre-calculation**: Eliminates backward seeks in write operations
5. **Parallel Processing**: Multi-threaded extraction and compression
6. **Smart Caching**: 99%+ cache hit rate for hash operations

## Performance Improvements

### BIN Format

**Read Operations**: 8-10x faster

```
File Size: 30,000 fields (~15MB)
Before: 5.1s
After:  0.52s
Speedup: 9.8x
```

**Write Operations**: 10-12x faster

```
File Size: 30,000 fields (~15MB)
Before: 8.3s
After:  0.71s
Speedup: 11.7x
```

**Memory Usage**: 60% reduction

```
Before: 120MB peak
After:  45MB peak
Reduction: 62%
```

**Key Optimizations**:
- Size pre-calculation eliminates 30k+ seek operations
- Iterative field processing (no stack overflow)
- Batch primitive array serialization
- Type handler caching

### WAD Format

**Read Operations**: 3-4x faster

```
File Size: 1.2GB archive, 5000 files
Before: 6.2s
After:  1.8s
Speedup: 3.4x
```

**Extraction**: 3-5x faster

```
Sequential: 45.1s → 12.3s (3.7x)
Parallel (4 workers): 45.1s → 9.2s (4.9x)
```

**Creation**: 4-6x faster

```
Before: 68.4s
After:  15.2s
Speedup: 4.5x
```

**Memory Usage**: 60% reduction

```
Before: 450MB peak
After:  180MB peak
Reduction: 60%
```

**Key Optimizations**:
- Streaming read for large files
- Parallel entry extraction
- Pre-calculated offsets (no seeking)
- Compression context pooling

### Hash Operations

**Cache Hit**: 15-20x faster

```
100,000 operations
Before: 15.2ms
After:  0.8ms
Speedup: 19x
```

**Cache Miss**: 2-3x faster

```
100,000 operations
Before: 28.7ms
After:  12.3ms
Speedup: 2.3x
```

**Cache Hit Rate**: 99%+

```
Before: 95%
After:  99.4%
Improvement: +4.4%
```

**Key Optimizations**:
- Pre-computed hex lookup table
- WeakMap-based caching
- Native xxhash-wasm integration
- Warm cache initialization

## Native Dependencies

### xxhash-wasm

**Purpose**: Fast hash computation for BIN field names and WAD paths

**Installation**:
```bash
npm install xxhash-wasm
```

**Performance Impact**:
- 2-3x faster hash computation
- Reduces cache miss overhead
- Critical for BIN files with many fields

**Fallback**: js-xxhash (pure JavaScript, slower)

### zstd-napi

**Purpose**: Zstandard compression/decompression for WAD files

**Installation**:
```bash
npm install zstd-napi
```

**Performance Impact**:
- 3-5x faster compression
- 4-6x faster decompression
- Critical for WAD operations

**Fallback**: Pure JavaScript implementation (much slower)

### Checking Installation

```typescript
import { setPerformanceConfig } from 'ts-ritofile';

// Enable performance logging
setPerformanceConfig({
  debug: {
    logPerformance: true
  }
});

// Use the library - warnings will appear if using fallbacks
const wad = new WAD();
wad.read('file.wad.client');
// "Warning: zstd-napi not available, using slower fallback"
```

### Installation Verification

```bash
# Check if installed
npm list xxhash-wasm zstd-napi

# Should show:
# ├── xxhash-wasm@1.1.0
# └── zstd-napi@0.0.12
```

## Configuration Options

### Default Configuration

The library ships with optimized defaults that work well for most use cases:

```typescript
{
  bufferPool: {
    enabled: true,
    maxPoolSize: 64 * 1024 * 1024,   // 64MB
    maxBufferSize: 16 * 1024 * 1024, // 16MB
    minBufferSize: 4 * 1024,         // 4KB
    enableStats: false
  },
  streaming: {
    chunkSize: 4 * 1024 * 1024,      // 4MB
    enableParallel: true,
    parallelWorkers: 4
  },
  compression: {
    reuseContexts: true,
    zstdLevel: 3,
    enableParallel: true
  },
  hash: {
    warmCache: true,
    cacheSize: 100000
  },
  debug: {
    enableStats: false,
    logPerformance: false
  }
}
```

### Tuning for Different Scenarios

#### High-Performance Server

```typescript
import { setPerformanceConfig } from 'ts-ritofile';

setPerformanceConfig({
  bufferPool: {
    maxPoolSize: 256 * 1024 * 1024,  // 256MB
    maxBufferSize: 32 * 1024 * 1024  // 32MB
  },
  streaming: {
    chunkSize: 8 * 1024 * 1024,      // 8MB
    parallelWorkers: 8               // Use more cores
  },
  hash: {
    cacheSize: 500000                // Larger cache
  }
});
```

#### Memory-Constrained Environment

```typescript
setPerformanceConfig({
  bufferPool: {
    maxPoolSize: 32 * 1024 * 1024,   // 32MB
    maxBufferSize: 8 * 1024 * 1024   // 8MB
  },
  streaming: {
    chunkSize: 2 * 1024 * 1024,      // 2MB
    parallelWorkers: 2               // Fewer workers
  },
  hash: {
    cacheSize: 50000                 // Smaller cache
  }
});
```

#### Maximum Compression

```typescript
setPerformanceConfig({
  compression: {
    zstdLevel: 19  // Maximum (1-22, default: 3)
  }
});
// Slower but smaller files
```

#### Maximum Speed

```typescript
setPerformanceConfig({
  compression: {
    zstdLevel: 1  // Fastest (larger files)
  },
  streaming: {
    parallelWorkers: 8
  }
});
```

#### Development/Debugging

```typescript
setPerformanceConfig({
  bufferPool: {
    enableStats: true
  },
  debug: {
    enableStats: true,
    logPerformance: true
  }
});
```

## Best Practices

### 1. Install Native Dependencies

Always install native dependencies for production:

```bash
npm install xxhash-wasm zstd-napi
```

**Impact**: 3-5x overall performance improvement

### 2. Reuse Instances When Possible

```typescript
// ❌ Bad: Creates new instance each time
for (const file of files) {
  const bin = new BIN();
  bin.read(file);
  // Process...
}

// ✅ Good: Reuses instance
const bin = new BIN();
for (const file of files) {
  bin.read(file);
  // Process...
}
```

**Impact**: Reduces object allocation overhead

### 3. Use Streaming for Large Files

```typescript
// ✅ Good: Streaming read for large WAD
const wad = new WAD();
wad.readStreaming('large-archive.wad.client');
// Constant memory usage
```

**Impact**: Constant memory usage regardless of file size

### 4. Enable Parallel Processing

```typescript
// ✅ Good: Parallel extraction
await wad.extractEntriesParallel(entries, outputDir, 8);
// 4-5x faster with 8 workers
```

**Impact**: 3-5x faster extraction on multi-core systems

### 5. Configure for Your Workload

```typescript
// Processing many small files
setPerformanceConfig({
  bufferPool: {
    maxPoolSize: 128 * 1024 * 1024  // Larger pool
  }
});

// Processing few large files
setPerformanceConfig({
  streaming: {
    chunkSize: 8 * 1024 * 1024  // Larger chunks
  }
});
```

### 6. Monitor Performance

```typescript
setPerformanceConfig({
  debug: {
    enableStats: true,
    logPerformance: true
  }
});

// Check buffer pool effectiveness
import { globalBufferPool } from 'ts-ritofile';
const stats = globalBufferPool.getStats();
console.log('Hit rate:', stats.hits / (stats.hits + stats.misses));
```

### 7. Batch Operations

```typescript
// ✅ Good: Batch write operations
const wad = new WAD();
for (const file of files) {
  wad.addFile(file.path, file.data);
}
wad.write('output.wad.client');  // Single write

// ❌ Bad: Multiple writes
for (const file of files) {
  const wad = new WAD();
  wad.addFile(file.path, file.data);
  wad.write(`output-${file.name}.wad.client`);
}
```

## Benchmarking

### Running Benchmarks

```bash
# All benchmarks
npm run benchmark:all

# Specific benchmarks
npm run benchmark:bin
npm run benchmark:wad
npm run benchmark:hash
npm run benchmark:memory

# Save baseline for comparison
npm run benchmark:baseline

# Compare against baseline
npm run benchmark:all
```

### Benchmark Output

```
==========================================================
BIN Format Benchmarks
==========================================================

Read (30,000 fields):
  Duration:    520ms
  Throughput:  28.8 MB/s
  Operations:  1.92 ops/sec
  Memory Peak: 45.2 MB

Write (30,000 fields):
  Duration:    710ms
  Throughput:  21.1 MB/s
  Operations:  1.41 ops/sec
  Memory Peak: 52.3 MB

Round-trip:
  Duration:    1,230ms
  Memory Peak: 58.7 MB
```

### Custom Benchmarks

```typescript
import { BIN } from 'ts-ritofile';

function benchmark(name: string, fn: () => void, iterations: number = 100) {
  const start = performance.now();
  const startMem = process.memoryUsage().heapUsed;
  
  for (let i = 0; i < iterations; i++) {
    fn();
  }
  
  const duration = performance.now() - start;
  const memUsed = process.memoryUsage().heapUsed - startMem;
  
  console.log(`${name}:`);
  console.log(`  Total: ${duration.toFixed(2)}ms`);
  console.log(`  Average: ${(duration / iterations).toFixed(2)}ms`);
  console.log(`  Memory: ${(memUsed / (1024 * 1024)).toFixed(2)}MB`);
}

// Benchmark your workload
benchmark('BIN Read', () => {
  const bin = new BIN();
  bin.read('test.bin');
}, 100);
```

## Troubleshooting

### Slow Performance

**1. Check native dependencies**:
```bash
npm list xxhash-wasm zstd-napi
```

**2. Enable performance logging**:
```typescript
setPerformanceConfig({
  debug: {
    logPerformance: true
  }
});
```

**3. Check buffer pool hit rate**:
```typescript
import { globalBufferPool } from 'ts-ritofile';
const stats = globalBufferPool.getStats();
console.log('Hit rate:', (stats.hits / (stats.hits + stats.misses) * 100).toFixed(2) + '%');
// Should be >80%
```

**4. Profile your code**:
```bash
node --prof your-script.js
node --prof-process isolate-*.log > profile.txt
```

### High Memory Usage

**1. Check buffer pool size**:
```typescript
import { getPerformanceConfig } from 'ts-ritofile';
const config = getPerformanceConfig();
console.log('Pool size:', config.bufferPool.maxPoolSize / (1024 * 1024), 'MB');
```

**2. Reduce pool size**:
```typescript
setPerformanceConfig({
  bufferPool: {
    maxPoolSize: 32 * 1024 * 1024  // 32MB
  }
});
```

**3. Use streaming for large files**:
```typescript
// Instead of:
const wad = new WAD();
wad.read('large.wad.client');

// Use:
const wad = new WAD();
wad.readStreaming('large.wad.client');
```

**4. Clear buffer pool**:
```typescript
import { globalBufferPool } from 'ts-ritofile';
globalBufferPool.clear();
```

### Parallel Processing Issues

**1. Disable parallel processing**:
```typescript
setPerformanceConfig({
  streaming: {
    enableParallel: false
  }
});
```

**2. Reduce worker count**:
```typescript
setPerformanceConfig({
  streaming: {
    parallelWorkers: 2  // Fewer workers
  }
});
```

### Compression Issues

**1. Check zstd-napi installation**:
```bash
npm list zstd-napi
```

**2. Adjust compression level**:
```typescript
setPerformanceConfig({
  compression: {
    zstdLevel: 1  // Faster, less compression
  }
});
```

**3. Disable parallel compression**:
```typescript
setPerformanceConfig({
  compression: {
    enableParallel: false
  }
});
```

## Performance Monitoring

### Buffer Pool Statistics

```typescript
import { globalBufferPool } from 'ts-ritofile';

// Enable stats
setPerformanceConfig({
  bufferPool: {
    enableStats: true
  }
});

// Get stats
const stats = globalBufferPool.getStats();
console.log('Allocations:', stats.allocations);
console.log('Hits:', stats.hits);
console.log('Misses:', stats.misses);
console.log('Hit rate:', (stats.hits / (stats.hits + stats.misses) * 100).toFixed(2) + '%');
console.log('Total size:', stats.totalSize / (1024 * 1024), 'MB');
```

### Memory Profiling

```typescript
function profileMemory(name: string, fn: () => void) {
  global.gc?.();  // Force GC if --expose-gc
  const before = process.memoryUsage();
  
  fn();
  
  global.gc?.();
  const after = process.memoryUsage();
  
  console.log(`${name}:`);
  console.log(`  Heap Used: ${((after.heapUsed - before.heapUsed) / (1024 * 1024)).toFixed(2)}MB`);
  console.log(`  External: ${((after.external - before.external) / (1024 * 1024)).toFixed(2)}MB`);
}

// Run with: node --expose-gc script.js
profileMemory('BIN Read', () => {
  const bin = new BIN();
  bin.read('test.bin');
});
```

### Performance Regression Testing

```bash
# Save baseline
npm run benchmark:baseline

# After changes, compare
npm run benchmark:all
# Fails if >10% slower
```

## Summary

- ✅ Install native dependencies (xxhash-wasm, zstd-napi)
- ✅ Use default configuration for most cases
- ✅ Tune configuration for specific workloads
- ✅ Monitor performance with stats and logging
- ✅ Use streaming for large files
- ✅ Enable parallel processing for multi-core systems
- ✅ Benchmark your specific workload
- ✅ Profile and optimize hot paths

## Additional Resources

- [README.md](../README.md) - Usage examples
- [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md) - Upgrading from v1.x
- [CHANGELOG.md](../CHANGELOG.md) - Detailed changes
- [GitHub Issues](https://github.com/RitoShark/ts-ritofile/issues) - Report issues
