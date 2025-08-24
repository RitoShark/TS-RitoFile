const { SO } = require('./dist/index.js');

console.log('=== Debugging SO read_sco step by step ===\n');

try {
  const testScoContent = `[ObjectBegin]
Name= ConvenienceTest
CentralPoint= 1.0000 2.0000 3.0000
Verts= 1
0.0000 0.0000 0.0000
Faces= 0
[ObjectEnd]`;

  console.log('Creating SO instance...');
  const so = new SO();
  console.log('SO created');
  
  console.log('Creating buffer...');
  const buffer = Buffer.from(testScoContent, 'ascii');
  console.log('Buffer created, length:', buffer.length);
  
  console.log('Converting buffer to string...');
  const content = buffer.toString('ascii');
  console.log('Content length:', content.length);
  console.log('First line:', content.split('\n')[0]);
  
  console.log('Splitting lines...');
  const lines = content.split('\n').map(line => line.replace('\r', ''));
  console.log('Lines count:', lines.length);
  console.log('First line after processing:', lines[0]);
  
  console.log('Checking signature...');
  const signature = lines[0];
  console.log('Signature:', JSON.stringify(signature));
  console.log('Expected:', JSON.stringify('[ObjectBegin]'));
  console.log('Match:', signature === '[ObjectBegin]');
  
  console.log('Calling read_sco...');
  so.read_sco(undefined, buffer);
  console.log('Success! Name:', so.name);
  
} catch (error) {
  console.log('Error:', error.message);
  console.log('Stack:', error.stack);
}