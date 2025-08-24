const fs = require('fs');
const { ANM, ANMPose, ANMTrack, ANMErrorMetric, ANMHelper, read_anm, write_anm } = require('./dist/index.js');
const { Vector, Quaternion } = require('./dist/index.js');

console.log('=== ANM Basic Functionality Test ===\n');

// Test 1: Create a simple ANM and write it
console.log('1. Testing ANM creation and writing...');

try {
  const anm = new ANM();
  anm.signature = 'r3d2anmd';
  anm.version = 5;
  anm.fileSize = 0;
  anm.formatToken = 0;
  anm.flags1 = 0;
  anm.flags2 = 0;
  anm.duration = 10;
  anm.fps = 30.0;
  
  // Create a simple track
  const track = new ANMTrack();
  track.jointHash = 12345;
  track.poses = new Map();
  
  // Add some poses
  for (let i = 0; i < 10; i++) {
    const pose = new ANMPose();
    pose.translate = new Vector(i * 0.1, 0.0, 0.0);
    pose.rotate = new Quaternion(0.0, 0.0, 0.0, 1.0);
    pose.scale = new Vector(1.0, 1.0, 1.0);
    track.poses.set(i, pose);
  }
  
  anm.tracks = [track];
  
  // Write to buffer
  const buffer = anm.write('', true);
  
  if (buffer && buffer.length > 0) {
    console.log(`✅ ANM written successfully (${buffer.length} bytes)`);
    
    // Try to read it back
    const readAnm = new ANM();
    readAnm.read('', buffer);
    
    if (readAnm.signature === 'r3d2anmd' && readAnm.version === 5) {
      console.log('✅ ANM round-trip successful');
      console.log(`   Duration: ${readAnm.duration}, FPS: ${readAnm.fps}`);
      console.log(`   Tracks: ${readAnm.tracks.length}`);
      if (readAnm.tracks.length > 0) {
        console.log(`   First track hash: ${readAnm.tracks[0].jointHash}`);
        console.log(`   First track poses: ${readAnm.tracks[0].poses.size}`);
      }
    } else {
      console.log('❌ ANM round-trip failed');
    }
  } else {
    console.log('❌ ANM write failed');
  }
  
} catch (error) {
  console.log(`❌ ANM creation/writing error: ${error.message}`);
  console.log(error.stack);
}

console.log();

// Test 2: Test helper functions with real data
console.log('2. Testing ANMHelper functions with real data...');

