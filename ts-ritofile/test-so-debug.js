const { SO, SOFlag, read_sco } = require('./dist/index.js');

console.log('=== Debugging SO read_sco ===\n');

try {
  const testScoContent = `[ObjectBegin]
Name= ConvenienceTest
CentralPoint= 1.0000 2.0000 3.0000
Verts= 1
0.0000 0.0000 0.0000
Faces= 0
[ObjectEnd]`;

  console.log('Test content:');
  console.log(testScoContent);
  console.log('\nBuffer:');
  const buffer = Buffer.from(testScoContent, 'ascii');
  console.log('Buffer length:', buffer.length);
  console.log('Buffer content:', buffer.toString('ascii').substring(0, 50) + '...');
  
  console.log('\nTesting direct SO method...');
  const so = new SO();
  so.read_sco(undefined, buffer);
  console.log('Direct method worked! Name:', so.name);
  
  console.log('\nTesting convenience function...');
  const so2 = read_sco(undefined, buffer);
  console.log('Convenience function worked! Name:', so2.name);
  
} catch (error) {
  console.log('Error:', error.message);
  console.log('Stack:', error.stack);
}