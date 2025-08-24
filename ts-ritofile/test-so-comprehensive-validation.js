const { SO, SOFlag, read_sco, read_scb, write_sco, write_scb } = require('./dist/index.js');
const { Vector } = require('./dist/index.js');
const fs = require('fs');
const path = require('path');

console.log('=== SO Format Comprehensive Validation ===\n');

// Test 1: Basic SO class instantiation and properties
console.log('Test 1: SO class instantiation and properties');
try {
  const so = new SO();
  console.log('✓ SO class instantiated successfully');
  
  // Test all properties exist
  const expectedProps = [
    'signature', 'version', 'flags', 'name', 'central', 'pivot',
    'bounding_box', 'material', 'vertex_type', 'indices', 'positions', 'uvs', 'colors'
  ];
  
  for (const prop of expectedProps) {
    if (prop in so) {
      console.log(`✓ Property '${prop}' exists`);
    } else {
      console.log(`✗ Property '${prop}' missing`);
    }
  }
  
  // Test SOFlag enum
  console.log(`✓ SOFlag.HasVcp = ${SOFlag.HasVcp}`);
  console.log(`✓ SOFlag.HasLocalOriginLocatorAndPivot = ${SOFlag.HasLocalOriginLocatorAndPivot}`);
  
} catch (error) {
  console.log('✗ SO class instantiation failed:', error.message);
}

// Test 2: Create test SCO data
console.log('\nTest 2: Create test SCO data');
try {
  const testSO = new SO();
  testSO.signature = '[ObjectBegin]';
  testSO.name = 'TestObject';
  testSO.central = new Vector(1.0, 2.0, 3.0);
  testSO.pivot = new Vector(0.5, 1.5, 2.5);
  testSO.material = 'TestMaterial';
  
  // Add some vertices
  testSO.positions = [
    new Vector(0.0, 0.0, 0.0),
    new Vector(1.0, 0.0, 0.0),
    new Vector(0.0, 1.0, 0.0)
  ];
  
  // Add indices for one triangle
  testSO.indices = [0, 1, 2];
  
  // Add UVs
  testSO.uvs = [
    new Vector(0.0, 0.0),
    new Vector(1.0, 0.0),
    new Vector(0.5, 1.0)
  ];
  
  console.log('✓ Test SCO data created successfully');
  console.log(`  Name: ${testSO.name}`);
  console.log(`  Central: ${testSO.central.x}, ${testSO.central.y}, ${testSO.central.z}`);
  console.log(`  Vertices: ${testSO.positions.length}`);
  console.log(`  Indices: ${testSO.indices.length}`);
  
} catch (error) {
  console.log('✗ Test SCO data creation failed:', error.message);
}

// Test 3: SCO write functionality
console.log('\nTest 3: SCO write functionality');
try {
  const testSO = new SO();
  testSO.signature = '[ObjectBegin]';
  testSO.name = 'TestObject';
  testSO.central = new Vector(1.0, 2.0, 3.0);
  testSO.pivot = new Vector(0.5, 1.5, 2.5);
  testSO.material = 'TestMaterial';
  
  testSO.positions = [
    new Vector(0.0, 0.0, 0.0),
    new Vector(1.0, 0.0, 0.0),
    new Vector(0.0, 1.0, 0.0)
  ];
  
  testSO.indices = [0, 1, 2];
  testSO.uvs = [
    new Vector(0.0, 0.0),
    new Vector(1.0, 0.0),
    new Vector(0.5, 1.0)
  ];
  
  // Test raw write
  const scoContent = testSO.write_sco('', true);
  console.log('✓ SCO raw write successful');
  console.log('SCO content preview:');
  console.log(scoContent.substring(0, 200) + '...');
  
  // Verify content structure
  if (scoContent.includes('[ObjectBegin]')) {
    console.log('✓ Contains [ObjectBegin] signature');
  }
  if (scoContent.includes('Name= TestObject')) {
    console.log('✓ Contains correct name');
  }
  if (scoContent.includes('CentralPoint=')) {
    console.log('✓ Contains central point');
  }
  if (scoContent.includes('Verts= 3')) {
    console.log('✓ Contains correct vertex count');
  }
  if (scoContent.includes('Faces= 1')) {
    console.log('✓ Contains correct face count');
  }
  
} catch (error) {
  console.log('✗ SCO write test failed:', error.message);
}

