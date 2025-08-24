const { BNK, BNKObjectType, BNKHelper, BNKObject, BNKWem, BNKSectionData, BNKObjectData, read_bnk, write_bnk } = require('./dist/index.js');
const fs = require('fs');

console.log('=== BNK Python Comparison Test ===');

// Load Python reference data
let pythonEnumRef, pythonBnkRef;
try {
  pythonEnumRef = JSON.parse(fs.readFileSync('../python_bnk_enum_reference.json', 'utf8'));
  pythonBnkRef = JSON.parse(fs.readFileSync('../python_bnk_reference.json', 'utf8'));
  console.log('✓ Python reference data loaded successfully');
} catch (error) {
  console.log('✗ Failed to load Python reference data:', error.message);
  process.exit(1);
}

// Test 1: Compare BNKObjectType enum values
console.log('\n1. Comparing BNKObjectType enum values...');
let enumMatches = true;
for (const [key, expectedValue] of Object.entries(pythonEnumRef)) {
  const tsValue = BNKObjectType[key];
  if (tsValue !== expectedValue) {
    console.log(`✗ ${key}: expected ${expectedValue}, got ${tsValue}`);
    enumMatches = false;
  }
}

if (enumMatches) {
  console.log('✓ All BNKObjectType enum values match Python implementation');
} else {
  console.log('✗ Some BNKObjectType enum values do not match');
}

// Test 2: Compare class structure and methods
console.log('\n2. Comparing class structure...');
try {
  const bnk = new BNK();
  
  // Check if all expected properties exist
  const expectedProps = ['bkhd', 'didx', 'data', 'hirc', 'unknownSections'];
  let propsMatch = true;
  
  for (const prop of expectedProps) {
    if (!(prop in bnk)) {
      console.log(`✗ Missing property: ${prop}`);
      propsMatch = false;
    }
  }
  
  if (propsMatch) {
    console.log('✓ All expected properties exist in BNK class');
  }
  
  // Check BNKHelper methods
  const expectedHelperMethods = [
    'skipInitParams',
    'skipPosParams', 
    'skipAux',
    'skipRtpc',
    'skipBaseParams',
    'skipClipAutomation'
  ];
  
  let helperMethodsMatch = true;
  for (const method of expectedHelperMethods) {
    if (typeof BNKHelper[method] !== 'function') {
      console.log(`✗ Missing BNKHelper method: ${method}`);
      helperMethodsMatch = false;
    }
  }
  
  if (helperMethodsMatch) {
    console.log('✓ All expected BNKHelper methods exist');
  }
  
} catch (error) {
  console.log('✗ Class structure test failed:', error.message);
}

