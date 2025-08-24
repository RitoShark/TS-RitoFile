const { BNK, BNKObjectType, BNKHelper, BNKObject, BNKWem, BNKSectionData, BNKObjectData, BNKSection, read_bnk, write_bnk } = require('./dist/index.js');
const fs = require('fs');

console.log('=== BNK Comprehensive Validation Test ===');

// Test 1: Edge cases and error handling
console.log('\n1. Testing edge cases and error handling...');

try {
  // Test empty BNK creation
  const emptyBnk = new BNK();
  console.log('✓ Empty BNK creation works');
  
  // Test BNK with all parameters
  const fullBnk = new BNK(
    new BNKSectionData(),
    new BNKSectionData(), 
    new BNKSectionData(),
    new BNKSectionData(),
    []
  );
  console.log('✓ BNK creation with all parameters works');
  
  // Test BNKWem creation
  const wem1 = new BNKWem();
  const wem2 = new BNKWem(123, 456, 789);
  console.log('✓ BNKWem creation works with and without parameters');
  
  // Test BNKObject creation
  const obj1 = new BNKObject();
  const obj2 = new BNKObject(1, BNKObjectType.Sound, 32, new BNKObjectData());
  console.log('✓ BNKObject creation works with and without parameters');
  
  // Test BNKSection creation
  const section1 = new BNKSection();
  const section2 = new BNKSection('TEST', 100, new BNKSectionData());
  console.log('✓ BNKSection creation works with and without parameters');
  
} catch (error) {
  console.log('✗ Edge case test failed:', error.message);
}

// Test 2: JSON serialization edge cases
console.log('\n2. Testing JSON serialization edge cases...');

try {
  // Test empty objects
  const emptyWem = new BNKWem();
  const emptyWemJson = emptyWem.toJSON();
  console.log('✓ Empty BNKWem JSON serialization:', emptyWemJson);
  
  const emptyObj = new BNKObject();
  const emptyObjJson = emptyObj.toJSON();
  console.log('✓ Empty BNKObject JSON serialization:', emptyObjJson);
  
  const emptyData = new BNKObjectData();
  const emptyDataJson = emptyData.toJSON();
  console.log('✓ Empty BNKObjectData JSON serialization:', emptyDataJson);
  
  // Test with custom properties
  const customData = new BNKObjectData();
  customData.customProp1 = 'test';
  customData.customProp2 = 42;
  customData.customProp3 = [1, 2, 3];
  const customDataJson = customData.toJSON();
  console.log('✓ Custom BNKObjectData JSON serialization:', customDataJson);
  
} catch (error) {
  console.log('✗ JSON serialization edge case test failed:', error.message);
}

// Test 3: BNKObjectType enum completeness
console.log('\n3. Testing BNKObjectType enum completeness...');

try {
  const expectedTypes = [
    'Settings', 'Sound', 'Action', 'Event', 'RandomOrSequenceContainer',
    'SwitchContainer', 'ActorMixer', 'AudioBus', 'BlendContainer',
    'MusicSegment', 'MusicTrack', 'MusicSwitchContainer', 'MusicPlaylistContainer',
    'Attenuation', 'DialogueEvent', 'MotionBus', 'MotionFX', 'Effect', 'AuxiliaryBus'
  ];
  
  let allTypesPresent = true;
  for (const type of expectedTypes) {
    if (!(type in BNKObjectType)) {
      console.log(`✗ Missing BNKObjectType: ${type}`);
      allTypesPresent = false;
    }
  }
  
  if (allTypesPresent) {
    console.log('✓ All expected BNKObjectType values are present');
  }
  
  // Test enum value ranges
  const enumValues = Object.values(BNKObjectType).filter(v => typeof v === 'number');
  const minValue = Math.min(...enumValues);
  const maxValue = Math.max(...enumValues);
  
  if (minValue === 1 && maxValue === 19) {
    console.log('✓ BNKObjectType enum values are in expected range (1-19)');
  } else {
    console.log(`✗ BNKObjectType enum values out of range: ${minValue}-${maxValue}, expected 1-19`);
  }
  
} catch (error) {
  console.log('✗ BNKObjectType enum test failed:', error.message);
}

// Test 4: BNKHelper method signatures
console.log('\n4. Testing BNKHelper method signatures...');

try {
  // Test that all methods are static and callable
  const helperMethods = [
    'skipInitParams',
    'skipPosParams',
    'skipAux', 
    'skipRtpc',
    'skipBaseParams',
    'skipClipAutomation'
  ];
  
  for (const method of helperMethods) {
    if (typeof BNKHelper[method] === 'function') {
      console.log(`✓ BNKHelper.${method} is a function`);
    } else {
      console.log(`✗ BNKHelper.${method} is not a function`);
    }
  }
  
} catch (error) {
  console.log('✗ BNKHelper method signature test failed:', error.message);
}

