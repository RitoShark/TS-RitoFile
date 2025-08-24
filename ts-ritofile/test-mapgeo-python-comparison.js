const { 
  MAPGEO, 
  MAPGEOModel, 
  MAPGEOVertex, 
  MAPGEOSubmesh,
  MAPGEOVertexElementName,
  MAPGEOVertexElementFormat,
  MAPGEOLayer,
  MAPGEOQuality,
  MAPGEORender,
  read_mapgeo
} = require('./dist/index.js');
const { Vector, Matrix4 } = require('./dist/index.js');
const fs = require('fs');

console.log('=== MAPGEO Python Comparison Test ===');

// Test 1: Create a MAPGEO structure that matches Python format
console.log('\n1. Testing MAPGEO structure creation...');
try {
  const mapgeo = new MAPGEO();
  mapgeo.signature = 'OEGM';
  mapgeo.version = 17;
  mapgeo.textureOverrides = [];
  mapgeo.vertexDescriptions = [];
  mapgeo.models = [];
  mapgeo.bucketGrids = [];
  mapgeo.planarReflectors = [];
  
  // Create a simple model
  const model = new MAPGEOModel();
  model.name = 'MapGeo_Instance_0';
  model.vertexCount = 3;
  model.vertexBufferCount = 1;
  model.vertexDescriptionId = 0;
  model.vertexBufferIds = [0];
  model.indexCount = 3;
  model.indexBufferId = 0;
  model.indices = [0, 1, 2];
  model.layer = MAPGEOLayer.Layer1;
  model.quality = MAPGEOQuality.High;
  model.disableBackfaceCulling = false;
  model.isBush = false;
  model.render = MAPGEORender.IsDecal;
  model.bucketGridHash = 0;
  model.submeshes = [];
  model.boundingBox = [new Vector(0, 0, 0), new Vector(1, 1, 1)];
  model.matrix = new Matrix4();
  
  // Create vertices
  model.vertices = [];
  for (let i = 0; i < 3; i++) {
    const vertex = new MAPGEOVertex();
    vertex.value = {
      Position: new Vector(i, i, i),
      Normal: new Vector(0, 1, 0),
      Texcoord0: new Vector(i * 0.5, i * 0.5)
    };
    model.vertices.push(vertex);
  }
  
  // Create a submesh
  const submesh = new MAPGEOSubmesh();
  submesh.name = 'TestSubmesh';
  submesh.hash = 0;
  submesh.indexStart = 0;
  submesh.indexCount = 3;
  submesh.minVertex = 0;
  submesh.maxVertex = 2;
  model.submeshes.push(submesh);
  
  mapgeo.models.push(model);
  
  console.log('✓ MAPGEO structure created successfully');
  console.log('  - Signature:', mapgeo.signature);
  console.log('  - Version:', mapgeo.version);
  console.log('  - Models count:', mapgeo.models.length);
  console.log('  - Model name:', model.name);
  console.log('  - Vertex count:', model.vertices.length);
  console.log('  - Index count:', model.indices.length);
  console.log('  - Submesh count:', model.submeshes.length);
  
} catch (error) {
  console.error('✗ MAPGEO structure creation failed:', error.message);
}

// Test 2: JSON serialization format matching Python
console.log('\n2. Testing JSON serialization format...');
try {
  const mapgeo = new MAPGEO();
  mapgeo.signature = 'OEGM';
  mapgeo.version = 17;
  mapgeo.models = [];
  
  const model = new MAPGEOModel();
  model.name = 'TestModel';
  model.vertices = [new MAPGEOVertex()];
  model.vertices[0].value = { Position: new Vector(1, 2, 3) };
  model.indices = [0, 1, 2];
  mapgeo.models.push(model);
  
  const json = mapgeo.toJSON();
  
  // Check that vertices are serialized with memory-saving format like Python
  const modelJson = model.toJSON();
  if (modelJson.vertices && Array.isArray(modelJson.vertices) && 
      modelJson.vertices[0] === 'write only first vertex to save memory') {
    console.log('✓ Vertices serialized with Python-compatible memory-saving format');
  } else {
    console.log('✗ Vertices serialization format doesn\'t match Python');
    console.log('  Actual:', modelJson.vertices);
  }
  
  // Check that indices are not written to save memory like Python
  if (modelJson.indices === 'not write to save memory') {
    console.log('✓ Indices serialized with Python-compatible memory-saving format');
  } else {
    console.log('✗ Indices serialization format doesn\'t match Python');
    console.log('  Actual:', modelJson.indices);
  }
  
} catch (error) {
  console.error('✗ JSON serialization format test failed:', error.message);
}

