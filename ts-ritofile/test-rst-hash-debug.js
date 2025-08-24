/**
 * Debug hash function differences between Python and TypeScript
 */

const { xxh3_64_intdigest } = require('./dist/index');

function testHashFunction() {
  console.log('Testing hash function differences...\n');
  
  const testCases = [
    "test_string",
    "hello",
    "world", 
    "12345",
    "67890",
    "abcdef",
    "test_key",
    "unicode_test"
  ];
  
  console.log('TypeScript xxh3_64_intdigest results:');
  for (const testCase of testCases) {
    const hash = xxh3_64_intdigest(testCase);
    console.log(`  "${testCase}" -> ${hash}`);
  }
  
  console.log('\nPython reference (from test output):');
  console.log('  "test_string" -> 16599245915625681538');
  
  // Test if we can use a different approach
  console.log('\nTesting alternative approaches...');
  
  // Try using Node.js crypto module
  const crypto = require('crypto');
  
  for (const testCase of testCases) {
    const hash1 = crypto.createHash('sha256').update(testCase.toLowerCase()).digest('hex');
    const hash2 = crypto.createHash('md5').update(testCase.toLowerCase()).digest('hex');
    console.log(`  "${testCase}" -> SHA256: ${hash1.substring(0, 16)}, MD5: ${hash2.substring(0, 16)}`);
  }
}

testHashFunction();