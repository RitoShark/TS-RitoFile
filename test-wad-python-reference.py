#!/usr/bin/env python3

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'pyritofile'))

from pyritofile.wad import WAD, WADChunk, WADCompressionType
import json

def create_test_wad():
    """Create a test WAD file with sample data for TypeScript comparison"""
    
    print("Creating Python WAD reference...")
    
    # Create WAD with test data
    wad = WAD()
    wad.signature = 'RW'
    wad.version = 3.3
    wad.chunks = []
    
    # Test chunk 1: Raw compression
    chunk1 = WADChunk()
    chunk1.id = 0
    chunk1.hash = 'test/file1.txt'
    chunk1.offset = 272 + 64  # After header and chunk table (2 chunks * 32 bytes each)
    chunk1.compressed_size = 11
    chunk1.decompressed_size = 11
    chunk1.compression_type = WADCompressionType.Raw
    chunk1.duplicated = False
    chunk1.subchunk_start = 0
    chunk1.subchunk_count = 0
    chunk1.checksum = 0
    chunk1.data = b'Hello World'
    chunk1.extension = 'txt'
    
    # Test chunk 2: Different data
    chunk2 = WADChunk()
    chunk2.id = 1
    chunk2.hash = 'test/file2.bin'
    chunk2.offset = 272 + 64 + 11  # After first chunk
    chunk2.compressed_size = 13
    chunk2.decompressed_size = 13
    chunk2.compression_type = WADCompressionType.Raw
    chunk2.duplicated = False
    chunk2.subchunk_start = 0
    chunk2.subchunk_count = 0
    chunk2.checksum = 0
    chunk2.data = b'Test Data 123'
    chunk2.extension = 'bin'
    
    wad.chunks = [chunk1, chunk2]
    
    # Write WAD to file using standard write method (should preserve our manual settings)
    wad.write('python_wad_reference.wad')
    
    # Create JSON reference
    reference_data = {
        'wad': wad.__json__(),
        'chunks': [chunk.__json__() for chunk in wad.chunks]
    }
    
    with open('python_wad_reference.json', 'w') as f:
        json.dump(reference_data, f, indent=2, default=str)
    
    print("✓ Python WAD reference created")
    print(f"  - WAD signature: {wad.signature}")
    print(f"  - WAD version: {wad.version}")
    print(f"  - Number of chunks: {len(wad.chunks)}")
    
    for i, chunk in enumerate(wad.chunks):
        print(f"  - Chunk {i}: {chunk.hash} ({chunk.compressed_size} bytes)")
    
    return wad

def test_wad_chunk_methods():
    """Test WADChunk methods for reference"""
    
    print("\nTesting WADChunk methods...")
    
    # Test default chunk creation
    default_chunk = WADChunk.default(
        id=99,
        hash='default/test.dat',
        compression_type=WADCompressionType.Gzip
    )
    
    print("✓ WADChunk.default() works")
    print(f"  - ID: {default_chunk.id}")
    print(f"  - Hash: {default_chunk.hash}")
    print(f"  - Compression: {default_chunk.compression_type}")
    
    # Test memory management
    default_chunk.data = b'Some test data'
    print(f"  - Data before free: {len(default_chunk.data) if default_chunk.data else 0} bytes")
    
    default_chunk.free_data()
    print(f"  - Data after free: {default_chunk.data}")
    
    return default_chunk

def test_compression_types():
    """Test different compression types"""
    
    print("\nTesting compression types...")
    
    for comp_type in WADCompressionType:
        print(f"  - {comp_type.name}: {comp_type.value}")
    
    return list(WADCompressionType)

if __name__ == '__main__':
    try:
        wad = create_test_wad()
        chunk = test_wad_chunk_methods()
        comp_types = test_compression_types()
        
        print("\n✅ Python WAD reference generation completed!")
        print("\nFiles created:")
        print("  - python_wad_reference.wad")
        print("  - python_wad_reference.json")
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()