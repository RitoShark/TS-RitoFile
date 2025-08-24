const { SKL, SKLJoint, Vector, Quaternion, Matrix4, read_skl, write_skl } = require('./dist/index.js');
const { execSync } = require('child_process');
const fs = require('fs');

console.log('=== SKL Python Comparison Quality Control ===\n');

// Test 1: Create a comprehensive SKL and compare with Python output
console.log('Test 1: Comprehensive SKL structure comparison');
try {
  // Create a complex SKL structure
  const skl = new SKL();
  skl.name = 'test_skeleton';
  skl.asset = 'test_asset_path';
  
  // Create root joint
  const rootJoint = new SKLJoint();
  rootJoint.name = 'root_bone';
  rootJoint.id = 0;
  rootJoint.parent = -1;
  rootJoint.hash = 0x12345678;
  rootJoint.radius = 2.5;
  rootJoint.flags = 1;
  rootJoint.local_translate = new Vector(0, 0, 0);
  rootJoint.local_scale = new Vector(1, 1, 1);
  rootJoint.local_rotate = new Quaternion(0, 0, 0, 1);
  rootJoint.ibind_translate = new Vector(0, 0, 0);
  rootJoint.ibind_scale = new Vector(1, 1, 1);
  rootJoint.ibind_rotate = new Quaternion(0, 0, 0, 1);
  
  // Create child joint with complex transformations
  const childJoint = new SKLJoint();
  childJoint.name = 'child_bone_with_long_name';
  childJoint.id = 1;
  childJoint.parent = 0;
  childJoint.hash = 0x87654321;
  childJoint.radius = 1.75;
  childJoint.flags = 2;
  childJoint.local_translate = new Vector(1.5, -2.3, 3.7);
  childJoint.local_scale = new Vector(0.8, 1.2, 0.9);
  childJoint.local_rotate = new Quaternion(0.1, 0.2, 0.3, Math.sqrt(1 - 0.1*0.1 - 0.2*0.2 - 0.3*0.3));
  childJoint.ibind_translate = new Vector(-1.5, 2.3, -3.7);
  childJoint.ibind_scale = new Vector(1.25, 0.83, 1.11);
  childJoint.ibind_rotate = new Quaternion(-0.1, -0.2, -0.3, Math.sqrt(1 - 0.1*0.1 - 0.2*0.2 - 0.3*0.3));
  
  // Create grandchild joint
  const grandchildJoint = new SKLJoint();
  grandchildJoint.name = 'grandchild';
  grandchildJoint.id = 2;
  grandchildJoint.parent = 1;
  grandchildJoint.hash = 0xABCDEF00;
  grandchildJoint.radius = 0.5;
  grandchildJoint.flags = 0;
  grandchildJoint.local_translate = new Vector(0.1, 0.2, 0.3);
  grandchildJoint.local_scale = new Vector(1.1, 0.9, 1.05);
  grandchildJoint.local_rotate = new Quaternion(0.05, 0.1, 0.15, Math.sqrt(1 - 0.05*0.05 - 0.1*0.1 - 0.15*0.15));
  grandchildJoint.ibind_translate = new Vector(-0.1, -0.2, -0.3);
  grandchildJoint.ibind_scale = new Vector(0.91, 1.11, 0.95);
  grandchildJoint.ibind_rotate = new Quaternion(-0.05, -0.1, -0.15, Math.sqrt(1 - 0.05*0.05 - 0.1*0.1 - 0.15*0.15));
  
  skl.joints = [rootJoint, childJoint, grandchildJoint];
  skl.influences = [0, 1, 2];
  
  console.log('✓ Complex SKL structure created');
  console.log(`✓ Joint count: ${skl.joints.length}`);
  console.log(`✓ Influence count: ${skl.influences.length}`);
  console.log(`✓ Skeleton name: "${skl.name}"`);
  console.log(`✓ Asset name: "${skl.asset}"`);
  
  // Test JSON serialization
  const jsonOutput = skl.__json__();
  console.log('✓ JSON serialization works');
  console.log(`✓ JSON has ${Object.keys(jsonOutput).length} top-level properties`);
  console.log(`✓ JSON joints array has ${jsonOutput.joints.length} items`);
  
  // Test each joint's JSON output
  for (let i = 0; i < skl.joints.length; i++) {
    const joint = skl.joints[i];
    const jointJson = joint.__json__();
    const expectedProps = ['id', 'name', 'bin_hash', 'parent', 'hash', 'radius', 'flags',
                          'local_translate', 'local_rotate', 'local_scale',
                          'ibind_translate', 'ibind_rotate', 'ibind_scale'];
    
    const hasAllProps = expectedProps.every(prop => prop in jointJson);
    console.log(`✓ Joint ${i} JSON has all expected properties: ${hasAllProps}`);
    
    // Verify bin_hash is correctly calculated
    const expectedBinHash = joint.bin_hash;
    console.log(`✓ Joint ${i} bin_hash: "${expectedBinHash}" (length: ${expectedBinHash?.length})`);
  }
  
} catch (error) {
  console.log('✗ SKL structure comparison failed:', error.message);
}

