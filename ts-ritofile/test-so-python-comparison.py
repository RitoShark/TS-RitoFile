#!/usr/bin/env python3

import sys
import os
sys.path.append('../pyritofile')

from pyritofile.so import SO, SOFlag
from pyritofile.structs import Vector
import json

print("=== SO Python Reference Implementation ===\n")

# Test 1: Create test SCO data and write it
print("Test 1: Create and write SCO data")
so = SO()
so.signature = '[ObjectBegin]'
so.name = 'PythonTest'
so.central = Vector(1.0, 2.0, 3.0)
so.pivot = Vector(0.5, 1.5, 2.5)
so.material = 'TestMaterial'

# Add vertices
so.positions = [
    Vector(0.0, 0.0, 0.0),
    Vector(1.0, 0.0, 0.0),
    Vector(0.0, 1.0, 0.0)
]

# Add indices for one triangle
so.indices = [0, 1, 2]

# Add UVs
so.uvs = [
    Vector(0.0, 0.0),
    Vector(1.0, 0.0),
    Vector(0.5, 1.0)
]

# Write SCO
sco_content = so.write_sco('', True)
print("SCO content written:")
print(sco_content[:200] + "...")

# Test 2: Read SCO data back
print("\nTest 2: Read SCO data back")
so2 = SO()
so2.read_sco('', sco_content.encode('ascii'))
print(f"Name: {so2.name}")
print(f"Central: {so2.central.x}, {so2.central.y}, {so2.central.z}")
print(f"Pivot: {so2.pivot.x}, {so2.pivot.y}, {so2.pivot.z}")
print(f"Vertices: {len(so2.positions)}")
print(f"Indices: {len(so2.indices)}")
print(f"Material: {so2.material}")

# Test 3: JSON serialization
print("\nTest 3: JSON serialization")
json_data = so2.__json__()
print("JSON keys:", list(json_data.keys()))
print("JSON sample:", str(json_data)[:100] + "...")

# Save reference data for TypeScript comparison
reference_data = {
    'sco_content': sco_content,

    'parsed_sco': {
        'name': so2.name,
        'central': [so2.central.x, so2.central.y, so2.central.z],
        'pivot': [so2.pivot.x, so2.pivot.y, so2.pivot.z] if so2.pivot else None,
        'vertices_count': len(so2.positions),
        'indices_count': len(so2.indices),
        'material': so2.material
    }
}

with open('python_so_reference.json', 'w') as f:
    json.dump(reference_data, f, indent=2)

print("\nReference data saved to python_so_reference.json")
print("=== Python Reference Complete ===")