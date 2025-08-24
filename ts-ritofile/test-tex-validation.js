/**
 * TEX Format Validation Test
 * Validates TypeScript TEX implementation against Python reference
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Import the TypeScript TEX implementation
const { TEX, TEXFormat } = require('./dist/formats/tex');

// Test data for validation
const testCases = [
  {
    name: 'Basic TEX structure',
    data: {
      signature: 0x00584554,
      width: 256,
      height: 256,
      format: TEXFormat.DXT1,
      unknown1: 1,
      unknown2: 0,
      mipmaps: false,
      data: [Buffer.from([0x01, 0x02, 0x03, 0x04])]
    }
  },
  {
    name: 'TEX with mipmaps',
    data: {
      signature: 0x00584554,
      width: 512,
      height: 512,
      format: TEXFormat.DXT5,
      unknown1: 1,
      unknown2: 0,
      mipmaps: true,
      data: [
        Buffer.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08]),
        Buffer.from([0x09, 0x0A, 0x0B, 0x0C])
      ]
    }
  },
  {
    name: 'RGBA8 format',
    data: {
      signature: 0x00584554,
      width: 128,
      height: 128,
      format: TEXFormat.RGBA8,
      unknown1: 1,
      unknown2: 0,
      mipmaps: false,
      data: [Buffer.from(Array(128 * 128 * 4).fill(0xFF))]
    }
  }
];

function createPythonTestScript() {
  return `
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

import pyritofile.tex as tex_module
from pyritofile.tex import TEX, TEXFormat
import json
from io import BytesIO

def test_tex_creation():
    """Test creating TEX objects with various configurations"""
    results = []
    
    # Test case 1: Basic TEX structure
    tex1 = TEX(
        signature=0x00584554,
        width=256,
        height=256,
        format=TEXFormat.DXT1,
        unknown1=1,
        unknown2=0,
        mipmaps=False,
        data=[bytes([0x01, 0x02, 0x03, 0x04])]
    )
    results.append({
        'name': 'Basic TEX structure',
        'json': tex1.__json__(),
        'format_name': tex1.format.name if tex1.format else None
    })
    
    # Test case 2: TEX with mipmaps
    tex2 = TEX(
        signature=0x00584554,
        width=512,
        height=512,
        format=TEXFormat.DXT5,
        unknown1=1,
        unknown2=0,
        mipmaps=True,
        data=[
            bytes([0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08]),
            bytes([0x09, 0x0A, 0x0B, 0x0C])
        ]
    )
    results.append({
        'name': 'TEX with mipmaps',
        'json': tex2.__json__(),
        'format_name': tex2.format.name if tex2.format else None
    })
    
    # Test case 3: RGBA8 format
    tex3 = TEX(
        signature=0x00584554,
        width=128,
        height=128,
        format=TEXFormat.RGBA8,
        unknown1=1,
        unknown2=0,
        mipmaps=False,
        data=[bytes([0xFF] * (128 * 128 * 4))]
    )
    results.append({
        'name': 'RGBA8 format',
        'json': tex3.__json__(),
        'format_name': tex3.format.name if tex3.format else None
    })
    
    return results

def test_tex_serialization():
    """Test TEX binary serialization and parsing"""
    results = []
    
    # Create a simple TEX file
    tex = TEX(
        signature=0x00584554,
        width=64,
        height=64,
        format=TEXFormat.DXT1,
        unknown1=1,
        unknown2=0,
        mipmaps=False,
        data=[bytes([0xAA, 0xBB, 0xCC, 0xDD] * 32)]  # Simple pattern
    )
    
    # Write to buffer
    tex.write('test_temp.tex')
    with open('test_temp.tex', 'rb') as f:
        binary_data = f.read()
    os.remove('test_temp.tex')
    
    # Read back from buffer
    tex_read = TEX()
    tex_read.read('', raw=binary_data)
    
    results.append({
        'name': 'Round-trip serialization',
        'original': tex.__json__(),
        'read_back': tex_read.__json__(),
        'binary_length': len(binary_data),
        'data_matches': tex.data[0] == tex_read.data[0] if tex.data and tex_read.data else False
    })
    
    return results

def test_tex_formats():
    """Test all TEX format enum values"""
    formats = []
    for format_val in TEXFormat:
        formats.append({
            'name': format_val.name,
            'value': format_val.value,
            'json': format_val.__json__()
        })
    return formats

if __name__ == '__main__':
    results = {
        'creation_tests': test_tex_creation(),
        'serialization_tests': test_tex_serialization(),
        'format_tests': test_tex_formats()
    }
    
    print(json.dumps(results, indent=2, default=str))
`;
}

function runPythonTests() {
  console.log('Running Python reference tests...');
  
  // Create Python test script
  const pythonScript = createPythonTestScript();
  fs.writeFileSync('python_tex_test.py', pythonScript);
  
  try {
    const pythonOutput = execSync('python python_tex_test.py', { encoding: 'utf8' });
    const pythonResults = JSON.parse(pythonOutput);
    
    // Clean up
    fs.unlinkSync('python_tex_test.py');
    
    return pythonResults;
  } catch (error) {
    console.error('Failed to run Python tests:', error.message);
    // Clean up on error
    if (fs.existsSync('python_tex_test.py')) {
      fs.unlinkSync('python_tex_test.py');
    }
    return null;
  }
}

function runTypeScriptTests() {
  console.log('Running TypeScript implementation tests...');
  
  const results = {
    creation_tests: [],
    serialization_tests: [],
    format_tests: []
  };
  
  // Test case 1: Basic TEX structure
  const tex1 = new TEX(
    0x00584554,
    256,
    256,
    TEXFormat.DXT1,
    1,
    0,
    false,
    [Buffer.from([0x01, 0x02, 0x03, 0x04])]
  );
  results.creation_tests.push({
    name: 'Basic TEX structure',
    json: tex1.toJSON(),
    format_name: tex1.format !== undefined ? TEXFormat[tex1.format] : null
  });
  
  // Test case 2: TEX with mipmaps
  const tex2 = new TEX(
    0x00584554,
    512,
    512,
    TEXFormat.DXT5,
    1,
    0,
    true,
    [
      Buffer.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08]),
      Buffer.from([0x09, 0x0A, 0x0B, 0x0C])
    ]
  );
  results.creation_tests.push({
    name: 'TEX with mipmaps',
    json: tex2.toJSON(),
    format_name: tex2.format !== undefined ? TEXFormat[tex2.format] : null
  });
  
  // Test case 3: RGBA8 format
  const tex3 = new TEX(
    0x00584554,
    128,
    128,
    TEXFormat.RGBA8,
    1,
    0,
    false,
    [Buffer.from(Array(128 * 128 * 4).fill(0xFF))]
  );
  results.creation_tests.push({
    name: 'RGBA8 format',
    json: tex3.toJSON(),
    format_name: tex3.format !== undefined ? TEXFormat[tex3.format] : null
  });
  
  // Test serialization
  const tex_serial = new TEX(
    0x00584554,
    64,
    64,
    TEXFormat.DXT1,
    1,
    0,
    false,
    [Buffer.from(Array(32 * 4).fill(0).map((_, i) => [0xAA, 0xBB, 0xCC, 0xDD][i % 4]))]
  );
  
  try {
    // Write to buffer
    const binaryData = tex_serial.write('', true);
    
    // Read back from buffer
    const tex_read = new TEX();
    tex_read.read('', binaryData);
    
    results.serialization_tests.push({
      name: 'Round-trip serialization',
      original: tex_serial.toJSON(),
      read_back: tex_read.toJSON(),
      binary_length: binaryData ? binaryData.length : 0,
      data_matches: tex_serial.data && tex_read.data ? 
        Buffer.compare(tex_serial.data[0], tex_read.data[0]) === 0 : false
    });
  } catch (error) {
    results.serialization_tests.push({
      name: 'Round-trip serialization',
      error: error.message
    });
  }
  
  // Test formats
  for (const [name, value] of Object.entries(TEXFormat)) {
    if (typeof value === 'number') {
      results.format_tests.push({
        name: name,
        value: value,
        json: name
      });
    }
  }
  
  return results;
}

function compareResults(pythonResults, tsResults) {
  console.log('\n=== COMPARISON RESULTS ===\n');
  
  let allPassed = true;
  
  // Compare creation tests
  console.log('1. Creation Tests:');
  for (let i = 0; i < pythonResults.creation_tests.length; i++) {
    const pyTest = pythonResults.creation_tests[i];
    const tsTest = tsResults.creation_tests[i];
    
    if (!tsTest) {
      console.log(`  ❌ ${pyTest.name}: Missing in TypeScript`);
      allPassed = false;
      continue;
    }
    
    const passed = JSON.stringify(pyTest.json) === JSON.stringify(tsTest.json) &&
                   pyTest.format_name === tsTest.format_name;
    
    console.log(`  ${passed ? '✅' : '❌'} ${pyTest.name}`);
    if (!passed) {
      console.log(`    Python: ${JSON.stringify(pyTest.json)}`);
      console.log(`    TypeScript: ${JSON.stringify(tsTest.json)}`);
      console.log(`    Format - Python: ${pyTest.format_name}, TypeScript: ${tsTest.format_name}`);
      allPassed = false;
    }
  }
  
  // Compare serialization tests
  console.log('\n2. Serialization Tests:');
  for (let i = 0; i < pythonResults.serialization_tests.length; i++) {
    const pyTest = pythonResults.serialization_tests[i];
    const tsTest = tsResults.serialization_tests[i];
    
    if (!tsTest) {
      console.log(`  ❌ ${pyTest.name}: Missing in TypeScript`);
      allPassed = false;
      continue;
    }
    
    if (tsTest.error) {
      console.log(`  ❌ ${pyTest.name}: Error - ${tsTest.error}`);
      allPassed = false;
      continue;
    }
    
    const passed = pyTest.binary_length === tsTest.binary_length &&
                   pyTest.data_matches === tsTest.data_matches;
    
    console.log(`  ${passed ? '✅' : '❌'} ${pyTest.name}`);
    if (!passed) {
      console.log(`    Binary length - Python: ${pyTest.binary_length}, TypeScript: ${tsTest.binary_length}`);
      console.log(`    Data matches - Python: ${pyTest.data_matches}, TypeScript: ${tsTest.data_matches}`);
      allPassed = false;
    }
  }
  
  // Compare format tests
  console.log('\n3. Format Tests:');
  const pyFormats = new Map(pythonResults.format_tests.map(f => [f.name, f]));
  const tsFormats = new Map(tsResults.format_tests.map(f => [f.name, f]));
  
  for (const [name, pyFormat] of pyFormats) {
    const tsFormat = tsFormats.get(name);
    if (!tsFormat) {
      console.log(`  ❌ ${name}: Missing in TypeScript`);
      allPassed = false;
      continue;
    }
    
    const passed = pyFormat.value === tsFormat.value && pyFormat.json === tsFormat.json;
    console.log(`  ${passed ? '✅' : '❌'} ${name} (${pyFormat.value})`);
    if (!passed) {
      console.log(`    Python: value=${pyFormat.value}, json=${pyFormat.json}`);
      console.log(`    TypeScript: value=${tsFormat.value}, json=${tsFormat.json}`);
      allPassed = false;
    }
  }
  
  console.log(`\n=== OVERALL RESULT: ${allPassed ? '✅ PASSED' : '❌ FAILED'} ===\n`);
  return allPassed;
}

function main() {
  console.log('TEX Format Validation Test');
  console.log('==========================\n');
  
  // Run Python reference tests
  const pythonResults = runPythonTests();
  if (!pythonResults) {
    console.log('❌ Failed to run Python reference tests');
    process.exit(1);
  }
  
  // Run TypeScript tests
  const tsResults = runTypeScriptTests();
  
  // Compare results
  const success = compareResults(pythonResults, tsResults);
  
  if (success) {
    console.log('🎉 All tests passed! TEX implementation is validated.');
    process.exit(0);
  } else {
    console.log('💥 Some tests failed. Please review the implementation.');
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };