const { SO, SOFlag, Vector } = require('./dist/index.js');
const fs = require('fs');

console.log('=== SO TypeScript vs Python Comparison ===\n');

// Load Python reference data
let pythonRef;
try {
  pythonRef = JSON.parse(fs.readFileSync('python_so_reference.json', 'utf8'));
  console.log('✓ Python reference data loaded');
} catch (error) {
  console.log('✗ Failed to load Python reference data:', error.message);
  process.exit(1);
}

// Test 1: Compare SCO write output
console.log('\nTest 1: Compare SCO write output');
try {
  const so = new SO();
  so.signature = '[ObjectBegin]';
  so.name = 'PythonTest';
  so.central = new Vector(1.0, 2.0, 3.0);
  so.pivot = new Vector(0.5, 1.5, 2.5);
  so.material = 'TestMaterial';

  so.positions = [
    new Vector(0.0, 0.0, 0.0),
    new Vector(1.0, 0.0, 0.0),
    new Vector(0.0, 1.0, 0.0)
  ];

  so.indices = [0, 1, 2];
  so.uvs = [
    new Vector(0.0, 0.0),
    new Vector(1.0, 0.0),
    new Vector(0.5, 1.0)
  ];

  const tsContent = so.write_sco('', true);
  const pyContent = pythonRef.sco_content;

  console.log('TypeScript SCO length:', tsContent.length);
  console.log('Python SCO length:', pyContent.length);

  // Compare line by line
  const tsLines = tsContent.split('\n');
  const pyLines = pyContent.split('\n');

  let differences = 0;
  const maxLines = Math.max(tsLines.length, pyLines.length);

  for (let i = 0; i < maxLines; i++) {
    const tsLine = tsLines[i] || '';
    const pyLine = pyLines[i] || '';

    if (tsLine !== pyLine) {
      differences++;
      if (differences <= 3) { // Show first 3 differences
        console.log(`  Line ${i} differs:`);
        console.log(`    TS: "${tsLine}"`);
        console.log(`    PY: "${pyLine}"`);
      }
    }
  }

  if (differences === 0) {
    console.log('✓ SCO content matches Python exactly');
  } else {
    console.log(`✗ SCO content has ${differences} differences`);
  }

} catch (error) {
  console.log('✗ SCO write comparison failed:', error.message);
}

// Test 2: Compare SCO read results
console.log('\nTest 2: Compare SCO read results');
try {
  const so = new SO();
  so.read_sco('', Buffer.from(pythonRef.sco_content, 'ascii'));

  const pyParsed = pythonRef.parsed_sco;

  console.log('Comparing parsed results:');
  
  // Name
  if (so.name === pyParsed.name) {
    console.log('✓ Name matches');
  } else {
    console.log(`✗ Name differs: TS="${so.name}", PY="${pyParsed.name}"`);
  }

  // Central point
  const tsCentral = [so.central.x, so.central.y, so.central.z];
  const pyCentral = pyParsed.central;
  if (JSON.stringify(tsCentral) === JSON.stringify(pyCentral)) {
    console.log('✓ Central point matches');
  } else {
    console.log(`✗ Central point differs: TS=${JSON.stringify(tsCentral)}, PY=${JSON.stringify(pyCentral)}`);
  }

  // Pivot point
  const tsPivot = so.pivot ? [so.pivot.x, so.pivot.y, so.pivot.z] : null;
  const pyPivot = pyParsed.pivot;
  if (JSON.stringify(tsPivot) === JSON.stringify(pyPivot)) {
    console.log('✓ Pivot point matches');
  } else {
    console.log(`✗ Pivot point differs: TS=${JSON.stringify(tsPivot)}, PY=${JSON.stringify(pyPivot)}`);
  }

  // Vertex count
  if (so.positions.length === pyParsed.vertices_count) {
    console.log('✓ Vertex count matches');
  } else {
    console.log(`✗ Vertex count differs: TS=${so.positions.length}, PY=${pyParsed.vertices_count}`);
  }

  // Index count
  if (so.indices.length === pyParsed.indices_count) {
    console.log('✓ Index count matches');
  } else {
    console.log(`✗ Index count differs: TS=${so.indices.length}, PY=${pyParsed.indices_count}`);
  }

  // Material
  if (so.material === pyParsed.material) {
    console.log('✓ Material matches');
  } else {
    console.log(`✗ Material differs: TS="${so.material}", PY="${pyParsed.material}"`);
  }

} catch (error) {
  console.log('✗ SCO read comparison failed:', error.message);
}

