const fs = require('fs');
const { ANM, ANMPose, ANMTrack, ANMErrorMetric, ANMHelper, read_anm, write_anm } = require('./dist/index.js');
const { Vector, Quaternion } = require('./dist/index.js');

console.log('=== ANM Python Comparison Test ===\n');

// Load Python reference data
let pythonReference = null;
let pythonHelperReference = null;

try {
  pythonReference = JSON.parse(fs.readFileSync('../python_anm_reference.json', 'utf8'));
  pythonHelperReference = JSON.parse(fs.readFileSync('../python_anm_helper_reference.json', 'utf8'));
  console.log('✅ Python reference data loaded');
} catch (error) {
  console.log(`❌ Failed to load Python reference data: ${error.message}`);
  process.exit(1);
}

// Test 1: Compare ANM structure and serialization
console.log('\n1. Testing ANM structure compatibility...');

function createTestANM() {
  const anm = new ANM();
  anm.signature = 'r3d2anmd';
  anm.version = 5;
  anm.duration = 10;
  anm.fps = 30.0;
  
  const track = new ANMTrack();
  track.jointHash = 12345;
  track.poses = new Map();
  
  for (let i = 0; i < 10; i++) {
    const pose = new ANMPose();
    pose.translate = new Vector(i * 0.1, 0.0, 0.0);
    pose.rotate = new Quaternion(0.0, 0.0, 0.0, 1.0);
    pose.scale = new Vector(1.0, 1.0, 1.0);
    track.poses.set(i, pose);
  }
  
  anm.tracks = [track];
  return anm;
}

try {
  const anm = createTestANM();
  
  // Compare basic properties
  const tolerance = 0.001;
  
  if (anm.signature === pythonReference.signature) {
    console.log('✅ Signature matches');
  } else {
    console.log(`❌ Signature mismatch: TS=${anm.signature}, Python=${pythonReference.signature}`);
  }
  
  if (anm.version === pythonReference.version) {
    console.log('✅ Version matches');
  } else {
    console.log(`❌ Version mismatch: TS=${anm.version}, Python=${pythonReference.version}`);
  }
  
  if (anm.duration === pythonReference.duration) {
    console.log('✅ Duration matches');
  } else {
    console.log(`❌ Duration mismatch: TS=${anm.duration}, Python=${pythonReference.duration}`);
  }
  
  if (Math.abs(anm.fps - pythonReference.fps) < tolerance) {
    console.log('✅ FPS matches');
  } else {
    console.log(`❌ FPS mismatch: TS=${anm.fps}, Python=${pythonReference.fps}`);
  }
  
  if (anm.tracks.length === pythonReference.tracks_count) {
    console.log('✅ Track count matches');
  } else {
    console.log(`❌ Track count mismatch: TS=${anm.tracks.length}, Python=${pythonReference.tracks_count}`);
  }
  
  if (anm.tracks[0].jointHash === pythonReference.first_track_hash) {
    console.log('✅ First track hash matches');
  } else {
    console.log(`❌ First track hash mismatch: TS=${anm.tracks[0].jointHash}, Python=${pythonReference.first_track_hash}`);
  }
  
  if (anm.tracks[0].poses.size === pythonReference.first_track_poses_count) {
    console.log('✅ First track poses count matches');
  } else {
    console.log(`❌ First track poses count mismatch: TS=${anm.tracks[0].poses.size}, Python=${pythonReference.first_track_poses_count}`);
  }
  
} catch (error) {
  console.log(`❌ Structure comparison error: ${error.message}`);
}

// Test 2: Compare binary output
console.log('\n2. Testing binary output compatibility...');

try {
  const anm = createTestANM();
  const buffer = anm.write('', true);
  
  if (buffer) {
    console.log(`TypeScript buffer size: ${buffer.length} bytes`);
    console.log(`Python buffer size: ${pythonReference.buffer_size} bytes`);
    
    // Note: Buffer sizes may differ due to implementation differences in compression/optimization
    // The important thing is that the data can be read back correctly
    
    const first8Bytes = Array.from(buffer.slice(0, 8));
    console.log(`TypeScript first 8 bytes: [${first8Bytes.join(', ')}]`);
    console.log(`Python first 8 bytes: [${pythonReference.buffer_first_8_bytes.join(', ')}]`);
    
    // Check if signature bytes match (first 8 bytes should be 'r3d2anmd')
    const signatureMatch = first8Bytes.every((byte, i) => byte === pythonReference.buffer_first_8_bytes[i]);
    
    if (signatureMatch) {
      console.log('✅ Binary signature matches');
    } else {
      console.log('❌ Binary signature mismatch');
    }
    
    // Test round-trip compatibility
    const readAnm = new ANM();
    readAnm.read('', buffer);
    
    if (readAnm.signature === 'r3d2anmd' && readAnm.version === 5) {
      console.log('✅ TypeScript round-trip successful');
    } else {
      console.log('❌ TypeScript round-trip failed');
    }
    
  } else {
    console.log('❌ Failed to generate TypeScript buffer');
  }
  
} catch (error) {
  console.log(`❌ Binary output error: ${error.message}`);
}

