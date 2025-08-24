#!/usr/bin/env node
/**
 * Simple JSON encoder validation test
 */

const fs = require('fs');
const { RST } = require('./dist/formats/rst');
const { PRFEncoder, toJson } = require('./dist/core/json-encoder');

console.log('🚀 Starting JSON encoder validation...\n');

// Test 1: Basic JSON serialization
console.log('🧪 Test 1: Basic JSON serialization');
const testEntries = {
    "12345": "Hello World",
    "67890": "Test String", 
    "abcdef": "Another Entry",
    "test_key": "Test Value",
    "unicode_test": "Unicode: éñ中文🎮"
};

const rst = new RST(testEntries);
const jsonOutput = rst.toJSON();
console.log('TypeScript JSON output:', JSON.stringify(jsonOutput, null, 2));

// Load Python reference
try {
    const pythonReference = JSON.parse(fs.readFileSync('../python_reference.json', 'utf-8'));
    console.log('Python reference:', JSON.stringify(pythonReference, null, 2));
    
    // Compare key properties
    let matches = true;
    if (jsonOutput.version !== pythonReference.version) {
        console.error(`❌ Version mismatch: ${jsonOutput.version} vs ${pythonReference.version}`);
        matches = false;
    }
    if (jsonOutput.hash_bits !== pythonReference.hash_bits) {
        console.error(`❌ hash_bits mismatch: ${jsonOutput.hash_bits} vs ${pythonReference.hash_bits}`);
        matches = false;
    }
    if (jsonOutput.has_trenc !== pythonReference.has_trenc) {
        console.error(`❌ has_trenc mismatch: ${jsonOutput.has_trenc} vs ${pythonReference.has_trenc}`);
        matches = false;
    }
    
    if (matches) {
        console.log('✅ Basic JSON serialization matches Python');
    }
} catch (error) {
    console.error('❌ Could not load Python reference:', error.message);
}

console.log('\n🧪 Test 2: Buffer encoding');
const testBuffer = Buffer.from([0x48, 0x65, 0x6C, 0x6C, 0x6F]); // "Hello"
const bufferJson = PRFEncoder.stringify(testBuffer);
console.log('Buffer JSON:', bufferJson);

const expectedBufferJson = '"48 65 6C 6C 6F"';
if (bufferJson === expectedBufferJson) {
    console.log('✅ Buffer encoding matches Python format');
} else {
    console.error(`❌ Buffer encoding mismatch. Expected: ${expectedBufferJson}, Got: ${bufferJson}`);
}

console.log('\n🧪 Test 3: Nested structures with buffers');
const nestedObject = {
    simple: "string",
    buffer: Buffer.from([0x01, 0x02, 0x03]),
    nested: {
        inner: "value",
        innerBuffer: Buffer.from([0xAA, 0xBB, 0xCC])
    }
};

const nestedJson = PRFEncoder.stringify(nestedObject, 2);
console.log('Nested structure JSON:', nestedJson);

const parsed = JSON.parse(nestedJson);
let nestedMatches = true;
if (parsed.buffer !== "01 02 03") {
    console.error(`❌ Top-level buffer formatting incorrect: ${parsed.buffer}`);
    nestedMatches = false;
}
if (parsed.nested.innerBuffer !== "AA BB CC") {
    console.error(`❌ Nested buffer formatting incorrect: ${parsed.nested.innerBuffer}`);
    nestedMatches = false;
}

if (nestedMatches) {
    console.log('✅ Nested structures handled correctly');
}

console.log('\n🧪 Test 4: Convenience functions');
const jsonString = toJson(rst);
const convenienceParsed = JSON.parse(jsonString);

if (jsonString.includes('    ') && convenienceParsed.entries && convenienceParsed.entries.test_key === "Test Value") {
    console.log('✅ Convenience functions work correctly');
} else {
    console.error('❌ Convenience functions failed');
}

console.log('\n🎉 JSON encoder validation complete!');