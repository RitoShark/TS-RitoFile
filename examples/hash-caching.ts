/**
 * Hash Caching Examples
 * 
 * This example demonstrates the CACHED_BIN_HASHES class for performance optimization.
 * Shows identical usage patterns to Python pyritofile.
 */

import {
    CACHED_BIN_HASHES,
    bin_hash,
    wad_hash,
    FNV1a,
    Elf
} from '../src/index';

/**
 * Example 1: Basic Hash Caching (Identical Python/TypeScript)
 */
function basicHashCachingExample() {
    console.log('=== Basic Hash Caching Example ===');

    console.log(`
Python Code:
-----------
from pyritofile import CACHED_BIN_HASHES

# Create hash cache
cache = CACHED_BIN_HASHES()

# First access computes and caches
hash1 = cache['myFile.txt']      # Computes bin_hash('myFile.txt')
hash2 = cache['anotherFile']     # Computes bin_hash('anotherFile')

# Subsequent accesses return cached values (much faster)
hash3 = cache['myFile.txt']      # Returns cached value

print(f"Cache size: {len(cache)}")
print(f"Same hash: {hash1 == hash3}")

TypeScript Code (Identical):
---------------------------
import { CACHED_BIN_HASHES } from 'ts-ritofile';

// Create hash cache (identical)
const cache = new CACHED_BIN_HASHES();

// First access computes and caches (identical)
const hash1 = cache['myFile.txt'];      // Computes bin_hash('myFile.txt')
const hash2 = cache['anotherFile'];     // Computes bin_hash('anotherFile')

// Subsequent accesses return cached values (identical)
const hash3 = cache['myFile.txt'];      // Returns cached value

console.log(\`Cache size: \${cache.size}\`);
console.log(\`Same hash: \${hash1 === hash3}\`);
  `);

    // Demonstrate actual usage
    const cache = new CACHED_BIN_HASHES();

    console.log('Actual Results:');

    // Time the first access (computes hash)
    const start1 = performance.now();
    const hash1 = cache['myFile.txt'];
    const time1 = performance.now() - start1;

    // Time the second access (returns cached)
    const start2 = performance.now();
    const hash2 = cache['myFile.txt'];
    const time2 = performance.now() - start2;

    console.log(`First access (compute): ${time1.toFixed(3)}ms`);
    console.log(`Second access (cached): ${time2.toFixed(3)}ms`);
    console.log(`Speed improvement: ${(time1 / time2).toFixed(1)}x faster`);
    console.log(`Hash value: ${hash1}`);
    console.log(`Same hash: ${hash1 === hash2}`);
    console.log(`Cache size: ${cache.size}`);
}

/**
 * Example 2: Performance Comparison
 */
function performanceComparisonExample() {
    console.log('\n=== Performance Comparison Example ===');

    const testFiles = [
        'Characters/Ahri/Skins/Base/Ahri.skn',
        'Characters/Ahri/Skins/Base/Ahri.skl',
        'Characters/Ahri/Skins/Skin01/Ahri.skn',
        'Characters/Ahri/Skins/Skin01/Ahri.skl',
        'Characters/Ahri/Animations/Idle.anm',
        'Characters/Ahri/Animations/Walk.anm',
        'Characters/Ahri/Skins/Base/Ahri.skn',  // Duplicate
        'Characters/Ahri/Skins/Base/Ahri.skl',  // Duplicate
        'Characters/Ahri/Animations/Idle.anm',  // Duplicate
    ];

    console.log(`Testing with ${testFiles.length} file paths (including duplicates)`);

    // Method 1: Without caching (recalculates every time)
    console.log('\n1. Without caching:');
    const start1 = performance.now();
    const hashes1 = testFiles.map(file => bin_hash(file));
    const time1 = performance.now() - start1;

    console.log(`Time: ${time1.toFixed(3)}ms`);
    console.log(`Average per hash: ${(time1 / testFiles.length).toFixed(3)}ms`);

    // Method 2: With caching
    console.log('\n2. With caching:');
    const cache = new CACHED_BIN_HASHES();
    const start2 = performance.now();
    const hashes2 = testFiles.map(file => cache[file]);
    const time2 = performance.now() - start2;

    console.log(`Time: ${time2.toFixed(3)}ms`);
    console.log(`Average per hash: ${(time2 / testFiles.length).toFixed(3)}ms`);
    console.log(`Speed improvement: ${(time1 / time2).toFixed(1)}x faster`);
    console.log(`Cache size: ${cache.size} unique hashes`);

    // Verify results are identical
    const identical = hashes1.every((hash, i) => hash === hashes2[i]);
    console.log(`Results identical: ${identical}`);
}

/**
 * Example 3: Dictionary-like Operations (Identical Python/TypeScript)
 */
function dictionaryOperationsExample() {
    console.log('\n=== Dictionary Operations Example ===');

    console.log(`
Python Code:
-----------
cache = CACHED_BIN_HASHES()

# Add some entries
hash1 = cache['file1.txt']
hash2 = cache['file2.txt']

# Dictionary operations
print(f"Keys: {list(cache.keys())}")
print(f"Values: {list(cache.values())}")
print(f"Has key: {'file1.txt' in cache}")
print(f"Size: {len(cache)}")

# Iteration
for key, value in cache.items():
    print(f"{key}: {value}")

TypeScript Code (Identical):
---------------------------
const cache = new CACHED_BIN_HASHES();

// Add some entries (identical)
const hash1 = cache['file1.txt'];
const hash2 = cache['file2.txt'];

// Dictionary operations (identical)
console.log(\`Keys: \${cache.keys()}\`);
console.log(\`Values: \${cache.values()}\`);
console.log(\`Has key: \${cache.has('file1.txt')}\`);
console.log(\`Size: \${cache.size}\`);

// Iteration (identical)
for (const [key, value] of cache) {
    console.log(\`\${key}: \${value}\`);
}
  `);

    // Demonstrate actual usage
    const cache = new CACHED_BIN_HASHES();

    // Add some entries
    const hash1 = cache['file1.txt'];
    const hash2 = cache['file2.txt'];
    const hash3 = cache['subfolder/file3.bin'];

    console.log('Actual Results:');
    console.log(`Keys: [${cache.keys().join(', ')}]`);
    console.log(`Values: [${cache.values().join(', ')}]`);
    console.log(`Has 'file1.txt': ${cache.has('file1.txt')}`);
    console.log(`Has 'nonexistent': ${cache.has('nonexistent')}`);
    console.log(`Size: ${cache.size}`);

    console.log('\nIteration:');
    for (const [key, value] of cache) {
        console.log(`  ${key}: ${value}`);
    }
}

/**
 * Example 4: Manual Cache Management
 */
function manualCacheManagementExample() {
    console.log('\n=== Manual Cache Management Example ===');

    const cache = new CACHED_BIN_HASHES();

    // Add entries automatically
    console.log('Adding entries automatically:');
    const hash1 = cache['auto1.txt'];
    const hash2 = cache['auto2.txt'];
    console.log(`Cache size after auto: ${cache.size}`);

    // Add entries manually
    console.log('\nAdding entries manually:');
    cache.set('manual1.txt', 'ABCD1234');
    cache.set('manual2.txt', 'EFGH5678');
    console.log(`Cache size after manual: ${cache.size}`);

    // Get entries
    console.log('\nGetting entries:');
    console.log(`auto1.txt: ${cache.get('auto1.txt')}`);
    console.log(`manual1.txt: ${cache.get('manual1.txt')}`);
    console.log(`nonexistent: ${cache.get('nonexistent') || 'undefined'}`);

    // Delete entries
    console.log('\nDeleting entries:');
    const deleted = cache.delete('manual1.txt');
    console.log(`Deleted manual1.txt: ${deleted}`);
    console.log(`Cache size after delete: ${cache.size}`);

    // Clear cache
    console.log('\nClearing cache:');
    cache.clear();
    console.log(`Cache size after clear: ${cache.size}`);
}

/**
 * Example 5: Real-world Usage Scenario
 */