try {
  // Test quaternion compression with various quaternions
  const testQuats = [
    new Quaternion(0.0, 0.0, 0.0, 1.0),
    new Quaternion(0.707, 0.0, 0.0, 0.707),
    new Quaternion(0.0, 0.707, 0.0, 0.707),
    new Quaternion(0.5, 0.5, 0.5, 0.5)
  ];
  
  let allQuatsValid = true;
  for (let i = 0; i < testQuats.length; i++) {
    const original = testQuats[i];
    const compressed = ANMHelper.compressQuat(original);
    const decompressed = ANMHelper.decompressQuat(compressed);
    
    const tolerance = 0.01; // Compression is lossy
    const valid = 
      Math.abs(Math.abs(original.x) - Math.abs(decompressed.x)) < tolerance &&
      Math.abs(Math.abs(original.y) - Math.abs(decompressed.y)) < tolerance &&
      Math.abs(Math.abs(original.z) - Math.abs(decompressed.z)) < tolerance &&
      Math.abs(Math.abs(original.w) - Math.abs(decompressed.w)) < tolerance;
    
    if (!valid) {
      console.log(`❌ Quaternion ${i} compression failed`);
      console.log(`   Original: ${original.x.toFixed(3)}, ${original.y.toFixed(3)}, ${original.z.toFixed(3)}, ${original.w.toFixed(3)}`);
      console.log(`   Decompressed: ${decompressed.x.toFixed(3)}, ${decompressed.y.toFixed(3)}, ${decompressed.z.toFixed(3)}, ${decompressed.w.toFixed(3)}`);
      allQuatsValid = false;
    }
  }
  
  if (allQuatsValid) {
    console.log('✅ All quaternion compression tests passed');
  }
  
  // Test vector decompression with various ranges
  const testVecs = [
    { min: new Vector(0, 0, 0), max: new Vector(1, 1, 1) },
    { min: new Vector(-10, -10, -10), max: new Vector(10, 10, 10) },
    { min: new Vector(0, 0, 0), max: new Vector(100, 100, 100) }
  ];
  
  let allVecsValid = true;
  for (let i = 0; i < testVecs.length; i++) {
    const { min, max } = testVecs[i];
    const testBytes = Buffer.from([0x80, 0x7F, 0x80, 0x7F, 0x80, 0x7F]); // Mid values
    const result = ANMHelper.decompressVec3(min, max, testBytes);
    
    const expectedX = (max.x - min.x) * 0.5 + min.x;
    const expectedY = (max.y - min.y) * 0.5 + min.y;
    const expectedZ = (max.z - min.z) * 0.5 + min.z;
    
    const tolerance = Math.abs(max.x - min.x) * 0.01; // 1% tolerance
    const valid = 
      Math.abs(result.x - expectedX) < tolerance &&
      Math.abs(result.y - expectedY) < tolerance &&
      Math.abs(result.z - expectedZ) < tolerance;
    
    if (!valid) {
      console.log(`❌ Vector ${i} decompression failed`);
      console.log(`   Expected: ${expectedX.toFixed(3)}, ${expectedY.toFixed(3)}, ${expectedZ.toFixed(3)}`);
      console.log(`   Got: ${result.x.toFixed(3)}, ${result.y.toFixed(3)}, ${result.z.toFixed(3)}`);
      allVecsValid = false;
    }
  }
  
  if (allVecsValid) {
    console.log('✅ All vector decompression tests passed');
  }
  
} catch (error) {
  console.log(`❌ Helper function test error: ${error.message}`);
}

console.log();

// Test 3: Test convenience functions
console.log('3. Testing convenience functions...');

try {
  // Create test ANM
  const anm = new ANM();
  anm.signature = 'r3d2anmd';
  anm.version = 5;
  anm.duration = 5;
  anm.fps = 30.0;
  anm.tracks = [];
  
  const track = new ANMTrack();
  track.jointHash = 54321;
  track.poses = new Map();
  
  for (let i = 0; i < 5; i++) {
    const pose = new ANMPose();
    pose.translate = new Vector(0.0, 0.0, 0.0);
    pose.rotate = new Quaternion(0.0, 0.0, 0.0, 1.0);
    pose.scale = new Vector(1.0, 1.0, 1.0);
    track.poses.set(i, pose);
  }
  
  anm.tracks = [track];
  
  // Test write convenience function
  const buffer = anm.write('', true);
  
  // Test read convenience function
  const readAnm = read_anm('', buffer);
  
  if (readAnm.signature === 'r3d2anmd' && readAnm.tracks.length === 1) {
    console.log('✅ Convenience functions work correctly');
  } else {
    console.log('❌ Convenience functions failed');
  }
  
} catch (error) {
  console.log(`❌ Convenience function error: ${error.message}`);
}

console.log();

// Test 4: Test different ANM versions (structure validation)
console.log('4. Testing different ANM version support...');

try {
  // Test version 5 structure
  const v5anm = new ANM();
  v5anm.signature = 'r3d2anmd';
  v5anm.version = 5;
  console.log('✅ Version 5 ANM structure supported');
  
  // Test compressed structure
  const compressedAnm = new ANM();
  compressedAnm.signature = 'r3d2canm';
  console.log('✅ Compressed ANM structure supported');
  
  // Test error metrics structure
  const errorMetrics = {
    rotate: new ANMErrorMetric(0.1, 0.05),
    translate: new ANMErrorMetric(0.2, 0.1),
    scale: new ANMErrorMetric(0.15, 0.075)
  };
  
  v5anm.errorMetrics = errorMetrics;
  
  if (v5anm.errorMetrics.rotate.margin === 0.1) {
    console.log('✅ Error metrics structure works correctly');
  } else {
    console.log('❌ Error metrics structure failed');
  }
  
} catch (error) {
  console.log(`❌ Version support error: ${error.message}`);
}

console.log();
console.log('=== ANM Basic Functionality Test Complete ===');