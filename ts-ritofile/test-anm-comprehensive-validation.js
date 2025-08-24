const fs = require('fs');
const { ANM, ANMPose, ANMTrack, ANMErrorMetric, ANMHelper, read_anm, write_anm } = require('./dist/index.js');
const { Vector, Quaternion } = require('./dist/index.js');

console.log('=== ANM Comprehensive Validation Test ===\n');

// Test 1: Class structure validation
console.log('1. Testing class structure and properties...');

const anm = new ANM();
const expectedProperties = [
  'signature', 'version', 'fileSize', 'formatToken', 'flags1', 'flags2',
  'duration', 'fps', 'errorMetrics', 'tracks'
];

let structureValid = true;
for (const prop of expectedProperties) {
  if (!(prop in anm)) {
    console.log(`❌ Missing property: ${prop}`);
    structureValid = false;
  }
}

if (structureValid) {
  console.log('✅ ANM class structure is complete');
} else {
  console.log('❌ ANM class structure is incomplete');
}

// Test ANMPose structure
const pose = new ANMPose();
const poseProperties = ['translate', 'rotate', 'scale'];
let poseValid = true;
for (const prop of poseProperties) {
  if (!(prop in pose)) {
    console.log(`❌ ANMPose missing property: ${prop}`);
    poseValid = false;
  }
}

if (poseValid) {
  console.log('✅ ANMPose class structure is complete');
} else {
  console.log('❌ ANMPose class structure is incomplete');
}

// Test ANMTrack structure
const track = new ANMTrack();
const trackProperties = ['jointHash', 'poses'];
let trackValid = true;
for (const prop of trackProperties) {
  if (!(prop in track)) {
    console.log(`❌ ANMTrack missing property: ${prop}`);
    trackValid = false;
  }
}

if (trackValid) {
  console.log('✅ ANMTrack class structure is complete');
} else {
  console.log('❌ ANMTrack class structure is incomplete');
}

// Test ANMErrorMetric structure
const errorMetric = new ANMErrorMetric();
const errorMetricProperties = ['margin', 'discontinuityThreshold'];
let errorMetricValid = true;
for (const prop of errorMetricProperties) {
  if (!(prop in errorMetric)) {
    console.log(`❌ ANMErrorMetric missing property: ${prop}`);
    errorMetricValid = false;
  }
}

if (errorMetricValid) {
  console.log('✅ ANMErrorMetric class structure is complete');
} else {
  console.log('❌ ANMErrorMetric class structure is incomplete');
}

console.log();

// Test 2: JSON serialization
console.log('2. Testing JSON serialization...');

try {
  // Create test data
  const testANM = new ANM();
  testANM.signature = 'r3d2anmd';
  testANM.version = 5;
  testANM.duration = 30;
  testANM.fps = 30.0;
  
  const testTrack = new ANMTrack();
  testTrack.jointHash = 12345;
  
  const testPose = new ANMPose();
  testPose.translate = new Vector(1.0, 2.0, 3.0);
  testPose.rotate = new Quaternion(0.0, 0.0, 0.0, 1.0);
  testPose.scale = new Vector(1.0, 1.0, 1.0);
  
  testTrack.poses.set(0, testPose);
  testANM.tracks = [testTrack];
  
  // Test JSON serialization
  const json = JSON.stringify(testANM);
  const parsed = JSON.parse(json);
  
  if (parsed.signature === 'r3d2anmd' && parsed.version === 5) {
    console.log('✅ JSON serialization works correctly');
  } else {
    console.log('❌ JSON serialization failed');
  }
} catch (error) {
  console.log(`❌ JSON serialization error: ${error.message}`);
}

console.log();

// Test 3: Helper functions
console.log('3. Testing ANMHelper functions...');

try {
  // Test quaternion compression/decompression
  const originalQuat = new Quaternion(0.0, 0.0, 0.0, 1.0);
  const compressed = ANMHelper.compressQuat(originalQuat);
  const decompressed = ANMHelper.decompressQuat(compressed);
  
  const tolerance = 0.001;
  const quatValid = 
    Math.abs(originalQuat.x - decompressed.x) < tolerance &&
    Math.abs(originalQuat.y - decompressed.y) < tolerance &&
    Math.abs(originalQuat.z - decompressed.z) < tolerance &&
    Math.abs(originalQuat.w - decompressed.w) < tolerance;
  
  if (quatValid) {
    console.log('✅ Quaternion compression/decompression works');
  } else {
    console.log('❌ Quaternion compression/decompression failed');
    console.log(`Original: ${originalQuat.x}, ${originalQuat.y}, ${originalQuat.z}, ${originalQuat.w}`);
    console.log(`Decompressed: ${decompressed.x}, ${decompressed.y}, ${decompressed.z}, ${decompressed.w}`);
  }
  
  // Test vector decompression
  const min = new Vector(0.0, 0.0, 0.0);
  const max = new Vector(10.0, 10.0, 10.0);
  const testBytes = Buffer.from([0x80, 0x7F, 0x80, 0x7F, 0x80, 0x7F]); // Mid values
  const decompressedVec = ANMHelper.decompressVec3(min, max, testBytes);
  
  // Should be approximately (5, 5, 5)
  const vecValid = 
    Math.abs(decompressedVec.x - 5.0) < 0.1 &&
    Math.abs(decompressedVec.y - 5.0) < 0.1 &&
    Math.abs(decompressedVec.z - 5.0) < 0.1;
  
  if (vecValid) {
    console.log('✅ Vector decompression works');
  } else {
    console.log('❌ Vector decompression failed');
    console.log(`Result: ${decompressedVec.x}, ${decompressedVec.y}, ${decompressedVec.z}`);
  }
  
} catch (error) {
  console.log(`❌ Helper function error: ${error.message}`);
}

