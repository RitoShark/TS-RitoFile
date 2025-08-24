#!/usr/bin/env python3

"""
Python reference hash outputs for validation
"""

import sys
import os
sys.path.append('pyritofile')

from pyritofile.ermmm import Elf, FNV1, FNV1a
from pyritofile.bin import name_to_hex as bin_hash
from pyritofile.wad import name_to_hex as wad_hash

# Test cases
test_cases = [
    'test',
    'Test', 
    'TEST',
    'hello_world',
    'file.bin',
    'Characters/Aatrox/Skins/Base/Aatrox.skl',
    '',
    'a',
    '123',
    'special!@#$%^&*()'
]

print('=== Python Reference Hash Outputs ===\n')

print('FNV1 outputs:')
for test in test_cases:
    result = FNV1(test)
    print(f'  "{test}" -> {result:08x}')

print('\nFNV1a outputs:')
for test in test_cases:
    result = FNV1a(test)
    print(f'  "{test}" -> {result:08x}')

print('\nElf outputs:')
for test in test_cases:
    result = Elf(test)
    print(f'  "{test}" -> {result:08x}')

print('\nbin_hash outputs:')
for test in test_cases:
    result = bin_hash(test)
    print(f'  "{test}" -> {result}')

print('\nwad_hash outputs:')
for test in test_cases:
    result = wad_hash(test)
    print(f'  "{test}" -> {result}')

print('\n=== Python Reference Complete ===')