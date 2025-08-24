#!/usr/bin/env node

function debugFNV1a(s) {
  console.log(`Debugging TS FNV1a for "${s}"`);
  
  let h = 0x811c9dc5;
  console.log(`Initial hash: 0x${h.toString(16).padStart(8, '0')}`);
  
  const bytes = Buffer.from(s.toLowerCase(), 'ascii');
  console.log(`Bytes: [${Array.from(bytes).join(', ')}]`);
  
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    console.log(`  Byte ${i}: ${b} (0x${b.toString(16).padStart(2, '0')}) '${String.fromCharCode(b)}'`);
    
    const oldH = h;
    h = (h ^ b) * 0x01000193;
    console.log(`    ${oldH.toString(16).padStart(8, '0')} ^ ${b} = ${(oldH ^ b).toString(16).padStart(8, '0')}`);
    console.log(`    ${(oldH ^ b).toString(16).padStart(8, '0')} * 01000193 = ${((oldH ^ b) * 0x01000193).toString(16).padStart(16, '0')}`);
    
    h = h >>> 0; // Keep as unsigned 32-bit
    console.log(`    Result after >>> 0: 0x${h.toString(16).padStart(8, '0')}`);
  }
  
  console.log(`Final hash: 0x${h.toString(16).padStart(8, '0')}`);
  return h;
}

// Test with "test"
debugFNV1a("test");
console.log('\n' + '='.repeat(50));

// Test with "a"
debugFNV1a("a");
console.log('\n' + '='.repeat(50));

// Test with "special!@#$%^&*()"
debugFNV1a("special!@#$%^&*()");