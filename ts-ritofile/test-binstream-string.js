const { BinStream } = require('./dist/index.js');

console.log('=== BinStream String Test ===\n');

// Test string writing
const bs = new BinStream(Buffer.alloc(100), true);
bs.writeString('test_joint');
bs.writeUInt8(0);

const buffer = bs.raw();
console.log('Buffer contents:', buffer.subarray(0, 20));
console.log('String in buffer:', buffer.subarray(0, 10).toString('ascii'));

// Test reading back
bs.seek(0);
const readString = bs.readCStringUntil0();
console.log('Read string:', readString);

console.log('\n=== Test Complete ===');