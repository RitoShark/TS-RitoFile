#!/usr/bin/env node
/**
 * Test Uint8Array handling in PRFEncoder
 */

const { PRFEncoder } = require('./dist/core/json-encoder');

console.log('🚀 Testing Uint8Array handling...\n');

// Test 1: Basic Uint8Array
console.log('🧪 Test 1: Basic Uint8Array');
const testUint8Array = new Uint8Array([0x48, 0x65, 0x6C, 0x6C, 0x6F]);
const uint8Json = PRFEncoder.stringify(testUint8Array);
console.log('Uint8Array JSON:', uint8Json);

const expectedJson = '"48 65 6C 6C 6F"';
if (uint8Json === expectedJson) {
    console.log('✅ Uint8Array encoding matches expected format');
} else {
    console.error(`❌ Uint8Array encoding mismatch. Expected: ${expectedJson}, Got: ${uint8Json}`);
}

// Test 2: Uint8Array in nested structure
console.log('\n🧪 Test 2: Uint8Array in nested structure');
const nestedWithUint8 = {
    data: "test",
    bytes: new Uint8Array([0xAA, 0xBB, 0xCC, 0xDD]),
    nested: {
        moreBytes: new Uint8Array([0x11, 0x22])
    }
};

const nestedJson = PRFEncoder.stringify(nestedWithUint8, 2);
console.log('Nested Uint8Array JSON:', nestedJson);

const parsed = JSON.parse(nestedJson);
if (parsed.bytes === "AA BB CC DD" && parsed.nested.moreBytes === "11 22") {
    console.log('✅ Nested Uint8Array handled correctly');
} else {
    console.error('❌ Nested Uint8Array failed');
    console.error('Expected bytes: "AA BB CC DD", got:', parsed.bytes);
    console.error('Expected nested.moreBytes: "11 22", got:', parsed.nested.moreBytes);
}

// Test 3: Array containing Uint8Arrays
console.log('\n🧪 Test 3: Array containing Uint8Arrays');
const arrayWithUint8 = [
    "string",
    new Uint8Array([0xFF, 0xEE]),
    Buffer.from([0x33, 0x44]),
    new Uint8Array([0x55, 0x66])
];

const arrayJson = PRFEncoder.stringify(arrayWithUint8);
console.log('Array with Uint8Array JSON:', arrayJson);

const arrayParsed = JSON.parse(arrayJson);
if (arrayParsed[1] === "FF EE" && arrayParsed[2] === "33 44" && arrayParsed[3] === "55 66") {
    console.log('✅ Array with Uint8Arrays handled correctly');
} else {
    console.error('❌ Array with Uint8Arrays failed');
    console.error('Expected [1]: "FF EE", got:', arrayParsed[1]);
    console.error('Expected [2]: "33 44", got:', arrayParsed[2]);
    console.error('Expected [3]: "55 66", got:', arrayParsed[3]);
}

console.log('\n🎉 Uint8Array testing complete!');