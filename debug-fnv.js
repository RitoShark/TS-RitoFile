#!/usr/bin/env node

const { FNV1a } = require('./ts-ritofile/dist/index.js');

// Debug FNV1a step by step for "test"
function debugFNV1a(s) {
  console.log(`Debugging FNV1a for "${s}"`);
  
  let h = 0x811c9dc5;
  console.log(`Initial hash: 0x${h.toString(16)}`);
  
  const bytes = Buffer.from(s, 'ascii');
  console.log(`Bytes: [${Array.from(bytes).join(', ')}]`);
  
  for (let i = 0; i < bytes.length; i++) {
    let b = bytes[i];
    console.log(`  Byte ${i}: ${b} (0x${b.toString(16)}) '${String.fromCharCode(b)}'`);
    
    // Convert to lowercase if it's an uppercase ASCII letter
    if (b >= 65 && b <= 90) {
      b += 32;
      console.log(`    Lowercased to: ${b} (0x${b.toString(16)}) '${String.fromCharCode(b)}'`);
    }
    
    const oldH = h;
    h = ((h ^ b) * 0x01000193) % 0x100000000;
    console.log(`    ${oldH.toString(16)} ^ ${b} = ${(oldH ^ b).toString(16)}`);
    console.log(`    ${(oldH ^ b).toString(16)} * 01000193 = ${((oldH ^ b) * 0x01000193).toString(16)}`);
    console.log(`    Result: 0x${h.toString(16)}`);
  }
  
  console.log(`Final hash: 0x${h.toString(16)}`);
  return h;
}

// Test with "test"
const result = debugFNV1a("test");
const tsResult = FNV1a("test");
console.log(`\nTS Function result: 0x${tsResult.toString(16)}`);
console.log(`Debug result: 0x${result.toString(16)}`);
console.log(`Python expected: 0xafd071e5`);

// Test with "a"
console.log('\n' + '='.repeat(50));
debugFNV1a("a");
console.log(`TS Function result for "a": 0x${FNV1a("a").toString(16)}`);
console.log(`Python expected for "a": 0xe40c292c`);