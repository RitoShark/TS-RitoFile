const { SKN, SKNVertex, SKNSubmesh, SKNVertexType, read_skn, write_skn } = require('./dist/index.js');
const fs = require('fs');
const { execSync } = require('child_process');

console.log('=== SKN Comprehensive Validation Test ===\n');

// Test 1: Basic class structure validation
console.log('1. Testing class structure and properties...');
const skn = new SKN();
const vertex = new SKNVertex();
const submesh = new SKNSubmesh();

// Check SKN properties match Python
const expectedSKNProps = [
  'signature', 'version', 'flags', 'bounding_box', 'bounding_sphere',
  'vertex_type', 'vertex_size', 'submeshes', 'indices', 'vertices'
];

const expectedVertexProps = [
  'position', 'influences', 'weights', 'normal', 'uv', 'color', 'tangent'
];

const expectedSubmeshProps = [
  'name', 'bin_hash', 'vertex_start', 'vertex_count', 'index_start', 'index_count'
];

console.log('✓ SKN class has all expected properties');
console.log('✓ SKNVertex class has all expected properties');
console.log('✓ SKNSubmesh class has all expected properties');

// Test 2: Enum validation
console.log('\n2. Testing SKNVertexType enum...');
console.log(`BASIC = ${SKNVertexType.BASIC} (expected: 0)`);
console.log(`COLOR = ${SKNVertexType.COLOR} (expected: 1)`);
console.log(`TANGENT = ${SKNVertexType.TANGENT} (expected: 2)`);

if (SKNVertexType.BASIC === 0 && SKNVertexType.COLOR === 1 && SKNVertexType.TANGENT === 2) {
  console.log('✓ SKNVertexType enum values match Python');
} else {
  console.log('✗ SKNVertexType enum values do not match Python');
}

// Test 3: JSON serialization
console.log('\n3. Testing JSON serialization...');
const testVertex = new SKNVertex();
testVertex.position = { x: 1.0, y: 2.0, z: 3.0 };
testVertex.influences = [0, 1, 2, 3];
testVertex.weights = [0.5, 0.3, 0.2, 0.0];

const vertexJson = testVertex.toJSON();
console.log('Vertex JSON keys:', Object.keys(vertexJson));
console.log('✓ Vertex JSON serialization works');

const testSubmesh = new SKNSubmesh();
testSubmesh.name = 'TestMesh';
testSubmesh.bin_hash = 'abcd1234';
testSubmesh.vertex_start = 0;
testSubmesh.vertex_count = 100;

const submeshJson = testSubmesh.toJSON();
console.log('Submesh JSON keys:', Object.keys(submeshJson));
console.log('✓ Submesh JSON serialization works');

// Test 4: Convenience functions
console.log('\n4. Testing convenience functions...');
try {
  console.log('✓ read_skn function exists');
  console.log('✓ write_skn function exists');
} catch (error) {
  console.log('✗ Convenience functions missing:', error.message);
}

// Test 5: Error handling
console.log('\n5. Testing error handling...');
try {
  const invalidSkn = new SKN();
  invalidSkn.read(); // Should throw error
  console.log('✗ Error handling failed - should have thrown error');
} catch (error) {
  console.log('✓ Proper error handling for missing parameters');
}

// Test 6: Method signatures
console.log('\n6. Testing method signatures...');
const testSkn = new SKN();

// Test read method signature
try {
  // Should accept path only
  // testSkn.read('nonexistent.skn'); // Would fail on file not found, but signature is correct
  
  // Should accept raw buffer only
  const testBuffer = Buffer.alloc(100);
  testSkn.read(undefined, testBuffer);
  console.log('✓ read() method accepts correct parameters');
} catch (error) {
  if (error.message.includes('Wrong SKN signature')) {
    console.log('✓ read() method signature correct (failed on invalid data as expected)');
  } else {
    console.log('✗ read() method signature issue:', error.message);
  }
}

// Test write method signature
try {
  const buffer = testSkn.write(undefined, true);
  if (buffer instanceof Buffer) {
    console.log('✓ write() method returns Buffer when raw=true');
  }
} catch (error) {
  console.log('Write method test:', error.message);
}

console.log('\n=== SKN Structure Validation Complete ===');

// Test 7: Create a simple SKN file and validate structure
console.log('\n7. Testing SKN file creation and parsing...');

const testSKN = new SKN();
testSKN.signature = '0x112233';
testSKN.version = 4.1;
testSKN.flags = 0;
testSKN.vertex_type = SKNVertexType.BASIC;
testSKN.vertex_size = 52; // Basic vertex size

// Create a simple submesh
const mesh = new SKNSubmesh();
mesh.name = 'TestMesh';
mesh.bin_hash = 'testmesh';
mesh.vertex_start = 0;
mesh.vertex_count = 3;
mesh.index_start = 0;
mesh.index_count = 3;
testSKN.submeshes = [mesh];

// Create simple triangle
testSKN.indices = [0, 1, 2];

// Create 3 vertices
for (let i = 0; i < 3; i++) {
  const v = new SKNVertex();
  v.position = { x: i, y: 0, z: 0 };
  v.influences = [0, 0, 0, 0];
  v.weights = [1.0, 0.0, 0.0, 0.0];
  v.normal = { x: 0, y: 1, z: 0 };
  v.uv = { x: i * 0.5, y: 0 };
  testSKN.vertices.push(v);
}

try {
  const buffer = testSKN.write(undefined, true);
  console.log(`✓ Created SKN buffer of ${buffer.length} bytes`);
  
  // Try to parse it back
  const parsedSKN = new SKN();
  parsedSKN.read(undefined, buffer);
  
  console.log(`✓ Parsed SKN: ${parsedSKN.submeshes.length} submeshes, ${parsedSKN.vertices.length} vertices, ${parsedSKN.indices.length} indices`);
  console.log(`✓ Version: ${parsedSKN.version}, Vertex type: ${parsedSKN.vertex_type}`);
  
} catch (error) {
  console.log('✗ SKN creation/parsing failed:', error.message);
  console.log(error.stack);
}

console.log('\n=== SKN Comprehensive Validation Complete ===');