function realWorldUsageExample() {
    console.log('\n=== Real-world Usage Scenario ===');

    // Simulate processing a large number of files
    const championFiles = [
        'Characters/Ahri/Skins/Base/Ahri.skn',
        'Characters/Ahri/Skins/Base/Ahri.skl',
        'Characters/Ahri/Skins/Base/Ahri_Base.bin',
        'Characters/Ahri/Skins/Skin01/Ahri.skn',
        'Characters/Ahri/Skins/Skin01/Ahri.skl',
        'Characters/Ahri/Skins/Skin01/Ahri_Skin01.bin',
        'Characters/Jinx/Skins/Base/Jinx.skn',
        'Characters/Jinx/Skins/Base/Jinx.skl',
        'Characters/Jinx/Skins/Base/Jinx_Base.bin',
        'Characters/Jinx/Skins/Skin01/Jinx.skn',
        'Characters/Jinx/Skins/Skin01/Jinx.skl',
        'Characters/Jinx/Skins/Skin01/Jinx_Skin01.bin',
    ];

    // Simulate processing the same files multiple times (common in batch processing)
    const allFiles = [...championFiles, ...championFiles, ...championFiles];

    console.log(`Processing ${allFiles.length} files (${championFiles.length} unique)`);

    // Create hash cache for the processing session
    const hashCache = new CACHED_BIN_HASHES();

    console.log('\nProcessing files with hash caching:');
    const startTime = performance.now();

    const results = allFiles.map((filePath, index) => {
        // Get hash (cached after first computation)
        const hash = hashCache[filePath];

        // Simulate some processing that needs the hash
        const processedData = {
            index,
            path: filePath,
            hash,
            processed: true
        };

        return processedData;
    });

    const endTime = performance.now();

    console.log(`Processed ${results.length} files in ${(endTime - startTime).toFixed(3)}ms`);
    console.log(`Cache efficiency: ${hashCache.size} unique hashes for ${allFiles.length} files`);
    console.log(`Cache hit rate: ${((allFiles.length - hashCache.size) / allFiles.length * 100).toFixed(1)}%`);

    // Show cache contents
    console.log('\nCached hashes:');
    for (const [path, hash] of hashCache) {
        console.log(`  ${path.split('/').pop()}: ${hash}`);
    }
}

/**
 * Example 6: Comparison with Direct Hash Functions
 */
function comparisonWithDirectHashExample() {
    console.log('\n=== Comparison with Direct Hash Functions ===');

    const testFile = 'Characters/Ahri/Skins/Base/Ahri.skn';

    // Method 1: Direct hash function
    console.log('1. Direct hash function:');
    const directHash = bin_hash(testFile);
    console.log(`Result: ${directHash}`);

    // Method 2: Through cache
    console.log('\n2. Through cache:');
    const cache = new CACHED_BIN_HASHES();
    const cachedHash = cache[testFile];
    console.log(`Result: ${cachedHash}`);

    // Verify they're identical
    console.log(`\nResults identical: ${directHash === cachedHash}`);

    // Show what's happening under the hood
    console.log('\nUnder the hood:');
    console.log(`bin_hash('${testFile}') = ${bin_hash(testFile)}`);
    console.log(`FNV1a('${testFile.toLowerCase()}') = ${FNV1a(testFile.toLowerCase())}`);
    console.log(`As hex: ${FNV1a(testFile.toLowerCase()).toString(16).toUpperCase().padStart(8, '0')}`);
}

/**
 * Example 7: JSON Serialization of Cache
 */
function jsonSerializationExample() {
    console.log('\n=== JSON Serialization Example ===');

    const cache = new CACHED_BIN_HASHES();

    // Add some entries
    cache['file1.txt'];
    cache['file2.bin'];
    cache['subfolder/file3.skn'];

    // Convert to JSON (identical to Python)
    const jsonString = JSON.stringify(cache, null, 2);
    console.log('Cache as JSON:');
    console.log(jsonString);

    // Convert to plain object
    const plainObject = cache.toJSON();
    console.log('\nCache as plain object:');
    console.log(plainObject);

    // Show string representation
    console.log('\nString representation:');
    console.log(cache.toString());
}

/**
 * Run all hash caching examples
 */
function runAllHashCachingExamples() {
    console.log('⚡ Hash Caching Performance Examples');
    console.log('🚀 Demonstrating CACHED_BIN_HASHES for optimization');
    console.log('='.repeat(60));

    basicHashCachingExample();
    performanceComparisonExample();
    dictionaryOperationsExample();
    manualCacheManagementExample();
    realWorldUsageExample();
    comparisonWithDirectHashExample();
    jsonSerializationExample();

    console.log('\n✅ All hash caching examples completed!');
    console.log('💡 Key takeaways:');
    console.log('   • Use CACHED_BIN_HASHES for repeated hash operations');
    console.log('   • Significant performance improvement with cache hits');
    console.log('   • Dictionary-like interface identical to Python');
    console.log('   • Automatic computation and caching on first access');
    console.log('   • Manual cache management available when needed');
}

// Run examples if this file is executed directly
if (require.main === module) {
    runAllHashCachingExamples();
}

export {
    basicHashCachingExample,
    performanceComparisonExample,
    dictionaryOperationsExample,
    manualCacheManagementExample,
    realWorldUsageExample,
    comparisonWithDirectHashExample,
    jsonSerializationExample,
    runAllHashCachingExamples
};