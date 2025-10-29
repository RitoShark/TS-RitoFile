# Validation and Testing Guide

This document describes the validation and testing strategy for the ts-ritofile library, particularly focusing on performance optimizations and backward compatibility.

## Overview

The library includes three types of validation tests:

1. **Byte-Identical Output Validation** - Ensures all format read/write operations produce identical output
2. **Backward Compatibility Tests** - Verifies all existing APIs work unchanged
3. **Performance Regression Tests** - Detects performance degradation and memory increases

## Test Structure

```
ts-ritofile/src/formats/__tests__/
├── byte-identical-validation.test.ts    # Byte-identical output tests
├── backward-compatibility.test.ts       # API compatibility tests
├── performance-regression.test.ts       # Performance regression tests
└── wad-optimization.test.ts            # Format-specific optimization tests
```

## Running Tests

### All Tests
```bash
npm test
```

### Specific Test Suites
```bash
# Byte-identical validation
npm run test:validation

# Backward compatibility
npm run test:compatibility

# Performance regression
npm run test:performance
```

### CI Performance Check
```bash
npm run ci:performance
```

## Byte-Identical Output Validation

### Purpose
Ensures that optimizations don't change the output of write operations. All formats must produce byte-for-byte identical output after read/write cycles.

### Test Coverage
- BIN format
- SKL format
- SKN format
- ANM format
- TEX format
- BNK format
- WPK format
- MAPGEO format
- WAD format (with special handling for version differences)

### Example Test
```typescript
it('should produce byte-identical output for SKL file', () => {
  const originalBuffer = fs.readFileSync('test.skl');
  
  const skl = new SKL();
  skl.read('test.skl');
  const outputBuffer = skl.write(undefined, true);
  
  expect(outputBuffer.equals(originalBuffer)).toBe(true);
});
```

### Multiple Cycle Validation
Tests verify that multiple read/write cycles don't introduce corruption:
```typescript
// Cycle 1: Read original, write
const skl1 = new SKL();
skl1.read(filePath);
const buffer1 = skl1.write(undefined, true);

// Cycle 2: Read buffer1, write
const skl2 = new SKL();
skl2.read(undefined, buffer1);
const buffer2 = skl2.write(undefined, true);

// All cycles should produce identical output
expect(buffer1.equals(originalBuffer)).toBe(true);
expect(buffer2.equals(originalBuffer)).toBe(true);
```

## Backward Compatibility Tests

### Purpose
Ensures all existing public APIs continue to work after optimizations. No breaking changes should be introduced.

### Test Coverage

#### Public API Exports
- All format classes (BIN, WAD, SKL, SKN, ANM, etc.)
- Convenience functions (read_*, write_*)
- Stream utilities (BinStream, StreamingWriter)
- Hash utilities (binHashCache, initXXHash, etc.)
- Structure classes (Vector, Quaternion, Matrix4, etc.)
- Performance utilities (BufferPool, PerformanceConfig, etc.)

#### Format Class APIs
- Read from file path
- Read from buffer
- Write to file path
- Write to buffer
- All public methods and properties

#### Hash Cache Compatibility
- Basic hash operations
- Cache hit/miss behavior
- Warm cache functionality
- Statistics tracking

#### Graceful Degradation
- Native dependency detection
- Fallback to JavaScript implementations
- Buffer pool disable/enable
- Performance warnings

### Example Test
```typescript
it('should support BIN read/write API', () => {
  const bin = new BIN();
  
  // Test read from file path
  bin.read(filePath);
  expect(bin.entries).toBeDefined();
  
  // Test write to buffer
  const buffer = bin.write(undefined, true);
  expect(Buffer.isBuffer(buffer)).toBe(true);
  
  // Test read from buffer
  const bin2 = new BIN();
  bin2.read(undefined, buffer);
  expect(bin2.entries.length).toBe(bin.entries.length);
});
```

## Performance Regression Tests

### Purpose
Automatically detects performance degradation and memory increases. Tests fail if:
- Performance degrades by >10%
- Memory usage increases by >20%

### Performance Thresholds

#### Duration Baselines (milliseconds)
- BIN read: <100ms
- BIN write: <100ms
- SKL read: <50ms
- SKL write: <50ms
- SKN read: <100ms
- SKN write: <100ms
- ANM read: <50ms
- ANM write: <50ms
- WAD read: <200ms
- Hash operation: <1ms
- Cache hit: <0.01ms

