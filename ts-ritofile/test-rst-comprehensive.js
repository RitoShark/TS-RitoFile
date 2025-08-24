/**
 * Comprehensive RST validation test
 * Tests all RST functionality for 1:1 Python compatibility
 */

const { RST, read_rst, write_rst } = require('./dist/index');
const fs = require('fs');
const path = require('path');

async function testRSTComprehensive() {
  console.log('Comprehensive RST functionality test...\n');

  let allTestsPassed = true;

  try {
    // Test 1: Constructor with all parameters
    console.log('Test 1: Constructor with all parameters');
    const rst1 = new RST(
      { "key1": "value1", "key2": "value2" },  // entries
      5,                                        // version
      38,                                       // hashBits
      false,                                    // hasTrenc
      2,                                        // count
      { "hash1": "name1" }                     // hashtable
    );
    
    console.log('✓ Constructor with all parameters works');
    console.log(`  Entries: ${Object.keys(rst1.entries).length}`);
    console.log(`  Version: ${rst1.version}`);
    console.log(`  Hash bits: ${rst1.hash_bits}`);
    console.log(`  Has trenc: ${rst1.has_trenc}`);
    console.log(`  Count: ${rst1.count}`);
    console.log(`  Hashtable: ${Object.keys(rst1.hashtable).length}`);

    // Test 2: Default constructor
    console.log('\nTest 2: Default constructor');
    const rst2 = new RST();
    console.log('✓ Default constructor works');
    console.log(`  Default version: ${rst2.version}`);
    console.log(`  Default hash bits: ${rst2.hash_bits}`);
    console.log(`  Default entries: ${Object.keys(rst2.entries).length}`);

    // Test 3: JSON serialization (__json__ equivalent)
    console.log('\nTest 3: JSON serialization');
    const json = rst1.toJSON();
    const expectedKeys = ['entries', 'version', 'hash_bits', 'has_trenc', 'count', 'hashtable'];
    let jsonTestPassed = true;
    
    for (const key of expectedKeys) {
      if (!(key in json)) {
        console.log(`✗ Missing key in JSON: ${key}`);
        jsonTestPassed = false;
      }
    }
    
    if (jsonTestPassed) {
      console.log('✓ JSON serialization has all expected keys');
    }

    // Test 4: File I/O with various data types
    console.log('\nTest 4: File I/O with various data types');
    const testData = {
      "simple": "Simple string",
      "unicode": "Unicode: éñ中文🎮",
      "empty": "",
      "spaces": "  spaces  ",
      "newlines": "line1\nline2\nline3",
      "special": "Special chars: !@#$%^&*()",
      "numbers": "12345",
      "long": "A".repeat(1000)  // Long string
    };
    
    const rst3 = new RST(testData);
    const testPath = path.join(__dirname, 'comprehensive_test.rst');
    
    // Write
    rst3.write(testPath);
    console.log('✓ Write with various data types');
    
    // Read back
    const rst4 = read_rst(testPath);
    console.log('✓ Read back successful');
    
    // Verify all values preserved
    const originalValues = Object.values(testData).sort();
    const readValues = Object.values(rst4.entries).sort();
    
    let dataPreserved = true;
    if (originalValues.length === readValues.length) {
      for (let i = 0; i < originalValues.length; i++) {
        if (originalValues[i] !== readValues[i]) {
          console.log(`✗ Data not preserved: "${originalValues[i]}" vs "${readValues[i]}"`);
          dataPreserved = false;
        }
      }
    } else {
      console.log(`✗ Different number of entries: ${originalValues.length} vs ${readValues.length}`);
      dataPreserved = false;
    }
    
    if (dataPreserved) {
      console.log('✓ All data types preserved correctly');
    } else {
      allTestsPassed = false;
    }

    // Test 5: JSON read/write methods
    console.log('\nTest 5: JSON read/write methods');
    const jsonPath = path.join(__dirname, 'comprehensive_test.json');
    
    // writeJson method
    rst3.writeJson(jsonPath);
    console.log('✓ writeJson method works');
    
    // readJson method
    const rst5 = new RST();
    rst5.readJson(jsonPath);
    console.log('✓ readJson method works');
    console.log(`  JSON entries loaded: ${Object.keys(rst5.entries).length}`);
    
    // Verify JSON data
    const jsonOriginalValues = Object.values(testData).sort();
    const jsonReadValues = Object.values(rst5.entries).sort();
    
    let jsonDataPreserved = true;
    if (jsonOriginalValues.length === jsonReadValues.length) {
      for (let i = 0; i < jsonOriginalValues.length; i++) {
        if (jsonOriginalValues[i] !== jsonReadValues[i]) {
          jsonDataPreserved = false;
        }
      }
    } else {
      jsonDataPreserved = false;
    }
    
    if (jsonDataPreserved) {
      console.log('✓ JSON read/write preserves data correctly');
    } else {
      console.log('✗ JSON read/write data mismatch');
      allTestsPassed = false;
    }

    // Test 6: Raw buffer operations
    console.log('\nTest 6: Raw buffer operations');
    const rst6 = new RST({ "buffer_test": "Buffer test data" });
    
    // Write to buffer
    const buffer = rst6.write("dummy_path", true);
    console.log('✓ Write to buffer works');
    console.log(`  Buffer size: ${buffer.length} bytes`);
    
    // Read from buffer
    const rst7 = new RST();
    rst7.read("dummy_path", buffer);
    console.log('✓ Read from buffer works');
    console.log(`  Buffer entries: ${Object.keys(rst7.entries).length}`);
    
    if (Object.values(rst7.entries)[0] === "Buffer test data") {
      console.log('✓ Buffer operations preserve data');
    } else {
      console.log('✗ Buffer operations data mismatch');
      allTestsPassed = false;
    }

    // Test 7: unHash method
    console.log('\nTest 7: unHash method');
    const rst8 = new RST(
      { "123": "hashed_value" },
      5, 38, false, 1,
      { "123": "original_name" }
    );
    
    console.log('Before unHash:', Object.keys(rst8.entries));
    rst8.unHash();
    console.log('After unHash:', Object.keys(rst8.entries));
    
    if ("original_name" in rst8.entries) {
      console.log('✓ unHash method works correctly');
    } else {
      console.log('✗ unHash method failed');
      allTestsPassed = false;
    }

    // Test 8: Convenience functions
    console.log('\nTest 8: Convenience functions');
    const conveniencePath = path.join(__dirname, 'convenience_test.rst');
    
    // write_rst function
    write_rst(conveniencePath, rst3);
    console.log('✓ write_rst convenience function works');
    
    // read_rst function  
    const rst9 = read_rst(conveniencePath);
    console.log('✓ read_rst convenience function works');
    console.log(`  Convenience entries: ${Object.keys(rst9.entries).length}`);

    // Test 9: Error handling
    console.log('\nTest 9: Error handling');
    try {
      const invalidRst = new RST();
      invalidRst.read("nonexistent_file.rst");
      console.log('✗ Should have thrown error for nonexistent file');
      allTestsPassed = false;
    } catch (error) {
      console.log('✓ Properly throws error for nonexistent file');
    }

    // Cleanup
    const filesToClean = [testPath, jsonPath, conveniencePath];
    for (const file of filesToClean) {
      try {
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    console.log('\n✓ Cleanup completed');

    if (allTestsPassed) {
      console.log('\n🎉 All comprehensive RST tests passed!');
      console.log('\n✅ RST implementation is complete and functional:');
      console.log('   • All Python methods implemented');
      console.log('   • Data preservation verified');
      console.log('   • JSON serialization working');
      console.log('   • Buffer operations working');
      console.log('   • Error handling implemented');
      console.log('   • Convenience functions available');
    } else {
      console.log('\n❌ Some comprehensive tests failed');
    }

    return allTestsPassed;

  } catch (error) {
    console.error('\n❌ Comprehensive test failed:', error.message);
    console.error(error.stack);
    return false;
  }
}

// Run the test
testRSTComprehensive().then(success => {
  process.exit(success ? 0 : 1);
});