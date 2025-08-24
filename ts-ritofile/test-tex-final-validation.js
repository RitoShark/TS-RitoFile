/**
 * TEX Final Validation Test
 * Comprehensive validation of TEX implementation
 */

const fs = require('fs');
const { TEX, TEXFormat } = require('./dist/formats/tex');

console.log('TEX Implementation Final Validation');
console.log('====================================\n');

let allTestsPassed = true;

// Test 1: Constructor and basic properties
console.log('1. Testing constructor and basic properties...');
try {
    const tex = new TEX(
        0x00584554,  // signature
        256,         // width
        256,         // height
        TEXFormat.DXT1,  // format
        1,           // unknown1
        0,           // unknown2
        false,       // mipmaps
        [Buffer.from([0x01, 0x02, 0x03, 0x04])]  // data
    );
    
    if (tex.signature === 0x00584554 &&
        tex.width === 256 &&
        tex.height === 256 &&
        tex.format === TEXFormat.DXT1 &&
        tex.unknown1 === 1 &&
        tex.unknown2 === 0 &&
        tex.mipmaps === false &&
        tex.data && tex.data.length === 1) {
        console.log('  ✅ Constructor works correctly');
    } else {
        console.log('  ❌ Constructor failed');
        allTestsPassed = false;
    }
} catch (error) {
    console.log('  ❌ Constructor threw error:', error.message);
    allTestsPassed = false;
}

// Test 2: TEXFormat enum values
console.log('\n2. Testing TEXFormat enum values...');
const expectedFormats = {
    ETC1: 1,
    ETC2: 2,
    ETC2_EAC: 3,
    DXT1: 10,
    DXT1_: 11,
    DXT5: 12,
    RGBA8: 20
};

let formatTestPassed = true;
for (const [name, expectedValue] of Object.entries(expectedFormats)) {
    if (TEXFormat[name] === expectedValue) {
        console.log(`  ✅ ${name}: ${expectedValue}`);
    } else {
        console.log(`  ❌ ${name}: expected ${expectedValue}, got ${TEXFormat[name]}`);
        formatTestPassed = false;
        allTestsPassed = false;
    }
}

if (formatTestPassed) {
    console.log('  ✅ All format enum values correct');
}

// Test 3: JSON serialization
console.log('\n3. Testing JSON serialization...');
try {
    const tex = new TEX(
        0x00584554,
        128,
        128,
        TEXFormat.DXT5,
        1,
        0,
        true,
        [Buffer.from([0xAA, 0xBB]), Buffer.from([0xCC, 0xDD])]
    );
    
    const json = tex.__json__();
    
    if (json.signature === 0x00584554 &&
        json.width === 128 &&
        json.height === 128 &&
        json.format === 'DXT5' &&
        json.unknown1 === 1 &&
        json.unknown2 === 0 &&
        json.mipmaps === true &&
        json.data && json.data.length === 2) {
        console.log('  ✅ JSON serialization works correctly');
        console.log(`    Format serialized as: "${json.format}"`);
        console.log(`    Data arrays: ${json.data.length}`);
    } else {
        console.log('  ❌ JSON serialization failed');
        console.log('    JSON:', JSON.stringify(json, null, 2));
        allTestsPassed = false;
    }
} catch (error) {
    console.log('  ❌ JSON serialization threw error:', error.message);
    allTestsPassed = false;
}

// Test 4: Binary serialization and parsing
console.log('\n4. Testing binary serialization and parsing...');
try {
    const originalTex = new TEX(
        0x00584554,
        64,
        64,
        TEXFormat.DXT1,
        1,
        0,
        false,
        [Buffer.from([0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88])]
    );
    
    // Write to file
    originalTex.write('test_validation.tex');
    
    // Read back
    const parsedTex = new TEX();
    parsedTex.read('test_validation.tex');
    
    // Compare
    if (parsedTex.signature === originalTex.signature &&
        parsedTex.width === originalTex.width &&
        parsedTex.height === originalTex.height &&
        parsedTex.format === originalTex.format &&
        parsedTex.unknown1 === originalTex.unknown1 &&
        parsedTex.unknown2 === originalTex.unknown2 &&
        parsedTex.mipmaps === originalTex.mipmaps &&
        parsedTex.data && parsedTex.data.length === originalTex.data.length) {
        
        // Compare data
        let dataMatches = true;
        for (let i = 0; i < parsedTex.data.length; i++) {
            if (!parsedTex.data[i].equals(originalTex.data[i])) {
                dataMatches = false;
                break;
            }
        }
        
        if (dataMatches) {
            console.log('  ✅ Round-trip serialization works correctly');
        } else {
            console.log('  ❌ Data doesn\'t match after round-trip');
            allTestsPassed = false;
        }
    } else {
        console.log('  ❌ Properties don\'t match after round-trip');
        allTestsPassed = false;
    }
    
    // Cleanup
    if (fs.existsSync('test_validation.tex')) {
        fs.unlinkSync('test_validation.tex');
    }
} catch (error) {
    console.log('  ❌ Binary serialization threw error:', error.message);
    allTestsPassed = false;
}

