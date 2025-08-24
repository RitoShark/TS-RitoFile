const { SO, Vector } = require('./dist/index.js');

console.log('=== Testing CentralPoint Parsing ===\n');

try {
  const so = new SO();
  
  console.log('Testing with CentralPoint...');
  const contentWithCentral = `[ObjectBegin]
Name= Test
CentralPoint= 1.0000 2.0000 3.0000
[ObjectEnd]`;
  
  const buffer = Buffer.from(contentWithCentral, 'ascii');
  console.log('Content:');
  console.log(contentWithCentral);
  
  console.log('Calling read_sco...');
  so.read_sco(undefined, buffer);
  console.log('Success!');
  console.log('Name:', so.name);
  console.log('Central:', so.central ? `${so.central.x}, ${so.central.y}, ${so.central.z}` : 'undefined');
  
} catch (error) {
  console.log('Error:', error.message);
  console.log('Stack:', error.stack);
}