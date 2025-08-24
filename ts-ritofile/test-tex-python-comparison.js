/**
 * TEX Python Comparison Test
 * Validates TypeScript TEX implementation against Python reference
 */

const fs = require('fs');
const { execSync } = require('child_process');
const { TEX, TEXFormat } = require('./dist/formats/tex');

// Create Python test script
const pythonScript = `
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from pyritofile.tex import TEX, TEXFormat
import json

def test_tex_basic():
    """Test basic TEX functionality"""
    # Create a simple TEX object
    tex = TEX(
        signature=0x00584554,
        width=256,
        height=256,
        format=TEXFormat.DXT1,
        unknown1=1,
        unknown2=0,
        mipmaps=False,
        data=[bytes([0x01, 0x02, 0x03, 0x04])]
    )
    
    # Test JSON serialization
    json_data = tex.__json__()
    
    # Test binary serialization
    tex.write('test_python.tex')
    with open('test_python.tex', 'rb') as f:
        binary_data = f.read()
    os.remove('test_python.tex')
    
    return {
        'json': json_data,
        'binary_size': len(binary_data),
        'binary_header': list(binary_data[:16])  # First 16 bytes
    }

def test_tex_formats():
    """Test TEX format enum values"""
    formats = {}
    for format_val in TEXFormat:
        formats[format_val.name] = format_val.value
    return formats

if __name__ == '__main__':
    results = {
        'basic_test': test_tex_basic(),
        'formats': test_tex_formats()
    }
    print(json.dumps(results, indent=2))
`;

// Write Python test script
fs.writeFileSync('python_tex_test.py', pythonScript);

console.log('TEX Python Comparison Test');
console.log('===========================\n');

try {
    // Run Python test
    console.log('Running Python reference test...');
    const pythonOutput = execSync('python python_tex_test.py', { encoding: 'utf8' });
    const pythonResults = JSON.parse(pythonOutput);
    
    console.log('✅ Python test completed\n');
    
    // Run TypeScript equivalent test
    console.log('Running TypeScript test...');
    
    // Test 1: Basic TEX functionality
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
    
    // Test JSON serialization
    const tsJsonData = tex.__json__();
    
    // Test binary serialization
    tex.write('test_typescript.tex');
    const tsBinaryData = fs.readFileSync('test_typescript.tex');
    fs.unlinkSync('test_typescript.tex');
    
    const tsResults = {
        json: tsJsonData,
        binary_size: tsBinaryData.length,
        binary_header: Array.from(tsBinaryData.slice(0, 16))
    };
    
    // Test 2: Format enum values
    const tsFormats = {};
    for (const [key, value] of Object.entries(TEXFormat)) {
        if (typeof value === 'number') {
            tsFormats[key] = value;
        }
    }
    
    console.log('✅ TypeScript test completed\n');
    
    // Compare results
    console.log('Comparing results...\n');
    
    let allPassed = true;
    
    // Compare JSON structure
    console.log('1. JSON Structure Comparison:');
    const pyJson = pythonResults.basic_test.json;
    const tsJson = tsResults.json;
    
    const jsonFields = ['signature', 'width', 'height', 'format', 'unknown1', 'unknown2', 'mipmaps'];
    for (const field of jsonFields) {
        const pyValue = pyJson[field];
        const tsValue = tsJson[field];
        
        if (JSON.stringify(pyValue) === JSON.stringify(tsValue)) {
            console.log(`  ${field}: ✅ (${JSON.stringify(pyValue)})`);
        } else {
            console.log(`  ${field}: ❌ Python: ${JSON.stringify(pyValue)}, TypeScript: ${JSON.stringify(tsValue)}`);
            allPassed = false;
        }
    }
    
    // Compare data arrays
    const pyData = pyJson.data;
    const tsData = tsJson.data;
    if (pyData && tsData && pyData.length === tsData.length) {
        let dataMatch = true;
        for (let i = 0; i < pyData.length; i++) {
            if (JSON.stringify(pyData[i]) !== JSON.stringify(tsData[i])) {
                dataMatch = false;
                break;
            }
        }
        if (dataMatch) {
            console.log(`  data: ✅ (${pyData.length} arrays match)`);
        } else {
            console.log(`  data: ❌ Arrays don't match`);
            allPassed = false;
        }
    } else {
        console.log(`  data: ❌ Array lengths don't match`);
        allPassed = false;
    }
    
    // Compare binary output
    console.log('\n2. Binary Output Comparison:');
    if (pythonResults.basic_test.binary_size === tsResults.binary_size) {
        console.log(`  Size: ✅ (${tsResults.binary_size} bytes)`);
    } else {
        console.log(`  Size: ❌ Python: ${pythonResults.basic_test.binary_size}, TypeScript: ${tsResults.binary_size}`);
        allPassed = false;
    }
    
    // Compare binary headers
    const pyHeader = pythonResults.basic_test.binary_header;
    const tsHeader = tsResults.binary_header;
    if (JSON.stringify(pyHeader) === JSON.stringify(tsHeader)) {
        console.log(`  Header: ✅ (${pyHeader.join(', ')})`);
    } else {
        console.log(`  Header: ❌ Python: [${pyHeader.join(', ')}], TypeScript: [${tsHeader.join(', ')}]`);
        allPassed = false;
    }
    
    // Compare format enums
    console.log('\n3. Format Enum Comparison:');
    const pyFormats = pythonResults.formats;
    for (const [name, value] of Object.entries(pyFormats)) {
        if (tsFormats[name] === value) {
            console.log(`  ${name}: ✅ (${value})`);
        } else {
            console.log(`  ${name}: ❌ Python: ${value}, TypeScript: ${tsFormats[name]}`);
            allPassed = false;
        }
    }
    
    // Final result
    console.log('\n===========================');
    if (allPassed) {
        console.log('Overall Result: ✅ ALL TESTS PASSED');
        console.log('🎉 TEX implementation is validated against Python!');
        process.exit(0);
    } else {
        console.log('Overall Result: ❌ SOME TESTS FAILED');
        console.log('💥 Please review the implementation differences.');
        process.exit(1);
    }
    
} catch (error) {
    console.error('❌ Test failed with error:', error.message);
    process.exit(1);
} finally {
    // Cleanup
    if (fs.existsSync('python_tex_test.py')) {
        fs.unlinkSync('python_tex_test.py');
    }
    if (fs.existsSync('test_python.tex')) {
        fs.unlinkSync('test_python.tex');
    }
    if (fs.existsSync('test_typescript.tex')) {
        fs.unlinkSync('test_typescript.tex');
    }
}