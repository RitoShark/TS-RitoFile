/**
 * TEX Mipmaps Test
 * Tests TEX implementation with mipmap support
 */

const { TEX, TEXFormat } = require('./dist/formats/tex');

function testMipmapFlag() {
  console.log('Testing mipmap flag handling...');
  
  // Test with mipmaps disabled (should work like before)
  const texNoMipmaps = new TEX(
    0x00584554,
    64,
    64,
    TEXFormat.DXT1,
    1,
    0,
    false,
    [Buffer.from([0x11, 0x22, 0x33, 0x44])]
  );
  
  const binaryData1 = texNoMipmaps.write('', true);
  const readTex1 = new TEX();
  readTex1.read('', binaryData1);
  
  const noMipmapsMatch = texNoMipmaps.mipmaps === readTex1.mipmaps &&
    texNoMipmaps.data && readTex1.data &&
    Buffer.compare(texNoMipmaps.data[0], readTex1.data[0]) === 0;
  
  console.log(`  No mipmaps test: ${noMipmapsMatch ? '✅' : '❌'}`);
  
  // Test with mipmaps enabled but unsupported format (should work like no mipmaps)
  const texUnsupportedFormat = new TEX(
    0x00584554,
    64,
    64,
    TEXFormat.ETC1, // Not in the supported mipmap formats
    1,
    0,
    true,
    [Buffer.from([0xAA, 0xBB, 0xCC, 0xDD])]
  );
  
  const binaryData2 = texUnsupportedFormat.write('', true);
  const readTex2 = new TEX();
  readTex2.read('', binaryData2);
  
  const unsupportedFormatMatch = texUnsupportedFormat.mipmaps === readTex2.mipmaps &&
    texUnsupportedFormat.data && readTex2.data &&
    Buffer.compare(texUnsupportedFormat.data[0], readTex2.data[0]) === 0;
  
  console.log(`  Unsupported format with mipmaps: ${unsupportedFormatMatch ? '✅' : '❌'}`);
  
  const allMatch = noMipmapsMatch && unsupportedFormatMatch;
  console.log(`✅ Mipmap flag test: ${allMatch ? 'PASSED' : 'FAILED'}`);
  
  return allMatch;
}

function testNonMipmapFormats() {
  console.log('\nTesting non-mipmap formats...');
  
  const formats = [
    { name: 'ETC1', format: TEXFormat.ETC1 },
    { name: 'ETC2', format: TEXFormat.ETC2 },
    { name: 'ETC2_EAC', format: TEXFormat.ETC2_EAC }
  ];
  
  let allPassed = true;
  
  for (const { name, format } of formats) {
    const tex = new TEX(
      0x00584554,
      64,
      64,
      format,
      1,
      0,
      false,
      [Buffer.from([0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88])]
    );
    
    try {
      const binaryData = tex.write('', true);
      const readTex = new TEX();
      readTex.read('', binaryData);
      
      const formatMatch = tex.format === readTex.format;
      const dataMatch = tex.data && readTex.data && 
        Buffer.compare(tex.data[0], readTex.data[0]) === 0;
      
      const passed = formatMatch && dataMatch;
      console.log(`  ${name}: ${passed ? '✅' : '❌'}`);
      
      if (!passed) allPassed = false;
    } catch (error) {
      console.log(`  ${name}: ❌ (Error: ${error.message})`);
      allPassed = false;
    }
  }
  
  console.log(`✅ Non-mipmap formats: ${allPassed ? 'PASSED' : 'FAILED'}`);
  return allPassed;
}

function main() {
  console.log('TEX Mipmaps and Format Test');
  console.log('============================\n');
  
  const results = [];
  
  try {
    results.push(testMipmapFlag());
    results.push(testNonMipmapFormats());
    
    const allPassed = results.every(result => result);
    
    console.log('\n============================');
    console.log(`Overall Result: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
    console.log('============================');
    
    process.exit(allPassed ? 0 : 1);
  } catch (error) {
    console.error(`❌ Test execution failed: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };