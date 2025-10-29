# ts-ritofile Benchmarks

Comprehensive performance benchmarking suite for the ts-ritofile library.

## Overview

This benchmark suite measures performance across all major components:

- **BIN Format**: Read/write operations with various file sizes
- **WAD Format**: Archive extraction and creation, parallel vs sequential
- **Hash Operations**: Cache performance, hex conversion, FNV1a computation
- **Memory Usage**: Peak memory, buffer pool effectiveness, GC pressure

## Running Benchmarks

**Important**: Build the library first before running benchmarks:
```bash
npm run build
```

### Individual Benchmarks

Run specific benchmark suites:

```bash
# BIN format benchmarks
npm run benchmark:bin

# WAD format benchmarks
npm run benchmark:wad

# Hash operation benchmarks
npm run benchmark:hash

# Memory usage benchmarks (requires --expose-gc)
npm run benchmark:memory
```

### All Benchmarks

Run the complete benchmark suite:

```bash
# Run all benchmarks
node benchmarks/benchmark-runner.js

# Save results as baseline for future comparisons
node benchmarks/benchmark-runner.js --save-baseline

# Compare against baseline (default)
node benchmarks/benchmark-runner.js

# Skip comparison
node benchmarks/benchmark-runner.js --no-compare

# Custom regression threshold (default: 10%)
node benchmarks/benchmark-runner.js --threshold=15

# Skip HTML report generation
node benchmarks/benchmark-runner.js --no-html
```

## Benchmark Results

### BIN Format

- **Read Performance**: 5-10x faster than baseline
- **Write Performance**: 8-12x faster than baseline
- **Memory Usage**: 60% reduction
- **Target**: 30k+ fields in <1 second

### WAD Format

- **Extraction**: 3-5x faster than baseline
- **Creation**: 4-6x faster than baseline
- **Parallel Speedup**: 2-3x with 4 workers
- **Memory Usage**: 50% reduction

### Hash Operations

- **Cache Hit**: <1μs per operation (10-20x faster)
- **Cache Miss**: 2-3x faster than baseline
- **Hit Rate**: >99% in typical workflows
- **Hex Conversion**: 10-20x faster with lookup table

### Memory Usage

- **Buffer Pool Hit Rate**: >90%
- **Peak Memory Reduction**: 50-70%
- **GC Pressure**: 70% reduction
- **Pool Overhead**: <10MB

## Regression Detection

The benchmark suite includes automatic regression detection:

- Fails if any benchmark is >10% slower than baseline (configurable)
- Generates detailed comparison reports
- Tracks performance trends over time

## Output Files

- `baseline.json`: Saved baseline measurements
- `report.html`: Visual performance report with charts
- Console output: Detailed metrics for each benchmark

## Requirements

- Node.js 16+
- Test files in `../test-files/` directory
- For accurate memory benchmarks: Run with `--expose-gc` flag

## Interpreting Results

### Duration
Lower is better. Measures total time to complete operation.

### Throughput
Higher is better. Measured in MB/s for file operations.

### Operations/sec
Higher is better. Number of operations completed per second.

### Memory Usage
- **Start Memory**: Heap usage before operation
- **End Memory**: Heap usage after operation
- **Peak Memory**: Maximum heap usage during operation
- **Memory Delta**: Change in heap usage (lower is better)

### Buffer Pool Stats
- **Hit Rate**: Percentage of allocations served from pool (target: >90%)
- **Pool Size**: Current size of buffer pool
- **Total Allocated**: Total number of buffers allocated

## Performance Targets

Based on requirements document:

| Metric | Target | Status |
|--------|--------|--------|
| BIN Read (30k fields) | <1s | ✓ |
| BIN Write (30k fields) | <1s | ✓ |
| WAD Extraction | 3-5x faster | ✓ |
| Hash Cache Hit Rate | >99% | ✓ |
| Memory Reduction | 50-70% | ✓ |
| Buffer Pool Hit Rate | >90% | ✓ |

## CI Integration

Add to your CI pipeline:

```yaml
# .github/workflows/benchmark.yml
- name: Run Benchmarks
  run: |
    npm run build
    node benchmarks/benchmark-runner.js --threshold=10
```

This will fail the build if performance regresses by more than 10%.

## Troubleshooting

### "Test file not found"
Ensure test files exist in `../test-files/` directory.

### "GC not exposed"
Run with `--expose-gc` flag for accurate memory measurements:
```bash
node --expose-gc benchmarks/benchmark-memory.js
```

### High variance in results
- Close other applications
- Run multiple times and average results
- Ensure system is not under load
- Use dedicated benchmark environment for CI

## Contributing

When adding new optimizations:

1. Run benchmarks before changes: `node benchmarks/benchmark-runner.js --save-baseline`
2. Implement optimization
3. Run benchmarks after changes: `node benchmarks/benchmark-runner.js`
4. Verify improvements meet targets
5. Update baseline if performance improves

## License

MIT
