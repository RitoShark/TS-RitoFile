const { SO, SOFlag, read_sco, read_scb, write_sco, write_scb } = require('./dist/index.js');
const { Vector } = require('./dist/index.js');

console.log('=== Testing SO Convenience Functions ===\n');

// Test 7: Convenience functions
console.log('Test 7: Convenience functions');
try {
  // Test SCO convenience functions
  const testScoContent = `[ObjectBegin]
Name= ConvenienceTest
CentralPoint= 1.0000 2.0000 3.0000
Verts= 1
0.0000 0.0000 0.0000
Faces= 0
[ObjectEnd]`;

  console.log('Testing read_sco...');
  const so1 = read_sco('', Buffer.from(testScoContent, 'ascii'));
  console.log('✓ read_sco convenience function works');
  console.log(`  Name: ${so1.name}`);
  
  // Test SCB convenience - create a simple SCB first
  console.log('Creating test SCB data...');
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
  
  console.log('Writing SCB buffer...');
  const scbBuffer = testSO.write_scb('', true);
  console.log(`SCB buffer created: ${scbBuffer.length} bytes`);
  
  console.log('Testing read_scb...');
  const so2 = read_scb('', scbBuffer);
  console.log('✓ read_scb convenience function works');
  console.log(`  Name: ${so2.name}`);
  
} catch (error) {
  console.log('✗ Convenience function test failed:', error.message);
  console.log('Stack trace:', error.stack);
}