// Test 3: Test round-trip consistency
console.log('\nTest 3: Test round-trip consistency');
try {
  // Create original data
  const original = new SO();
  original.signature = '[ObjectBegin]';
  original.name = 'RoundTripTest';
  original.central = new Vector(1.5, 2.5, 3.5);
  original.pivot = new Vector(0.1, 0.2, 0.3);
  original.material = 'RoundTripMaterial';

  original.positions = [
    new Vector(0.0, 0.0, 0.0),
    new Vector(1.0, 0.0, 0.0),
    new Vector(0.5, 1.0, 0.0),
    new Vector(0.0, 0.0, 1.0)
  ];

  original.indices = [0, 1, 2, 0, 2, 3];
  original.uvs = [
    new Vector(0.0, 0.0),
    new Vector(1.0, 0.0),
    new Vector(0.5, 1.0),
    new Vector(0.0, 0.0),
    new Vector(0.5, 1.0),
    new Vector(0.25, 0.75)
  ];

  // Write to SCO
  const scoContent = original.write_sco('', true);

  // Read back
  const roundTrip = new SO();
  roundTrip.read_sco('', Buffer.from(scoContent, 'ascii'));

  // Compare
  let roundTripErrors = 0;

  if (roundTrip.name !== original.name) {
    console.log(`✗ Round-trip name: "${roundTrip.name}" vs "${original.name}"`);
    roundTripErrors++;
  }

  if (Math.abs(roundTrip.central.x - original.central.x) > 0.0001 ||
      Math.abs(roundTrip.central.y - original.central.y) > 0.0001 ||
      Math.abs(roundTrip.central.z - original.central.z) > 0.0001) {
    console.log(`✗ Round-trip central point differs`);
    roundTripErrors++;
  }

  if (roundTrip.positions.length !== original.positions.length) {
    console.log(`✗ Round-trip vertex count: ${roundTrip.positions.length} vs ${original.positions.length}`);
    roundTripErrors++;
  }

  if (roundTrip.indices.length !== original.indices.length) {
    console.log(`✗ Round-trip index count: ${roundTrip.indices.length} vs ${original.indices.length}`);
    roundTripErrors++;
  }

  if (roundTripErrors === 0) {
    console.log('✓ Round-trip consistency maintained');
  } else {
    console.log(`✗ Round-trip has ${roundTripErrors} errors`);
  }

} catch (error) {
  console.log('✗ Round-trip test failed:', error.message);
}

// Test 4: Test SCB functionality
console.log('\nTest 4: Test SCB functionality');
try {
  const so = new SO();
  so.signature = 'r3d2Mesh';
  so.version = 3.2;
  so.name = 'TSTest';
  so.flags = SOFlag.HasVcp;
  so.vertex_type = 0;
  so.central = new Vector(1.0, 2.0, 3.0);
  so.material = 'TestMaterial';

  so.positions = [
    new Vector(0.0, 0.0, 0.0),
    new Vector(1.0, 0.0, 0.0),
    new Vector(0.0, 1.0, 0.0)
  ];

  so.indices = [0, 1, 2];
  so.uvs = [
    new Vector(0.0, 0.0),
    new Vector(1.0, 0.0),
    new Vector(0.5, 1.0)
  ];

  // Test SCB write
  const scbBuffer = so.write_scb('', true);
  console.log(`✓ SCB write successful: ${scbBuffer.length} bytes`);

  // Test SCB read
  const so2 = new SO();
  so2.read_scb('', scbBuffer);
  console.log(`✓ SCB read successful`);

  // Verify SCB round-trip
  if (so2.signature === so.signature &&
      Math.abs(so2.version - so.version) < 0.001 &&
      so2.flags === so.flags &&
      so2.positions.length === so.positions.length) {
    console.log('✓ SCB round-trip successful');
  } else {
    console.log('✗ SCB round-trip failed');
  }

} catch (error) {
  console.log('✗ SCB test failed:', error.message);
}

console.log('\n=== SO TypeScript vs Python Comparison Complete ===');