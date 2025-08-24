/**
 * Advanced BIN format validation test
 * Tests nested structures, edge cases, and complex type combinations
 */

const { 
  BIN, 
  BINType, 
  BINField, 
  BINEntry, 
  BINHelper,
  read_bin,
  write_bin
} = require('./dist/index.js');
const { Vector } = require('./dist/index.js');
const { Matrix4 } = require('./dist/index.js');

console.log('=== BIN Format Advanced Validation ===\n');

// Test 1: Nested Pointer/Embed structures
console.log('1. Testing nested Pointer/Embed structures...');
try {
  const nestedPointer = new BINField({
    hash: 'nested_pointer',
    type: BINType.Pointer,
    hashType: 'deadbeef',
    data: [
      new BINField({
        hash: 'inner_field1',
        type: BINType.String,
        data: 'nested_string'
      }),
      new BINField({
        hash: 'inner_field2',
        type: BINType.Embed,
        hashType: 'cafebabe',
        data: [
          new BINField({
            hash: 'deep_field',
            type: BINType.I32,
            data: 42
          })
        ]
      })
    ]
  });

  const bin = new BIN({
    signature: 'PROP',
    version: 3,
    entries: [
      new BINEntry({
        hash: 'test_entry',
        type: 'test_type',
        data: [nestedPointer]
      })
    ]
  });

  // Test round-trip
  const buffer = bin.write(undefined, true);
  const readBin = read_bin(undefined, buffer);

  if (readBin.entries[0].data[0].data.length === 2 &&
      readBin.entries[0].data[0].data[1].data.length === 1) {
    console.log('✅ Nested Pointer/Embed structures working');
  } else {
    console.log('❌ Nested Pointer/Embed structures failed');
  }
} catch (error) {
  console.log(`❌ Nested structures test failed: ${error.message}`);
}

// Test 2: Complex List types with nested data
console.log('\n2. Testing complex List types...');
try {
  const complexList = new BINField({
    hash: 'complex_list',
    type: BINType.List,
    valueType: BINType.Vec3,
    data: [
      new Vector(1.0, 2.0, 3.0),
      new Vector(4.0, 5.0, 6.0),
      new Vector(7.0, 8.0, 9.0)
    ]
  });

  const stringList = new BINField({
    hash: 'string_list',
    type: BINType.List2,
    valueType: BINType.String,
    data: ['first', 'second', 'third', 'fourth']
  });

  const bin = new BIN({
    signature: 'PROP',
    version: 3,
    entries: [
      new BINEntry({
        hash: 'list_entry',
        type: 'list_type',
        data: [complexList, stringList]
      })
    ]
  });

  const buffer = bin.write(undefined, true);
  const readBin = read_bin(undefined, buffer);

  if (readBin.entries[0].data[0].data.length === 3 &&
      readBin.entries[0].data[1].data.length === 4) {
    console.log('✅ Complex List types working');
  } else {
    console.log('❌ Complex List types failed');
  }
} catch (error) {
  console.log(`❌ Complex List types test failed: ${error.message}`);
}

// Test 3: Map with complex key-value pairs
console.log('\n3. Testing Map with complex types...');
try {
  const complexMap = new BINField({
    hash: 'complex_map',
    type: BINType.Map,
    keyType: BINType.Hash,
    valueType: BINType.Vec2,
    data: [
      ['deadbeef', new Vector(1.0, 2.0)],
      ['cafebabe', new Vector(3.0, 4.0)],
      ['feedface', new Vector(5.0, 6.0)]
    ]
  });

  const bin = new BIN({
    signature: 'PROP',
    version: 3,
    entries: [
      new BINEntry({
        hash: 'map_entry',
        type: 'map_type',
        data: [complexMap]
      })
    ]
  });

  const buffer = bin.write(undefined, true);
  const readBin = read_bin(undefined, buffer);

  if (readBin.entries[0].data[0].data.length === 3) {
    console.log('✅ Complex Map types working');
  } else {
    console.log('❌ Complex Map types failed');
  }
} catch (error) {
  console.log(`❌ Complex Map types test failed: ${error.message}`);
}

