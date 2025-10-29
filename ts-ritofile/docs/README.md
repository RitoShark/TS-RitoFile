# ts-ritofile Documentation

Complete documentation for ts-ritofile v2.0 - High-performance TypeScript library for League of Legends file formats.

## Quick Links

- [Main README](../README.md) - Getting started and overview
- [API Reference](API_REFERENCE.md) - Complete API documentation
- [Migration Guide](MIGRATION_GUIDE.md) - Upgrading from v1.x to v2.0
- [Performance Guide](PERFORMANCE_GUIDE.md) - Performance tuning and optimization
- [Native Dependencies](NATIVE_DEPENDENCIES.md) - Installing and using native libraries
- [Validation and Testing](VALIDATION_AND_TESTING.md) - Testing strategy and validation
- [Changelog](../CHANGELOG.md) - Version history and changes

## Documentation Overview

### For New Users

Start here if you're new to ts-ritofile:

1. **[Main README](../README.md)** - Installation, quick start, and basic usage
2. **[API Reference](API_REFERENCE.md)** - Learn the API with examples
3. **[Native Dependencies](NATIVE_DEPENDENCIES.md)** - Install optional performance libraries

### For Existing Users

Upgrading from v1.x? Start here:

1. **[Migration Guide](MIGRATION_GUIDE.md)** - No code changes required!
2. **[Performance Guide](PERFORMANCE_GUIDE.md)** - Understand the improvements
3. **[Changelog](../CHANGELOG.md)** - See what changed

### For Performance Tuning

Want to optimize for your use case?

1. **[Performance Guide](PERFORMANCE_GUIDE.md)** - Configuration and best practices
2. **[Native Dependencies](NATIVE_DEPENDENCIES.md)** - Maximize performance
3. **[API Reference](API_REFERENCE.md)** - Performance configuration API

### For Contributors

Contributing to the library?

1. **[Validation and Testing](VALIDATION_AND_TESTING.md)** - Testing strategy
2. **[API Reference](API_REFERENCE.md)** - Internal APIs
3. **[Changelog](../CHANGELOG.md)** - Version history format

## What's New in v2.0

Version 2.0 brings massive performance improvements:

- **5-10x faster** file operations
- **50-70% less memory** usage
- **100% backward compatible** - no code changes needed
- **Byte-identical output** - files are exactly the same

### Key Features

- **Buffer Pooling**: Reuses buffers to reduce allocations by 70%+
- **Streaming I/O**: Constant memory usage for files of any size
- **Native Libraries**: xxhash-wasm and zstd-napi for maximum speed
- **Pre-calculation**: Eliminates backward seeks in write operations
- **Parallel Processing**: Multi-threaded extraction and compression
- **Smart Caching**: 99%+ cache hit rate for hash operations

### Performance Highlights

| Format | Operation | Improvement |
|--------|-----------|-------------|
| BIN | Read | 8-10x faster |
| BIN | Write | 10-12x faster |
| WAD | Extraction | 3-5x faster |
| WAD | Creation | 4-6x faster |
| Hash | Cache Hit | 15-20x faster |
| Memory | Peak Usage | 50-70% reduction |

## Documentation Structure

### Core Documentation

- **[README.md](../README.md)** - Main documentation with installation, quick start, and examples
- **[CHANGELOG.md](../CHANGELOG.md)** - Detailed version history and changes
- **[LICENSE](../LICENSE)** - MIT license

### Guides

- **[API_REFERENCE.md](API_REFERENCE.md)** - Complete API documentation with examples
- **[MIGRATION_GUIDE.md](MIGRATION_GUIDE.md)** - Upgrading from v1.x to v2.0
- **[PERFORMANCE_GUIDE.md](PERFORMANCE_GUIDE.md)** - Performance tuning and optimization
- **[NATIVE_DEPENDENCIES.md](NATIVE_DEPENDENCIES.md)** - Native library installation and usage
- **[VALIDATION_AND_TESTING.md](VALIDATION_AND_TESTING.md)** - Testing strategy and validation