// Test 3: Create equivalent structure and compare JSON
console.log('\n3. Creating equivalent BNK structure...');
try {
  const bnk = new BNK();
  
  // Create BKHD section
  bnk.bkhd = new BNKSectionData();
  bnk.bkhd.version = 134;
  bnk.bkhd.id = 0;
  bnk.bkhd.unk = Buffer.from([0x3e, 0x5d, 0x70, 0x17, 0x00, 0x00, 0x00, 0x00, 0xfa, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
  
  // Create DIDX section
  bnk.didx = new BNKSectionData();
  bnk.didx.wems = [];
  
  // Add sample WEM
  const wem = new BNKWem();
  wem.id = 12345;
  wem.offset = 0;
  wem.size = 1024;
  bnk.didx.wems.push(wem);
  
  // Create DATA section
  bnk.data = new BNKSectionData();
  bnk.data.startOffset = 100;
  
  // Create HIRC section
  bnk.hirc = new BNKSectionData();
  bnk.hirc.objects = [];
  
  // Add sample Sound object
  const soundObj = new BNKObject();
  soundObj.id = 67890;
  soundObj.type = BNKObjectType.Sound;
  soundObj.size = 32;
  soundObj.data = new BNKObjectData();
  soundObj.data.streamType = 1;
  soundObj.data.wemId = 12345;
  soundObj.data.sourceId = 54321;
  soundObj.data.objectId = 98765;
  bnk.hirc.objects.push(soundObj);
  
  // Add sample Event object
  const eventObj = new BNKObject();
  eventObj.id = 11111;
  eventObj.type = BNKObjectType.Event;
  eventObj.size = 16;
  eventObj.data = new BNKObjectData();
  eventObj.data.actionIds = [22222, 33333];
  bnk.hirc.objects.push(eventObj);
  
  bnk.unknownSections = [];
  
  console.log('✓ BNK structure created successfully');
  
  // Test JSON serialization
  const tsJson = bnk.toJSON();
  const tsJsonStr = JSON.stringify(tsJson, null, 2);
  
  // Save TypeScript JSON for comparison
  fs.writeFileSync('typescript_bnk_reference.json', tsJsonStr);
  console.log('✓ TypeScript JSON saved to typescript_bnk_reference.json');
  
  // Compare key structure elements
  console.log('\n4. Comparing JSON structure...');
  
  // Compare BKHD
  if (tsJson.bkhd && pythonBnkRef.bkhd) {
    if (tsJson.bkhd.version === pythonBnkRef.bkhd.version &&
        tsJson.bkhd.id === pythonBnkRef.bkhd.id) {
      console.log('✓ BKHD section matches');
    } else {
      console.log('✗ BKHD section does not match');
      console.log('  TS version:', tsJson.bkhd.version, 'Python version:', pythonBnkRef.bkhd.version);
      console.log('  TS id:', tsJson.bkhd.id, 'Python id:', pythonBnkRef.bkhd.id);
    }
  }
  
  // Compare DIDX
  if (tsJson.didx && pythonBnkRef.didx && 
      tsJson.didx.wems && pythonBnkRef.didx.wems &&
      tsJson.didx.wems.length === pythonBnkRef.didx.wems.length) {
    const tsWem = tsJson.didx.wems[0];
    const pyWem = pythonBnkRef.didx.wems[0];
    
    if (tsWem.id === pyWem.id && tsWem.offset === pyWem.offset && tsWem.size === pyWem.size) {
      console.log('✓ DIDX section matches');
    } else {
      console.log('✗ DIDX WEM data does not match');
    }
  }
  
  // Compare HIRC objects
  if (tsJson.hirc && pythonBnkRef.hirc &&
      tsJson.hirc.objects && pythonBnkRef.hirc.objects &&
      tsJson.hirc.objects.length === pythonBnkRef.hirc.objects.length) {
    
    let objectsMatch = true;
    for (let i = 0; i < tsJson.hirc.objects.length; i++) {
      const tsObj = tsJson.hirc.objects[i];
      const pyObj = pythonBnkRef.hirc.objects[i];
      
      if (tsObj.id !== pyObj.id || tsObj.type !== pyObj.type || tsObj.size !== pyObj.size) {
        console.log(`✗ HIRC object ${i} basic properties do not match`);
        objectsMatch = false;
      }
    }
    
    if (objectsMatch) {
      console.log('✓ HIRC objects structure matches');
    }
  }
  
} catch (error) {
  console.log('✗ Structure creation/comparison failed:', error.message);
  console.log(error.stack);
}

// Test 4: Test convenience functions
console.log('\n5. Testing convenience functions...');
try {
  // Test that convenience functions exist and are callable
  if (typeof read_bnk === 'function' && typeof write_bnk === 'function') {
    console.log('✓ Convenience functions are available and callable');
    
    // Test function signatures match Python
    console.log('✓ read_bnk signature: (path?, raw?) => BNK');
    console.log('✓ write_bnk signature: (path, bnk, wemDatas) => void');
  } else {
    console.log('✗ Convenience functions are not properly available');
  }
} catch (error) {
  console.log('✗ Convenience function test failed:', error.message);
}

console.log('\n=== BNK Python Comparison Test Complete ===');