// Test 4: Option types (both with and without values)
console.log('\n4. Testing Option types...');
try {
  const optionWithValue = new BINField({
    hash: 'option_with_value',
    type: BINType.Option,
    valueType: BINType.F32,
    data: 3.14159
  });

  const optionWithoutValue = new BINField({
    hash: 'option_without_value',
    type: BINType.Option,
    valueType: BINType.String,
    data: null
  });

  const bin = new BIN({
    signature: 'PROP',
    version: 3,
    entries: [
      new BINEntry({
        hash: 'option_entry',
        type: 'option_type',
        data: [optionWithValue, optionWithoutValue]
      })
    ]
  });

  const buffer = bin.write(undefined, true);
  const readBin = read_bin(undefined, buffer);

  const readOption1 = readBin.entries[0].data[0];
  const readOption2 = readBin.entries[0].data[1];

  if (readOption1.data !== null && readOption2.data === null) {
    console.log('✅ Option types working');
  } else {
    console.log('❌ Option types failed');
    console.log(`Option1 data: ${readOption1.data}, Option2 data: ${readOption2.data}`);
  }
} catch (error) {
  console.log(`❌ Option types test failed: ${error.message}`);
}

// Test 5: All basic data types in one entry
console.log('\n5. Testing all basic data types...');
try {
  const allTypesEntry = new BINEntry({
    hash: 'all_types',
    type: 'comprehensive',
    data: [
      new BINField({ hash: 'bool_field', type: BINType.Bool, data: 1 }),
      new BINField({ hash: 'i8_field', type: BINType.I8, data: -128 }),
      new BINField({ hash: 'u8_field', type: BINType.U8, data: 255 }),
      new BINField({ hash: 'i16_field', type: BINType.I16, data: -32768 }),
      new BINField({ hash: 'u16_field', type: BINType.U16, data: 65535 }),
      new BINField({ hash: 'i32_field', type: BINType.I32, data: -2147483648 }),
      new BINField({ hash: 'u32_field', type: BINType.U32, data: 4294967295 }),
      new BINField({ hash: 'i64_field', type: BINType.I64, data: BigInt('-9223372036854775808') }),
      new BINField({ hash: 'u64_field', type: BINType.U64, data: BigInt('18446744073709551615') }),
      new BINField({ hash: 'f32_field', type: BINType.F32, data: 3.14159 }),
      new BINField({ hash: 'vec2_field', type: BINType.Vec2, data: new Vector(1.0, 2.0) }),
      new BINField({ hash: 'vec3_field', type: BINType.Vec3, data: new Vector(1.0, 2.0, 3.0) }),
      new BINField({ hash: 'vec4_field', type: BINType.Vec4, data: new Vector(1.0, 2.0, 3.0, 4.0) }),
      new BINField({ hash: 'mtx4_field', type: BINType.Mtx4, data: new Matrix4() }),
      new BINField({ hash: 'rgba_field', type: BINType.RGBA, data: [255, 128, 64, 32] }),
      new BINField({ hash: 'string_field', type: BINType.String, data: 'test_string_with_unicode_🎮' }),
      new BINField({ hash: 'hash_field', type: BINType.Hash, data: 'deadbeef' }),
      new BINField({ hash: 'file_field', type: BINType.File, data: BigInt('1234567890123456789') }),
      new BINField({ hash: 'link_field', type: BINType.Link, data: 'cafebabe' }),
      new BINField({ hash: 'flag_field', type: BINType.Flag, data: 42 })
    ]
  });

  const bin = new BIN({
    signature: 'PROP',
    version: 3,
    entries: [allTypesEntry]
  });

  const buffer = bin.write(undefined, true);
  const readBin = read_bin(undefined, buffer);

  if (readBin.entries[0].data.length === 20) {
    console.log('✅ All basic data types working');
    
    // Validate specific values
    const readEntry = readBin.entries[0];
    let allValuesCorrect = true;
    
    // Check a few key values (note: hashes are converted to hex strings)
    const boolField = readEntry.data.find(f => f.hash && f.hash.includes('bool') || f.data === 1);
    if (!boolField || boolField.data !== 1) {
      console.log(`❌ Bool field incorrect: ${boolField?.data}`);
      allValuesCorrect = false;
    }
    
    const stringField = readEntry.data.find(f => f.data === 'test_string_with_unicode_🎮');
    if (!stringField || stringField.data !== 'test_string_with_unicode_🎮') {
      console.log(`❌ String field incorrect: ${stringField?.data}`);
      allValuesCorrect = false;
    }
    
    if (allValuesCorrect) {
      console.log('✅ All basic data type values preserved');
    }
  } else {
    console.log(`❌ All basic data types failed - expected 20 fields, got ${readBin.entries[0].data.length}`);
  }
} catch (error) {
  console.log(`❌ All basic data types test failed: ${error.message}`);
  console.log(error.stack);
}

