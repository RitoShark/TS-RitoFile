const { SKL, SKLJoint, Matrix4, BinStream } = require('./dist/index.js');

console.log('=== SKL Legacy Format Test ===\n');

// Test legacy format parsing by creating a mock legacy SKL buffer
function createLegacySkl() {
  const bs = new BinStream(Buffer.alloc(0), true);
  
  // Legacy format signature
  bs.writeString('r3d2sklt');
  
  // Version 2 (legacy)
  bs.writeUInt32(2);
  
  // Skeleton ID
  bs.writeUInt32(12345);
  
  // Joint count
  const jointCount = 2;
  bs.writeUInt32(jointCount);
  
  // Joint 1
  bs.writeString('root'.padEnd(32, '\0'));
  bs.writeInt32(-1); // parent
  bs.writeFloat32(1.5); // radius
  
  // Matrix data (3x4 matrix, column-major)
  const matrix1 = [
    1, 0, 0, 0,  // column 1
    0, 1, 0, 0,  // column 2
    0, 0, 1, 0   // column 3
  ];
  for (const val of matrix1) {
    bs.writeFloat32(val);
  }
  
  // Joint 2
  bs.writeString('child'.padEnd(32, '\0'));
  bs.writeInt32(0); // parent
  bs.writeFloat32(2.0); // radius
  
  // Matrix data for joint 2
  const matrix2 = [
    1, 0, 0, 5,  // column 1 (with translation)
    0, 1, 0, 10, // column 2 (with translation)
    0, 0, 1, 15  // column 3 (with translation)
  ];
  for (const val of matrix2) {
    bs.writeFloat32(val);
  }
  
  // Influences (version 2 has influence count)
  bs.writeUInt32(2); // influence count
  bs.writeUInt32(0, 1); // influences
  
  return bs.raw();
}

try {
  console.log('Test 1: Legacy format parsing');
  
  const legacyBuffer = createLegacySkl();
  console.log(`✓ Created legacy SKL buffer, size: ${legacyBuffer.length} bytes`);
  
  const skl = new SKL();
  skl.read(undefined, legacyBuffer);
  
  console.log('✓ Legacy SKL parsed successfully');
  console.log(`✓ Signature: "${skl.signature}"`);
  console.log(`✓ Version: ${skl.version}`);
  console.log(`✓ Joint count: ${skl.joints.length}`);
  console.log(`✓ Influence count: ${skl.influences.length}`);
  
  // Check joint data
  for (let i = 0; i < skl.joints.length; i++) {
    const joint = skl.joints[i];
    console.log(`✓ Joint ${i}: name="${joint.name}", parent=${joint.parent}, radius=${joint.radius}`);
    console.log(`  - Local translate: (${joint.local_translate?.x}, ${joint.local_translate?.y}, ${joint.local_translate?.z})`);
    console.log(`  - Local rotate: (${joint.local_rotate?.x}, ${joint.local_rotate?.y}, ${joint.local_rotate?.z}, ${joint.local_rotate?.w})`);
    console.log(`  - Local scale: (${joint.local_scale?.x}, ${joint.local_scale?.y}, ${joint.local_scale?.z})`);
  }
  
  console.log(`✓ Influences: [${skl.influences.join(', ')}]`);
  
} catch (error) {
  console.log('✗ Legacy format test failed:', error.message);
  console.log(error.stack);
}

console.log('\n=== Legacy Format Test Complete ===');