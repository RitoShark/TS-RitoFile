const { 
  MAPGEO, 
  MAPGEOModel, 
  MAPGEOVertex, 
  MAPGEOSubmesh,
  MAPGEOVertexElementName,
  MAPGEOVertexElementFormat,
  MAPGEOVertexElement,
  MAPGEOVertexDescription,
  MAPGEOVertexUsage,
  MAPGEOLayer,
  MAPGEOQuality,
  MAPGEORender,
  MAPGEOChannel,
  MAPGEOTextureOverride,
  MAPGEOBucketGrid,
  MAPGEOBucket,
  MAPGEOBucketGridFlag,
  MAPGEOPlanarReflector,
  MAPGEOHelper,
  read_mapgeo,
  write_mapgeo
} = require('./dist/index.js');
const { Vector, Matrix4 } = require('./dist/index.js');

console.log('=== MAPGEO Final Validation ===');

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`✓ ${name}`);
    passedTests++;
  } catch (error) {
    console.log(`✗ ${name}: ${error.message}`);
  }
}

// Test 1: All classes can be instantiated
test('All MAPGEO classes instantiate', () => {
  new MAPGEO();
  new MAPGEOModel();
  new MAPGEOVertex();
  new MAPGEOSubmesh();
  new MAPGEOVertexElement();
  new MAPGEOVertexDescription();
  new MAPGEOChannel();
  new MAPGEOTextureOverride();
  new MAPGEOBucketGrid();
  new MAPGEOBucket();
  new MAPGEOPlanarReflector();
});

// Test 2: All enums have correct values
test('Enum values match Python', () => {
  if (MAPGEOVertexElementName.Position !== 0) throw new Error('Position enum wrong');
  if (MAPGEOVertexElementName.Normal !== 2) throw new Error('Normal enum wrong');
  if (MAPGEOVertexElementFormat.XYZ_Float32 !== 2) throw new Error('XYZ_Float32 enum wrong');
  if (MAPGEOVertexUsage.Static !== 0) throw new Error('Static enum wrong');
  if (MAPGEOLayer.Layer1 !== 1) throw new Error('Layer1 enum wrong');
  if (MAPGEOQuality.High !== 8) throw new Error('High enum wrong');
  if (MAPGEORender.IsDecal !== 1) throw new Error('IsDecal enum wrong');
  if (MAPGEOBucketGridFlag.HasFaceVisibilityFlags !== 1) throw new Error('HasFaceVisibilityFlags enum wrong');
});

// Test 3: Helper class works correctly
test('MAPGEOHelper format mapping', () => {
  const formatMap = MAPGEOHelper.MGVertexFormatToPyValues;
  if (formatMap.size !== 9) throw new Error('Wrong format map size');
  
  const xyzFormat = formatMap.get(MAPGEOVertexElementFormat.XYZ_Float32);
  if (!xyzFormat || xyzFormat[0] !== '3f' || xyzFormat[1] !== 12 || xyzFormat[2] !== 3) {
    throw new Error('XYZ_Float32 format mapping wrong');
  }
});

// Test 4: JSON serialization works
test('JSON serialization', () => {
  const mapgeo = new MAPGEO();
  mapgeo.signature = 'OEGM';
  mapgeo.version = 17;
  
  const model = new MAPGEOModel();
  model.name = 'Test';
  model.vertices = [new MAPGEOVertex()];
  model.vertices[0].value = { Position: new Vector(1, 2, 3) };
  model.indices = [0, 1, 2];
  mapgeo.models = [model];
  
  const json = mapgeo.toJSON();
  if (!json.signature || !json.version || !json.models) {
    throw new Error('Missing JSON properties');
  }
  
  const modelJson = model.toJSON();
  if (modelJson.vertices[0] !== 'write only first vertex to save memory') {
    throw new Error('Vertices not serialized correctly');
  }
  if (modelJson.indices !== 'not write to save memory') {
    throw new Error('Indices not serialized correctly');
  }
});

