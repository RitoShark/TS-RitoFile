#!/usr/bin/env python3

import sys
import os
import json
from io import BytesIO

# Add pyritofile to path
sys.path.insert(0, 'pyritofile')

from pyritofile.anm import ANM, ANMPose, ANMTrack, ANMErrorMetric
from pyritofile.structs import Vector, Quaternion

def create_test_anm():
    """Create a test ANM with known data for comparison"""
    anm = ANM()
    anm.signature = 'r3d2anmd'
    anm.version = 5
    anm.duration = 10
    anm.fps = 30.0
    
    # Create a track
    track = ANMTrack()
    track.joint_hash = 12345
    track.poses = {}
    
    # Add poses
    for i in range(10):
        pose = ANMPose()
        pose.translate = Vector(i * 0.1, 0.0, 0.0)
        pose.rotate = Quaternion(0.0, 0.0, 0.0, 1.0)
        pose.scale = Vector(1.0, 1.0, 1.0)
        track.poses[i] = pose
    
    anm.tracks = [track]
    return anm

def test_anm_serialization():
    """Test ANM serialization and create reference data"""
    print("Creating Python ANM reference data...")
    
    anm = create_test_anm()
    
    # Write to buffer
    buffer = anm.write('', raw=True)
    
    # Create reference data
    reference = {
        'signature': anm.signature,
        'version': anm.version,
        'duration': anm.duration,
        'fps': anm.fps,
        'tracks_count': len(anm.tracks),
        'first_track_hash': anm.tracks[0].joint_hash if anm.tracks else None,
        'first_track_poses_count': len(anm.tracks[0].poses) if anm.tracks else 0,
        'buffer_size': len(buffer) if buffer else 0,
        'buffer_first_8_bytes': list(buffer[:8]) if buffer else []
    }
    
    # Save reference data
    with open('python_anm_reference.json', 'w') as f:
        json.dump(reference, f, indent=2)
    
    # Save binary data
    if buffer:
        with open('python_anm_reference.bin', 'wb') as f:
            f.write(buffer)
    
    print(f"Reference data created:")
    print(f"  Signature: {reference['signature']}")
    print(f"  Version: {reference['version']}")
    print(f"  Duration: {reference['duration']}")
    print(f"  FPS: {reference['fps']}")
    print(f"  Buffer size: {reference['buffer_size']} bytes")
    print(f"  First 8 bytes: {reference['buffer_first_8_bytes']}")

def test_helper_functions():
    """Test ANM helper functions"""
    print("\nTesting Python ANM helper functions...")
    
    from pyritofile.anm import ANMHepler
    
    # Test quaternion compression
    test_quat = Quaternion(0.0, 0.0, 0.0, 1.0)
    compressed = ANMHepler.compress_quat(test_quat)
    decompressed = ANMHepler.decompress_quat(compressed)
    
    print(f"Quaternion compression test:")
    print(f"  Original: {test_quat.x}, {test_quat.y}, {test_quat.z}, {test_quat.w}")
    print(f"  Compressed: {list(compressed)}")
    print(f"  Decompressed: {decompressed.x}, {decompressed.y}, {decompressed.z}, {decompressed.w}")
    
    # Test vector decompression
    min_vec = Vector(0.0, 0.0, 0.0)
    max_vec = Vector(10.0, 10.0, 10.0)
    test_bytes = bytes([0x80, 0x7F, 0x80, 0x7F, 0x80, 0x7F])
    decompressed_vec = ANMHepler.decompress_vec3(min_vec, max_vec, test_bytes)
    
    print(f"Vector decompression test:")
    print(f"  Min: {min_vec.x}, {min_vec.y}, {min_vec.z}")
    print(f"  Max: {max_vec.x}, {max_vec.y}, {max_vec.z}")
    print(f"  Bytes: {list(test_bytes)}")
    print(f"  Result: {decompressed_vec.x}, {decompressed_vec.y}, {decompressed_vec.z}")
    
    # Save helper function results
    helper_reference = {
        'quat_original': [test_quat.x, test_quat.y, test_quat.z, test_quat.w],
        'quat_compressed': list(compressed),
        'quat_decompressed': [decompressed.x, decompressed.y, decompressed.z, decompressed.w],
        'vec_min': [min_vec.x, min_vec.y, min_vec.z],
        'vec_max': [max_vec.x, max_vec.y, max_vec.z],
        'vec_bytes': list(test_bytes),
        'vec_result': [decompressed_vec.x, decompressed_vec.y, decompressed_vec.z]
    }
    
    with open('python_anm_helper_reference.json', 'w') as f:
        json.dump(helper_reference, f, indent=2)

if __name__ == '__main__':
    test_anm_serialization()
    test_helper_functions()
    print("\nPython reference data generation complete!")