#!/usr/bin/env python3

def debug_FNV1a(s):
    print(f'Debugging FNV1a for "{s}"')
    
    h = 0x811c9dc5
    print(f'Initial hash: 0x{h:08x}')
    
    # This is what Python does
    bytes_data = s.encode('ascii').lower()
    print(f'Bytes after encode+lower: {list(bytes_data)}')
    
    for i, b in enumerate(bytes_data):
        print(f'  Byte {i}: {b} (0x{b:02x}) \'{chr(b)}\'')
        old_h = h
        h = ((h ^ b) * 0x01000193) % 0x100000000
        print(f'    {old_h:08x} ^ {b} = {old_h ^ b:08x}')
        print(f'    {old_h ^ b:08x} * 01000193 = {(old_h ^ b) * 0x01000193:016x}')
        print(f'    Result after mod: 0x{h:08x}')
    
    print(f'Final hash: 0x{h:08x}')
    return h

# Test with "test"
result = debug_FNV1a("test")
print()

# Test with "a"  
result = debug_FNV1a("a")
print()

# Test with "special!@#$%^&*()"
result = debug_FNV1a("special!@#$%^&*()")