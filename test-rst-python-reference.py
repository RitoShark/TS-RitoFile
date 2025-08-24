#!/usr/bin/env python3
"""
Generate reference RST data for TypeScript validation
"""

import sys
import os
sys.path.append('pyritofile')

from pyritofile import RST
import json

def create_reference_data():
    """Create reference RST data for comparison"""
    
    # Test data
    test_entries = {
        "12345": "Hello World",
        "67890": "Test String", 
        "abcdef": "Another Entry",
        "test_key": "Test Value",
        "unicode_test": "Unicode: éñ中文🎮"
    }
    
    print("Creating Python RST reference data...")
    
    # Create RST instance
    rst = RST(entries=test_entries)
    
    # Write RST file
    rst.write("python_reference.rst")
    print(f"✓ Python RST file written")
    
    # Write JSON for comparison
    with open("python_reference.json", "w", encoding="utf-8") as f:
        json.dump(rst.__json__(), f, indent=2, ensure_ascii=False)
    print(f"✓ Python JSON reference written")
    
    # Print some debug info
    print(f"Entries: {len(rst.entries)}")
    print(f"Version: {rst.version}")
    print(f"Hash bits: {rst.hash_bits}")
    
    # Test hash function
    from xxhash import xxh3_64_intdigest
    test_hash = xxh3_64_intdigest("test_string")
    print(f"xxh3_64_intdigest('test_string') = {test_hash}")
    
    return True

if __name__ == "__main__":
    try:
        create_reference_data()
        print("✅ Python reference data created successfully")
    except Exception as e:
        print(f"❌ Error creating reference data: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)