// Test 3: Enum value compatibility
console.log('\n3. Testing enum value compatibility with Python...');
try {
  // Test that enum values match Python values
  const enumTests = [
    { name: 'MAPGEOVertexElementName.Position', value: MAPGEOVertexElementName.Position, expected: 0 },
    { name: 'MAPGEOVertexElementName.Normal', value: MAPGEOVertexElementName.Normal, expected: 2 },
    { name: 'MAPGEOVertexElementName.Texcoord0', value: MAPGEOVertexElementName.Texcoord0, expected: 7 },
    { name: 'MAPGEOVertexElementFormat.XYZ_Float32', value: MAPGEOVertexElementFormat.XYZ_Float32, expected: 2 },
    { name: 'MAPGEOVertexElementFormat.XY_Float32', value: MAPGEOVertexElementFormat.XY_Float32, expected: 1 },
    { name: 'MAPGEOLayer.Layer1', value: MAPGEOLayer.Layer1, expected: 1 },
    { name: 'MAPGEOQuality.High', value: MAPGEOQuality.High, expected: 8 },
    { name: 'MAPGEORender.IsDecal', value: MAPGEORender.IsDecal, expected: 1 }
  ];
  
  let allEnumsCorrect = true;
  for (const test of enumTests) {
    if (test.value === test.expected) {
      console.log(`✓ ${test.name} = ${test.value} (correct)`);
    } else {
      console.log(`✗ ${test.name} = ${test.value} (expected ${test.expected})`);
      allEnumsCorrect = false;
    }
  }
  
  if (allEnumsCorrect) {
    console.log('✓ All enum values match Python implementation');
  }
  
} catch (error) {
  console.error('✗ Enum compatibility test failed:', error.message);
}

// Test 4: Error handling compatibility
console.log('\n4. Testing error handling compatibility...');
try {
  const mapgeo = new MAPGEO();
  
  // Test invalid signature error
  try {
    const invalidBuffer = Buffer.from('INVALID_SIGNATURE_AND_DATA', 'ascii');
    mapgeo.read('', invalidBuffer);
    console.log('✗ Should have thrown error for invalid signature');
  } catch (error) {
    if (error.message.includes('Wrong signature file')) {
      console.log('✓ Correct error thrown for invalid signature');
    } else {
      console.log('✗ Unexpected error message:', error.message);
    }
  }
  
  // Test unsupported version error
  try {
    const invalidVersionBuffer = Buffer.alloc(8);
    invalidVersionBuffer.write('OEGM', 0, 'ascii');
    invalidVersionBuffer.writeUInt32LE(999, 4); // Invalid version
    mapgeo.read('', invalidVersionBuffer);
    console.log('✗ Should have thrown error for unsupported version');
  } catch (error) {
    if (error.message.includes('Unsupported file version')) {
      console.log('✓ Correct error thrown for unsupported version');
    } else {
      console.log('✗ Unexpected error message:', error.message);
    }
  }
  
  // Test write version validation
  try {
    mapgeo.write('', 999, true);
    console.log('✗ Should have thrown error for unsupported write version');
  } catch (error) {
    if (error.message.includes('Unsupported file version')) {
      console.log('✓ Correct error thrown for unsupported write version');
    } else {
      console.log('✗ Unexpected error message:', error.message);
    }
  }
  
} catch (error) {
  console.error('✗ Error handling test failed:', error.message);
}

// Test 5: Property name compatibility
console.log('\n5. Testing property name compatibility...');
try {
  const model = new MAPGEOModel();
  const vertex = new MAPGEOVertex();
  const submesh = new MAPGEOSubmesh();
  
  // Test that property names match Python snake_case converted to camelCase
  const propertyTests = [
    { obj: submesh, prop: 'indexStart', desc: 'submesh.index_start -> indexStart' },
    { obj: submesh, prop: 'indexCount', desc: 'submesh.index_count -> indexCount' },
    { obj: submesh, prop: 'minVertex', desc: 'submesh.min_vertex -> minVertex' },
    { obj: submesh, prop: 'maxVertex', desc: 'submesh.max_vertex -> maxVertex' },
    { obj: model, prop: 'vertexCount', desc: 'model.vertex_count -> vertexCount' },
    { obj: model, prop: 'indexCount', desc: 'model.index_count -> indexCount' },
    { obj: model, prop: 'boundingBox', desc: 'model.bounding_box -> boundingBox' },
    { obj: model, prop: 'disableBackfaceCulling', desc: 'model.disable_backface_culling -> disableBackfaceCulling' }
  ];
  
  let allPropertiesExist = true;
  for (const test of propertyTests) {
    if (test.prop in test.obj) {
      console.log(`✓ ${test.desc}`);
    } else {
      console.log(`✗ Missing property: ${test.desc}`);
      allPropertiesExist = false;
    }
  }
  
  if (allPropertiesExist) {
    console.log('✓ All property names correctly converted from Python');
  }
  
} catch (error) {
  console.error('✗ Property name compatibility test failed:', error.message);
}

console.log('\n=== MAPGEO Python Comparison Complete ===');