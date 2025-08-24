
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
