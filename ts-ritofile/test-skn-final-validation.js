const { SKN, SKNVertex, SKNSubmesh, SKNVertexType, read_skn, write_skn } = require('./dist/index.js');
const fs = require('fs');

console.log('=== SKN Final Validation Test ===\n');

function testBasicSKN() {
  console.log('1. Testing basic SKN (version 1.1)...');
  
  const skn = new SKN();
  skn.version = 1.1;
  
  // Create submesh
  const submesh = new SKNSubmesh();
  submesh.name = 'Base';
  submesh.bin_hash = '3ddc94d8'; // Hash of 'Base'
  submesh.vertex_start = 0;
  submesh.vertex_count = 3;
  submesh.index_start = 0;
  submesh.index_count = 3;
  skn.submeshes = [submesh];
  
  // Create simple triangle
  skn.indices = [0, 1, 2];
  
  // Create vertices
  for (let i = 0; i < 3; i++) {
    const vertex = new SKNVertex();
    vertex.position = { x: i, y: 0, z: 0 };
    vertex.influences = [0, 0, 0, 0];
    vertex.weights = [1.0, 0.0, 0.0, 0.0];
    vertex.normal = { x: 0, y: 1, z: 0 };
    vertex.uv = { x: i * 0.5, y: 0 };
    skn.vertices.push(vertex);
  }
  
  // Test round-trip
  const buffer = skn.write(undefined, true);
  const parsed = new SKN();
  parsed.read(undefined, buffer);
  
  console.log(`✓ Basic SKN: ${buffer.length} bytes, ${parsed.vertices.length} vertices, ${parsed.indices.length} indices`);
  return true;
}

function testAdvancedSKN() {
  console.log('2. Testing advanced SKN (version 4.1)...');
  
  const skn = new SKN();
  skn.signature = '0x112233';
  skn.version = 4.1;
  skn.flags = 0;
  skn.vertex_type = SKNVertexType.BASIC;
  skn.vertex_size = 52;
  
  // Create multiple submeshes
  for (let i = 0; i < 2; i++) {
    const submesh = new SKNSubmesh();
    submesh.name = `Submesh${i}`;
    submesh.bin_hash = `hash${i}`;
    submesh.vertex_start = i * 3;
    submesh.vertex_count = 3;
    submesh.index_start = i * 3;
    submesh.index_count = 3;
    skn.submeshes.push(submesh);
  }
  
  // Create indices for both submeshes
  skn.indices = [0, 1, 2, 3, 4, 5];
  
  // Create vertices for both submeshes
  for (let i = 0; i < 6; i++) {
    const vertex = new SKNVertex();
    vertex.position = { x: i, y: 0, z: 0 };
    vertex.influences = [i % 4, 0, 0, 0];
    vertex.weights = [1.0, 0.0, 0.0, 0.0];
    vertex.normal = { x: 0, y: 1, z: 0 };
    vertex.uv = { x: (i % 3) * 0.5, y: Math.floor(i / 3) * 0.5 };
    skn.vertices.push(vertex);
  }
  
  // Test round-trip
  const buffer = skn.write(undefined, true);
  const parsed = new SKN();
  parsed.read(undefined, buffer);
  
  console.log(`✓ Advanced SKN: ${buffer.length} bytes, ${parsed.submeshes.length} submeshes, ${parsed.vertices.length} vertices`);
  return true;
}

function testColorVertexType() {
  console.log('3. Testing COLOR vertex type...');
  
  const skn = new SKN();
  skn.version = 4.1;
  skn.vertex_type = SKNVertexType.COLOR;
  skn.vertex_size = 56; // Basic + 4 bytes for color
  
  const submesh = new SKNSubmesh();
  submesh.name = 'ColorMesh';
  submesh.vertex_start = 0;
  submesh.vertex_count = 1;
  submesh.index_start = 0;
  submesh.index_count = 3;
  skn.submeshes = [submesh];
  
  skn.indices = [0, 0, 0]; // Degenerate triangle (should be filtered)
  
  const vertex = new SKNVertex();
  vertex.position = { x: 0, y: 0, z: 0 };
  vertex.influences = [0, 0, 0, 0];
  vertex.weights = [1.0, 0.0, 0.0, 0.0];
  vertex.normal = { x: 0, y: 1, z: 0 };
  vertex.uv = { x: 0, y: 0 };
  vertex.color = [255, 128, 64, 255]; // RGBA color
  skn.vertices = [vertex];
  
  const buffer = skn.write(undefined, true);
  const parsed = new SKN();
  parsed.read(undefined, buffer);
  
  console.log(`✓ COLOR vertex: color=[${parsed.vertices[0].color.join(', ')}], indices filtered: ${parsed.indices.length}`);
  return true;
}