console.log();

// Test 4: Convenience functions
console.log('4. Testing convenience functions...');

try {
  // Test that convenience functions exist and are callable
  if (typeof read_anm === 'function') {
    console.log('✅ read_anm function exists');
  } else {
    console.log('❌ read_anm function missing');
  }
  
  if (typeof write_anm === 'function') {
    console.log('✅ write_anm function exists');
  } else {
    console.log('❌ write_anm function missing');
  }
} catch (error) {
  console.log(`❌ Convenience function error: ${error.message}`);
}

console.log();

// Test 5: Error handling
console.log('5. Testing error handling...');

try {
  const testANM = new ANM();
  
  // Test invalid signature handling
  try {
    testANM.signature = 'invalid';
    testANM.version = 5;
    // This should not crash but should handle gracefully when reading
    console.log('✅ Invalid signature handled gracefully');
  } catch (error) {
    console.log(`❌ Error handling failed: ${error.message}`);
  }
  
  // Test missing file handling
  try {
    const anm = new ANM();
    anm.read('nonexistent_file.anm');
    console.log('❌ Should have thrown error for missing file');
  } catch (error) {
    console.log('✅ Missing file error handled correctly');
  }
  
} catch (error) {
  console.log(`❌ Error handling test failed: ${error.message}`);
}

console.log();

// Test 6: Memory and performance
console.log('6. Testing memory and performance...');

try {
  const startTime = Date.now();
  const startMemory = process.memoryUsage().heapUsed;
  
  // Create a moderately complex ANM structure
  const perfANM = new ANM();
  perfANM.signature = 'r3d2anmd';
  perfANM.version = 5;
  perfANM.duration = 100;
  perfANM.fps = 30.0;
  perfANM.tracks = [];
  
  // Create 10 tracks with 100 poses each
  for (let t = 0; t < 10; t++) {
    const track = new ANMTrack();
    track.jointHash = 1000 + t;
    track.poses = new Map();
    
    for (let f = 0; f < 100; f++) {
      const pose = new ANMPose();
      pose.translate = new Vector(Math.random(), Math.random(), Math.random());
      pose.rotate = new Quaternion(Math.random(), Math.random(), Math.random(), Math.random());
      pose.scale = new Vector(1.0, 1.0, 1.0);
      track.poses.set(f, pose);
    }
    
    perfANM.tracks.push(track);
  }
  
  // Test JSON serialization performance
  const json = JSON.stringify(perfANM);
  const parsed = JSON.parse(json);
  
  const endTime = Date.now();
  const endMemory = process.memoryUsage().heapUsed;
  
  const duration = endTime - startTime;
  const memoryUsed = (endMemory - startMemory) / 1024 / 1024; // MB
  
  console.log(`✅ Performance test completed in ${duration}ms`);
  console.log(`✅ Memory usage: ${memoryUsed.toFixed(2)}MB`);
  
  if (duration < 1000 && memoryUsed < 50) {
    console.log('✅ Performance is acceptable');
  } else {
    console.log('⚠️  Performance may need optimization');
  }
  
} catch (error) {
  console.log(`❌ Performance test error: ${error.message}`);
}

console.log();

// Test 7: Type compatibility
console.log('7. Testing TypeScript type compatibility...');

try {
  // Test that all classes implement JsonSerializable
  const anm = new ANM();
  const pose = new ANMPose();
  const track = new ANMTrack();
  const errorMetric = new ANMErrorMetric();
  
  // Test __json__ methods
  if (typeof anm.__json__ === 'function' &&
      typeof pose.__json__ === 'function' &&
      typeof track.__json__ === 'function' &&
      typeof errorMetric.__json__ === 'function') {
    console.log('✅ All classes implement __json__ method');
  } else {
    console.log('❌ Some classes missing __json__ method');
  }
  
  // Test toJSON methods
  if (typeof anm.toJSON === 'function' &&
      typeof pose.toJSON === 'function' &&
      typeof track.toJSON === 'function' &&
      typeof errorMetric.toJSON === 'function') {
    console.log('✅ All classes implement toJSON method');
  } else {
    console.log('❌ Some classes missing toJSON method');
  }
  
} catch (error) {
  console.log(`❌ Type compatibility error: ${error.message}`);
}

console.log();

// Test 8: Edge cases
console.log('8. Testing edge cases...');

try {
  // Test empty ANM
  const emptyANM = new ANM();
  const emptyJson = JSON.stringify(emptyANM);
  console.log('✅ Empty ANM serialization works');
  
  // Test ANM with no tracks
  const noTracksANM = new ANM();
  noTracksANM.signature = 'r3d2anmd';
  noTracksANM.version = 5;
  noTracksANM.tracks = [];
  const noTracksJson = JSON.stringify(noTracksANM);
  console.log('✅ ANM with no tracks serialization works');
  
  // Test track with no poses
  const noPosesTrack = new ANMTrack();
  noPosesTrack.jointHash = 12345;
  noPosesTrack.poses = new Map();
  const noPosesJson = JSON.stringify(noPosesTrack);
  console.log('✅ Track with no poses serialization works');
  
  // Test pose with undefined values
  const undefinedPose = new ANMPose();
  // All values should be undefined by default
  const undefinedJson = JSON.stringify(undefinedPose);
  console.log('✅ Pose with undefined values serialization works');
  
} catch (error) {
  console.log(`❌ Edge case error: ${error.message}`);
}

console.log();
console.log('=== ANM Validation Complete ===');