// Test 4: SCO read functionality
console.log('\nTest 4: SCO read functionality');
try {
  // Create test SCO content
  const testScoContent = `[ObjectBegin]
Name= TestObject
CentralPoint= 1.0000 2.0000 3.0000
PivotPoint= 0.5000 1.5000 2.5000
Verts= 3
0.0000 0.0000 0.0000
1.0000 0.0000 0.0000
0.0000 1.0000 0.0000
Faces= 1
3     0     1     2	        TestMaterial	0.000000000000 0.000000000000 1.000000000000 0.000000000000 0.500000000000 1.000000000000
[ObjectEnd]`;

  const testSO = new SO();
  testSO.read_sco('', Buffer.from(testScoContent, 'ascii'));
  
  console.log('✓ SCO read successful');
  console.log(`  Signature: ${testSO.signature}`);
  console.log(`  Name: ${testSO.name}`);
  console.log(`  Central: ${testSO.central.x}, ${testSO.central.y}, ${testSO.central.z}`);
  console.log(`  Pivot: ${testSO.pivot.x}, ${testSO.pivot.y}, ${testSO.pivot.z}`);
  console.log(`  Vertices: ${testSO.positions.length}`);
  console.log(`  Indices: ${testSO.indices.length}`);
  console.log(`  UVs: ${testSO.uvs.length}`);
  console.log(`  Material: ${testSO.material}`);
  
  // Verify data integrity
  if (testSO.signature === '[ObjectBegin]') {
    console.log('✓ Signature parsed correctly');
  }
  if (testSO.name === 'TestObject') {
    console.log('✓ Name parsed correctly');
  }
  if (testSO.positions.length === 3) {
    console.log('✓ Vertex count correct');
  }
  if (testSO.indices.length === 3) {
    console.log('✓ Index count correct');
  }
  
} catch (error) {
  console.log('✗ SCO read test failed:', error.message);
}

// Test 5: SCB write functionality
console.log('\nTest 5: SCB write functionality');
try {
  const testSO = new SO();
  testSO.signature = 'r3d2Mesh';
  testSO.version = 3.2;
  testSO.name = 'TestSCB';
  testSO.flags = SOFlag.HasVcp;
  testSO.vertex_type = 0;
  testSO.central = new Vector(1.0, 2.0, 3.0);
  testSO.material = 'TestMaterial';
  
  testSO.positions = [
    new Vector(0.0, 0.0, 0.0),
    new Vector(1.0, 0.0, 0.0),
    new Vector(0.0, 1.0, 0.0)
  ];
  
  testSO.indices = [0, 1, 2];
  testSO.uvs = [
    new Vector(0.0, 0.0),
    new Vector(1.0, 0.0),
    new Vector(0.5, 1.0)
  ];
  
  // Test raw write
  const scbBuffer = testSO.write_scb('', true);
  console.log('✓ SCB raw write successful');
  console.log(`  Buffer length: ${scbBuffer.length} bytes`);
  
  // Verify signature
  const signature = scbBuffer.toString('ascii', 0, 8);
  if (signature === 'r3d2Mesh') {
    console.log('✓ SCB signature correct');
  } else {
    console.log(`✗ SCB signature incorrect: ${signature}`);
  }
  
} catch (error) {
  console.log('✗ SCB write test failed:', error.message);
}

// Test 6: SCB read functionality
console.log('\nTest 6: SCB read functionality');
try {
  // First create a test SCB buffer
  const testSO = new SO();
  testSO.signature = 'r3d2Mesh';
  testSO.version = 3.2;
  testSO.name = 'TestSCB';
  testSO.flags = SOFlag.HasVcp;
  testSO.vertex_type = 0;
  testSO.central = new Vector(1.0, 2.0, 3.0);
  testSO.material = 'TestMaterial';
  
  testSO.positions = [
    new Vector(0.0, 0.0, 0.0),
    new Vector(1.0, 0.0, 0.0),
    new Vector(0.0, 1.0, 0.0)
  ];
  
  testSO.indices = [0, 1, 2];
  testSO.uvs = [
    new Vector(0.0, 0.0),
    new Vector(1.0, 0.0),
    new Vector(0.5, 1.0)
  ];
  
  const scbBuffer = testSO.write_scb('', true);
  
  // Now read it back
  const readSO = new SO();
  readSO.read_scb('', scbBuffer);
  
  console.log('✓ SCB read successful');
  console.log(`  Signature: ${readSO.signature}`);
  console.log(`  Version: ${readSO.version}`);
  console.log(`  Name: ${readSO.name}`);
  console.log(`  Flags: ${readSO.flags}`);
  console.log(`  Vertex type: ${readSO.vertex_type}`);
  console.log(`  Central: ${readSO.central.x}, ${readSO.central.y}, ${readSO.central.z}`);
  console.log(`  Vertices: ${readSO.positions.length}`);
  console.log(`  Indices: ${readSO.indices.length}`);
  console.log(`  Material: ${readSO.material}`);
  
  // Verify round-trip integrity
  if (readSO.signature === testSO.signature) {
    console.log('✓ Signature round-trip successful');
  }
  if (Math.abs(readSO.version - testSO.version) < 0.001) {
    console.log('✓ Version round-trip successful');
  }
  if (readSO.positions.length === testSO.positions.length) {
    console.log('✓ Position count round-trip successful');
  }
  
} catch (error) {
  console.log('✗ SCB read test failed:', error.message);
}