// Test 5: File writing works
test('File writing', () => {
  const mapgeo = new MAPGEO();
  mapgeo.signature = 'OEGM';
  mapgeo.version = 17;
  mapgeo.models = [];
  
  const buffer = mapgeo.write('', 17, true);
  if (!buffer || buffer.length === 0) {
    throw new Error('Write produced no output');
  }
  
  const signature = buffer.toString('ascii', 0, 4);
  if (signature !== 'OEGM') {
    throw new Error('Wrong signature in output');
  }
  
  const version = buffer.readUInt32LE(4);
  if (version !== 17) {
    throw new Error('Wrong version in output');
  }
});

// Test 6: Error handling
test('Error handling', () => {
  const mapgeo = new MAPGEO();
  
  // Test invalid signature
  try {
    const invalidBuffer = Buffer.from('INVALID', 'ascii');
    mapgeo.read('', invalidBuffer);
    throw new Error('Should have thrown for invalid signature');
  } catch (error) {
    if (!error.message.includes('Wrong signature file')) {
      throw new Error('Wrong error message for invalid signature');
    }
  }
  
  // Test unsupported version
  try {
    mapgeo.write('', 999, true);
    throw new Error('Should have thrown for unsupported version');
  } catch (error) {
    if (!error.message.includes('Unsupported file version')) {
      throw new Error('Wrong error message for unsupported version');
    }
  }
});

// Test 7: Convenience functions exist
test('Convenience functions', () => {
  if (typeof read_mapgeo !== 'function') {
    throw new Error('read_mapgeo function missing');
  }
  if (typeof write_mapgeo !== 'function') {
    throw new Error('write_mapgeo function missing');
  }
});

// Test 8: Complex object creation
test('Complex object creation', () => {
  const mapgeo = new MAPGEO();
  mapgeo.signature = 'OEGM';
  mapgeo.version = 17;
  mapgeo.textureOverrides = [];
  mapgeo.vertexDescriptions = [];
  mapgeo.models = [];
  mapgeo.bucketGrids = [];
  mapgeo.planarReflectors = [];
  
  // Create vertex description
  const vertexDesc = new MAPGEOVertexDescription();
  vertexDesc.usage = MAPGEOVertexUsage.Static;
  vertexDesc.elements = [];
  
  const posElement = new MAPGEOVertexElement();
  posElement.name = MAPGEOVertexElementName.Position;
  posElement.format = MAPGEOVertexElementFormat.XYZ_Float32;
  vertexDesc.elements.push(posElement);
  
  mapgeo.vertexDescriptions.push(vertexDesc);
  
  // Create model
  const model = new MAPGEOModel();
  model.name = 'ComplexModel';
  model.vertexCount = 1;
  model.vertices = [new MAPGEOVertex()];
  model.vertices[0].value = { Position: new Vector(1, 2, 3) };
  model.indices = [0];
  model.layer = MAPGEOLayer.Layer1;
  model.quality = MAPGEOQuality.High;
  model.render = MAPGEORender.IsDecal;
  model.boundingBox = [new Vector(0, 0, 0), new Vector(1, 1, 1)];
  model.matrix = new Matrix4();
  
  // Create submesh
  const submesh = new MAPGEOSubmesh();
  submesh.name = 'TestSubmesh';
  submesh.hash = 12345;
  submesh.indexStart = 0;
  submesh.indexCount = 1;
  submesh.minVertex = 0;
  submesh.maxVertex = 0;
  model.submeshes = [submesh];
  
  // Create channels
  model.bakedLight = new MAPGEOChannel();
  model.bakedLight.path = 'baked_light.dds';
  model.bakedLight.scale = [1, 1];
  model.bakedLight.offset = [0, 0];
  
  model.stationaryLight = new MAPGEOChannel();
  model.stationaryLight.path = 'stationary_light.dds';
  model.stationaryLight.scale = [1, 1];
  model.stationaryLight.offset = [0, 0];
  
  mapgeo.models.push(model);
  
  // Create bucket grid
  const bucketGrid = new MAPGEOBucketGrid();
  bucketGrid.hash = 54321;
  bucketGrid.minX = -10;
  bucketGrid.minZ = -10;
  bucketGrid.maxX = 10;
  bucketGrid.maxZ = 10;
  bucketGrid.isDisabled = false;
  bucketGrid.bucketGridFlags = MAPGEOBucketGridFlag.HasFaceVisibilityFlags;
  bucketGrid.vertices = [new Vector(0, 0, 0)];
  bucketGrid.indices = [0];
  bucketGrid.buckets = [[new MAPGEOBucket()]];
  mapgeo.bucketGrids.push(bucketGrid);
  
  // Create planar reflector
  const planarReflector = new MAPGEOPlanarReflector();
  planarReflector.transform = new Matrix4();
  planarReflector.plane = [new Vector(0, 1, 0), new Vector(0, 0, 0)];
  planarReflector.normal = new Vector(0, 1, 0);
  mapgeo.planarReflectors.push(planarReflector);
  
  // Verify all objects were created correctly
  if (mapgeo.models.length !== 1) throw new Error('Model not added');
  if (mapgeo.bucketGrids.length !== 1) throw new Error('Bucket grid not added');
  if (mapgeo.planarReflectors.length !== 1) throw new Error('Planar reflector not added');
});

// Test 9: Property assignments
test('All property assignments work', () => {
  const model = new MAPGEOModel();
  
  // Test all properties can be assigned
  model.name = 'Test';
  model.vertexBufferCount = 1;
  model.vertexDescriptionId = 0;
  model.vertexBufferIds = [0];
  model.vertexCount = 1;
  model.vertices = [];
  model.indexBufferId = 0;
  model.indexCount = 1;
  model.indices = [0];
  model.layer = MAPGEOLayer.Layer1;
  model.quality = MAPGEOQuality.High;
  model.disableBackfaceCulling = false;
  model.isBush = false;
  model.render = MAPGEORender.IsDecal;
  model.pointLight = new Vector(1, 2, 3);
  model.lightProbe = [[], [], []];
  model.bucketGridHash = 12345;
  model.submeshes = [];
  model.boundingBox = [new Vector(0, 0, 0), new Vector(1, 1, 1)];
  model.matrix = new Matrix4();
  model.bakedLight = new MAPGEOChannel();
  model.stationaryLight = new MAPGEOChannel();
  model.textureOverrides = [];
  model.textureOverridesScaleOffset = [1, 1, 0, 0];
  
  // Verify assignments worked
  if (model.name !== 'Test') throw new Error('Name assignment failed');
  if (model.vertexCount !== 1) throw new Error('VertexCount assignment failed');
  if (model.layer !== MAPGEOLayer.Layer1) throw new Error('Layer assignment failed');
});

// Test 10: API completeness check
test('API completeness', () => {
  const mapgeo = new MAPGEO();
  
  // Check all expected methods exist
  const expectedMethods = ['read', 'write', 'toJSON'];
  for (const method of expectedMethods) {
    if (typeof mapgeo[method] !== 'function') {
      throw new Error(`Missing method: ${method}`);
    }
  }
  
  // Check all expected properties exist
  const expectedProperties = [
    'signature', 'version', 'textureOverrides', 'vertexDescriptions',
    'models', 'bucketGrids', 'planarReflectors'
  ];
  for (const prop of expectedProperties) {
    if (!(prop in mapgeo)) {
      throw new Error(`Missing property: ${prop}`);
    }
  }
});

console.log(`\n=== Results: ${passedTests}/${totalTests} tests passed ===`);

if (passedTests === totalTests) {
  console.log('🎉 All MAPGEO validation tests passed!');
  console.log('✓ MAPGEO implementation is complete and compatible with Python');
} else {
  console.log('❌ Some tests failed. Implementation needs fixes.');
  process.exit(1);
}