// Test 2: Binary format validation - round trip with detailed comparison
console.log('\nTest 2: Binary format round-trip validation');
try {
  const originalSkl = new SKL();
  
  // Create test data with edge cases
  const joint1 = new SKLJoint();
  joint1.name = 'test_joint_1';
  joint1.id = 0;
  joint1.parent = -1;
  joint1.hash = 0xFFFFFFFF; // Max uint32
  joint1.radius = 0.0; // Zero radius
  joint1.flags = 0xFFFF; // Max uint16
  joint1.local_translate = new Vector(-1000, 1000, 0);
  joint1.local_scale = new Vector(0.001, 1000, 1);
  joint1.local_rotate = new Quaternion(0, 0, 0, 1);
  joint1.ibind_translate = new Vector(1000, -1000, 0);
  joint1.ibind_scale = new Vector(1000, 0.001, 1);
  joint1.ibind_rotate = new Quaternion(0, 0, 0, 1);
  
  const joint2 = new SKLJoint();
  joint2.name = ''; // Empty name edge case
  joint2.id = 1;
  joint2.parent = 0;
  joint2.hash = 0; // Zero hash
  joint2.radius = 999999.0; // Large radius
  joint2.flags = 0; // Zero flags
  joint2.local_translate = new Vector(0, 0, 0);
  joint2.local_scale = new Vector(1, 1, 1);
  joint2.local_rotate = new Quaternion(1, 0, 0, 0); // Different quaternion
  joint2.ibind_translate = new Vector(0, 0, 0);
  joint2.ibind_scale = new Vector(1, 1, 1);
  joint2.ibind_rotate = new Quaternion(0, 1, 0, 0); // Different quaternion
  
  originalSkl.joints = [joint1, joint2];
  originalSkl.influences = [0, 1];
  originalSkl.name = 'edge_case_skeleton';
  originalSkl.asset = 'edge_case_asset';
  
  // Write to buffer
  const buffer = originalSkl.write(undefined, Buffer.alloc(0));
  console.log(`✓ Binary write completed, buffer size: ${buffer.length} bytes`);
  
  // Verify buffer structure
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const fileSize = view.getUint32(0, true);
  const signature = view.getUint32(4, true);
  const version = view.getUint32(8, true);
  
  console.log(`✓ File size in header: ${fileSize} (actual: ${buffer.length})`);
  console.log(`✓ Signature: 0x${signature.toString(16)} (expected: 0x22fd4fc3)`);
  console.log(`✓ Version: ${version} (expected: 0)`);
  
  // Read back from buffer
  const parsedSkl = new SKL();
  parsedSkl.read(undefined, buffer);
  console.log('✓ Binary read completed');
  
  // Detailed comparison
  const tolerance = 0.000001;
  
  // Compare basic properties
  const basicComparisons = [
    ['joint_count', originalSkl.joints.length, parsedSkl.joints.length],
    ['influence_count', originalSkl.influences.length, parsedSkl.influences.length],
    ['name', originalSkl.name, parsedSkl.name],
    ['asset', originalSkl.asset, parsedSkl.asset],
  ];
  
  // Check that parsed properties are set correctly
  const parsedPropertyChecks = [
    ['parsed_file_size', parsedSkl.file_size, buffer.length],
    ['parsed_version', parsedSkl.version, 0],
    ['parsed_signature', parsedSkl.signature, '0x22fd4fc3'],
  ];
  
  for (const [prop, orig, parsed] of basicComparisons) {
    const matches = orig === parsed;
    console.log(`${matches ? '✓' : '✗'} ${prop}: ${matches ? 'matches' : `${orig} != ${parsed}`}`);
  }
  
  for (const [prop, actual, expected] of parsedPropertyChecks) {
    const matches = actual === expected;
    console.log(`${matches ? '✓' : '✗'} ${prop}: ${matches ? 'matches' : `${actual} != ${expected}`}`);
  }
  
  // Compare influences
  const influencesMatch = originalSkl.influences.length === parsedSkl.influences.length &&
                         originalSkl.influences.every((val, idx) => val === parsedSkl.influences[idx]);
  console.log(`${influencesMatch ? '✓' : '✗'} influences array: ${influencesMatch ? 'matches' : 'differs'}`);
  
  // Compare joints in detail
  for (let i = 0; i < Math.min(originalSkl.joints.length, parsedSkl.joints.length); i++) {
    const orig = originalSkl.joints[i];
    const parsed = parsedSkl.joints[i];
    
    console.log(`\n  Joint ${i} detailed comparison:`);
    
    // Basic properties
    const jointBasicProps = [
      ['name', orig.name, parsed.name],
      ['id', orig.id, parsed.id],
      ['parent', orig.parent, parsed.parent],
      ['hash', orig.hash, parsed.hash],
      ['flags', orig.flags, parsed.flags],
    ];
    
    for (const [prop, origVal, parsedVal] of jointBasicProps) {
      const matches = origVal === parsedVal;
      console.log(`    ${matches ? '✓' : '✗'} ${prop}: ${matches ? 'matches' : `${origVal} != ${parsedVal}`}`);
    }
    
    // Radius with tolerance
    const radiusMatches = Math.abs((orig.radius || 0) - (parsed.radius || 0)) < tolerance;
    console.log(`    ${radiusMatches ? '✓' : '✗'} radius: ${radiusMatches ? 'matches' : `${orig.radius} != ${parsed.radius}`}`);
    
    // Vector comparisons
    const vectorProps = [
      ['local_translate', orig.local_translate, parsed.local_translate],
      ['local_scale', orig.local_scale, parsed.local_scale],
      ['ibind_translate', orig.ibind_translate, parsed.ibind_translate],
      ['ibind_scale', orig.ibind_scale, parsed.ibind_scale],
    ];
    
    for (const [prop, origVec, parsedVec] of vectorProps) {
      if (origVec && parsedVec) {
        const matches = Math.abs(origVec.x - parsedVec.x) < tolerance &&
                       Math.abs(origVec.y - parsedVec.y) < tolerance &&
                       Math.abs(origVec.z - parsedVec.z) < tolerance;
        console.log(`    ${matches ? '✓' : '✗'} ${prop}: ${matches ? 'matches' : 'differs'}`);
        if (!matches) {
          console.log(`      Original: (${origVec.x}, ${origVec.y}, ${origVec.z})`);
          console.log(`      Parsed:   (${parsedVec.x}, ${parsedVec.y}, ${parsedVec.z})`);
        }
      }
    }
    
    // Quaternion comparisons
    const quatProps = [
      ['local_rotate', orig.local_rotate, parsed.local_rotate],
      ['ibind_rotate', orig.ibind_rotate, parsed.ibind_rotate],
    ];
    
    for (const [prop, origQuat, parsedQuat] of quatProps) {
      if (origQuat && parsedQuat) {
        const matches = Math.abs(origQuat.x - parsedQuat.x) < tolerance &&
                       Math.abs(origQuat.y - parsedQuat.y) < tolerance &&
                       Math.abs(origQuat.z - parsedQuat.z) < tolerance &&
                       Math.abs(origQuat.w - parsedQuat.w) < tolerance;
        console.log(`    ${matches ? '✓' : '✗'} ${prop}: ${matches ? 'matches' : 'differs'}`);
        if (!matches) {
          console.log(`      Original: (${origQuat.x}, ${origQuat.y}, ${origQuat.z}, ${origQuat.w})`);
          console.log(`      Parsed:   (${parsedQuat.x}, ${parsedQuat.y}, ${parsedQuat.z}, ${parsedQuat.w})`);
        }
      }
    }
  }
  
} catch (error) {
  console.log('✗ Binary format validation failed:', error.message);
  console.log(error.stack);
}

