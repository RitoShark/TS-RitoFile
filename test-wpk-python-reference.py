#!/usr/bin/env python3
"""
Python reference implementation test for WPK format
Generates reference data for TypeScript comparison
"""

import sys
import os
import json

# Add the current directory to the path for pyritofile imports
sys.path.insert(0, os.path.dirname(__file__))

from pyritofile.wpk import WPK, WPKWem

def create_test_wpk():
    """Create a test WPK with sample data"""
    wpk = WPK()
    wpk.signature = 'r3d2'
    wpk.version = 1
    wpk.wems = [
        WPKWem(id=123456, offset=0, size=1024),
        WPKWem(id=789012, offset=0, size=2048),
        WPKWem(id=345678, offset=0, size=512)
    ]
    return wpk

def test_wpk_structure():
    """Test WPK structure and JSON serialization"""
    print("=== Python WPK Reference Test ===")
    
    # Test 1: Create WPK structure
    print("\n1. Testing WPK structure creation...")
    wpk = create_test_wpk()
    print(f"✓ WPK created with {len(wpk.wems)} WEMs")
    print(f"  - Signature: {wpk.signature}")
    print(f"  - Version: {wpk.version}")
    
    # Test 2: JSON serialization
    print("\n2. Testing JSON serialization...")
    wpk_json = wpk.__json__()
    
    # Convert WEMs to JSON manually
    wpk_json_serializable = {
        'signature': wpk_json['signature'],
        'version': wpk_json['version'],
        'wems': [wem.__json__() for wem in wpk_json['wems']]
    }
    
    print("✓ WPK JSON structure:")
    print(json.dumps(wpk_json_serializable, indent=2))
    
    # Test WEM JSON
    for i, wem in enumerate(wpk.wems):
        wem_json = wem.__json__()
        print(f"✓ WEM {i} JSON: {json.dumps(wem_json)}")
    
    return wpk, wpk_json_serializable

def test_wpk_write_read():
    """Test WPK write and read operations"""
    print("\n3. Testing WPK write/read operations...")
    
    wpk = create_test_wpk()
    
    # Create test WEM data
    wem_data1 = bytes([0xAA] * 1024)
    wem_data2 = bytes([0xBB] * 2048) 
    wem_data3 = bytes([0xCC] * 512)
    wem_datas = [wem_data1, wem_data2, wem_data3]
    
    # Write to buffer
    try:
        buffer = wpk.write(None, wem_datas, raw=True)
        print(f"✓ WPK write successful, size: {len(buffer)} bytes")
        print(f"  - First 16 bytes: {' '.join(f'0x{b:02x}' for b in buffer[:16])}")
        
        # Verify signature
        signature = buffer[:4].decode('ascii')
        print(f"  - Signature in buffer: {signature}")
        
        # Read back
        read_wpk = WPK()
        read_wpk.read(None, raw=buffer)
        print("✓ WPK read successful")
        print(f"  - Signature: {read_wpk.signature}")
        print(f"  - Version: {read_wpk.version}")
        print(f"  - WEMs count: {len(read_wpk.wems)}")
        
        # Verify WEM data
        for i, wem in enumerate(read_wpk.wems):
            print(f"  - WEM {i}: id={wem.id}, offset={wem.offset}, size={wem.size}")
        
        # Convert to serializable JSON
        read_json = read_wpk.__json__()
        read_json_serializable = {
            'signature': read_json['signature'],
            'version': read_json['version'],
            'wems': [wem.__json__() for wem in read_json['wems']]
        }
        
        return buffer, read_json_serializable
        
    except Exception as e:
        print(f"✗ WPK write/read failed: {e}")
        return None, None

def test_empty_wpk():
    """Test empty WPK handling"""
    print("\n4. Testing empty WPK...")
    
    empty_wpk = WPK()
    empty_wpk.signature = 'r3d2'
    empty_wpk.version = 1
    empty_wpk.wems = []
    
    try:
        buffer = empty_wpk.write(None, [], raw=True)
        print(f"✓ Empty WPK write successful, size: {len(buffer)} bytes")
        
        read_empty_wpk = WPK()
        read_empty_wpk.read(None, raw=buffer)
        print(f"✓ Empty WPK read successful, WEMs count: {len(read_empty_wpk.wems)}")
        
        # Convert to serializable JSON
        empty_json = read_empty_wpk.__json__()
        empty_json_serializable = {
            'signature': empty_json['signature'],
            'version': empty_json['version'],
            'wems': [wem.__json__() for wem in empty_json['wems']]
        }
        
        return buffer, empty_json_serializable
        
    except Exception as e:
        print(f"✗ Empty WPK test failed: {e}")
        return None, None

def save_reference_data():
    """Save reference data for TypeScript comparison"""
    print("\n5. Saving reference data...")
    
    reference_data = {}
    
    # Test basic structure
    wpk, wpk_json = test_wpk_structure()
    reference_data['basic_structure'] = wpk_json
    
    # Test write/read
    buffer, read_json = test_wpk_write_read()
    if buffer and read_json:
        reference_data['write_read_test'] = {
            'buffer_size': len(buffer),
            'buffer_first_16': list(buffer[:16]),
            'read_structure': read_json
        }
    
    # Test empty WPK
    empty_buffer, empty_json = test_empty_wpk()
    if empty_buffer and empty_json:
        reference_data['empty_wpk_test'] = {
            'buffer_size': len(empty_buffer),
            'buffer_first_16': list(empty_buffer[:16]),
            'read_structure': empty_json
        }
    
    # Save to file
    with open('python_wpk_reference.json', 'w') as f:
        json.dump(reference_data, f, indent=2)
    
    print("✓ Reference data saved to python_wpk_reference.json")
    
    return reference_data

if __name__ == "__main__":
    try:
        reference_data = save_reference_data()
        print(f"\n=== Python WPK Reference Test Complete ===")
        print(f"Generated reference data with {len(reference_data)} test cases")
    except Exception as e:
        print(f"✗ Python reference test failed: {e}")
        import traceback
        traceback.print_exc()