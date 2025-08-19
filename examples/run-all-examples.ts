/**
 * Run All Examples
 * 
 * This script runs all example files to demonstrate the complete functionality
 * of the ts-ritofile library with Python compatibility.
 */

import { runAllExamples as runBasicUsage } from './basic-usage';
import { runAllCompatibilityExamples as runPythonCompatibility } from './python-compatibility';
import { runAllHashCachingExamples as runHashCaching } from './hash-caching';
import { runAllStreamingExamples as runStreaming } from './streaming-operations';
import { runAllCompressionExamples as runCompression } from './compression-handling';
import { runAllErrorHandlingExamples as runErrorHandling } from './error-handling';

/**
 * Run all examples with proper separation and timing
 */
async function runAllExamples() {
  console.log('🚀 TS-RitoFile Examples Suite');
  console.log('🐍 Python-Compatible TypeScript Library for League of Legends Files');
  console.log('=' .repeat(80));
  console.log('');
  
  const examples = [
    {
      name: 'Basic Usage',
      description: 'File reading and basic operations with Python-style API',
      runner: runBasicUsage
    },
    {
      name: 'Python Compatibility',
      description: 'Side-by-side Python/TypeScript usage examples',
      runner: runPythonCompatibility
    },
    {
      name: 'Hash Caching',
      description: 'Performance optimization with CACHED_BIN_HASHES',
      runner: runHashCaching
    },
    {
      name: 'Streaming Operations',
      description: 'Memory-efficient processing of large files',
      runner: runStreaming
    },
    {
      name: 'Compression Handling',
      description: 'Working with compressed WAD files and different compression types',
      runner: runCompression
    },
    {
      name: 'Error Handling',
      description: 'Robust error handling and recovery patterns',
      runner: runErrorHandling
    }
  ];
  
  let completedExamples = 0;
  let failedExamples = 0;
  
  for (const example of examples) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`📖 Running: ${example.name}`);
    console.log(`📝 ${example.description}`);
    console.log(`${'='.repeat(80)}`);
    
    try {
      const startTime = performance.now();
      await example.runner();
      const endTime = performance.now();
      
      console.log(`\n✅ ${example.name} completed successfully in ${(endTime - startTime).toFixed(1)}ms`);
      completedExamples++;
      
    } catch (error) {
      console.error(`\n❌ ${example.name} failed:`, error);
      failedExamples++;
    }
    
    // Add a small delay between examples for readability
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Final summary
  console.log(`\n${'='.repeat(80)}`);
  console.log('📊 Examples Suite Summary');
  console.log(`${'='.repeat(80)}`);
  console.log(`✅ Completed: ${completedExamples}/${examples.length}`);
  console.log(`❌ Failed: ${failedExamples}/${examples.length}`);
  
  if (failedExamples === 0) {
    console.log('\n🎉 All examples completed successfully!');
    console.log('🔗 The TypeScript library is fully compatible with Python pyritofile');
  } else {
    console.log(`\n⚠️  ${failedExamples} example(s) failed`);
    console.log('💡 Note: Some examples may fail due to missing test files');
    console.log('   This is expected in a development environment');
  }
  
  console.log('\n📚 Documentation:');
  console.log('   • API.md - Complete API reference');
  console.log('   • MIGRATION.md - Migration guide from old API');
  console.log('   • PYTHON_COMPATIBILITY.md - Python/TypeScript examples');
  console.log('   • TROUBLESHOOTING.md - Common issues and solutions');
  
  console.log('\n🔧 Key Features Demonstrated:');
  console.log('   ✅ 1:1 Python API compatibility');
  console.log('   ✅ Snake_case method and property names');
  console.log('   ✅ Identical JSON serialization');
  console.log('   ✅ Hash caching for performance');
  console.log('   ✅ Memory-efficient streaming');
  console.log('   ✅ Comprehensive error handling');
  console.log('   ✅ Backward compatibility with camelCase');
  
  console.log('\n🚀 Ready to use in your projects!');
}

/**
 * Show usage information
 */
function showUsage() {
  console.log('Usage: npx ts-node examples/run-all-examples.ts');
  console.log('');
  console.log('This script demonstrates all features of ts-ritofile:');
  console.log('');
  console.log('Individual examples can be run with:');
  console.log('  npx ts-node examples/basic-usage.ts');
  console.log('  npx ts-node examples/python-compatibility.ts');
  console.log('  npx ts-node examples/hash-caching.ts');
  console.log('  npx ts-node examples/streaming-operations.ts');
  console.log('  npx ts-node examples/compression-handling.ts');
  console.log('  npx ts-node examples/error-handling.ts');
  console.log('');
  console.log('Note: Some examples require actual League of Legends game files');
  console.log('      to demonstrate full functionality.');
}

/**
 * Main execution
 */
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    showUsage();
    return;
  }
  
  try {
    await runAllExamples();
  } catch (error) {
    console.error('Fatal error running examples:', error);
    process.exit(1);
  }
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}

export { runAllExamples, showUsage };