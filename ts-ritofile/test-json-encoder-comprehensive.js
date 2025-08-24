#!/usr/bin/env node
/**
 * Comprehensive JSON encoder validation test
 * Validates all requirements from task 4.1:
 * - Compare JSON output with Python PRFEncoder for all supported types
 * - Test serialization of complex objects and nested structures  
 * - Verify byte array formatting matches Python hex output
 */

const fs = require('fs');
const { RST } = require('./dist/formats/rst');
const { PRFEncoder, toJson, writeJson } = require('./dist/core/json-encoder');

console.log('🚀 Comprehensive JSON Encoder Validation\n');
console.log('Testing Requirements 6.1, 6.2, 6.3 from task 4.1\n');

let testsPassed = 0;
let testsFailed = 0;

function runTest(testName, testFn) {
    console.log(`🧪 ${testName}`);
    try {
        const result = testFn();
        if (result) {
            console.log(`✅ ${testName} PASSED`);
            testsPassed++;
        } else {
            console.log(`❌ ${testName} FAILED`);
            testsFailed++;
        }
    } catch (error) {
        console.log(`❌ ${testName} FAILED with error: ${error.message}`);
        testsFailed++;
    }
    console.log('');
}

// Test 1: Compare JSON output with Python PRFEncoder for all supported types
runTest('JSON output comparison with Python PRFEncoder', () => {
    const testEntries = {
        "12345": "Hello World",
        "67890": "Test String", 
        "abcdef": "Another Entry",
        "test_key": "Test Value",
        "unicode_test": "Unicode: éñ中文🎮"
    };
    
    const rst = new RST(testEntries);
    const tsOutput = rst.toJSON();
    
    const pythonReference = JSON.parse(fs.readFileSync('../python_reference.json', 'utf-8'));
    
    // Deep comparison
    const tsJson = JSON.stringify(tsOutput);
    const pyJson = JSON.stringify(pythonReference);
    
    if (tsJson === pyJson) {
        console.log('  ✓ TypeScript JSON output matches Python PRFEncoder exactly');
        return true;
    } else {
        console.log('  ✗ JSON outputs do not match');
        console.log('  TypeScript:', tsJson);
        console.log('  Python:', pyJson);
        return false;
    }
});

// Test 2: Test serialization of complex objects and nested structures
runTest('Complex objects and nested structures serialization', () => {
    const complexObject = {
        // Primitive types
        string: "test string",
        number: 42,
        boolean: true,
        nullValue: null,
        
        // Buffer/byte arrays
        buffer: Buffer.from([0x01, 0x02, 0x03, 0x04]),
        uint8Array: new Uint8Array([0xAA, 0xBB, 0xCC]),
        
        // Nested objects
        nested: {
            innerString: "inner value",
            innerBuffer: Buffer.from([0xFF, 0xEE, 0xDD]),
            deepNested: {
                value: "deep",
                bytes: new Uint8Array([0x11, 0x22])
            }
        },
        
        // Arrays
        simpleArray: ["a", "b", "c"],
        mixedArray: [
            "string",
            42,
            Buffer.from([0x33, 0x44]),
            { key: "value", data: new Uint8Array([0x55, 0x66]) }
        ],
        
        // Object with custom JSON method
        customJson: {
            data: Buffer.from([0x77, 0x88]),
            toJSON() {
                return {
                    converted: "custom",
                    hex: this.data
                };
            }
        },
        
        // Object with Python-style __json__ method
        pythonStyle: {
            info: "python style",
            bytes: Buffer.from([0x99, 0xAA]),
            __json__() {
                return {
                    pythonConverted: this.info,
                    hexData: this.bytes
                };
            }
        }
    };
    
    const json = PRFEncoder.stringify(complexObject, 2);
    const parsed = JSON.parse(json);
    
    // Verify all transformations
    let allCorrect = true;
    
    // Check buffer formatting
    if (parsed.buffer !== "01 02 03 04") {
        console.log('  ✗ Buffer formatting incorrect:', parsed.buffer);
        allCorrect = false;
    }
    
    if (parsed.uint8Array !== "AA BB CC") {
        console.log('  ✗ Uint8Array formatting incorrect:', parsed.uint8Array);
        allCorrect = false;
    }
    
    // Check nested buffer formatting
    if (parsed.nested.innerBuffer !== "FF EE DD") {
        console.log('  ✗ Nested buffer formatting incorrect:', parsed.nested.innerBuffer);
        allCorrect = false;
    }
    
    if (parsed.nested.deepNested.bytes !== "11 22") {
        console.log('  ✗ Deep nested bytes formatting incorrect:', parsed.nested.deepNested.bytes);
        allCorrect = false;
    }
    
    // Check array buffer formatting
    if (parsed.mixedArray[2] !== "33 44") {
        console.log('  ✗ Array buffer formatting incorrect:', parsed.mixedArray[2]);
        allCorrect = false;
    }
    
    if (parsed.mixedArray[3].data !== "55 66") {
        console.log('  ✗ Array object buffer formatting incorrect:', parsed.mixedArray[3].data);
        allCorrect = false;
    }
    
    // Check custom JSON methods
    if (parsed.customJson.hex !== "77 88") {
        console.log('  ✗ Custom toJSON buffer formatting incorrect:', parsed.customJson.hex);
        allCorrect = false;
    }
    
    if (parsed.pythonStyle.hexData !== "99 AA") {
        console.log('  ✗ Python-style __json__ buffer formatting incorrect:', parsed.pythonStyle.hexData);
        allCorrect = false;
    }
    
    if (allCorrect) {
        console.log('  ✓ All complex object serialization correct');
        console.log('  ✓ Nested structures handled properly');
        console.log('  ✓ Custom JSON methods processed correctly');
    }
    
    return allCorrect;
});