// Test 5: Complex object structure validation
console.log('\n5. Testing complex object structure validation...');

try {
  const bnk = new BNK();
  
  // Create complex HIRC structure with multiple object types
  bnk.hirc = new BNKSectionData();
  bnk.hirc.objects = [];
  
  // Add various object types
  const objectTypes = [
    BNKObjectType.Sound,
    BNKObjectType.Action,
    BNKObjectType.Event,
    BNKObjectType.RandomOrSequenceContainer,
    BNKObjectType.MusicSegment,
    BNKObjectType.MusicTrack
  ];
  
  for (let i = 0; i < objectTypes.length; i++) {
    const obj = new BNKObject();
    obj.id = 1000 + i;
    obj.type = objectTypes[i];
    obj.size = 32 + i * 8;
    obj.data = new BNKObjectData();
    
    // Add type-specific data
    switch (obj.type) {
      case BNKObjectType.Sound:
        obj.data.streamType = 1;
        obj.data.wemId = 2000 + i;
        obj.data.sourceId = 3000 + i;
        obj.data.objectId = 4000 + i;
        break;
      case BNKObjectType.Action:
        obj.data.scope = 1;
        obj.data.type = 25;
        obj.data.switchGroupId = 5000 + i;
        obj.data.switchId = 6000 + i;
        break;
      case BNKObjectType.Event:
        obj.data.actionIds = [7000 + i, 8000 + i];
        break;
      case BNKObjectType.RandomOrSequenceContainer:
        obj.data.switchContainerId = 9000 + i;
        obj.data.soundIds = [10000 + i, 11000 + i];
        break;
      case BNKObjectType.MusicSegment:
        obj.data.musicSwitchId = 12000 + i;
        obj.data.soundId = 13000 + i;
        obj.data.musicTrackIds = [14000 + i];
        break;
      case BNKObjectType.MusicTrack:
        obj.data.trackCount = 2;
        obj.data.wemIds = [15000 + i, 16000 + i];
        obj.data.parentId = 17000 + i;
        obj.data.hasSwitchIds = true;
        obj.data.switchGroupId = 18000 + i;
        obj.data.switchIds = [19000 + i, 20000 + i];
        break;
    }
    
    bnk.hirc.objects.push(obj);
  }
  
  // Test JSON serialization of complex structure
  const complexJson = bnk.toJSON();
  const complexJsonStr = JSON.stringify(complexJson, null, 2);
  
  if (complexJson.hirc && complexJson.hirc.objects && complexJson.hirc.objects.length === objectTypes.length) {
    console.log('✓ Complex HIRC structure created and serialized successfully');
    console.log(`✓ Created ${complexJson.hirc.objects.length} objects of different types`);
    
    // Verify each object has expected properties
    let allObjectsValid = true;
    for (let i = 0; i < complexJson.hirc.objects.length; i++) {
      const obj = complexJson.hirc.objects[i];
      if (!obj.id || !obj.type || !obj.size || !obj.data) {
        console.log(`✗ Object ${i} missing required properties`);
        allObjectsValid = false;
      }
    }
    
    if (allObjectsValid) {
      console.log('✓ All objects have required properties');
    }
    
  } else {
    console.log('✗ Complex structure creation failed');
  }
  
} catch (error) {
  console.log('✗ Complex object structure test failed:', error.message);
}

// Test 6: Memory and performance validation
console.log('\n6. Testing memory and performance...');

try {
  const startTime = Date.now();
  
  // Create many objects to test memory usage
  const manyObjects = [];
  for (let i = 0; i < 1000; i++) {
    const bnk = new BNK();
    bnk.hirc = new BNKSectionData();
    bnk.hirc.objects = [];
    
    for (let j = 0; j < 10; j++) {
      const obj = new BNKObject();
      obj.id = i * 10 + j;
      obj.type = BNKObjectType.Sound;
      obj.size = 32;
      obj.data = new BNKObjectData();
      obj.data.wemId = i * 10 + j;
      bnk.hirc.objects.push(obj);
    }
    
    manyObjects.push(bnk);
  }
  
  const endTime = Date.now();
  const duration = endTime - startTime;
  
  console.log(`✓ Created 1000 BNK objects with 10 HIRC objects each in ${duration}ms`);
  
  if (duration < 5000) { // Should complete in under 5 seconds
    console.log('✓ Performance is acceptable');
  } else {
    console.log('⚠ Performance may be slow');
  }
  
  // Test JSON serialization performance
  const jsonStartTime = Date.now();
  const sampleBnk = manyObjects[0];
  const json = sampleBnk.toJSON();
  const jsonEndTime = Date.now();
  const jsonDuration = jsonEndTime - jsonStartTime;
  
  console.log(`✓ JSON serialization completed in ${jsonDuration}ms`);
  
} catch (error) {
  console.log('✗ Memory/performance test failed:', error.message);
}

console.log('\n=== BNK Comprehensive Validation Test Complete ===');