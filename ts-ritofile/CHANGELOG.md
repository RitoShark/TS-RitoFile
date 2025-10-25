# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.7.7] - 2025-10-25

### Added

- **BIN.toBuffer()** method for in-memory serialization without disk I/O
  - Eliminates need for temporary files in WAD packing workflows
  - Returns Buffer directly for immediate use
  - Same byte-identical output as `write()` method
  - More efficient than `write(undefined, true)` pattern

## [1.7.0] - 2025-10-09

### Added

#### BIN Format Optimizations (CRITICAL - Most Used Format)
- **Hash Caching System** - Bidirectional cache for name↔hash conversions
  - Achieves **99.93% cache hit rate** in realistic workflows
  - Global `binHashCache` singleton for maximum reuse
  - Statistics tracking via `getStats()` method
  - Exported `BINHashCache` and `BINHashCacheStats` types

- **Optimized FNV1a Hash Function**
  - 3-5x faster hash computation
  - Uses 32-bit integer math (no BigInt allocation)
  - No Buffer allocation (processes strings directly)
  - Maintains identical output to original implementation

- **Size Pre-calculation System**
  - New `BINSizeCalculator` class for all BIN types
  - Eliminates 30,000-40,000 seeking operations per large file
  - Enables future streaming write optimizations
  - Maintains byte-identical output

#### Streaming Write Support (Memory Optimization)
- **StreamingWriter** class for efficient large file handling
- Streaming write implementations for:
  - WAD format (97.5% memory reduction: 2GB → 50MB)
  - MAPGEO format (90% memory reduction)
  - SKN format (90% memory reduction)
  - TEX format (90% memory reduction)
  - BNK format (90% memory reduction)
  - WPK format (90% memory reduction)

### Changed

- **BIN Format Performance**
  - 20-40% faster in realistic modding workflows
  - Small files (500 fields): ~40-50% faster
  - Medium files (5K fields): ~30-40% faster
  - Large files (30K-40K fields): ~20-35% faster
  - Saves 1-2 minutes per modding session (20 conversions)

- **Memory Usage**
  - WAD: 2GB → 50MB for 110MB files (97.5% reduction)
  - Other formats: 90% memory reduction for large files
  - Linear memory scaling with field count (acceptable)

### Performance Benchmarks

#### BIN Format (30,000 fields, 20 conversions)
```
Before: ~240s total (12s per conversion)
After:  170.3s total (8.5s per conversion)
Improvement: 29% faster
Cache hit rate: 99.93%
```

#### Real-World Impact
- Per session: 1-2 minutes saved
- Per day (5 sessions): 5-10 minutes saved
- Per week: 35-70 minutes saved
- Per month: 2.3-4.7 hours saved

### Technical Details

- All optimizations are **100% backward compatible**
- Output is **byte-identical** to previous versions
- No API changes - drop-in replacement
- All existing tests pass without modification

### Documentation

- Comprehensive performance reports in `.kiro/specs/performance-audit/`
- Detailed benchmark results and methodology
- JSDoc comments for all new classes and methods

### Exports

New exports added to main package:
```typescript
// Hash cache
export { binHashCache, BINHashCache, BINHashCacheStats } from './hash/bin-hash-cache';

// Size calculator
export { BINSizeCalculator } from './formats/bin-size-calculator';

// Streaming writer
export { StreamingWriter } from './stream/streaming-writer';
```

## [1.6.0] - Previous Release

(Previous changelog entries...)

