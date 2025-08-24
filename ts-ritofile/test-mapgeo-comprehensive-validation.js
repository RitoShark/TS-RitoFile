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
const fs = require('fs');

console.log('=== MAPGEO Comprehensive Validation ===');

// Test 1: Class instantiation and basic properties
console.log('\n1. Testing class instantiation...');
try {
  const mapgeo = new MAPGEO();
  console.log('✓ MAPGEO class instantiated successfully');
  
  const model = new MAPGEOModel();
  console.log('✓ MAPGEOModel class instantiated successfully');
  
  const vertex = new MAPGEOVertex();
  console.log('✓ MAPGEOVertex class instantiated successfully');
  
  const submesh = new MAPGEOSubmesh();
  console.log('✓ MAPGEOSubmesh class instantiated successfully');
  
  const vertexElement = new MAPGEOVertexElement();
  console.log('✓ MAPGEOVertexElement class instantiated successfully');
  
  const vertexDescription = new MAPGEOVertexDescription();
  console.log('✓ MAPGEOVertexDescription class instantiated successfully');
  
  const channel = new MAPGEOChannel();
  console.log('✓ MAPGEOChannel class instantiated successfully');
  
  const textureOverride = new MAPGEOTextureOverride();
  console.log('✓ MAPGEOTextureOverride class instantiated successfully');
  
  const bucketGrid = new MAPGEOBucketGrid();
  console.log('✓ MAPGEOBucketGrid class instantiated successfully');
  
  const bucket = new MAPGEOBucket();
  console.log('✓ MAPGEOBucket class instantiated successfully');
  
  const planarReflector = new MAPGEOPlanarReflector();
  console.log('✓ MAPGEOPlanarReflector class instantiated successfully');
  
} catch (error) {
  console.error('✗ Class instantiation failed:', error.message);
}

// Test 2: Enum values
console.log('\n2. Testing enum values...');
try {
  console.log('MAPGEOVertexElementName.Position:', MAPGEOVertexElementName.Position);
  console.log('MAPGEOVertexElementFormat.XYZ_Float32:', MAPGEOVertexElementFormat.XYZ_Float32);
  console.log('MAPGEOVertexUsage.Static:', MAPGEOVertexUsage.Static);
  console.log('MAPGEOLayer.Layer1:', MAPGEOLayer.Layer1);
  console.log('MAPGEOQuality.High:', MAPGEOQuality.High);
  console.log('MAPGEORender.IsDecal:', MAPGEORender.IsDecal);
  console.log('MAPGEOBucketGridFlag.HasFaceVisibilityFlags:', MAPGEOBucketGridFlag.HasFaceVisibilityFlags);
  console.log('✓ All enum values accessible');
} catch (error) {
  console.error('✗ Enum access failed:', error.message);
}

// Test 3: Helper class
console.log('\n3. Testing MAPGEOHelper...');
try {
  const formatMap = MAPGEOHelper.MGVertexFormatToPyValues;
  console.log('Format map size:', formatMap.size);
  
  const xyzFormat = formatMap.get(MAPGEOVertexElementFormat.XYZ_Float32);
  console.log('XYZ_Float32 format info:', xyzFormat);
  
  if (xyzFormat && xyzFormat[0] === '3f' && xyzFormat[1] === 12 && xyzFormat[2] === 3) {
    console.log('✓ MAPGEOHelper format mapping correct');
  } else {
    console.log('✗ MAPGEOHelper format mapping incorrect');
  }
} catch (error) {
  console.error('✗ MAPGEOHelper test failed:', error.message);
}

// Test 4: JSON serialization
console.log('\n4. Testing JSON serialization...');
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
  model.submeshes = [];
  
  const submesh = new MAPGEOSubmesh();
  submesh.name = 'TestSubmesh';
  submesh.hash = 12345;
  submesh.indexStart = 0;
  submesh.indexCount = 3;
  submesh.minVertex = 0;
  submesh.maxVertex = 0;
  model.submeshes.push(submesh);
  
  mapgeo.models.push(model);
  
  const json = mapgeo.toJSON();
  console.log('MAPGEO JSON keys:', Object.keys(json));
  console.log('Model JSON keys:', Object.keys(json.models[0]));
  console.log('✓ JSON serialization works');
} catch (error) {
  console.error('✗ JSON serialization failed:', error.message);
}

