/**
 * Comprehensive WPK validation test
 * Tests WPK implementation against expected behavior and edge cases
 */

const { WPK, WPKWem, read_wpk, write_wpk } = require('./dist');
const fs = require('fs');

console.log('=== WPK Comprehensive Validation Test ===');

// Test 1: Round-trip parsing (write → read → write)
console.log('\n1. Testing round-trip parsing...');
try {
  // Create test WPK with multiple WEMs
  const originalWpk = new WPK('r3d2', 1, [
    new WPKWem(123456, 0, 1024),
    new WPKWem(789012, 0, 2048),
    new WPKWem(345678, 0, 512)
  ]);
  
  // Create test WEM data
  const wemData1 = Buffer.alloc(1024);
  wemData1.fill(0xAA);
  const wemData2 = Buffer.alloc(2048);
  wemData2.fill(0xBB);
  const wemData3 = Buffer.alloc(512);
  wemData3.fill(0xCC);
  const wemDatas = [wemData1, wemData2, wemData3];
  
  // First write
  const buffer1 = originalWpk.write(undefined, wemDatas, true);
  console.log('✓ First write successful, size:', buffer1.length);
  
  // Read back
  const readWpk = new WPK();
  readWpk.read(undefined, buffer1);
  console.log('✓ Read successful');
  console.log('  - Signature:', readWpk.signature);
  console.log('  - Version:', readWpk.version);
  console.log('  - WEMs count:', readWpk.wems.length);
  
  // Verify WEM data matches
  let allMatch = true;
  for (let i = 0; i < readWpk.wems.length; i++) {
    const originalWem = originalWpk.wems[i];
    const readWem = readWpk.wems[i];
    
    if (originalWem.id !== readWem.id || originalWem.size !== readWem.size) {
      console.log(`✗ WEM ${i} mismatch: original(id=${originalWem.id}, size=${originalWem.size}) vs read(id=${readWem.id}, size=${readWem.size})`);
      allMatch = false;
    } else {
      console.log(`✓ WEM ${i} matches: id=${readWem.id}, size=${readWem.size}`);
    }
  }
  
  if (allMatch) {
    console.log('✓ All WEM data matches');
  }
  
  // Second write (round-trip test)
  const buffer2 = readWpk.write(undefined, wemDatas, true);
  console.log('✓ Second write successful, size:', buffer2.length);
  
  // Compare buffers (should be identical for structure, data offsets may vary)
  if (buffer1.length === buffer2.length) {
    console.log('✓ Buffer sizes match');
  } else {
    console.log('✗ Buffer sizes differ:', buffer1.length, 'vs', buffer2.length);
  }
  
} catch (error) {
  console.log('✗ Round-trip test failed:', error.message);
}

// Test 2: Edge cases and error handling
console.log('\n2. Testing edge cases and error handling...');

// Test invalid signature
try {
  const invalidBuffer = Buffer.from('XXXX\x01\x00\x00\x00\x00\x00\x00\x00');
  const wpk = new WPK();
  wpk.read(undefined, invalidBuffer);
  console.log('✗ Should have thrown error for invalid signature');
} catch (error) {
  if (error.message.includes('Wrong signature')) {
    console.log('✓ Correctly rejected invalid signature');
  } else {
    console.log('✗ Unexpected error for invalid signature:', error.message);
  }
}

// Test empty WPK
try {
  const emptyWpk = new WPK('r3d2', 1, []);
  const buffer = emptyWpk.write(undefined, [], true);
  console.log('✓ Empty WPK write successful, size:', buffer.length);
  
  const readEmptyWpk = new WPK();
  readEmptyWpk.read(undefined, buffer);
  console.log('✓ Empty WPK read successful, WEMs count:', readEmptyWpk.wems.length);
} catch (error) {
  console.log('✗ Empty WPK test failed:', error.message);
}

// Test 3: Convenience functions
console.log('\n3. Testing convenience functions...');
try {
  // Create test data
  const testWpk = new WPK('r3d2', 1, [
    new WPKWem(999999, 0, 256)
  ]);
  const testWemData = Buffer.alloc(256, 0xFF);
  
  // Test write_wpk function
  const testPath = 'test_output.wpk';
  write_wpk(testPath, testWpk, [testWemData]);
  console.log('✓ write_wpk function successful');
  
  // Test read_wpk function
  const readTestWpk = read_wpk(testPath);
  console.log('✓ read_wpk function successful');
  console.log('  - Signature:', readTestWpk.signature);
  console.log('  - Version:', readTestWpk.version);
  console.log('  - WEMs count:', readTestWpk.wems.length);
  console.log('  - WEM 0 ID:', readTestWpk.wems[0]?.id);
  
  // Clean up
  if (fs.existsSync(testPath)) {
    fs.unlinkSync(testPath);
    console.log('✓ Test file cleaned up');
  }
  
} catch (error) {
  console.log('✗ Convenience functions test failed:', error.message);
}

// Test 4: JSON serialization consistency
console.log('\n4. Testing JSON serialization consistency...');
try {
  const wpk = new WPK('r3d2', 1, [
    new WPKWem(111111, 1024, 2048),
    new WPKWem(222222, 3072, 1024)
  ]);
  
  const json1 = wpk.toJSON();
  const jsonString = JSON.stringify(json1);
  const json2 = JSON.parse(jsonString);
  
  // Verify structure
  if (json2.signature === 'r3d2' && json2.version === 1 && json2.wems.length === 2) {
    console.log('✓ JSON serialization structure correct');
  } else {
    console.log('✗ JSON serialization structure incorrect');
  }
  
  // Verify WEM data
  let jsonWemMatch = true;
  for (let i = 0; i < json2.wems.length; i++) {
    const originalWem = wpk.wems[i];
    const jsonWem = json2.wems[i];
    
    if (originalWem.id !== jsonWem.id || originalWem.offset !== jsonWem.offset || originalWem.size !== jsonWem.size) {
      console.log(`✗ JSON WEM ${i} mismatch`);
      jsonWemMatch = false;
    }
  }
  
  if (jsonWemMatch) {
    console.log('✓ JSON WEM data matches');
  }
  
} catch (error) {
  console.log('✗ JSON serialization test failed:', error.message);
}

// Test 5: Large WPK handling
console.log('\n5. Testing large WPK handling...');
try {
  // Create WPK with many WEMs
  const largeWems = [];
  const largeWemDatas = [];
  
  for (let i = 0; i < 10; i++) {
    largeWems.push(new WPKWem(100000 + i, 0, 1024));
    largeWemDatas.push(Buffer.alloc(1024, i));
  }
  
  const largeWpk = new WPK('r3d2', 1, largeWems);
  const largeBuffer = largeWpk.write(undefined, largeWemDatas, true);
  console.log('✓ Large WPK write successful, size:', largeBuffer.length);
  
  const readLargeWpk = new WPK();
  readLargeWpk.read(undefined, largeBuffer);
  console.log('✓ Large WPK read successful, WEMs count:', readLargeWpk.wems.length);
  
  // Verify all WEMs
  if (readLargeWpk.wems.length === 10) {
    console.log('✓ All WEMs preserved in large WPK');
  } else {
    console.log('✗ WEM count mismatch in large WPK');
  }
  
} catch (error) {
  console.log('✗ Large WPK test failed:', error.message);
}

console.log('\n=== WPK Comprehensive Validation Test Complete ===');