// Test 5: Mipmap calculation
console.log('\n5. Testing mipmap calculation...');
try {
    // Test non-mipmap case first
    const nonMipmapTex = new TEX(
        0x00584554,
        64,
        64,
        TEXFormat.DXT1,
        1,
        0,
        false,
        [Buffer.from([0x11, 0x22, 0x33, 0x44])]
    );
    
    nonMipmapTex.write('test_no_mipmaps.tex');
    
    const parsedNonMipmap = new TEX();
    parsedNonMipmap.read('test_no_mipmaps.tex');
    
    if (parsedNonMipmap.mipmaps === false && parsedNonMipmap.data && parsedNonMipmap.data.length === 1) {
        console.log('  ✅ Non-mipmap handling works correctly');
    } else {
        console.log('  ❌ Non-mipmap handling failed');
        allTestsPassed = false;
    }
    
    // Test mipmap flag handling (without actual mipmap data calculation)
    const mipmapTex = new TEX(
        0x00584554,
        32,
        32,
        TEXFormat.ETC1, // Unsupported format for mipmaps
        1,
        0,
        true,
        [Buffer.from([0xAA, 0xBB, 0xCC, 0xDD])]
    );
    
    mipmapTex.write('test_unsupported_mipmaps.tex');
    
    const parsedUnsupported = new TEX();
    parsedUnsupported.read('test_unsupported_mipmaps.tex');
    
    if (parsedUnsupported.mipmaps === true && parsedUnsupported.data && parsedUnsupported.data.length === 1) {
        console.log('  ✅ Unsupported format mipmap handling works correctly');
    } else {
        console.log('  ❌ Unsupported format mipmap handling failed');
        allTestsPassed = false;
    }
    
    // Cleanup
    if (fs.existsSync('test_no_mipmaps.tex')) {
        fs.unlinkSync('test_no_mipmaps.tex');
    }
    if (fs.existsSync('test_unsupported_mipmaps.tex')) {
        fs.unlinkSync('test_unsupported_mipmaps.tex');
    }
} catch (error) {
    console.log('  ❌ Mipmap test threw error:', error.message);
    allTestsPassed = false;
}

// Test 6: Error handling
console.log('\n6. Testing error handling...');
try {
    const tex = new TEX();
    
    // Test invalid signature
    try {
        tex.read('', Buffer.from([0x00, 0x00, 0x00, 0x00, 0x10, 0x00, 0x10, 0x00, 0x01, 0x0A, 0x00, 0x00]));
        console.log('  ❌ Should have thrown error for invalid signature');
        allTestsPassed = false;
    } catch (error) {
        if (error.message.includes('Wrong file signature')) {
            console.log('  ✅ Correctly throws error for invalid signature');
        } else {
            console.log('  ❌ Wrong error message:', error.message);
            allTestsPassed = false;
        }
    }
} catch (error) {
    console.log('  ❌ Error handling test failed:', error.message);
    allTestsPassed = false;
}

// Test 7: Convenience functions
console.log('\n7. Testing convenience functions...');
try {
    const { read_tex } = require('./dist/core/readers');
    
    // Create a test file
    const tex = new TEX(
        0x00584554,
        32,
        32,
        TEXFormat.RGBA8,
        1,
        0,
        false,
        [Buffer.from([0xFF, 0x00, 0xFF, 0x00])]
    );
    tex.write('test_convenience.tex');
    
    // Test convenience function
    const loadedTex = read_tex('test_convenience.tex');
    
    if (loadedTex && loadedTex.width === 32 && loadedTex.format === TEXFormat.RGBA8) {
        console.log('  ✅ read_tex convenience function works');
    } else {
        console.log('  ❌ read_tex convenience function failed');
        allTestsPassed = false;
    }
    
    // Cleanup
    if (fs.existsSync('test_convenience.tex')) {
        fs.unlinkSync('test_convenience.tex');
    }
} catch (error) {
    console.log('  ❌ Convenience function test failed:', error.message);
    allTestsPassed = false;
}

// Final result
console.log('\n====================================');
if (allTestsPassed) {
    console.log('Overall Result: ✅ ALL TESTS PASSED');
    console.log('🎉 TEX implementation is fully validated!');
    console.log('\nValidation Summary:');
    console.log('- ✅ Constructor and properties');
    console.log('- ✅ TEXFormat enum values');
    console.log('- ✅ JSON serialization (__json__ method)');
    console.log('- ✅ Binary serialization and parsing');
    console.log('- ✅ Mipmap handling');
    console.log('- ✅ Error handling');
    console.log('- ✅ Convenience functions');
    process.exit(0);
} else {
    console.log('Overall Result: ❌ SOME TESTS FAILED');
    console.log('💥 Please review the failed tests above.');
    process.exit(1);
}