const { SO, SOFlag, Vector } = require('./dist/index.js');

console.log('=== SO Format Conversion Test ===\n');

// Test 1: SCO to SCB conversion
console.log('Test 1: SCO to SCB conversion');
try {
  // Create test SCO content
  const scoContent = `[ObjectBegin]
Name= ConversionTest
CentralPoint= 1.5000 2.5000 3.5000
PivotPoint= 0.1000 0.2000 0.3000
Verts= 4
0.0000 0.0000 0.0000
1.0000 0.0000 0.0000
0.5000 1.0000 0.0000
0.0000 0.0000 1.0000
Faces= 2
3     0     1     2	        Material1	0.000000000000 0.000000000000 1.000000000000 0.000000000000 0.500000000000 1.000000000000
3     0     2     3	        Material1	0.000000000000 0.000000000000 0.500000000000 1.000000000000 0.250000000000 0.750000000000
[ObjectEnd]`;

  // Read SCO
  const so = new SO();
  so.read_sco('', Buffer.from(scoContent, 'ascii'));
  
  console.log('✓ SCO read successful');
  console.log(`  Name: ${so.name}`);
  console.log(`  Vertices: ${so.positions.length}`);
  console.log(`  Faces: ${so.indices.length / 3}`);
  console.log(`  Material: ${so.material}`);

  // Convert to SCB format
  so.signature = 'r3d2Mesh';
  so.version = 3.2;
  so.flags = SOFlag.HasVcp;
  so.vertex_type = 0;

  // Write as SCB
  const scbBuffer = so.write_scb('', true);
  console.log('✓ SCB write successful');
  console.log(`  Buffer size: ${scbBuffer.length} bytes`);

  // Verify SCB can be read back
  const so2 = new SO();
  so2.read_scb('', scbBuffer);
  
  console.log('✓ SCB read successful');
  console.log(`  Name: ${so2.name}`);
  console.log(`  Vertices: ${so2.positions.length}`);
  console.log(`  Faces: ${so2.indices.length / 3}`);
  console.log(`  Material: ${so2.material}`);

  // Verify data integrity
  if (so2.positions.length === so.positions.length &&
      so2.indices.length === so.indices.length &&
      so2.material === so.material) {
    console.log('✓ SCO to SCB conversion preserved data integrity');
  } else {
    console.log('✗ SCO to SCB conversion lost data');
  }

} catch (error) {
  console.log('✗ SCO to SCB conversion failed:', error.message);
}

// Test 2: SCB to SCO conversion
console.log('\nTest 2: SCB to SCO conversion');
try {
  // Create SCB data
  const so = new SO();
  so.signature = 'r3d2Mesh';
  so.version = 3.2;
  so.name = 'SCBTest';
  so.flags = SOFlag.HasLocalOriginLocatorAndPivot;
  so.vertex_type = 0;
  so.central = new Vector(2.0, 3.0, 4.0);
  so.material = 'SCBMaterial';

  so.positions = [
    new Vector(0.0, 0.0, 0.0),
    new Vector(2.0, 0.0, 0.0),
    new Vector(1.0, 2.0, 0.0)
  ];

  so.indices = [0, 1, 2];
  so.uvs = [
    new Vector(0.0, 0.0),
    new Vector(1.0, 0.0),
    new Vector(0.5, 1.0)
  ];

  // Write as SCB
  const scbBuffer = so.write_scb('', true);
  console.log('✓ SCB created');

  // Read SCB back
  const so2 = new SO();
  so2.read_scb('', scbBuffer);
  console.log('✓ SCB read back');

  // Convert to SCO format
  so2.signature = '[ObjectBegin]';
  so2.pivot = new Vector(0.0, 0.0, 0.0); // Add pivot for SCO

  // Write as SCO
  const scoContent = so2.write_sco('', true);
  console.log('✓ SCO write successful');
  console.log(`  Content length: ${scoContent.length} characters`);

  // Verify SCO can be read back
  const so3 = new SO();
  so3.read_sco('', Buffer.from(scoContent, 'ascii'));
  
  console.log('✓ SCO read successful');
  console.log(`  Name: ${so3.name}`);
  console.log(`  Vertices: ${so3.positions.length}`);
  console.log(`  Material: ${so3.material}`);

  // Verify data integrity
  if (so3.positions.length === so2.positions.length &&
      so3.indices.length === so2.indices.length &&
      so3.material === so2.material) {
    console.log('✓ SCB to SCO conversion preserved data integrity');
  } else {
    console.log('✗ SCB to SCO conversion lost data');
  }

} catch (error) {
  console.log('✗ SCB to SCO conversion failed:', error.message);
}

// Test 3: Complex geometry handling
console.log('\nTest 3: Complex geometry handling');
try {
  // Create a more complex object
  const so = new SO();
  so.signature = '[ObjectBegin]';
  so.name = 'ComplexObject';
  so.central = new Vector(0.0, 0.0, 0.0);
  so.pivot = new Vector(0.0, 0.0, 0.0);
  so.material = 'ComplexMaterial';

  // Create a cube (8 vertices, 12 triangles)
  so.positions = [
    new Vector(-1.0, -1.0, -1.0), // 0
    new Vector( 1.0, -1.0, -1.0), // 1
    new Vector( 1.0,  1.0, -1.0), // 2
    new Vector(-1.0,  1.0, -1.0), // 3
    new Vector(-1.0, -1.0,  1.0), // 4
    new Vector( 1.0, -1.0,  1.0), // 5
    new Vector( 1.0,  1.0,  1.0), // 6
    new Vector(-1.0,  1.0,  1.0)  // 7
  ];

  // 12 triangles for cube faces
  so.indices = [
    // Front face
    0, 1, 2, 0, 2, 3,
    // Back face
    4, 6, 5, 4, 7, 6,
    // Left face
    0, 3, 7, 0, 7, 4,
    // Right face
    1, 5, 6, 1, 6, 2,
    // Top face
    3, 2, 6, 3, 6, 7,
    // Bottom face
    0, 4, 5, 0, 5, 1
  ];

  // UV coordinates for each vertex of each triangle
  so.uvs = [];
  for (let i = 0; i < 36; i++) { // 12 triangles * 3 vertices
    so.uvs.push(new Vector(Math.random(), Math.random()));
  }

  console.log(`✓ Complex object created: ${so.positions.length} vertices, ${so.indices.length / 3} triangles`);

  // Test SCO round-trip
  const scoContent = so.write_sco('', true);
  const so2 = new SO();
  so2.read_sco('', Buffer.from(scoContent, 'ascii'));

  if (so2.positions.length === so.positions.length &&
      so2.indices.length === so.indices.length) {
    console.log('✓ Complex SCO round-trip successful');
  } else {
    console.log('✗ Complex SCO round-trip failed');
  }

  // Test SCB conversion
  so2.signature = 'r3d2Mesh';
  so2.version = 3.2;
  so2.flags = 0;
  so2.vertex_type = 0;

  const scbBuffer = so2.write_scb('', true);
  const so3 = new SO();
  so3.read_scb('', scbBuffer);

  if (so3.positions.length === so2.positions.length &&
      so3.indices.length === so2.indices.length) {
    console.log('✓ Complex SCB conversion successful');
  } else {
    console.log('✗ Complex SCB conversion failed');
  }

} catch (error) {
  console.log('✗ Complex geometry test failed:', error.message);
}

console.log('\n=== SO Format Conversion Test Complete ===');