#!/usr/bin/env node

const { FNV1, FNV1a, Elf, wad_name_to_hex } = require('./ts-ritofile/dist/index.js');

// Python reference outputs
const pythonOutputs = {
  FNV1: {
    "test": "bc2c0be9",
    "Test": "bc2c0be9", 
    "TEST": "bc2c0be9",
    "hello_world": "585cb2f6",
    "file.bin": "88c55a92",
    "Characters/Aatrox/Skins/Base/Aatrox.skl": "52192f0c",
    "": "811c9dc5",
    "a": "050c5d7e",
    "123": "72d607bb",
    "special!@#$%^&*()": "a5e7a804"
  },
  FNV1a: {
    "test": "afd071e5",
    "Test": "afd071e5",
    "TEST": "afd071e5", 
    "hello_world": "e6c136a8",
    "file.bin": "c8beb854",
    "Characters/Aatrox/Skins/Base/Aatrox.skl": "adfc9e6e",
    "": "811c9dc5",
    "a": "e40c292c",
    "123": "7238631b",
    "special!@#$%^&*()": "bb96a046"
  },
  Elf: {
    "test": "0007aca4",
    "Test": "0007aca4",
    "TEST": "0007aca4",
    "hello_world": "0504ac14", 
    "file.bin": "00284e2e",
    "Characters/Aatrox/Skins/Base/Aatrox.skl": "08d3abac",
    "": "00000000",
    "a": "00000061",
    "123": "00003453",
    "special!@#$%^&*()": "09b4b569"
  },
  wad_hash: {
    "test": "4fdcca5ddb678139",
    "Test": "4fdcca5ddb678139",
    "TEST": "4fdcca5ddb678139",
    "hello_world": "4e7a8d42dfb0a0e9",
    "file.bin": "1a5f86458720cd13", 
    "Characters/Aatrox/Skins/Base/Aatrox.skl": "7b9d1f6bc5481e50",
    "": "ef46db3751d8e999",
    "a": "d24ec4f1a98c6e5b",
    "123": "3c697d223fa7e885",
    "special!@#$%^&*()": "5744c365ed2b6504"
  }
};

const testCases = [
  'test', 'Test', 'TEST', 'hello_world', 'file.bin',
  'Characters/Aatrox/Skins/Base/Aatrox.skl', '', 'a', '123', 'special!@#$%^&*()'
];

console.log('=== Hash Comparison ===\n');

console.log('FNV1 Comparison:');
testCases.forEach(test => {
  const tsResult = FNV1(test).toString(16).padStart(8, '0');
  const pyResult = pythonOutputs.FNV1[test];
  const match = tsResult === pyResult ? '✓' : '✗';
  console.log(`  "${test}" -> TS: ${tsResult}, PY: ${pyResult} ${match}`);
});

console.log('\nFNV1a Comparison:');
testCases.forEach(test => {
  const tsResult = FNV1a(test).toString(16).padStart(8, '0');
  const pyResult = pythonOutputs.FNV1a[test];
  const match = tsResult === pyResult ? '✓' : '✗';
  console.log(`  "${test}" -> TS: ${tsResult}, PY: ${pyResult} ${match}`);
});

console.log('\nElf Comparison:');
testCases.forEach(test => {
  const tsResult = Elf(test).toString(16).padStart(8, '0');
  const pyResult = pythonOutputs.Elf[test];
  const match = tsResult === pyResult ? '✓' : '✗';
  console.log(`  "${test}" -> TS: ${tsResult}, PY: ${pyResult} ${match}`);
});

console.log('\nWAD Hash Comparison:');
testCases.forEach(test => {
  const tsResult = wad_name_to_hex(test);
  const pyResult = pythonOutputs.wad_hash[test];
  const match = tsResult === pyResult ? '✓' : '✗';
  console.log(`  "${test}" -> TS: ${tsResult}, PY: ${pyResult} ${match}`);
});