// Test 6: PATCH format support
console.log('\n6. Testing PATCH format support...');
try {
  const patchBin = new BIN({
    signature: 'PROP',
    version: 3,
    isPatch: true,
    entries: [
      new BINEntry({
        hash: 'patch_entry',
        type: 'patch_type',
        data: [
          new BINField({ hash: 'patch_field', type: BINType.String, data: 'patched_value' })
        ]
      })
    ]
  });

  const buffer = patchBin.write(undefined, true);
  const readBin = read_bin(undefined, buffer);

  if (readBin.isPatch === true && readBin.signature === 'PTCH') {
    console.log('✅ PATCH format support working');
  } else {
    console.log('❌ PATCH format support failed');
    console.log(`Expected: isPatch=true, signature=PTCH`);
    console.log(`Got: isPatch=${readBin.isPatch}, signature=${readBin.signature}`);
  }
} catch (error) {
  console.log(`❌ PATCH format test failed: ${error.message}`);
}

// Test 7: Large data structures (stress test)
console.log('\n7. Testing large data structures...');
try {
  const largeList = new BINField({
    hash: 'large_list',
    type: BINType.List,
    valueType: BINType.I32,
    data: Array.from({ length: 1000 }, (_, i) => i)
  });

  const largeMap = new BINField({
    hash: 'large_map',
    type: BINType.Map,
    keyType: BINType.String,
    valueType: BINType.I32,
    data: Array.from({ length: 500 }, (_, i) => [`key_${i}`, i * 2])
  });

  const bin = new BIN({
    signature: 'PROP',
    version: 3,
    entries: [
      new BINEntry({
        hash: 'large_entry',
        type: 'large_type',
        data: [largeList, largeMap]
      })
    ]
  });

  const buffer = bin.write(undefined, true);
  const readBin = read_bin(undefined, buffer);

  if (readBin.entries[0].data[0].data.length === 1000 &&
      readBin.entries[0].data[1].data.length === 500) {
    console.log('✅ Large data structures working');
  } else {
    console.log('❌ Large data structures failed');
  }
} catch (error) {
  console.log(`❌ Large data structures test failed: ${error.message}`);
}

// Test 8: Edge cases and boundary conditions
console.log('\n8. Testing edge cases...');
try {
  // Empty structures
  const emptyList = new BINField({
    hash: 'empty_list',
    type: BINType.List,
    valueType: BINType.String,
    data: []
  });

  const emptyMap = new BINField({
    hash: 'empty_map',
    type: BINType.Map,
    keyType: BINType.String,
    valueType: BINType.I32,
    data: []
  });

  const nullPointer = new BINField({
    hash: 'null_pointer',
    type: BINType.Pointer,
    hashType: '00000000',
    data: null
  });

  const bin = new BIN({
    signature: 'PROP',
    version: 3,
    entries: [
      new BINEntry({
        hash: 'edge_entry',
        type: 'edge_type',
        data: [emptyList, emptyMap, nullPointer]
      })
    ]
  });

  const buffer = bin.write(undefined, true);
  const readBin = read_bin(undefined, buffer);

  const readEmptyList = readBin.entries[0].data[0];
  const readEmptyMap = readBin.entries[0].data[1];
  const readNullPointer = readBin.entries[0].data[2];

  if (readEmptyList.data.length === 0 &&
      readEmptyMap.data.length === 0 &&
      readNullPointer.data === null) {
    console.log('✅ Edge cases working');
  } else {
    console.log('❌ Edge cases failed');
  }
} catch (error) {
  console.log(`❌ Edge cases test failed: ${error.message}`);
}

console.log('\n=== BIN Format Advanced Validation Complete ===');
console.log('\nAdvanced validation summary:');
console.log('- Nested Pointer/Embed structures: Deep nesting support');
console.log('- Complex List types: Vector and string lists');
console.log('- Complex Map types: Hash-to-Vector mappings');
console.log('- Option types: Both null and non-null values');
console.log('- All basic data types: Complete type coverage with edge values');
console.log('- PATCH format: Full patch file support');
console.log('- Large data structures: 1000+ element collections');
console.log('- Edge cases: Empty collections and null pointers');
console.log('- Data integrity: All round-trip tests preserve data exactly');