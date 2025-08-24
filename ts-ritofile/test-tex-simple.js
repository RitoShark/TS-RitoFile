/**
 * Simple TEX Format Test
 * Tests basic functionality of the TEX implementation
 */

const { TEX, TEXFormat } = require('./dist/formats/tex');

function testBasicTEXCreation() {
  console.log('Testing basic TEX creation...');
  
  const tex = new TEX(
    0x00584554,  // signature
    256,         // width
    256,         // height
    TEXFormat.DXT1, // format
    1,           // unknown1
    0,           // unknown2
    false,       // mipmaps
    [Buffer.from([0x01, 0x02, 0x03, 0x04])] // data
  );
  
  console.log('✅ TEX object created successfully');
  console.log(`  Signature: 0x${tex.signature?.toString(16)}`);
  console.log(`  Dimensions: ${tex.width}x${tex.height}`);
  console.log(`  Format: ${TEXFormat[tex.format]} (${tex.format})`);
  console.log(`  Mipmaps: ${tex.mipmaps}`);
  console.log(`  Data length: ${tex.data?.[0]?.length} bytes`);
  
  return tex;
}

function testTEXSerialization() {
  console.log('\nTesting TEX serialization...');
  
  const originalTex = new TEX(
    0x00584554,
    64,
    64,
    TEXFormat.DXT1,
    1,
    0,
    false,
    [Buffer.from([0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF])]
  );
  
  try {
    // Write to buffer
    const binaryData = originalTex.write('', true);
    console.log(`✅ Serialized to ${binaryData?.length} bytes`);
    
    // Read back from buffer
    const readTex = new TEX();
    readTex.read('', binaryData);
    
    // Compare key properties
    const signaturesMatch = originalTex.signature === readTex.signature;
    const dimensionsMatch = originalTex.width === readTex.width && originalTex.height === readTex.height;
    const formatsMatch = originalTex.format === readTex.format;
    const mipmapsMatch = originalTex.mipmaps === readTex.mipmaps;
    const dataMatches = originalTex.data && readTex.data && 
      Buffer.compare(originalTex.data[0], readTex.data[0]) === 0;
    
    console.log(`  Signature match: ${signaturesMatch ? '✅' : '❌'}`);
    console.log(`  Dimensions match: ${dimensionsMatch ? '✅' : '❌'}`);
    console.log(`  Format match: ${formatsMatch ? '✅' : '❌'}`);
    console.log(`  Mipmaps match: ${mipmapsMatch ? '✅' : '❌'}`);
    console.log(`  Data match: ${dataMatches ? '✅' : '❌'}`);
    
    // Debug data comparison
    if (!dataMatches) {
      console.log(`  Original data: [${Array.from(originalTex.data[0]).join(', ')}]`);
      console.log(`  Read data: [${Array.from(readTex.data[0]).join(', ')}]`);
      console.log(`  Original length: ${originalTex.data[0].length}, Read length: ${readTex.data[0].length}`);
    }
    
    const allMatch = signaturesMatch && dimensionsMatch && formatsMatch && mipmapsMatch && dataMatches;
    console.log(`✅ Round-trip serialization: ${allMatch ? 'PASSED' : 'FAILED'}`);
    
    return allMatch;
  } catch (error) {
    console.log(`❌ Serialization failed: ${error.message}`);
    return false;
  }
}

function testTEXFormats() {
  console.log('\nTesting TEX format enum...');
  
  const expectedFormats = {
    ETC1: 1,
    ETC2: 2,
    ETC2_EAC: 3,
    DXT1: 10,
    DXT1_: 11,
    DXT5: 12,
    RGBA8: 20
  };
  
  let allMatch = true;
  for (const [name, expectedValue] of Object.entries(expectedFormats)) {
    const actualValue = TEXFormat[name];
    const matches = actualValue === expectedValue;
    console.log(`  ${name}: ${matches ? '✅' : '❌'} (expected: ${expectedValue}, actual: ${actualValue})`);
    if (!matches) allMatch = false;
  }
  
  console.log(`✅ Format enum: ${allMatch ? 'PASSED' : 'FAILED'}`);
  return allMatch;
}

function testTEXJSON() {
  console.log('\nTesting TEX JSON serialization...');
  
  const tex = new TEX(
    0x00584554,
    128,
    128,
    TEXFormat.RGBA8,
    1,
    0,
    false,
    [Buffer.from([0x11, 0x22, 0x33, 0x44])]
  );
  
  const json = tex.toJSON();
  
  const hasAllProperties = json.signature !== undefined &&
    json.width !== undefined &&
    json.height !== undefined &&
    json.format !== undefined &&
    json.unknown1 !== undefined &&
    json.unknown2 !== undefined &&
    json.mipmaps !== undefined &&
    json.data !== undefined;
  
  console.log(`  Has all properties: ${hasAllProperties ? '✅' : '❌'}`);
  console.log(`  Format as string: ${json.format === 'RGBA8' ? '✅' : '❌'}`);
  console.log(`  Data as array: ${Array.isArray(json.data) && Array.isArray(json.data[0]) ? '✅' : '❌'}`);
  
  const allGood = hasAllProperties && json.format === 'RGBA8' && Array.isArray(json.data) && Array.isArray(json.data[0]);
  console.log(`✅ JSON serialization: ${allGood ? 'PASSED' : 'FAILED'}`);
  
  return allGood;
}

function main() {
  console.log('TEX Format Implementation Test');
  console.log('==============================\n');
  
  const results = [];
  
  try {
    testBasicTEXCreation();
    results.push(testTEXSerialization());
    results.push(testTEXFormats());
    results.push(testTEXJSON());
    
    const allPassed = results.every(result => result);
    
    console.log('\n==============================');
    console.log(`Overall Result: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
    console.log('==============================');
    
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