#### Memory Baselines (bytes)
- BIN read: <10MB
- BIN write: <10MB
- SKL read: <5MB
- SKL write: <5MB
- SKN read: <20MB
- SKN write: <20MB
- WAD read: <50MB

### Test Implementation

#### Performance Measurement
```typescript
function measureTime(fn: () => void): number {
  const start = performance.now();
  fn();
  const end = performance.now();
  return end - start;
}

function assertPerformance(
  actual: number,
  baseline: number,
  operation: string
): void {
  const threshold = baseline * 1.10; // 10% degradation threshold
  
  if (actual > threshold) {
    fail(`Performance regression detected for ${operation}`);
  }
}
```

#### Memory Measurement
```typescript
function measureMemory(fn: () => void): number {
  if (global.gc) global.gc(); // Force GC if available
  
  const before = process.memoryUsage().heapUsed;
  fn();
  const after = process.memoryUsage().heapUsed;
  
  return Math.max(0, after - before);
}

function assertMemory(
  actual: number,
  baseline: number,
  operation: string
): void {
  const threshold = baseline * 1.20; // 20% increase threshold
  
  if (actual > threshold) {
    fail(`Memory regression detected for ${operation}`);
  }
}
```

### Buffer Pool Performance
Tests verify buffer pool effectiveness:
- Allocation reduction through pooling
- High cache hit rate (>90%)
- Memory limit enforcement

### Hash Cache Performance
Tests verify hash cache effectiveness:
- Fast hash computation
- Very fast cache hits (<0.01ms)
- High hit rate (>95%)

## CI Integration

### GitHub Actions Workflow
The `.github/workflows/performance-check.yml` workflow runs on:
- Pull requests to main/master/develop
- Pushes to main/master/develop

### Workflow Steps
1. Checkout code
2. Setup Node.js (18.x, 20.x)
3. Install dependencies
4. Build project
5. Run unit tests
6. Run byte-identical validation tests
7. Run backward compatibility tests
8. Run performance regression tests
9. Run CI performance check
10. Upload test results as artifacts
11. Comment on PR if tests fail

### CI Performance Check Script
The `scripts/ci-performance-check.ts` script:
- Runs performance regression tests
- Captures results in JSON format
- Prints summary to console
- Saves results to `test-results/performance-results.json`
- Exits with code 1 if tests fail (fails the build)

### Running in CI
```bash
npm run ci:performance
```

## Updating Baselines

When legitimate performance improvements are made, update the baseline targets in:
- `src/formats/__tests__/performance-regression.test.ts`
- `BASELINE_TARGETS` object
- `MEMORY_TARGETS` object

Example:
```typescript
const BASELINE_TARGETS = {
  binRead: 80,   // Improved from 100ms to 80ms
  binWrite: 80,  // Improved from 100ms to 80ms
  // ... other targets
};
```

## Best Practices

### When Adding New Features
1. Run byte-identical validation tests
2. Run backward compatibility tests
3. Run performance regression tests
4. Update baselines if performance improves

### When Optimizing Code
1. Measure performance before optimization
2. Implement optimization
3. Run all validation tests
4. Verify byte-identical output
5. Verify performance improvement
6. Update baselines if appropriate

### When Fixing Bugs
1. Add test case for the bug
2. Fix the bug
3. Run all validation tests
4. Ensure no performance regression

## Troubleshooting

### Test Files Not Found
Some tests require files in the `test-files/` directory. If tests are skipped:
```
Skipping test: file not found
```

Ensure test files are present:
- `test-files/SirDexal-Archer-Ashe-Custom-Root.bin`
- `test-files/ashe_skin63.skl`
- `test-files/ashe_skin63.skn`
- `test-files/ashe_skin09_recall.anm`
- `test-files/Aatrox.wad.client`
- etc.

### Performance Tests Failing
If performance tests fail:
1. Check if the failure is legitimate (code actually slower)
2. Profile the code to find bottlenecks
3. Optimize the slow code
4. Re-run tests
5. If performance is acceptable but baseline is too strict, update baseline

### Memory Tests Failing
If memory tests fail:
1. Check for memory leaks
2. Verify buffer pool is working
3. Check for unnecessary object allocations
4. Profile memory usage
5. Optimize memory usage
6. Update baseline if appropriate

### CI Failures
If CI fails:
1. Check the test results artifact
2. Review the failure messages
3. Run tests locally to reproduce
4. Fix the issue
5. Push the fix

## Additional Resources

- [Jest Documentation](https://jestjs.io/)
- [Node.js Performance Hooks](https://nodejs.org/api/perf_hooks.html)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
