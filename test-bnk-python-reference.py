#!/usr/bin/env python3

import sys
import os
sys.path.insert(0, 'pyritofile')

from pyritofile import BNK, BNKObjectType
from pyritofile.bnk import BNKHelper
import json

def create_reference_data():
    """Create reference data for BNK format validation"""
    
    print("=== BNK Python Reference Generation ===")
    
    # Test 1: BNKObjectType enum values
    print("\n1. BNKObjectType enum values:")
    enum_values = {}
    for attr_name in dir(BNKObjectType):
        if not attr_name.startswith('_'):
            try:
                value = getattr(BNKObjectType, attr_name)
                if isinstance(value, int):
                    enum_values[attr_name] = value
                    print(f"  {attr_name}: {value}")
            except:
                pass
    
    # Test 2: BNK class structure
    print("\n2. BNK class structure:")
    bnk = BNK()
    print(f"  __slots__: {bnk.__slots__}")
    
    # Test 3: BNKHelper methods
    print("\n3. BNKHelper methods:")
    helper_methods = [method for method in dir(BNKHelper) if not method.startswith('_')]
    print(f"  Available methods: {helper_methods}")
    
    # Test 4: Create a minimal BNK structure for JSON comparison
    print("\n4. Creating minimal BNK structure...")
    
    # Create a minimal valid BNK structure
    from pyritofile.bnk import BNKSectionData, BNKWem, BNKObject, BNKObjectData
    
    bnk.bkhd = BNKSectionData()
    bnk.bkhd.version = 134
    bnk.bkhd.id = 0
    bnk.bkhd.unk = b'\x3e\x5d\x70\x17\x00\x00\x00\x00\xfa\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00'
    
    bnk.didx = BNKSectionData()
    bnk.didx.wems = []
    
    # Add a sample WEM
    wem = BNKWem()
    wem.id = 12345
    wem.offset = 0
    wem.size = 1024
    bnk.didx.wems.append(wem)
    
    bnk.data = BNKSectionData()
    bnk.data.start_offset = 100
    
    bnk.hirc = BNKSectionData()
    bnk.hirc.objects = []
    
    # Add a sample Sound object
    sound_obj = BNKObject()
    sound_obj.id = 67890
    sound_obj.type = BNKObjectType.Sound
    sound_obj.size = 32
    sound_obj.data = BNKObjectData()
    sound_obj.data.stream_type = 1
    sound_obj.data.wem_id = 12345
    sound_obj.data.source_id = 54321
    sound_obj.data.object_id = 98765
    bnk.hirc.objects.append(sound_obj)
    
    # Add a sample Event object
    event_obj = BNKObject()
    event_obj.id = 11111
    event_obj.type = BNKObjectType.Event
    event_obj.size = 16
    event_obj.data = BNKObjectData()
    event_obj.data.action_ids = [22222, 33333]
    bnk.hirc.objects.append(event_obj)
    
    bnk.unknown_sections = []
    
    # Test JSON serialization
    print("\n5. Testing JSON serialization...")
    try:
        # Create a proper JSON structure manually since BNKSectionData doesn't have __json__
        json_data = {
            "bkhd": {
                "version": bnk.bkhd.version,
                "id": bnk.bkhd.id,
                "unk": bnk.bkhd.unk.hex() if hasattr(bnk.bkhd, 'unk') else None
            },
            "didx": {
                "wems": [wem.__json__() for wem in bnk.didx.wems]
            },
            "data": {
                "start_offset": bnk.data.start_offset
            },
            "hirc": {
                "objects": [obj.__json__() for obj in bnk.hirc.objects]
            },
            "unknown_sections": bnk.unknown_sections
        }
        
        json_str = json.dumps(json_data, indent=2, default=str)
        print("✓ JSON serialization successful")
        
        # Save reference JSON
        with open('python_bnk_reference.json', 'w') as f:
            f.write(json_str)
        print("✓ Reference JSON saved to python_bnk_reference.json")
        
    except Exception as e:
        print(f"✗ JSON serialization failed: {e}")
    
    # Save enum values for comparison
    with open('python_bnk_enum_reference.json', 'w') as f:
        json.dump(enum_values, f, indent=2)
    print("✓ Enum reference saved to python_bnk_enum_reference.json")
    
    print("\n=== Python Reference Generation Complete ===")

if __name__ == "__main__":
    create_reference_data()