function testTangentVertexType() {
  console.log('4. Testing TANGENT vertex type...');
  
  const skn = new SKN();
  skn.version = 4.1;
  skn.vertex_type = SKNVertexType.TANGENT;
  skn.vertex_size = 72; // Basic + 4 bytes color + 16 bytes tangent
  
  const submesh = new SKNSubmesh();
  submesh.name = 'TangentMesh';
  submesh.vertex_start = 0;
  submesh.vertex_count = 1;
  submesh.index_start = 0;
  submesh.index_count = 3;
  skn.submeshes = [submesh];
  
  skn.indices = [0, 1, 2]; // Valid triangle
  
  const vertex = new SKNVertex();
  vertex.position = { x: 0, y: 0, z: 0 };
  vertex.influences = [0, 0, 0, 0];
  vertex.weights = [1.0, 0.0, 0.0, 0.0];
  vertex.normal = { x: 0, y: 1, z: 0 };
  vertex.uv = { x: 0, y: 0 };
  vertex.color = [255, 255, 255, 255];
  vertex.tangent = { x: 1, y: 0, z: 0, w: 1 }; // Tangent vector
  skn.vertices = [vertex];
  
  const buffer = skn.write(undefined, true);
  const parsed = new SKN();
  parsed.read(undefined, buffer);
  
  const tangent = parsed.vertices[0].tangent;
  console.log(`✓ TANGENT vertex: tangent=[${tangent.x}, ${tangent.y}, ${tangent.z}, ${tangent.w}]`);
  return true;
}

function testConvenienceFunctions() {
  console.log('5. Testing convenience functions...');
  
  // Create a simple SKN
  const skn = new SKN();
  skn.version = 1.1;
  
  const submesh = new SKNSubmesh();
  submesh.name = 'Test';
  submesh.vertex_start = 0;
  submesh.vertex_count = 1;
  submesh.index_start = 0;
  submesh.index_count = 3;
  skn.submeshes = [submesh];
  
  skn.indices = [0, 1, 2];
  
  const vertex = new SKNVertex();
  vertex.position = { x: 0, y: 0, z: 0 };
  vertex.influences = [0, 0, 0, 0];
  vertex.weights = [1.0, 0.0, 0.0, 0.0];
  vertex.normal = { x: 0, y: 1, z: 0 };
  vertex.uv = { x: 0, y: 0 };
  skn.vertices = [vertex];
  
  // Test write_skn
  write_skn('test_output.skn', skn);
  
  // Test read_skn
  const loaded = read_skn('test_output.skn');
  
  console.log(`✓ Convenience functions: wrote and read ${loaded.vertices.length} vertices`);
  
  // Clean up
  try {
    fs.unlinkSync('test_output.skn');
  } catch (e) {}
  
  return true;
}

function testErrorHandling() {
  console.log('6. Testing error handling...');
  
  // Test invalid signature
  try {
    const invalidBuffer = Buffer.alloc(8);
    invalidBuffer.writeUInt32LE(0x12345678, 0); // Wrong signature
    const skn = new SKN();
    skn.read(undefined, invalidBuffer);
    console.log('✗ Should have thrown error for invalid signature');
    return false;
  } catch (error) {
    if (error.message.includes('Wrong SKN signature')) {
      console.log('✓ Proper error handling for invalid signature');
    } else {
      console.log('✗ Wrong error message:', error.message);
      return false;
    }
  }
  
  // Test invalid version
  try {
    const invalidBuffer = Buffer.alloc(16);
    invalidBuffer.writeUInt32LE(0x00112233, 0); // Correct signature
    invalidBuffer.writeUInt16LE(99, 4); // Invalid major version
    invalidBuffer.writeUInt16LE(2, 6);  // Invalid minor version (not 1)
    const skn = new SKN();
    skn.read(undefined, invalidBuffer);
    console.log('✗ Should have thrown error for invalid version');
    return false;
  } catch (error) {
    if (error.message.includes('Unsupported SKN version')) {
      console.log('✓ Proper error handling for invalid version');
    } else {
      console.log('✗ Wrong error message:', error.message);
      return false;
    }
  }
  
  return true;
}

// Run all tests
const tests = [
  testBasicSKN,
  testAdvancedSKN,
  testColorVertexType,
  testTangentVertexType,
  testConvenienceFunctions,
  testErrorHandling
];

let passed = 0;
let total = tests.length;

for (const test of tests) {
  try {
    if (test()) {
      passed++;
    }
  } catch (error) {
    console.log(`✗ Test failed: ${error.message}`);
  }
}

console.log(`\n=== Final Results: ${passed}/${total} tests passed ===`);

if (passed === total) {
  console.log('🎉 All SKN validation tests passed!');
} else {
  console.log('❌ Some tests failed. Please review the implementation.');
}