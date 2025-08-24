#!/usr/bin/env python3

import sys
import os
sys.path.append('../pyritofile')

from pyritofile.skn import SKN, SKNVertex, SKNSubmesh, SKNVertexType
from pyritofile.structs import Vector, BoundingBox, BoundingSphere
import json

def create_test_skn():
    """Create a simple test SKN file"""
    skn = SKN()
    skn.version = 1.1  # Use simpler version first
    
    # Create submesh
    submesh = SKNSubmesh()
    submesh.name = 'TestMesh'
    submesh.bin_hash = 'testmesh'
    submesh.vertex_start = 0
    submesh.vertex_count = 3
    submesh.index_start = 0
    submesh.index_count = 3
    skn.submeshes = [submesh]
    
    # Create indices
    skn.indices = [0, 1, 2]
    
    # Create vertices
    skn.vertices = []
    for i in range(3):
        vertex = SKNVertex()
        vertex.position = Vector(i, 0, 0)
        vertex.influences = (0, 0, 0, 0)
        vertex.weights = (1.0, 0.0, 0.0, 0.0)
        vertex.normal = Vector(0, 1, 0)
        vertex.uv = Vector(i * 0.5, 0)
        skn.vertices.append(vertex)
    
    return skn

def test_skn_creation():
    print("=== Python SKN Reference Test ===\n")
    
    # Create test SKN
    skn = create_test_skn()
    
    # Write to buffer
    buffer = skn.write('test_output.skn', raw=True)
    print(f"Created SKN buffer of {len(buffer)} bytes")
    
    # Parse it back
    parsed_skn = SKN()
    parsed_skn.read('test_output.skn', raw=buffer)
    
    print(f"Parsed SKN: {len(parsed_skn.submeshes)} submeshes, {len(parsed_skn.vertices)} vertices, {len(parsed_skn.indices)} indices")
    print(f"Version: {parsed_skn.version}, Vertex type: {parsed_skn.vertex_type}")
    
    # Test JSON serialization
    json_data = parsed_skn.__json__()
    print(f"JSON keys: {list(json_data.keys())}")
    
    # Test submesh properties
    submesh = parsed_skn.submeshes[0]
    print(f"Submesh: name='{submesh.name}', bin_hash='{submesh.bin_hash}'")
    print(f"Submesh: vertex_start={submesh.vertex_start}, vertex_count={submesh.vertex_count}")
    print(f"Submesh: index_start={submesh.index_start}, index_count={submesh.index_count}")
    
    # Test vertex properties
    vertex = parsed_skn.vertices[0]
    print(f"First vertex: position={vertex.position}, normal={vertex.normal}")
    print(f"First vertex: influences={vertex.influences}, weights={vertex.weights}")
    print(f"First vertex: uv={vertex.uv}")
    
    # Save JSON for comparison
    with open('python_skn_reference.json', 'w') as f:
        json.dump(json_data, f, indent=2, default=str)
    
    print("\n=== Python Reference Complete ===")

if __name__ == '__main__':
    test_skn_creation()