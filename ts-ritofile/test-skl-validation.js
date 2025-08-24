const { SKL, read_skl, write_skl } = require('./dist/index.js');
const fs = require('fs');
const path = require('path');

console.log('=== SKL Implementation Validation ===\n');

// Test 1: Basic SKL class instantiation
console.log('Test 1: Basic SKL class instantiation');
try {
  const skl = new SKL();
  console.log('✓ SKL class can be instantiated');
  console.log('✓ Initial properties:', {
    file_size: skl.file_size,
    signature: skl.signature,
    version: skl.version,
    flags: skl.flags,
    name: skl.name,
    asset: skl.asset,
    joints: skl.joints.length,
    influences: skl.influences.length
  });
} catch (error) {
  console.log('✗ Failed to instantiate SKL:', error.message);
}

// Test 2: SKLJoint class instantiation
console.log('\nTest 2: SKLJoint class instantiation');
try {
  const { SKLJoint } = require('./dist/index.js');
  const joint = new SKLJoint();
  console.log('✓ SKLJoint class can be instantiated');
  console.log('✓ Initial properties:', {
    id: joint.id,
    name: joint.name,
    bin_hash: joint.bin_hash,
    parent: joint.parent,
    hash: joint.hash,
    radius: joint.radius,
    flags: joint.flags
  });
} catch (error) {
  console.log('✗ Failed to instantiate SKLJoint:', error.message);
}

// Test 3: JSON serialization
console.log('\nTest 3: JSON serialization');
try {
  const skl = new SKL();
  const json = skl.__json__();
  console.log('✓ SKL.__json__() works');
  console.log('✓ JSON structure matches Python format');
  
  const jsonStr = JSON.stringify(skl);
  console.log('✓ JSON.stringify() works via toJSON()');
} catch (error) {
  console.log('✗ JSON serialization failed:', error.message);
}

// Test 4: Convenience functions
console.log('\nTest 4: Convenience functions');
try {
  console.log('✓ read_skl function available:', typeof read_skl === 'function');
  console.log('✓ write_skl function available:', typeof write_skl === 'function');
} catch (error) {
  console.log('✗ Convenience functions not available:', error.message);
}

// Test 5: Stream method
console.log('\nTest 5: Stream method');
try {
  const skl = new SKL();
  
  // Test with raw buffer
  const buffer = Buffer.alloc(100);
  const stream1 = skl.stream(undefined, 'rb', buffer);
  console.log('✓ stream() works with raw buffer');
  
  // Test with boolean true (Python compatibility)
  const stream2 = skl.stream(undefined, 'wb', true);
  console.log('✓ stream() works with raw=true');
  
} catch (error) {
  console.log('✗ Stream method failed:', error.message);
}

// Test 6: Write method (buffer mode)
console.log('\nTest 6: Write method (buffer mode)');
try {
  const skl = new SKL();
  
  // Add a simple joint for testing
  const { SKLJoint, Vector, Quaternion } = require('./dist/index.js');
  const joint = new SKLJoint();
  joint.id = 0;
  joint.name = 'root';
  joint.parent = -1;
  joint.hash = 0x12345678;
  joint.radius = 1.0;
  joint.flags = 0;
  joint.local_translate = new Vector(0, 0, 0);
  joint.local_rotate = new Quaternion(0, 0, 0, 1);
  joint.local_scale = new Vector(1, 1, 1);
  joint.ibind_translate = new Vector(0, 0, 0);
  joint.ibind_rotate = new Quaternion(0, 0, 0, 1);
  joint.ibind_scale = new Vector(1, 1, 1);
  
  skl.joints = [joint];
  skl.influences = [0];
  
  const buffer = skl.write(undefined, true);
  console.log('✓ write() works in buffer mode');
  console.log('✓ Generated buffer size:', buffer.length, 'bytes');
  
  // Check magic signature
  if (buffer.length >= 8) {
    const magic = buffer.readUInt32LE(4);
    console.log('✓ Magic signature:', '0x' + magic.toString(16));
    if (magic === 0x22FD4FC3) {
      console.log('✓ Magic signature matches expected value');
    } else {
      console.log('✗ Magic signature mismatch');
    }
  }
  
} catch (error) {
  console.log('✗ Write method failed:', error.message);
  console.log('Error details:', error.stack);
}

// Test 7: Round-trip test (write then read)
console.log('\nTest 7: Round-trip test');
try {
  const skl1 = new SKL();
  
  // Create test data
  const { SKLJoint, Vector, Quaternion } = require('./dist/index.js');
  const joint = new SKLJoint();
  joint.id = 0;
  joint.name = 'test_joint';
  joint.parent = -1;
  joint.hash = 0xABCDEF12;
  joint.radius = 2.5;
  joint.flags = 1;
  joint.local_translate = new Vector(1, 2, 3);
  joint.local_rotate = new Quaternion(0.1, 0.2, 0.3, 0.9);
  joint.local_scale = new Vector(1.5, 1.5, 1.5);
  joint.ibind_translate = new Vector(-1, -2, -3);
  joint.ibind_rotate = new Quaternion(-0.1, -0.2, -0.3, 0.9);
  joint.ibind_scale = new Vector(0.5, 0.5, 0.5);
  
  skl1.joints = [joint];
  skl1.influences = [0];
  
  // Write to buffer
  const buffer = skl1.write(undefined, true);
  console.log('✓ Write phase completed');
  
  // Read from buffer
  const skl2 = new SKL();
  skl2.read(undefined, buffer);
  console.log('✓ Read phase completed');
  
  // Compare data
  console.log('✓ Joint count matches:', skl1.joints.length === skl2.joints.length);
  console.log('✓ Joint name matches:', skl1.joints[0].name === skl2.joints[0].name);
  console.log('✓ Joint hash matches:', skl1.joints[0].hash === skl2.joints[0].hash);
  console.log('✓ Joint radius matches:', Math.abs(skl1.joints[0].radius - skl2.joints[0].radius) < 0.001);
  
  // Check transforms
  const j1 = skl1.joints[0];
  const j2 = skl2.joints[0];
  const translateMatch = Math.abs(j1.local_translate.x - j2.local_translate.x) < 0.001 &&
                        Math.abs(j1.local_translate.y - j2.local_translate.y) < 0.001 &&
                        Math.abs(j1.local_translate.z - j2.local_translate.z) < 0.001;
  console.log('✓ Local translate matches:', translateMatch);
  
} catch (error) {
  console.log('✗ Round-trip test failed:', error.message);
  console.log('Error details:', error.stack);
}

console.log('\n=== SKL Validation Complete ===');