## Common Tasks

### Getting Started

```typescript
import { BIN } from 'ts-ritofile';

const bin = new BIN();
bin.read('file.bin');
console.log(`Fields: ${bin.fields.length}`);
```

See: [Main README](../README.md) → Quick Start

### Reading WAD Archives

```typescript
import { WAD } from 'ts-ritofile';

const wad = new WAD();
wad.readStreaming('archive.wad.client');
await wad.extractAll('output/');
```

See: [API Reference](API_REFERENCE.md) → WAD Format

### Performance Tuning

```typescript
import { setPerformanceConfig } from 'ts-ritofile';

setPerformanceConfig({
  bufferPool: {
    maxPoolSize: 128 * 1024 * 1024  // 128MB
  },
  streaming: {
    parallelWorkers: 8  // More workers
  }
});
```

See: [Performance Guide](PERFORMANCE_GUIDE.md) → Configuration Options

### Installing Native Dependencies

```bash
npm install xxhash-wasm zstd-napi
```

See: [Native Dependencies](NATIVE_DEPENDENCIES.md) → Installation

### Upgrading from v1.x

No code changes required! Just update:

```bash
npm install ts-ritofile@latest
```

See: [Migration Guide](MIGRATION_GUIDE.md) → TL;DR

## Supported Formats

| Format | Description | Documentation |
|--------|-------------|---------------|
| **BIN** | Property files (v1-3) | [API Reference](API_REFERENCE.md#bin-format) |
| **WAD** | Archive files | [API Reference](API_REFERENCE.md#wad-format) |
| **SKL** | Skeleton files | [API Reference](API_REFERENCE.md#skl-format) |
| **SKN** | Skin/mesh files | [API Reference](API_REFERENCE.md#skn-format) |
| **ANM** | Animation files | [API Reference](API_REFERENCE.md#anm-format) |
| **TEX** | Texture files (DDS) | [API Reference](API_REFERENCE.md) |
| **BNK** | Audio bank files | [API Reference](API_REFERENCE.md) |
| **WPK** | Audio package files | [API Reference](API_REFERENCE.md) |
| **MAPGEO** | Map geometry | [API Reference](API_REFERENCE.md) |
| **SCO/SCB** | Static objects | [API Reference](API_REFERENCE.md) |
| **INIBIN** | Legacy config | [API Reference](API_REFERENCE.md) |
| **PRELOAD** | Preload lists | [API Reference](API_REFERENCE.md) |
| **Manifest** | Release manifests | [API Reference](API_REFERENCE.md) |

## Performance Benchmarks

Run benchmarks on your system:

```bash
npm run benchmark:all
```

See: [Performance Guide](PERFORMANCE_GUIDE.md) → Benchmarking

## Testing

Run the test suite:

```bash
npm test                    # All tests
npm run test:performance    # Performance regression tests
npm run test:validation     # Byte-identical validation
npm run test:compatibility  # Backward compatibility
```

See: [Validation and Testing](VALIDATION_AND_TESTING.md)

## Contributing

Contributions are welcome! Please ensure:

- All tests pass (`npm test`)
- Code follows TypeScript strict mode
- Performance benchmarks show no regressions
- Byte-identical output is maintained

See: [Validation and Testing](VALIDATION_AND_TESTING.md) → Best Practices

## Support

- **GitHub Issues**: [Report bugs or request features](https://github.com/RitoShark/ts-ritofile/issues)
- **Documentation**: This docs directory
- **Examples**: See `examples/` directory in the repository

## License

MIT © SirDexal

See: [LICENSE](../LICENSE)

## Related Projects

- **Quartz Tools**: Suite of League of Legends modding tools
- **RitoShark**: GitHub organization for LoL development tools

## Version History

See: [CHANGELOG.md](../CHANGELOG.md)

## Acknowledgments

- Reference implementations: wadtools (Rust), LeagueToolkit (C#), lolpytools (Python)
- League of Legends community for file format documentation
- Contributors and testers

---

**Last Updated**: 2024 (v2.0.0)
