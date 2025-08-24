#!/usr/bin/env node
/**
 * Test JSON methods (__json__ and toJSON) handling
 */

const { PRFEncoder } = require('./dist/core/json-encoder');

console.log('🚀 Testing JSON methods handling...\n');

// Test 1: Object with toJSON method
console.log('🧪 Test 1: Object with toJSON method');
const objWithToJSON = {
    data: "test",
    buffer: Buffer.from([0x12, 0x34]),
    toJSON() {
        return {
            serialized: this.data,
            bufferHex: this.buffer
        };
    }
};

const json1 = PRFEncoder.stringify(objWithToJSON);
console.log('toJSON result:', json1);
const parsed1 = JSON.parse(json1);

if (parsed1.bufferHex === "12 34" && parsed1.serialized === "test") {
    console.log('✅ toJSON method handled correctly');
} else {
    console.error('❌ toJSON method failed');
    console.error('Expected bufferHex: "12 34", got:', parsed1.bufferHex);
    console.error('Expected serialized: "test", got:', parsed1.serialized);
}

// Test 2: Object with __json__ method (Python style)
console.log('\n🧪 Test 2: Object with __json__ method');
const objWithPythonJson = {
    data: "test",
    buffer: Buffer.from([0x56, 0x78]),
    __json__() {
        return {
            pythonStyle: this.data,
            bufferData: this.buffer
        };
    }
};

const json2 = PRFEncoder.stringify(objWithPythonJson);
console.log('__json__ result:', json2);
const parsed2 = JSON.parse(json2);

if (parsed2.bufferData === "56 78" && parsed2.pythonStyle === "test") {
    console.log('✅ __json__ method handled correctly');
} else {
    console.error('❌ __json__ method failed');
    console.error('Expected bufferData: "56 78", got:', parsed2.bufferData);
    console.error('Expected pythonStyle: "test", got:', parsed2.pythonStyle);
}

// Test 3: Nested objects with JSON methods
console.log('\n🧪 Test 3: Nested objects with JSON methods');
const nestedWithMethods = {
    outer: "value",
    inner: {
        data: Buffer.from([0xAB, 0xCD]),
        toJSON() {
            return {
                converted: "inner",
                hex: this.data
            };
        }
    }
};

const json3 = PRFEncoder.stringify(nestedWithMethods);
console.log('Nested with methods result:', json3);
const parsed3 = JSON.parse(json3);

if (parsed3.inner.hex === "AB CD" && parsed3.inner.converted === "inner") {
    console.log('✅ Nested objects with JSON methods handled correctly');
} else {
    console.error('❌ Nested objects with JSON methods failed');
    console.error('Expected inner.hex: "AB CD", got:', parsed3.inner.hex);
    console.error('Expected inner.converted: "inner", got:', parsed3.inner.converted);
}

// Test 4: Array with objects containing JSON methods
console.log('\n🧪 Test 4: Array with objects containing JSON methods');
const arrayWithMethods = [
    "string",
    {
        value: Buffer.from([0xFF, 0xEE]),
        __json__() {
            return {
                arrayItem: this.value
            };
        }
    },
    Buffer.from([0x11, 0x22])
];

const json4 = PRFEncoder.stringify(arrayWithMethods);
console.log('Array with methods result:', json4);
const parsed4 = JSON.parse(json4);

if (parsed4[1].arrayItem === "FF EE" && parsed4[2] === "11 22") {
    console.log('✅ Array with objects containing JSON methods handled correctly');
} else {
    console.error('❌ Array with objects containing JSON methods failed');
    console.error('Expected [1].arrayItem: "FF EE", got:', parsed4[1].arrayItem);
    console.error('Expected [2]: "11 22", got:', parsed4[2]);
}

console.log('\n🎉 JSON methods testing complete!');