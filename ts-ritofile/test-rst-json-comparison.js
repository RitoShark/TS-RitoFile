#!/usr/bin/env node
/**
 * Test RST JSON serialization against Python reference
 */

const fs = require('fs');
const { RST } = require('./dist/formats/rst');
const { PRFEncoder, toJson, writeJson } = require('./dist/core/json-encoder');

console.log('🚀 Testing RST JSON serialization against Python...\n');

// Test 1: Create RST with same data as Python reference
console.log('🧪 Test 1: RST JSON serialization');
const testEntries = {
    "12345": "Hello World",
    "67890": "Test String", 
    "abcdef": "Another Entry",
    "test_key": "Test Value",
    "unicode_test": "Unicode: éñ中文🎮"
};

const rst = new RST(testEntries);

// Test toJSON method directly
const directJson = rst.toJSON();
console.log('Direct toJSON result:', JSON.stringify(directJson, null, 2));

// Test PRFEncoder.stringify
const prfJson = PRFEncoder.stringify(rst, 2);
console.log('PRFEncoder.stringify result:', prfJson);

// Test toJson convenience function
const convenienceJson = toJson(rst);
console.log('toJson convenience function result:', convenienceJson);

// Load Python reference and compare
try {
    const pythonReference = JSON.parse(fs.readFileSync('../python_reference.json', 'utf-8'));
    
    // Compare all three methods with Python reference
    const directParsed = JSON.parse(JSON.stringify(directJson));
    const prfParsed = JSON.parse(prfJson);
    const convenienceParsed = JSON.parse(convenienceJson);
    
    let allMatch = true;
    
    // Check direct toJSON
    if (JSON.stringify(directParsed) !== JSON.stringify(pythonReference)) {
        console.error('❌ Direct toJSON does not match Python reference');
        allMatch = false;
    } else {
        console.log('✅ Direct toJSON matches Python reference');
    }
    
    // Check PRFEncoder.stringify
    if (JSON.stringify(prfParsed) !== JSON.stringify(pythonReference)) {
        console.error('❌ PRFEncoder.stringify does not match Python reference');
        allMatch = false;
    } else {
        console.log('✅ PRFEncoder.stringify matches Python reference');
    }
    
    // Check convenience function
    if (JSON.stringify(convenienceParsed) !== JSON.stringify(pythonReference)) {
        console.error('❌ toJson convenience function does not match Python reference');
        allMatch = false;
    } else {
        console.log('✅ toJson convenience function matches Python reference');
    }
    
    if (allMatch) {
        console.log('🎉 All JSON serialization methods match Python reference!');
    }
    
} catch (error) {
    console.error('❌ Could not load Python reference:', error.message);
}

// Test 2: writeJson function
console.log('\n🧪 Test 2: writeJson function');
try {
    writeJson('test-output.json', rst);
    const writtenContent = fs.readFileSync('test-output.json', 'utf-8');
    const writtenParsed = JSON.parse(writtenContent);
    
    const pythonReference = JSON.parse(fs.readFileSync('../python_reference.json', 'utf-8'));
    
    if (JSON.stringify(writtenParsed) === JSON.stringify(pythonReference)) {
        console.log('✅ writeJson function produces correct output');
    } else {
        console.error('❌ writeJson function output does not match Python reference');
    }
    
    // Clean up
    fs.unlinkSync('test-output.json');
    
} catch (error) {
    console.error('❌ writeJson test failed:', error.message);
}

console.log('\n🎉 RST JSON comparison testing complete!');