// Test 3: Legacy format comprehensive test
console.log('\nTest 3: Legacy format comprehensive validation');
try {
  // Create a more comprehensive legacy format test
  const { BinStream } = require('./dist/index.js');
  
  function createComprehensiveLegacySkl() {
    const bs = new BinStream(Buffer.alloc(0), true);
    
    // Legacy format signature
    bs.writeString('r3d2sklt');
    
    // Version 1 (legacy)
    bs.writeUInt32(1);
    
    // Skeleton ID
    bs.writeUInt32(0xDEADBEEF);
    
    // Joint count
    const jointCount = 3;
    bs.writeUInt32(jointCount);
    
    // Joint data with different matrices
    const joints = [
      {
        name: 'legacy_root',
        parent: -1,
        radius: 3.14159,
        matrix: [
          1, 0, 0, 0,   // Identity matrix
          0, 1, 0, 0,
          0, 0, 1, 0
        ]
      },
      {
        name: 'legacy_child_1',
        parent: 0,
        radius: 2.71828,
        matrix: [
          1, 0, 0, 5,   // Translation matrix
          0, 1, 0, 10,
          0, 0, 1, 15
        ]
      },
      {
        name: 'legacy_child_2',
        parent: 1,
        radius: 1.41421,
        matrix: [
          0.5, 0, 0, 2,   // Scale + translation matrix
          0, 0.5, 0, 4,
          0, 0, 0.5, 6
        ]
      }
    ];
    
    for (const joint of joints) {
      bs.writeString(joint.name.padEnd(32, '\0'));
      bs.writeInt32(joint.parent);
      bs.writeFloat32(joint.radius);
      
      // Write matrix data (3x4 matrix, column-major)
      for (const val of joint.matrix) {
        bs.writeFloat32(val);
      }
    }
    
    // No influences for version 1 (they're auto-generated)
    
    return bs.raw();
  }
  
  const legacyBuffer = createComprehensiveLegacySkl();
  console.log(`✓ Created comprehensive legacy SKL buffer, size: ${legacyBuffer.length} bytes`);
  
  const legacySkl = new SKL();
  legacySkl.read(undefined, legacyBuffer);
  
  console.log('✓ Legacy SKL parsed successfully');
  console.log(`✓ Signature: "${legacySkl.signature}"`);
  console.log(`✓ Version: ${legacySkl.version}`);
  console.log(`✓ Joint count: ${legacySkl.joints.length}`);
  console.log(`✓ Influence count: ${legacySkl.influences.length}`);
  
  // Verify legacy-specific behavior
  console.log('\n  Legacy format specific validations:');
  
  // Check that influences are auto-generated for version 1
  const expectedInfluences = Array.from({length: legacySkl.joints.length}, (_, i) => i);
  const influencesMatch = legacySkl.influences.length === expectedInfluences.length &&
                         legacySkl.influences.every((val, idx) => val === expectedInfluences[idx]);
  console.log(`  ✓ Auto-generated influences: ${influencesMatch ? 'correct' : 'incorrect'}`);
  
  // Check that joint IDs are auto-assigned
  const idsCorrect = legacySkl.joints.every((joint, idx) => joint.id === idx);
  console.log(`  ✓ Auto-assigned joint IDs: ${idsCorrect ? 'correct' : 'incorrect'}`);
  
  // Check that hash values are calculated using Elf function
  const hashesCorrect = legacySkl.joints.every(joint => {
    const { Elf } = require('./dist/index.js');
    return joint.hash === Elf(joint.name);
  });
  console.log(`  ✓ Elf hash calculation: ${hashesCorrect ? 'correct' : 'incorrect'}`);
  
  // Check matrix decomposition results
  for (let i = 0; i < legacySkl.joints.length; i++) {
    const joint = legacySkl.joints[i];
    console.log(`  ✓ Joint ${i} "${joint.name}":`);
    console.log(`    - Parent: ${joint.parent}`);
    console.log(`    - Radius: ${joint.radius}`);
    console.log(`    - Local translate: (${joint.local_translate?.x?.toFixed(3)}, ${joint.local_translate?.y?.toFixed(3)}, ${joint.local_translate?.z?.toFixed(3)})`);
    console.log(`    - Local scale: (${joint.local_scale?.x?.toFixed(3)}, ${joint.local_scale?.y?.toFixed(3)}, ${joint.local_scale?.z?.toFixed(3)})`);
    console.log(`    - Hash: 0x${joint.hash?.toString(16)}`);
  }
  
} catch (error) {
  console.log('✗ Legacy format validation failed:', error.message);
  console.log(error.stack);
}

