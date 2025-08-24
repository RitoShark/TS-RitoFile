const { SO, SOFlag } = require('./dist/index.js');

console.log('Testing SO import...');
console.log('SO:', typeof SO);
console.log('SOFlag:', SOFlag);

try {
  const { read_sco, read_scb } = require('./dist/index.js');
  console.log('read_sco:', typeof read_sco);
  console.log('read_scb:', typeof read_scb);
} catch (error) {
  console.log('Error importing convenience functions:', error.message);
}