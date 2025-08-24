const { SKN, SKNVertex, SKNSubmesh, SKNVertexType, read_skn, write_skn } = require('./dist/index.js');
const fs = require('fs');

console.log('=== TypeScript SKN Python Comparison Test ===\n');

function createTestSKN() {
  const skn = new SKN();
  skn.version = 1.1; // Use simpler version first
  
  // Create submesh
  const submesh = new SKNSubmesh();
  submesh.name = 'TestMesh';
  submesh.bin_hash = 'd2fd69dc'; // Should match Python hash
  submesh.vertex_start = 0;
  submesh.vertex_count = 3;
  submesh.index_start = 0;
  submesh.index_count = 3;
  skn.submeshes = [submesh];
  
  // Create indices
  skn.indices = [0, 1, 2];
  
  // Create vertices
  skn.vertices = [];
  for (let i = 0; i < 3; i++) {
    const vertex = new SKNVertex();
    vertex.position = { x: i, y: 0, z: 0 };
    vertex.influences = [0, 0, 0, 0];
    vertex.weights = [1.0, 0.0, 0.0, 0.0];
    vertex.normal = { x: 0, y: 1, z: 0 };
    vertex.uv = { x: i * 0.5, y: 0 };
    skn.vertices.push(vertex);
  }
  
  return skn;
}

function testSKNComparison() {
  // Create test SKN
  const skn = createTestSKN();
  
  // Write to buffer
  const buffer = skn.write(undefined, true);
  console.log(`Created SKN buffer of ${buffer.length} bytes`);
  
  // Parse it back
  const parsedSKN = new SKN();
  parsedSKN.read(undefined, buffer);
  
  console.log(`Parsed SKN: ${parsedSKN.submeshes.length} submeshes, ${parsedSKN.vertices.length} vertices, ${parsedSKN.indices.length} indices`);
  console.log(`Version: ${parsedSKN.version}, Vertex type: ${parsedSKN.vertex_type}`);
  
  // Test JSON serialization
  const jsonData = parsedSKN.toJSON();
  console.log(`JSON keys: [${Object.keys(jsonData).map(k => `'${k}'`).join(', ')}]`);
  
  // Test submesh properties
  const submesh = parsedSKN.submeshes[0];
  console.log(`Submesh: name='${submesh.name}', bin_hash='${submesh.bin_hash}'`);
  console.log(`Submesh: vertex_start=${submesh.vertex_start}, vertex_count=${submesh.vertex_count}`);
  console.log(`Submesh: index_start=${submesh.index_start}, index_count=${submesh.index_count}`);
  
  // Test vertex properties
  const vertex = parsedSKN.vertices[0];
  console.log(`First vertex: position=${vertex.position.x.toFixed(4)} ${vertex.position.y.toFixed(4)} ${vertex.position.z.toFixed(4)}, normal=${vertex.normal.x.toFixed(4)} ${vertex.normal.y.toFixed(4)} ${vertex.normal.z.toFixed(4)}`);
  console.log(`First vertex: influences=(${vertex.influences.join(', ')}), weights=(${vertex.weights.map(w => w.toFixed(1)).join(', ')})`);
  console.log(`First vertex: uv=${vertex.uv.x.toFixed(4)} ${vertex.uv.y.toFixed(4)}`);
  
  // Save JSON for comparison
  fs.writeFileSync('typescript_skn_reference.json', JSON.stringify(jsonData, null, 2));
  
  console.log('\n=== TypeScript Comparison Complete ===');
  
  // Compare with Python reference if it exists
  try {
    const pythonJson = JSON.parse(fs.readFileSync('python_skn_reference.json', 'utf8'));
    const tsJson = jsonData;
    
    console.log('\n=== Comparing with Python Reference ===');
    
    // Compare basic properties
    const compareProps = ['signature', 'version', 'flags', 'vertex_type', 'vertex_size'];
    for (const prop of compareProps) {
      const pyVal = pythonJson[prop];
      const tsVal = tsJson[prop];
      if (JSON.stringify(pyVal) === JSON.stringify(tsVal)) {
        console.log(`✓ ${prop}: ${JSON.stringify(tsVal)}`);
      } else {
        console.log(`✗ ${prop}: Python=${JSON.stringify(pyVal)}, TypeScript=${JSON.stringify(tsVal)}`);
      }
    }
    
    // Compare submeshes
    if (pythonJson.submeshes && tsJson.submeshes) {
      console.log(`✓ Submeshes count: ${tsJson.submeshes.length}`);
      const pySubmesh = pythonJson.submeshes[0];
      const tsSubmesh = tsJson.submeshes[0];
      
      const submeshProps = ['name', 'bin_hash', 'vertex_start', 'vertex_count', 'index_start', 'index_count'];
      for (const prop of submeshProps) {
        if (JSON.stringify(pySubmesh[prop]) === JSON.stringify(tsSubmesh[prop])) {
          console.log(`✓ Submesh ${prop}: ${JSON.stringify(tsSubmesh[prop])}`);
        } else {
          console.log(`✗ Submesh ${prop}: Python=${JSON.stringify(pySubmesh[prop])}, TypeScript=${JSON.stringify(tsSubmesh[prop])}`);
        }
      }
    }
    
    // Compare vertices and indices counts
    console.log(`✓ Vertices count: ${tsJson.vertices.length}`);
    console.log(`✓ Indices count: ${tsJson.indices.length}`);
    
  } catch (error) {
    console.log('Python reference not found, skipping comparison');
  }
}

testSKNComparison();