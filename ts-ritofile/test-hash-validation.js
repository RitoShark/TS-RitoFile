const { FNV1a, hash_to_hex } = require('./dist/index.js');

console.log('=== Hash Validation Test ===\n');

function bin_hash(name) {
  return hash_to_hex(FNV1a(name));
}

const testName = 'TestMesh';
const hash = bin_hash(testName);
console.log(`Hash of '${testName}': ${hash}`);
console.log(`Expected from Python: d2fd69dc`);

if (hash === 'd2fd69dc') {
  console.log('✓ Hash matches Python implementation');
} else {
  console.log('✗ Hash does not match Python implementation');
}

// Test a few more hashes
const testCases = [
  'Base',
  'TestMesh',
  'Material_0',
  'Submesh1'
];

console.log('\nTesting various hash values:');
for (const name of testCases) {
  console.log(`${name}: ${bin_hash(name)}`);
}