// Test 3: Verify byte array formatting matches Python hex output
runTest('Byte array formatting matches Python hex output', () => {
    // Test various byte patterns
    const testCases = [
        { bytes: [0x00], expected: "00" },
        { bytes: [0xFF], expected: "FF" },
        { bytes: [0x01, 0x23, 0x45, 0x67, 0x89, 0xAB, 0xCD, 0xEF], expected: "01 23 45 67 89 AB CD EF" },
        { bytes: [0x48, 0x65, 0x6C, 0x6C, 0x6F], expected: "48 65 6C 6C 6F" }, // "Hello"
        { bytes: [], expected: "" }
    ];
    
    let allCorrect = true;
    
    for (const testCase of testCases) {
        // Test Buffer
        const buffer = Buffer.from(testCase.bytes);
        const bufferJson = PRFEncoder.stringify(buffer);
        const expectedJson = `"${testCase.expected}"`;
        
        if (bufferJson !== expectedJson) {
            console.log(`  ✗ Buffer formatting mismatch for [${testCase.bytes.map(b => '0x' + b.toString(16).toUpperCase()).join(', ')}]`);
            console.log(`    Expected: ${expectedJson}, Got: ${bufferJson}`);
            allCorrect = false;
        }
        
        // Test Uint8Array
        const uint8Array = new Uint8Array(testCase.bytes);
        const uint8Json = PRFEncoder.stringify(uint8Array);
        
        if (uint8Json !== expectedJson) {
            console.log(`  ✗ Uint8Array formatting mismatch for [${testCase.bytes.map(b => '0x' + b.toString(16).toUpperCase()).join(', ')}]`);
            console.log(`    Expected: ${expectedJson}, Got: ${uint8Json}`);
            allCorrect = false;
        }
    }
    
    if (allCorrect) {
        console.log('  ✓ All byte array formatting matches Python hex output format');
        console.log('  ✓ Space-separated uppercase hex format confirmed');
        console.log('  ✓ Both Buffer and Uint8Array handled identically');
    }
    
    return allCorrect;
});

// Test 4: Convenience functions validation
runTest('Convenience functions validation', () => {
    const rst = new RST({ "test": "value" });
    
    // Test toJson function
    const jsonString = toJson(rst);
    const parsed = JSON.parse(jsonString);
    
    let correct = true;
    
    // Check indentation (should be 4 spaces)
    if (!jsonString.includes('    ')) {
        console.log('  ✗ toJson should use 4-space indentation');
        correct = false;
    }
    
    // Check structure
    if (!parsed.entries || parsed.entries.test !== "value") {
        console.log('  ✗ toJson structure incorrect');
        correct = false;
    }
    
    // Test writeJson function
    try {
        writeJson('test-convenience.json', rst);
        const writtenContent = fs.readFileSync('test-convenience.json', 'utf-8');
        const writtenParsed = JSON.parse(writtenContent);
        
        if (JSON.stringify(writtenParsed) !== JSON.stringify(parsed)) {
            console.log('  ✗ writeJson output differs from toJson');
            correct = false;
        }
        
        // Clean up
        fs.unlinkSync('test-convenience.json');
        
    } catch (error) {
        console.log('  ✗ writeJson failed:', error.message);
        correct = false;
    }
    
    if (correct) {
        console.log('  ✓ toJson function works correctly');
        console.log('  ✓ writeJson function works correctly');
        console.log('  ✓ Both functions produce consistent output');
    }
    
    return correct;
});

// Final results
console.log('📊 FINAL RESULTS');
console.log(`✅ Tests Passed: ${testsPassed}`);
console.log(`❌ Tests Failed: ${testsFailed}`);
console.log(`📈 Success Rate: ${Math.round((testsPassed / (testsPassed + testsFailed)) * 100)}%`);

if (testsFailed === 0) {
    console.log('\n🎉 ALL JSON ENCODER VALIDATION TESTS PASSED!');
    console.log('✅ Requirements 6.1, 6.2, 6.3 fully satisfied');
    console.log('✅ JSON encoding is 1:1 compatible with Python PRFEncoder');
    process.exit(0);
} else {
    console.log('\n💥 Some tests failed. JSON encoder needs fixes.');
    process.exit(1);
}