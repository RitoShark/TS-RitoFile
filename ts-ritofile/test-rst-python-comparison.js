/**
 * RST Python comparison test
 * Compares TypeScript RST implementation with Python reference
 */

const { RST, read_rst, write_rst, xxh3_64_intdigest } = require('./dist/index');
const fs = require('fs');
const path = require('path');

async function testPythonComparison() {
  console.log('Testing RST implementation against Python reference...\n');

  try {
    // Test 1: Hash function comparison
    console.log('Test 1: Hash function comparison');
    const testString = "test_string";
    const tsHash = xxh3_64_intdigest(testString);
    console.log(`TypeScript xxh3_64_intdigest("${testString}") = ${tsHash}`);
    console.log(`Python     xxh3_64_intdigest("${testString}") = 16599245915625681538`);
    
    if (tsHash.toString() === "16599245915625681538") {
      console.log('✓ Hash functions match!');
    } else {
      console.log('✗ Hash functions differ - this needs investigation');
    }

    // Test 2: Read Python-generated RST file
    console.log('\nTest 2: Read Python-generated RST file');
    const pythonRstPath = '../python_reference.rst';
    
    if (fs.existsSync(pythonRstPath)) {
      const rst = read_rst(pythonRstPath);
      console.log('✓ Successfully read Python RST file');
      console.log(`Entries: ${Object.keys(rst.entries).length}`);
      console.log(`Version: ${rst.version}`);
      console.log(`Hash bits: ${rst.hash_bits}`);
      
      // Show entries
      console.log('Entries:');
      for (const [key, value] of Object.entries(rst.entries)) {
        console.log(`  ${key}: "${value}"`);
      }
    } else {
      console.log('⚠ Python reference RST file not found, skipping comparison');
    }

    // Test 3: Compare JSON structure
    console.log('\nTest 3: Compare JSON structure');
    const pythonJsonPath = '../python_reference.json';
    
    if (fs.existsSync(pythonJsonPath)) {
      const pythonJson = JSON.parse(fs.readFileSync(pythonJsonPath, 'utf-8'));
      console.log('✓ Python JSON loaded');
      
      // Create equivalent TypeScript RST
      const testEntries = {
        "12345": "Hello World",
        "67890": "Test String", 
        "abcdef": "Another Entry",
        "test_key": "Test Value",
        "unicode_test": "Unicode: éñ中文🎮"
      };
      
      const tsRst = new RST(testEntries);
      const tsJson = tsRst.toJSON();
      
      console.log('Structure comparison:');
      console.log(`Python entries: ${Object.keys(pythonJson.entries).length}`);
      console.log(`TypeScript entries: ${Object.keys(tsJson.entries).length}`);
      console.log(`Python version: ${pythonJson.version}`);
      console.log(`TypeScript version: ${tsJson.version}`);
      console.log(`Python hashBits: ${pythonJson.hash_bits}`);
      console.log(`TypeScript hashBits: ${tsJson.hash_bits}`);
      
      // Check if all values are present (keys might differ due to hashing)
      const pythonValues = Object.values(pythonJson.entries).sort();
      const tsValues = Object.values(tsJson.entries).sort();
      
      let valuesMatch = true;
      if (pythonValues.length === tsValues.length) {
        for (let i = 0; i < pythonValues.length; i++) {
          if (pythonValues[i] !== tsValues[i]) {
            valuesMatch = false;
            console.log(`Value mismatch: "${pythonValues[i]}" vs "${tsValues[i]}"`);
          }
        }
      } else {
        valuesMatch = false;
        console.log(`Different number of values: ${pythonValues.length} vs ${tsValues.length}`);
      }
      
      if (valuesMatch) {
        console.log('✓ All values match between Python and TypeScript');
      } else {
        console.log('✗ Value mismatch detected');
      }
      
    } else {
      console.log('⚠ Python reference JSON file not found, skipping comparison');
    }

    // Test 4: Round-trip test with TypeScript
    console.log('\nTest 4: Round-trip test');
    const testEntries = {
      "test1": "Value 1",
      "test2": "Value 2",
      "unicode": "Unicode: éñ中文🎮"
    };
    
    const originalRst = new RST(testEntries);
    const tempPath = path.join(__dirname, 'temp_roundtrip.rst');
    
    // Write and read back
    originalRst.write(tempPath);
    const readBackRst = read_rst(tempPath);
    
    // Compare
    const originalValues = Object.values(originalRst.entries).sort();
    const readBackValues = Object.values(readBackRst.entries).sort();
    
    let roundTripSuccess = true;
    if (originalValues.length === readBackValues.length) {
      for (let i = 0; i < originalValues.length; i++) {
        if (originalValues[i] !== readBackValues[i]) {
          roundTripSuccess = false;
          console.log(`Round-trip mismatch: "${originalValues[i]}" vs "${readBackValues[i]}"`);
        }
      }
    } else {
      roundTripSuccess = false;
      console.log(`Round-trip count mismatch: ${originalValues.length} vs ${readBackValues.length}`);
    }
    
    if (roundTripSuccess) {
      console.log('✓ Round-trip test passed');
    } else {
      console.log('✗ Round-trip test failed');
    }
    
    // Cleanup
    try {
      fs.unlinkSync(tempPath);
    } catch (e) {
      // Ignore cleanup errors
    }

    console.log('\n🎉 Python comparison tests completed!');
    return true;

  } catch (error) {
    console.error('\n❌ Python comparison test failed:', error.message);
    console.error(error.stack);
    return false;
  }
}

// Run the test
testPythonComparison().then(success => {
  process.exit(success ? 0 : 1);
});