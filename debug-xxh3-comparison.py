#!/usr/bin/env python3
"""
Debug xxHash3 comparison between Python and TypeScript
"""

from xxhash import xxh3_64_intdigest

test_strings = [
    "test_string",
    "hello",
    "world",
    "abcdef",
    "test_key",
    "unicode_test"
]

print("Python xxHash3 results:")
for s in test_strings:
    hash_val = xxh3_64_intdigest(s.lower())
    print(f'xxh3_64_intdigest("{s.lower()}") = {hash_val}')