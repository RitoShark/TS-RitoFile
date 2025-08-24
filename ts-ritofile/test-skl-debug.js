const { SKL, SKLJoint, Vector, Quaternion } = require('./dist/index.js');

console.log('=== SKL Debug Test ===\n');

// Create test data
const skl1 = new SKL();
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

console.log('Original joint data:');
console.log('- Name:', joint.name);
console.log('- Hash:', joint.hash);
console.log('- bin_hash:', joint.bin_hash);

// Write to buffer
const buffer = skl1.write(undefined, true);
console.log('\nBuffer written, size:', buffer.length);

// Inspect buffer structure
console.log('\nBuffer inspection:');
console.log('- File size:', buffer.readUInt32LE(0));
console.log('- Magic:', '0x' + buffer.readUInt32LE(4).toString(16));
console.log('- Version:', buffer.readUInt32LE(8));
console.log('- Flags:', buffer.readUInt16LE(12));
console.log('- Joint count:', buffer.readUInt16LE(14));
console.log('- Influence count:', buffer.readUInt32LE(16));

// Read offsets
const jointsOffset = buffer.readInt32LE(20);
const jointIndicesOffset = buffer.readInt32LE(24);
const influencesOffset = buffer.readInt32LE(28);
const nameOffset = buffer.readInt32LE(32);
const assetOffset = buffer.readInt32LE(36);
const jointNamesOffset = buffer.readInt32LE(40);

console.log('\nOffsets:');
console.log('- Joints offset:', jointsOffset);
console.log('- Joint indices offset:', jointIndicesOffset);
console.log('- Influences offset:', influencesOffset);
console.log('- Name offset:', nameOffset);
console.log('- Asset offset:', assetOffset);
console.log('- Joint names offset:', jointNamesOffset);

// Check joint name in buffer
if (jointNamesOffset > 0 && jointNamesOffset < buffer.length) {
  let nameEnd = jointNamesOffset;
  while (nameEnd < buffer.length && buffer[nameEnd] !== 0) {
    nameEnd++;
  }
  const nameInBuffer = buffer.subarray(jointNamesOffset, nameEnd).toString('ascii');
  console.log('- Joint name in buffer:', nameInBuffer);
}

// Read from buffer
const skl2 = new SKL();
skl2.read(undefined, buffer);

console.log('\nRead joint data:');
console.log('- Name:', skl2.joints[0].name);
console.log('- Hash:', skl2.joints[0].hash);
console.log('- bin_hash:', skl2.joints[0].bin_hash);

console.log('\nComparison:');
console.log('- Names match:', skl1.joints[0].name === skl2.joints[0].name);
console.log('- Hashes match:', skl1.joints[0].hash === skl2.joints[0].hash);
console.log('- bin_hashes match:', skl1.joints[0].bin_hash === skl2.joints[0].bin_hash);

console.log('\n=== Debug Complete ===');