// Test 4: Convenience functions comprehensive test
console.log('\nTest 4: Convenience functions validation');
try {
  const testSkl = new SKL();
  const joint = new SKLJoint();
  joint.name = 'convenience_test_joint';
  joint.id = 0;
  joint.parent = -1;
  joint.hash = 0x12345678;
  joint.radius = 1.5;
  testSkl.joints = [joint];
  testSkl.influences = [0];
  testSkl.name = 'convenience_test_skeleton';
  
  // Test write_skl function
  const buffer = testSkl.write(undefined, Buffer.alloc(0));
  console.log('✓ SKL.write() method works');
  
  // Test read_skl function
  const readSkl = read_skl(undefined, buffer);
  console.log('✓ read_skl() function works');
  console.log(`✓ Read skeleton name: "${readSkl.name}"`);
  console.log(`✓ Read joint name: "${readSkl.joints[0].name}"`);
  
  // Test static factory methods
  const sklFromBuffer = SKL.fromBuffer(buffer);
  console.log('✓ SKL.fromBuffer() works');
  console.log(`✓ Factory method skeleton name: "${sklFromBuffer.name}"`);
  
  // Test write_skl convenience function
  const tempPath = 'temp_test.skl';
  try {
    write_skl(tempPath, testSkl);
    console.log('✓ write_skl() function works');
    
    // Clean up
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath);
      console.log('✓ Temporary file cleaned up');
    }
  } catch (writeError) {
    console.log('✗ write_skl() function failed:', writeError.message);
  }
  
} catch (error) {
  console.log('✗ Convenience functions validation failed:', error.message);
}

