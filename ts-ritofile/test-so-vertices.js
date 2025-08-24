const { SO, Vector } = require('./dist/index.js');

console.log('=== Testing Vertices Parsing ===\n');

try {
  const so = new SO();
  
  console.log('Testing with Vertices...');
  const contentWithVerts = `[ObjectBegin]
Name= Test
CentralPoint= 1.0000 2.0000 3.0000
Verts= 1
0.0000 0.0000 0.0000
Faces= 0
[ObjectEnd]`;
  
  const buffer = Buffer.from(contentWithVerts, 'ascii');
  console.log('Content:');
  console.log(contentWithVerts);
  
  console.log('Calling read_sco...');
  so.read_sco(undefined, buffer);
  console.log('Success!');
  console.log('Name:', so.name);
  console.log('Central:', so.central ? `${so.central.x}, ${so.central.y}, ${so.central.z}` : 'undefined');
  console.log('Vertices:', so.positions.length);
  
} catch (error) {
  console.log('Error:', error.message);
  console.log('Stack:', error.stack);
}