// Test 7: Convenience functions
console.log('\nTest 7: Convenience functions');
try {
  // Test SCO convenience functions
  const testScoContent = `[ObjectBegin]
Name= ConvenienceTest
CentralPoint= 1.0000 2.0000 3.0000
Verts= 1
0.0000 0.0000 0.0000
Faces= 0
[ObjectEnd]`;

  const so1 = read_sco('', Buffer.from(testScoContent, 'ascii'));
  console.log('✓ read_sco convenience function works');
  console.log(`  Name: ${so1.name}`);
  
  // Test SCB convenience - create a simple SCB first
  const testSO = new SO();
  testSO.signature = 'r3d2Mesh';
  testSO.version = 3.2;
  testSO.name = 'ConvenienceTest';
  testSO.flags = 0;
  testSO.vertex_type = 0;
  testSO.central = new Vector(1.0, 2.0, 3.0);
  testSO.material = 'TestMaterial';
  testSO.positions = [new Vector(0.0, 0.0, 0.0)];
  testSO.indices = [];
  testSO.uvs = [];
  
  const scbBuffer = testSO.write_scb('', true);
  const so2 = read_scb('', scbBuffer);
  console.log('✓ read_scb convenience function works');
  console.log(`  Name: ${so2.name}`);
  
} catch (error) {
  console.log('✗ Convenience function test failed:', error.message);
}

// Test 8: JSON serialization
console.log('\nTest 8: JSON serialization');
try {
  const testSO = new SO();
  testSO.signature = 'r3d2Mesh';
  testSO.version = 3.2;
  testSO.name = 'JSONTest';
  testSO.flags = SOFlag.HasVcp;
  testSO.central = new Vector(1.0, 2.0, 3.0);
  testSO.positions = [new Vector(0.0, 0.0, 0.0)];
  testSO.indices = [0];
  testSO.uvs = [new Vector(0.0, 0.0)];
  testSO.colors = [[255, 0, 0, 255]];
  
  const json = testSO.__json__();
  console.log('✓ __json__ method works');
  console.log(`  JSON keys: ${Object.keys(json).join(', ')}`);
  
  const jsonStr = JSON.stringify(testSO);
  console.log('✓ JSON.stringify works');
  console.log(`  JSON length: ${jsonStr.length} characters`);
  
  // Verify all expected properties are in JSON
  const expectedProps = [
    'signature', 'version', 'flags', 'name', 'central', 'pivot',
    'bounding_box', 'material', 'vertex_type', 'indices', 'positions', 'uvs', 'colors'
  ];
  
  for (const prop of expectedProps) {
    if (prop in json) {
      console.log(`✓ JSON contains '${prop}'`);
    } else {
      console.log(`✗ JSON missing '${prop}'`);
    }
  }
  
} catch (error) {
  console.log('✗ JSON serialization test failed:', error.message);
}

// Test 9: Error handling
console.log('\nTest 9: Error handling');
try {
  // Test wrong SCO signature
  const badScoContent = `[WrongSignature]
Name= BadTest`;
  
  const so1 = new SO();
  try {
    so1.read_sco('', Buffer.from(badScoContent, 'ascii'));
    console.log('✗ Should have thrown error for bad SCO signature');
  } catch (error) {
    if (error.message.includes('Wrong file signature')) {
      console.log('✓ Correctly throws error for bad SCO signature');
    } else {
      console.log('✗ Wrong error message for bad SCO signature:', error.message);
    }
  }
  
  // Test wrong SCB signature
  const badScbBuffer = Buffer.from('badmagic', 'ascii');
  const so2 = new SO();
  try {
    so2.read_scb('', badScbBuffer);
    console.log('✗ Should have thrown error for bad SCB signature');
  } catch (error) {
    if (error.message.includes('Wrong file signature')) {
      console.log('✓ Correctly throws error for bad SCB signature');
    } else {
      console.log('✗ Wrong error message for bad SCB signature:', error.message);
    }
  }
  
} catch (error) {
  console.log('✗ Error handling test failed:', error.message);
}

console.log('\n=== SO Format Validation Complete ===');