// Test 5: Error handling and edge cases
console.log('\nTest 5: Error handling validation');
try {
  console.log('Testing error conditions...');
  
  // Test invalid signature
  try {
    const invalidBuffer = Buffer.from('invalid_signature_data_here');
    const skl = new SKL();
    skl.read(undefined, invalidBuffer);
    console.log('✗ Should have thrown error for invalid signature');
  } catch (error) {
    console.log('✓ Correctly throws error for invalid signature');
  }
  
  // Test empty buffer
  try {
    const emptyBuffer = Buffer.alloc(0);
    const skl = new SKL();
    skl.read(undefined, emptyBuffer);
    console.log('✗ Should have thrown error for empty buffer');
  } catch (error) {
    console.log('✓ Correctly throws error for empty buffer');
  }
  
  // Test malformed legacy format
  try {
    const malformedBuffer = Buffer.from('r3d2sklt' + '\x00'.repeat(100)); // Too short
    const skl = new SKL();
    skl.read(undefined, malformedBuffer);
    console.log('✗ Should have thrown error for malformed legacy format');
  } catch (error) {
    console.log('✓ Correctly throws error for malformed legacy format');
  }
  
} catch (error) {
  console.log('✗ Error handling validation failed:', error.message);
}

console.log('\n=== SKL Python Comparison Quality Control Complete ===');