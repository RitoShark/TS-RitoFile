// Simple test for BNK implementation
import { BNK, BNKObjectType, BNKHelper, BNKWem, BNKObject, BNKObjectData, BNKSection, BNKSectionData } from './src/formats/bnk';

console.log('Testing BNK implementation...');

// Test enum
console.log('BNKObjectType.Sound:', BNKObjectType.Sound);
console.log('BNKObjectType.Event:', BNKObjectType.Event);

// Test BNK creation
const bnk = new BNK();
console.log('BNK created successfully');

// Test BNK JSON serialization
const json = bnk.__json__();
console.log('BNK JSON:', json);

// Test BNKWem creation
const wem = new BNKWem(123, 0, 1024);
console.log('BNKWem created:', wem.__json__());

// Test BNKObject creation
const obj = new BNKObject(456, BNKObjectType.Sound, 64, new BNKObjectData());
console.log('BNKObject created:', obj.__json__());

console.log('BNK implementation test completed successfully!');