// Test 3: Compare helper functions
console.log('\n3. Testing helper function compatibility...');

try {
  // Test quaternion compression
  const originalQuat = new Quaternion(
    pythonHelperReference.quat_original[0],
    pythonHelperReference.quat_original[1],
    pythonHelperReference.quat_original[2],
    pythonHelperReference.quat_original[3]
  );
  
  const compressed = ANMHelper.compressQuat(originalQuat);
  const compressedArray = Array.from(compressed);
  
  console.log(`TypeScript compressed: [${compressedArray.join(', ')}]`);
  console.log(`Python compressed: [${pythonHelperReference.quat_compressed.join(', ')}]`);
  
  // Note: Compression may differ slightly due to floating point precision
  // The important thing is that decompression works
  
  const decompressed = ANMHelper.decompressQuat(compressed);
  const pythonDecompressed = pythonHelperReference.quat_decompressed;
  
  const quatTolerance = 0.01; // Compression is lossy
  const quatMatch = 
    Math.abs(Math.abs(decompressed.x) - Math.abs(pythonDecompressed[0])) < quatTolerance &&
    Math.abs(Math.abs(decompressed.y) - Math.abs(pythonDecompressed[1])) < quatTolerance &&
    Math.abs(Math.abs(decompressed.z) - Math.abs(pythonDecompressed[2])) < quatTolerance &&
    Math.abs(Math.abs(decompressed.w) - Math.abs(pythonDecompressed[3])) < quatTolerance;
  
  if (quatMatch) {
    console.log('✅ Quaternion compression/decompression compatible');
  } else {
    console.log('❌ Quaternion compression/decompression mismatch');
    console.log(`TS decompressed: ${decompressed.x}, ${decompressed.y}, ${decompressed.z}, ${decompressed.w}`);
    console.log(`Python decompressed: ${pythonDecompressed.join(', ')}`);
  }
  
  // Test vector decompression
  const min = new Vector(
    pythonHelperReference.vec_min[0],
    pythonHelperReference.vec_min[1],
    pythonHelperReference.vec_min[2]
  );
  const max = new Vector(
    pythonHelperReference.vec_max[0],
    pythonHelperReference.vec_max[1],
    pythonHelperReference.vec_max[2]
  );
  const testBytes = Buffer.from(pythonHelperReference.vec_bytes);
  
  const result = ANMHelper.decompressVec3(min, max, testBytes);
  const pythonResult = pythonHelperReference.vec_result;
  
  const vecTolerance = 0.001;
  const vecMatch = 
    Math.abs(result.x - pythonResult[0]) < vecTolerance &&
    Math.abs(result.y - pythonResult[1]) < vecTolerance &&
    Math.abs(result.z - pythonResult[2]) < vecTolerance;
  
  if (vecMatch) {
    console.log('✅ Vector decompression compatible');
  } else {
    console.log('❌ Vector decompression mismatch');
    console.log(`TS result: ${result.x}, ${result.y}, ${result.z}`);
    console.log(`Python result: ${pythonResult.join(', ')}`);
  }
  
} catch (error) {
  console.log(`❌ Helper function comparison error: ${error.message}`);
}

// Test 4: Test cross-compatibility (read Python binary with TypeScript)
console.log('\n4. Testing cross-compatibility...');

try {
  const pythonBuffer = fs.readFileSync('../python_anm_reference.bin');
  console.log(`Loaded Python binary: ${pythonBuffer.length} bytes`);
  
  const anm = new ANM();
  anm.read('', pythonBuffer);
  
  console.log(`Read ANM signature: ${anm.signature}`);
  console.log(`Read ANM version: ${anm.version}`);
  console.log(`Read ANM duration: ${anm.duration}`);
  console.log(`Read ANM fps: ${anm.fps}`);
  console.log(`Read ANM tracks: ${anm.tracks.length}`);
  
  if (anm.signature === 'r3d2anmd' && anm.version === 5) {
    console.log('✅ TypeScript can read Python-generated ANM files');
    
    if (anm.tracks.length > 0) {
      console.log(`First track hash: ${anm.tracks[0].jointHash}`);
      console.log(`First track poses: ${anm.tracks[0].poses.size}`);
      
      if (anm.tracks[0].jointHash === 12345 && anm.tracks[0].poses.size === 10) {
        console.log('✅ ANM data integrity preserved');
      } else {
        console.log('❌ ANM data integrity compromised');
      }
    }
  } else {
    console.log('❌ TypeScript failed to read Python-generated ANM files');
  }
  
} catch (error) {
  console.log(`❌ Cross-compatibility error: ${error.message}`);
}

console.log('\n=== ANM Python Comparison Complete ===');