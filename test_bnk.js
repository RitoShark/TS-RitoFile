// Simple test for BNK implementation
const { BNK, BNKObjectType, BNKHelper } = require('./dist/formats/bnk.js');
const { BinStream } = require('./dist/stream.js');

console.log('Testing BNK implementation...');

// Test enum
console.log('BNKObjectType.Sound:', BNKObjectType.Sound);
console.log('BNKObjectType values:', Object.values(BNKObjectType).filter(v => typeof v === 'number'));

// Test BNK creation
const bnk = new BNK();
console.log('BNK created successfully');

// Test BNK JSON serialization
const json = bnk.__json__();
console.log('BNK JSON:', json);

console.log('BNK implementation test completed successfully!');