/**
 * Basic WPK functionality test
 * Tests core WPK parsing and structure validation
 */

const { WPK, WPKWem } = require('./dist/formats/wpk');
const fs = require('fs');

console.log('=== WPK Basic Functionality Test ===');

// Test 1: WPK class instantiation
console.log('\n1. Testing WPK class instantiation...');
const wpk = new WPK();
console.log('✓ WPK instance created');
console.log('  - signature:', wpk.signature);
console.log('  - version:', wpk.version);
console.log('  - wems length:', wpk.wems.length);

// Test 2: WPKWem class instantiation
console.log('\n2. Testing WPKWem class instantiation...');
const wem = new WPKWem(12345, 1024, 2048);
console.log('✓ WPKWem instance created');
console.log('  - id:', wem.id);
console.log('  - offset:', wem.offset);
console.log('  - size:', wem.size);

// Test 3: JSON serialization
console.log('\n3. Testing JSON serialization...');
const wemJson = wem.toJSON();
console.log('✓ WPKWem JSON:', JSON.stringify(wemJson, null, 2));

wpk.signature = 'r3d2';
wpk.version = 1;
wpk.wems = [wem];
const wpkJson = wpk.toJSON();
console.log('✓ WPK JSON:', JSON.stringify(wpkJson, null, 2));

// Test 4: Create a simple WPK structure
console.log('\n4. Testing WPK structure creation...');
const testWpk = new WPK('r3d2', 1, [
  new WPKWem(123456, 0, 1024),
  new WPKWem(789012, 0, 2048)
]);
console.log('✓ Test WPK created with', testWpk.wems.length, 'WEMs');

// Test 5: Test write functionality with dummy data
console.log('\n5. Testing WPK write functionality...');
try {
  const dummyWemData1 = Buffer.alloc(1024, 0xAA);
  const dummyWemData2 = Buffer.alloc(2048, 0xBB);
  const wemDatas = [dummyWemData1, dummyWemData2];
  
  const outputBuffer = testWpk.write(undefined, wemDatas, true);
  console.log('✓ WPK write successful');
  console.log('  - Output buffer size:', outputBuffer.length, 'bytes');
  console.log('  - First 16 bytes:', Array.from(outputBuffer.slice(0, 16)).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' '));
  
  // Verify signature
  const signature = outputBuffer.slice(0, 4).toString('ascii');
  console.log('  - Signature in buffer:', signature);
  if (signature === 'r3d2') {
    console.log('✓ Signature verification passed');
  } else {
    console.log('✗ Signature verification failed');
  }
} catch (error) {
  console.log('✗ WPK write failed:', error.message);
}

// Test 6: Test read functionality with generated data
console.log('\n6. Testing WPK read functionality...');
try {
  const dummyWemData1 = Buffer.alloc(512, 0xCC);
  const dummyWemData2 = Buffer.alloc(1024, 0xDD);
  const wemDatas = [dummyWemData1, dummyWemData2];
  
  // Create test WPK
  const writeWpk = new WPK('r3d2', 1, [
    new WPKWem(111111, 0, 512),
    new WPKWem(222222, 0, 1024)
  ]);
  
  // Write to buffer
  const buffer = writeWpk.write(undefined, wemDatas, true);
  console.log('✓ Test WPK written to buffer');
  
  // Read from buffer
  const readWpk = new WPK();
  readWpk.read(undefined, buffer);
  console.log('✓ WPK read from buffer');
  console.log('  - Signature:', readWpk.signature);
  console.log('  - Version:', readWpk.version);
  console.log('  - WEMs count:', readWpk.wems.length);
  
  // Verify WEM data
  for (let i = 0; i < readWpk.wems.length; i++) {
    const wem = readWpk.wems[i];
    console.log(`  - WEM ${i}: id=${wem.id}, offset=${wem.offset}, size=${wem.size}`);
  }
  
} catch (error) {
  console.log('✗ WPK read failed:', error.message);
  console.log('Error stack:', error.stack);
}

console.log('\n=== WPK Basic Functionality Test Complete ===');