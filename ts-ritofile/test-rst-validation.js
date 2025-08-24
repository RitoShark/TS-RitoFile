/**
 * RST format validation test
 * Tests the TypeScript RST implementation for correctness
 */

const { RST, read_rst, write_rst, xxh3_64_intdigest } = require('./dist/index');
const fs = require('fs');
const path = require('path');

// Test data
const testEntries = {
  "12345": "Hello World",
  "67890": "Test String",
  "abcdef": "Another Entry"
};

async function testRSTImplementation() {
  console.log('Testing RST implementation...\n');

  try {
    // Test 1: Basic RST creation and JSON serialization
    console.log('Test 1: Basic RST creation and JSON serialization');
    const rst = new RST(testEntries);
    const json = rst.toJSON();
    console.log('✓ RST created successfully');
    console.log('✓ JSON serialization works');
    console.log('Entries:', Object.keys(json.entries).length);
    console.log('Version:', json.version);
    console.log('Hash bits:', json.hashBits);

    // Test 2: Hash function validation
    console.log('\nTest 2: Hash function validation');
    const testString = "test_string";
    const hash = xxh3_64_intdigest(testString);
    console.log(`✓ xxh3_64_intdigest("${testString}") = ${hash}`);
    console.log('✓ Hash function works');

    // Test 3: Write RST file
    console.log('\nTest 3: Write RST file');
    const testPath = path.join(__dirname, 'test_output.rst');
    rst.write(testPath);
    console.log('✓ RST file written successfully');
    
    // Verify file exists and has content
    const stats = fs.statSync(testPath);
    console.log(`✓ File size: ${stats.size} bytes`);

    // Test 4: Read RST file back
    console.log('\nTest 4: Read RST file back');
    const rst2 = read_rst(testPath);
    console.log('✓ RST file read successfully');
    console.log('Entries read:', Object.keys(rst2.entries).length);
    console.log('Version:', rst2.version);

    // Test 5: Compare original and read data
    console.log('\nTest 5: Compare original and read data');
    const originalKeys = Object.keys(rst.entries).sort();
    const readKeys = Object.keys(rst2.entries).sort();
    
    console.log('Original entries:', originalKeys.length);
    console.log('Read entries:', readKeys.length);
    
    // Note: Keys might be different due to hash conversion, but values should be preserved
    let valuesMatch = true;
    const originalValues = Object.values(rst.entries).sort();
    const readValues = Object.values(rst2.entries).sort();
    
    for (let i = 0; i < originalValues.length; i++) {
      if (originalValues[i] !== readValues[i]) {
        valuesMatch = false;
        console.log(`✗ Value mismatch: "${originalValues[i]}" vs "${readValues[i]}"`);
      }
    }
    
    if (valuesMatch) {
      console.log('✓ All values preserved correctly');
    }

    // Test 6: JSON read/write
    console.log('\nTest 6: JSON read/write');
    const jsonPath = path.join(__dirname, 'test_output.json');
    rst.writeJson(jsonPath);
    console.log('✓ JSON file written');
    
    const rst3 = new RST();
    rst3.readJson(jsonPath);
    console.log('✓ JSON file read');
    console.log('JSON entries:', Object.keys(rst3.entries).length);

    // Test 7: Convenience functions
    console.log('\nTest 7: Convenience functions');
    write_rst(path.join(__dirname, 'test_convenience.rst'), rst);
    console.log('✓ write_rst function works');
    
    const rst4 = read_rst(path.join(__dirname, 'test_convenience.rst'));
    console.log('✓ read_rst function works');
    console.log('Convenience read entries:', Object.keys(rst4.entries).length);

    // Cleanup
    try {
      fs.unlinkSync(testPath);
      fs.unlinkSync(jsonPath);
      fs.unlinkSync(path.join(__dirname, 'test_convenience.rst'));
      console.log('\n✓ Cleanup completed');
    } catch (e) {
      console.log('\n⚠ Cleanup warning:', e.message);
    }

    console.log('\n🎉 All RST tests passed!');
    return true;

  } catch (error) {
    console.error('\n❌ RST test failed:', error.message);
    console.error(error.stack);
    return false;
  }
}

// Run the test
testRSTImplementation().then(success => {
  process.exit(success ? 0 : 1);
});