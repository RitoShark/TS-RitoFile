const { BNK, BNKObjectType, BNKHelper, read_bnk, write_bnk } = require('./dist/index.js');
const fs = require('fs');

console.log('=== BNK Basic Functionality Test ===');

// Test 1: Class instantiation
console.log('\n1. Testing class instantiation...');
try {
  const bnk = new BNK();
  console.log('✓ BNK class instantiated successfully');
  console.log('✓ Properties initialized:', {
    bkhd: bnk.bkhd,
    didx: bnk.didx,
    data: bnk.data,
    hirc: bnk.hirc,
    unknownSections: bnk.unknownSections
  });
} catch (error) {
  console.log('✗ BNK instantiation failed:', error.message);
}

// Test 2: BNKObjectType enum
console.log('\n2. Testing BNKObjectType enum...');
try {
  console.log('✓ BNKObjectType values:');
  console.log('  Settings:', BNKObjectType.Settings);
  console.log('  Sound:', BNKObjectType.Sound);
  console.log('  Action:', BNKObjectType.Action);
  console.log('  Event:', BNKObjectType.Event);
  console.log('  RandomOrSequenceContainer:', BNKObjectType.RandomOrSequenceContainer);
  console.log('  MusicSegment:', BNKObjectType.MusicSegment);
  console.log('  MusicTrack:', BNKObjectType.MusicTrack);
  console.log('  AuxiliaryBus:', BNKObjectType.AuxiliaryBus);
  
  // Verify enum values match Python
  const expectedValues = {
    Settings: 1,
    Sound: 2,
    Action: 3,
    Event: 4,
    RandomOrSequenceContainer: 5,
    SwitchContainer: 6,
    ActorMixer: 7,
    AudioBus: 8,
    BlendContainer: 9,
    MusicSegment: 10,
    MusicTrack: 11,
    MusicSwitchContainer: 12,
    MusicPlaylistContainer: 13,
    Attenuation: 14,
    DialogueEvent: 15,
    MotionBus: 16,
    MotionFX: 17,
    Effect: 18,
    AuxiliaryBus: 19
  };
  
  let enumValid = true;
  for (const [key, expectedValue] of Object.entries(expectedValues)) {
    if (BNKObjectType[key] !== expectedValue) {
      console.log(`✗ ${key} should be ${expectedValue}, got ${BNKObjectType[key]}`);
      enumValid = false;
    }
  }
  
  if (enumValid) {
    console.log('✓ All BNKObjectType enum values match Python implementation');
  }
} catch (error) {
  console.log('✗ BNKObjectType enum test failed:', error.message);
}

// Test 3: BNKHelper methods
console.log('\n3. Testing BNKHelper methods...');
try {
  console.log('✓ BNKHelper methods available:');
  console.log('  skipInitParams:', typeof BNKHelper.skipInitParams);
  console.log('  skipPosParams:', typeof BNKHelper.skipPosParams);
  console.log('  skipAux:', typeof BNKHelper.skipAux);
  console.log('  skipRtpc:', typeof BNKHelper.skipRtpc);
  console.log('  skipBaseParams:', typeof BNKHelper.skipBaseParams);
  console.log('  skipClipAutomation:', typeof BNKHelper.skipClipAutomation);
  
  if (typeof BNKHelper.skipInitParams === 'function' &&
      typeof BNKHelper.skipPosParams === 'function' &&
      typeof BNKHelper.skipAux === 'function' &&
      typeof BNKHelper.skipRtpc === 'function' &&
      typeof BNKHelper.skipBaseParams === 'function' &&
      typeof BNKHelper.skipClipAutomation === 'function') {
    console.log('✓ All BNKHelper methods are functions');
  } else {
    console.log('✗ Some BNKHelper methods are not functions');
  }
} catch (error) {
  console.log('✗ BNKHelper test failed:', error.message);
}

// Test 4: Convenience functions
console.log('\n4. Testing convenience functions...');
try {
  console.log('✓ Convenience functions available:');
  console.log('  read_bnk:', typeof read_bnk);
  console.log('  write_bnk:', typeof write_bnk);
  
  if (typeof read_bnk === 'function' && typeof write_bnk === 'function') {
    console.log('✓ All convenience functions are available');
  } else {
    console.log('✗ Some convenience functions are missing');
  }
} catch (error) {
  console.log('✗ Convenience functions test failed:', error.message);
}

// Test 5: JSON serialization
console.log('\n5. Testing JSON serialization...');
try {
  const bnk = new BNK();
  const json = bnk.toJSON();
  console.log('✓ BNK JSON serialization works');
  console.log('✓ JSON structure:', Object.keys(json));
  
  // Test if JSON is valid
  const jsonString = JSON.stringify(json);
  const parsed = JSON.parse(jsonString);
  console.log('✓ JSON is valid and parseable');
} catch (error) {
  console.log('✗ JSON serialization test failed:', error.message);
}

console.log('\n=== BNK Basic Functionality Test Complete ===');