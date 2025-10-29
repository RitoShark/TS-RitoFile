/**
 * Benchmark Suite Entry Point
 * 
 * Exports all benchmark functions for programmatic use.
 */

export { runBINBenchmarks, benchmarkBINRead, benchmarkBINWrite, benchmarkBINRoundTrip } from './benchmark-bin';
export { runWADBenchmarks, benchmarkWADRead, benchmarkWADExtractSequential, benchmarkWADExtractParallel, benchmarkWADCreate } from './benchmark-wad';
export { runHashBenchmarks, benchmarkFNV1aComputation, benchmarkHexConversion, benchmarkCacheHit, benchmarkCacheMiss, benchmarkMixedWorkload, benchmarkHashToHex, benchmarkWarmCache } from './benchmark-hash';
export { runMemoryBenchmarks, benchmarkBINMemory, benchmarkBINWriteMemory, benchmarkWADMemory, benchmarkWADExtractionMemory, benchmarkBufferPoolEffectiveness } from './benchmark-memory';
export { runAllBenchmarks } from './benchmark-runner';

/**
 * Run all benchmarks with default options
 */
export async function runBenchmarks(): Promise<void> {
  const { runAllBenchmarks } = await import('./benchmark-runner');
  await runAllBenchmarks();
}

// Run if executed directly
if (require.main === module) {
  runBenchmarks().catch(console.error);
}
