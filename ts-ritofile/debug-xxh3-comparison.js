const { xxh3_64_intdigest } = require('./dist/index');

const testStrings = [
    "test_string",
    "hello", 
    "world",
    "abcdef",
    "test_key",
    "unicode_test"
];

console.log("TypeScript xxHash3 results:");
for (const s of testStrings) {
    const hashVal = xxh3_64_intdigest(s.toLowerCase());
    console.log(`xxh3_64_intdigest("${s.toLowerCase()}") = ${hashVal}`);
}