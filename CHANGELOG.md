# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-XX

### Added
- Complete TypeScript port of pyritofile Python library
- Support for all file formats: SKN, SKL, BIN, WAD, TEX, ANM, SO, MAPGEO, BNK, WPK, RST
- Full TypeScript type definitions
- CommonJS and ES module builds
- Browser and Node.js compatibility
- Mathematical structures: Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere
- Hash functions: elf, fnv1, fnv1a, binHash, wadHash
- Binary stream processing with BinStream class
- JSON serialization matching Python version exactly
- Comprehensive test suite with real game files
- Performance optimizations for large files
- Zero runtime dependencies

### Features
- 1:1 API compatibility with Python version
- Binary-identical output for all file operations
- Cross-platform support (Node.js 14+ and modern browsers)
- Full documentation and usage examples
- Development and production build configurations
- Comprehensive error handling with typed exceptions

### Technical
- Built with TypeScript 5.0+
- Rollup-based build system
- Jest testing framework
- ESLint code quality
- Automated CI/CD pipeline
- Source maps for debugging
- Declaration maps for IDE support

## [Unreleased]

### Planned
- Performance benchmarks
- Additional utility functions
- Extended browser compatibility
- WebAssembly optimizations for critical paths
- Streaming API for very large files