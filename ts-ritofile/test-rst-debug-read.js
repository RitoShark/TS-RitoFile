/**
 * Debug RST reading to understand why strings are empty
 */

const { RST, BinStream } = require('./dist/index');
const fs = require('fs');

function debugRSTRead() {
  console.log('Debugging RST read process...\n');
  
  try {
    // Read the Python-generated RST file
    const rstPath = '../python_reference.rst';
    if (!fs.existsSync(rstPath)) {
      console.log('Python reference RST file not found');
      return;
    }
    
    // Read raw file data
    const rawData = fs.readFileSync(rstPath);
    console.log(`Raw file size: ${rawData.length} bytes`);
    console.log(`First 32 bytes: ${rawData.subarray(0, 32).toString('hex')}`);
    
    // Create BinStream and debug step by step
    const stream = BinStream.fromBuffer(rawData);
    
    // Read magic
    const [magic] = stream.read_s(3);
    console.log(`Magic: "${magic}"`);
    
    // Read version
    const [version] = stream.read_u8();
    console.log(`Version: ${version}`);
    
    // Read count
    const [count] = stream.read_ul();
    console.log(`Count: ${count}`);
    
    console.log(`Stream position after headers: ${stream.tell()}`);
    
    const hashBits = 38;
    const hashMask = (1n << BigInt(hashBits)) - 1n;
    const entries = [];
    
    // Read entry headers
    console.log('\nReading entry headers:');
    for (let i = 0; i < count; i++) {
      const [v] = stream.read_ull();
      const offset = Number(v >> BigInt(hashBits));
      const bHash = v & hashMask;
      entries.push([offset, bHash]);
      console.log(`Entry ${i}: offset=${offset}, hash=${bHash}`);
    }
    
    console.log(`Stream position after entry headers: ${stream.tell()}`);
    
    // Get remaining data
    const remainingData = stream.getBuffer().subarray(stream.tell());
    console.log(`Remaining data size: ${remainingData.length} bytes`);
    console.log(`Remaining data (hex): ${remainingData.toString('hex')}`);
    console.log(`Remaining data (ascii): ${remainingData.toString('ascii').replace(/\0/g, '\\0')}`);
    
    // Parse strings
    console.log('\nParsing strings:');
    for (const [offset, bHash] of entries) {
      console.log(`\nProcessing entry with offset=${offset}, hash=${bHash}`);
      
      if (offset >= remainingData.length) {
        console.log(`  Offset ${offset} is beyond remaining data length ${remainingData.length}`);
        continue;
      }
      
      const end = remainingData.indexOf(0, offset);
      console.log(`  Null terminator found at: ${end}`);
      
      const stringData = remainingData.subarray(offset, end === -1 ? undefined : end);
      console.log(`  String data (hex): ${stringData.toString('hex')}`);
      console.log(`  String data (utf8): "${stringData.toString('utf-8')}"`);
      console.log(`  String data (ascii): "${stringData.toString('ascii')}"`);
    }
    
    // Now try the actual RST read
    console.log('\n\nTrying actual RST read:');
    const rst = new RST();
    rst.read(rstPath);
    
    console.log('RST entries:');
    for (const [key, value] of Object.entries(rst.entries)) {
      console.log(`  ${key}: "${value}"`);
    }
    
  } catch (error) {
    console.error('Debug failed:', error.message);
    console.error(error.stack);
  }
}

debugRSTRead();