// Test 5: Convenience functions
console.log('\n5. Testing convenience functions...');
try {
  // Test that functions exist
  if (typeof read_mapgeo === 'function') {
    console.log('✓ read_mapgeo function exists');
  } else {
    console.log('✗ read_mapgeo function missing');
  }
  
  if (typeof write_mapgeo === 'function') {
    console.log('✓ write_mapgeo function exists');
  } else {
    console.log('✗ write_mapgeo function missing');
  }
} catch (error) {
  console.error('✗ Convenience function test failed:', error.message);
}

// Test 6: Create a minimal MAPGEO file
console.log('\n6. Testing MAPGEO file creation...');
try {
  const mapgeo = new MAPGEO();
  mapgeo.signature = 'OEGM';
  mapgeo.version = 17;
  mapgeo.textureOverrides = [];
  mapgeo.vertexDescriptions = [];
  mapgeo.models = [];
  mapgeo.bucketGrids = [];
  mapgeo.planarReflectors = [];
  
  // Try to write a minimal file
  const buffer = mapgeo.write('', 17, true);
  if (buffer && buffer.length > 0) {
    console.log('✓ MAPGEO write method produces output, buffer length:', buffer.length);
    
    // Check signature
    const signature = buffer.toString('ascii', 0, 4);
    if (signature === 'OEGM') {
      console.log('✓ Written file has correct signature');
    } else {
      console.log('✗ Written file has incorrect signature:', signature);
    }
    
    // Check version
    const version = buffer.readUInt32LE(4);
    if (version === 17) {
      console.log('✓ Written file has correct version');
    } else {
      console.log('✗ Written file has incorrect version:', version);
    }
  } else {
    console.log('✗ MAPGEO write method failed to produce output');
  }
} catch (error) {
  console.error('✗ MAPGEO file creation failed:', error.message);
}

// Test 7: Property assignments and type checking
console.log('\n7. Testing property assignments...');
try {
  const model = new MAPGEOModel();
  
  // Test all major properties
  model.name = 'TestModel';
  model.vertexBufferCount = 1;
  model.vertexDescriptionId = 0;
  model.vertexBufferIds = [0];
  model.vertexCount = 3;
  model.vertices = [];
  model.indexBufferId = 0;
  model.indexCount = 3;
  model.indices = [0, 1, 2];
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
  
  console.log('✓ All MAPGEOModel properties assigned successfully');
  
  // Test vertex element
  const element = new MAPGEOVertexElement();
  element.name = MAPGEOVertexElementName.Position;
  element.format = MAPGEOVertexElementFormat.XYZ_Float32;
  console.log('✓ MAPGEOVertexElement properties assigned successfully');
  
  // Test vertex description
  const description = new MAPGEOVertexDescription();
  description.usage = MAPGEOVertexUsage.Static;
  description.elements = [element];
  console.log('✓ MAPGEOVertexDescription properties assigned successfully');
  
} catch (error) {
  console.error('✗ Property assignment failed:', error.message);
}

// Test 8: Validate against Python API structure
console.log('\n8. Validating API structure compatibility...');
try {
  const mapgeo = new MAPGEO();
  
  // Check that all expected properties exist
  const expectedProperties = [
    'signature', 'version', 'textureOverrides', 'vertexDescriptions',
    'models', 'bucketGrids', 'planarReflectors'
  ];
  
  let allPropertiesExist = true;
  for (const prop of expectedProperties) {
    if (!(prop in mapgeo)) {
      console.log(`✗ Missing property: ${prop}`);
      allPropertiesExist = false;
    }
  }
  
  if (allPropertiesExist) {
    console.log('✓ All expected MAPGEO properties exist');
  }
  
  // Check methods
  const expectedMethods = ['read', 'write', 'toJSON'];
  let allMethodsExist = true;
  for (const method of expectedMethods) {
    if (typeof mapgeo[method] !== 'function') {
      console.log(`✗ Missing method: ${method}`);
      allMethodsExist = false;
    }
  }
  
  if (allMethodsExist) {
    console.log('✓ All expected MAPGEO methods exist');
  }
  
} catch (error) {
  console.error('✗ API structure validation failed:', error.message);
}

console.log('\n=== MAPGEO Validation Complete ===');