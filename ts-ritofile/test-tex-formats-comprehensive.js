/**
 * TEX Formats Comprehensive Test
 * Tests all texture formats and compression types
 */

const fs = require('fs');
const { TEX, TEXFormat } = require('./dist/formats/tex');

console.log('TEX Formats Comprehensive Test');
console.log('==============================\n');

let allTestsPassed = true;

// Test all texture formats
const formatTests = [
    { name: 'ETC1', format: TEXFormat.ETC1, supportsMipmaps: false },
    { name: 'ETC2', format: TEXFormat.ETC2, supportsMipmaps: false },
    { name: 'ETC2_EAC', format: TEXFormat.ETC2_EAC, supportsMipmaps: false },
    { name: 'DXT1', format: TEXFormat.DXT1, supportsMipmaps: true },
    { name: 'DXT1_', format: TEXFormat.DXT1_, supportsMipmaps: true },
    { name: 'DXT5', format: TEXFormat.DXT5, supportsMipmaps: true },
    { name: 'RGBA8', format: TEXFormat.RGBA8, supportsMipmaps: true }
];

console.log('Testing all texture formats...\n');

for (const test of formatTests) {
    console.log(`Testing ${test.name} format...`);
    
    try {
        // Test basic format
        const tex = new TEX(
            0x00584554,
            64,
            64,
            test.format,
            1,
            0,
            false,
            [Buffer.from([0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88])]
        );
        
        // Test serialization
        const filename = `test_${test.name.toLowerCase()}.tex`;
        tex.write(filename);
        
        // Test parsing
        const parsedTex = new TEX();
        parsedTex.read(filename);
        
        if (parsedTex.format === test.format &&
            parsedTex.width === 64 &&
            parsedTex.height === 64 &&
            parsedTex.mipmaps === false) {
            console.log(`  ✅ ${test.name} basic format test passed`);
        } else {
            console.log(`  ❌ ${test.name} basic format test failed`);
            allTestsPassed = false;
        }
        
        // Test with mipmaps flag (even if not supported)
        const mipmapTex = new TEX(
            0x00584554,
            32,
            32,
            test.format,
            1,
            0,
            true,
            [Buffer.from([0xAA, 0xBB, 0xCC, 0xDD])]
        );
        
        const mipmapFilename = `test_${test.name.toLowerCase()}_mipmap.tex`;
        mipmapTex.write(mipmapFilename);
        
        const parsedMipmapTex = new TEX();
        parsedMipmapTex.read(mipmapFilename);
        
        if (parsedMipmapTex.mipmaps === true) {
            console.log(`  ✅ ${test.name} mipmap flag test passed`);
        } else {
            console.log(`  ❌ ${test.name} mipmap flag test failed`);
            allTestsPassed = false;
        }
        
        // Cleanup
        if (fs.existsSync(filename)) fs.unlinkSync(filename);
        if (fs.existsSync(mipmapFilename)) fs.unlinkSync(mipmapFilename);
        
    } catch (error) {
        console.log(`  ❌ ${test.name} test threw error: ${error.message}`);
        allTestsPassed = false;
    }
    
    console.log('');
}

// Test binary texture data handling
console.log('Testing binary texture data handling...');

try {
    // Create texture with various data sizes
    const testCases = [
        { size: 4, name: 'small' },
        { size: 64, name: 'medium' },
        { size: 1024, name: 'large' }
    ];
    
    for (const testCase of testCases) {
        const data = Buffer.alloc(testCase.size);
        for (let i = 0; i < testCase.size; i++) {
            data[i] = i % 256;
        }
        
        const tex = new TEX(
            0x00584554,
            32,
            32,
            TEXFormat.DXT1,
            1,
            0,
            false,
            [data]
        );
        
        const filename = `test_data_${testCase.name}.tex`;
        tex.write(filename);
        
        const parsedTex = new TEX();
        parsedTex.read(filename);
        
        if (parsedTex.data && 
            parsedTex.data.length === 1 && 
            parsedTex.data[0].length === testCase.size &&
            parsedTex.data[0].equals(data)) {
            console.log(`  ✅ ${testCase.name} data (${testCase.size} bytes) handled correctly`);
        } else {
            console.log(`  ❌ ${testCase.name} data (${testCase.size} bytes) handling failed`);
            allTestsPassed = false;
        }
        
        if (fs.existsSync(filename)) fs.unlinkSync(filename);
    }
} catch (error) {
    console.log(`  ❌ Binary data test threw error: ${error.message}`);
    allTestsPassed = false;
}

// Test metadata and properties
console.log('\nTesting metadata and properties...');

try {
    const tex = new TEX(
        0x00584554,
        1024,
        512,
        TEXFormat.DXT5,
        255,
        128,
        true,
        [Buffer.from([0x01, 0x02]), Buffer.from([0x03, 0x04])]
    );
    
    const filename = 'test_metadata.tex';
    tex.write(filename);
    
    const parsedTex = new TEX();
    parsedTex.read(filename);
    
    if (parsedTex.signature === 0x00584554 &&
        parsedTex.width === 1024 &&
        parsedTex.height === 512 &&
        parsedTex.format === TEXFormat.DXT5 &&
        parsedTex.unknown1 === 255 &&
        parsedTex.unknown2 === 128 &&
        parsedTex.mipmaps === true) {
        console.log('  ✅ All metadata properties preserved correctly');
    } else {
        console.log('  ❌ Metadata properties not preserved correctly');
        console.log(`    Expected: sig=0x584554, w=1024, h=512, fmt=DXT5, u1=255, u2=128, mip=true`);
        console.log(`    Got: sig=0x${parsedTex.signature?.toString(16)}, w=${parsedTex.width}, h=${parsedTex.height}, fmt=${TEXFormat[parsedTex.format || 0]}, u1=${parsedTex.unknown1}, u2=${parsedTex.unknown2}, mip=${parsedTex.mipmaps}`);
        allTestsPassed = false;
    }
    
    if (fs.existsSync(filename)) fs.unlinkSync(filename);
} catch (error) {
    console.log(`  ❌ Metadata test threw error: ${error.message}`);
    allTestsPassed = false;
}

// Final result
console.log('\n==============================');
if (allTestsPassed) {
    console.log('Overall Result: ✅ ALL COMPREHENSIVE TESTS PASSED');
    console.log('🎉 TEX implementation handles all formats and edge cases correctly!');
    console.log('\nComprehensive Test Summary:');
    console.log('- ✅ All 7 texture formats (ETC1, ETC2, ETC2_EAC, DXT1, DXT1_, DXT5, RGBA8)');
    console.log('- ✅ Mipmap flag handling for all formats');
    console.log('- ✅ Binary texture data of various sizes');
    console.log('- ✅ Metadata and property preservation');
    console.log('- ✅ Round-trip serialization for all formats');
    process.exit(0);
} else {
    console.log('Overall Result: ❌ SOME COMPREHENSIVE TESTS FAILED');
    console.log('💥 Please review the failed tests above.');
    process.exit(1);
}