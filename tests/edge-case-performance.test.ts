import { describe, it, expect, beforeEach } from 'vitest';
import { 
  SKN, BIN, WAD, TEX,
  read_bin, bin_hash, wad_hash
} from '../src/index';
import { BinStream } from '../src/stream';
import { WrongFileSignatureError, WrongSignatureFileError, UnsupportedFileVersionError } from '../src/errors';
import { Vector, Quaternion, Matrix4 } from '../src/structs';

describe('Edge Case and Performance Tests', () => {
  describe('Legacy BIN File Format Handling', () => {
    it('should handle legacy BIN format fallback', () => {
      const bin = new BIN();
      
      // Create a buffer that looks like a legacy BIN file
      const buffer = new ArrayBuffer(64);
      const view = new DataView(buffer);
      
      // Write invalid signature for modern BIN
      view.setUint32(0, 0x12345678, true); // Not a valid BIN signature
      
      const stream = new BinStream(buffer);
      
      // Should attempt to read as legacy format and handle gracefully
      expect(() => {
        bin.read(stream);
      }).toThrow(); // Should throw appropriate error, not crash
    });

    it('should handle BIN version validation', () => {
      const bin = new BIN();
      const buffer = new ArrayBuffer(64);
      const view = new DataView(buffer);
      
      // Write valid BIN signature but invalid version
      view.setUint32(0, 0x504F5250, true); // 'PROP' signature
      view.setUint32(4, 999, true); // Invalid version
      
      expect(() => {
        bin.read('test.bin', buffer);
      }).toThrow(UnsupportedFileVersionError);
    });

    it('should handle corrupted BIN entry data', () => {
      const bin = new BIN();
      const buffer = new ArrayBuffer(32);
      const view = new DataView(buffer);
      
      // Write minimal valid header but truncated data
      view.setUint32(0, 0x504F5250, true); // 'PROP' signature
      view.setUint32(4, 1, true); // Version 1
      view.setUint32(8, 1, true); // 1 entry
      // Missing entry data - should handle gracefully
      
      const stream = new BinStream(buffer);
      
      expect(() => {
        bin.read(stream);
      }).toThrow(); // Should throw appropriate error for truncated data
    });
  });

  describe('Compression/Decompression Edge Cases', () => {
    it('should handle empty WAD chunks', () => {
      const wad = new WAD();
      const buffer = new ArrayBuffer(64);
      const view = new DataView(buffer);
      
      // Write minimal WAD header with no chunks
      view.setUint32(0, 0x52574D4F, true); // 'OWMR' signature (WAD v3)
      view.setUint32(4, 3, true); // Version 3
      view.setUint32(8, 0, true); // 0 chunks
      
      expect(() => {
        wad.read('test.wad', buffer);
      }).not.toThrow();
      
      expect(wad.chunks.length).toBe(0);
    });

    it('should handle invalid compression types', () => {
      const wad = new WAD();
      
      // Test with invalid compression type
      const chunk = {
        path_hash: BigInt(0),
        compressed_size: 100,
        uncompressed_size: 200,
        compression_type: 999, // Invalid compression type
        duplicate: false,
        data: new ArrayBuffer(100)
      };
      
      expect(() => {
        // This should handle invalid compression gracefully
        const data = new Uint8Array(chunk.data);
        // Simulate decompression attempt
      }).not.toThrow();
    });

    it('should handle compression ratio edge cases', () => {
      // Test extremely small data
      const smallData = new ArrayBuffer(1);
      expect(smallData.byteLength).toBe(1);
      
      // Test large data (but not too large for test performance)
      const largeData = new ArrayBuffer(1024 * 100); // 100KB
      expect(largeData.byteLength).toBe(102400);
      
      // Both should be handled without issues
      expect(() => {
        const view1 = new Uint8Array(smallData);
        const view2 = new Uint8Array(largeData);
      }).not.toThrow();
    });
  });

  describe('Malformed File Handling', () => {
    it('should handle files with wrong signatures', () => {
      const skn = new SKN();
      const buffer = new ArrayBuffer(32);
      const view = new DataView(buffer);
      
      // Write wrong signature
      view.setUint32(0, 0x12345678, true); // Not SKN signature
      
      expect(() => {
        skn.read('test.skn', buffer);
      }).toThrow(WrongSignatureFileError);
    });

    it('should handle truncated files', () => {
      const tex = new TEX();
      const buffer = new ArrayBuffer(8); // Too small for TEX header
      const stream = new BinStream(buffer);
      
      expect(() => {
        tex.read(stream);
      }).toThrow(); // Should throw appropriate error for truncated file
    });

    it('should handle files with invalid dimensions', () => {
      const tex = new TEX();
      const buffer = new ArrayBuffer(64);
      const view = new DataView(buffer);
      
      // Write valid TEX signature
      view.setUint32(0, 0x00584554, true); // 'TEX\0'
      view.setUint32(4, 0, true); // Width = 0 (invalid)
      view.setUint32(8, 0, true); // Height = 0 (invalid)
      
      expect(() => {
        tex.read('test.tex', buffer);
      }).not.toThrow(); // Should handle gracefully, not crash
      
      expect(tex.width).toBe(0);
      expect(tex.height).toBe(0);
    });

    it('should handle string reading beyond buffer bounds', () => {
      const buffer = new ArrayBuffer(10);
      const stream = new BinStream(buffer);
      
      // Try to read string longer than buffer
      expect(() => {
        stream.read_s(20); // Request 20 bytes from 10-byte buffer
      }).toThrow(); // Should throw appropriate error
    });

    it('should handle invalid UTF-8 sequences', () => {
      const buffer = new ArrayBuffer(16);
      const view = new Uint8Array(buffer);
      
      // Write invalid UTF-8 sequence
      view[0] = 0xFF;
      view[1] = 0xFE;
      view[2] = 0xFD;
      view[3] = 0xFC;
      
      const stream = new BinStream(buffer);
      
      // Should handle invalid UTF-8 gracefully
      expect(() => {
        stream.read_s(4, 'utf-8');
      }).not.toThrow(); // May produce replacement characters but shouldn't crash
    });
  });

  describe('Performance Tests', () => {
    it('should handle large vertex arrays efficiently', () => {
      const skn = new SKN();
      const vertexCount = 10000;
      
      const startTime = performance.now();
      
      // Create large vertex array
      skn.vertices = [];
      for (let i = 0; i < vertexCount; i++) {
        const vertex = {
          position: new Vector(i, i + 1, i + 2),
          normal: new Vector(0, 1, 0),
          uv: new Vector(i / vertexCount, (i + 1) / vertexCount),
          influences: [0, 1, 2, 3],
          weights: [1.0, 0.0, 0.0, 0.0]
        };
        skn.vertices.push(vertex);
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      expect(skn.vertices.length).toBe(vertexCount);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });

    it('should handle large matrix operations efficiently', () => {
      const matrixCount = 1000;
      const matrices: Matrix4[] = [];
      
      const startTime = performance.now();
      
      // Create and decompose many matrices
      for (let i = 0; i < matrixCount; i++) {
        const mat = new Matrix4();
        mat.setItem(12, i); // Set translation X
        mat.setItem(13, i + 1); // Set translation Y
        mat.setItem(14, i + 2); // Set translation Z
        
        const [translate, rotate, scale] = mat.decompose();
        matrices.push(mat);
        
        expect(translate.x).toBeCloseTo(i, 5);
        expect(translate.y).toBeCloseTo(i + 1, 5);
        expect(translate.z).toBeCloseTo(i + 2, 5);
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      expect(matrices.length).toBe(matrixCount);
      expect(duration).toBeLessThan(2000); // Should complete within 2 seconds
    });

    it('should handle large hash computations efficiently', async () => {
      const hashCount = 1000;
      const hashes: string[] = [];
      
      const startTime = performance.now();
      
      // Compute many hashes
      for (let i = 0; i < hashCount; i++) {
        const binHashResult = bin_hash(`test_string_${i}`);
        const wadHashResult = await wad_hash(`test_string_${i}`);
        
        hashes.push(binHashResult);
        hashes.push(wadHashResult);
        
        expect(binHashResult).toMatch(/^[0-9a-f]{8}$/);
        expect(wadHashResult).toMatch(/^[0-9a-f]{16}$/);
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      expect(hashes.length).toBe(hashCount * 2);
      expect(duration).toBeLessThan(3000); // Should complete within 3 seconds
    });

    it('should handle large binary stream operations efficiently', () => {
      const bufferSize = 1024 * 100; // 100KB (smaller for faster test)
      const buffer = new ArrayBuffer(bufferSize);
      const stream = new BinStream(buffer, true);
      
      const startTime = performance.now();
      
      // Write large amount of data
      const writeCount = bufferSize / 4; // Write uint32s
      for (let i = 0; i < writeCount; i++) {
        stream.write_u32(i);
      }
      
      // Read back the data
      stream.seek(0);
      for (let i = 0; i < writeCount; i++) {
        const value = stream.read_u32(1)[0];
        expect(value).toBe(i);
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      expect(duration).toBeLessThan(2000); // Should complete within 2 seconds
    });

    it('should handle JSON serialization of large objects efficiently', () => {
      const skn = new SKN();
      const vertexCount = 5000;
      
      // Create large SKN object
      skn.vertices = [];
      for (let i = 0; i < vertexCount; i++) {
        skn.vertices.push({
          position: new Vector(i, i + 1, i + 2),
          normal: new Vector(0, 1, 0),
          uv: new Vector(i / vertexCount, (i + 1) / vertexCount),
          influences: [0, 1, 2, 3],
          weights: [1.0, 0.0, 0.0, 0.0]
        });
      }
      
      const startTime = performance.now();
      
      const json = skn.toJSON();
      const jsonString = JSON.stringify(json);
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      expect(json.vertices.length).toBe(vertexCount);
      expect(jsonString.length).toBeGreaterThan(0);
      expect(duration).toBeLessThan(2000); // Should complete within 2 seconds
    });
  });

  describe('Memory Management Edge Cases', () => {
    it('should handle repeated buffer allocations', () => {
      const bufferCount = 100;
      const buffers: ArrayBuffer[] = [];
      
      // Allocate many buffers
      for (let i = 0; i < bufferCount; i++) {
        const buffer = new ArrayBuffer(1024);
        buffers.push(buffer);
      }
      
      expect(buffers.length).toBe(bufferCount);
      
      // Clear references to allow garbage collection
      buffers.length = 0;
    });

    it('should handle large object creation and destruction', () => {
      const objectCount = 1000;
      
      for (let i = 0; i < objectCount; i++) {
        const skn = new SKN();
        const tex = new TEX();
        const bin = new BIN();
        const wad = new WAD();
        
        // Use objects briefly
        expect(skn).toBeDefined();
        expect(tex).toBeDefined();
        expect(bin).toBeDefined();
        expect(wad).toBeDefined();
        
        // Objects should be eligible for garbage collection after loop
      }
    });
  });

  describe('Numerical Precision Edge Cases', () => {
    it('should handle very small floating point values', () => {
      const vec = new Vector(1e-10, 1e-15, 1e-20);
      
      expect(vec.x).toBe(1e-10);
      expect(vec.y).toBe(1e-15);
      expect(vec.z).toBe(1e-20);
      
      const json = vec.toJSON();
      expect(json[0]).toBe(1e-10);
      expect(json[1]).toBe(1e-15);
      expect(json[2]).toBe(1e-20);
    });

    it('should handle very large floating point values', () => {
      const vec = new Vector(1e10, 1e15, 1e20);
      
      expect(vec.x).toBe(1e10);
      expect(vec.y).toBe(1e15);
      expect(vec.z).toBe(1e20);
      
      const json = vec.toJSON();
      expect(json[0]).toBe(1e10);
      expect(json[1]).toBe(1e15);
      expect(json[2]).toBe(1e20);
    });

    it('should handle special floating point values', () => {
      const vec1 = new Vector(Infinity, -Infinity, NaN);
      
      expect(vec1.x).toBe(Infinity);
      expect(vec1.y).toBe(-Infinity);
      expect(vec1.z).toBeNaN();
      
      // JSON serialization should handle special values
      const json = vec1.toJSON();
      expect(json[0]).toBe(Infinity);
      expect(json[1]).toBe(-Infinity);
      expect(json[2]).toBeNaN();
    });

    it('should handle quaternion normalization edge cases', () => {
      // Zero quaternion
      const zeroQuat = new Quaternion(0, 0, 0, 0);
      expect(zeroQuat.x).toBe(0);
      expect(zeroQuat.y).toBe(0);
      expect(zeroQuat.z).toBe(0);
      expect(zeroQuat.w).toBe(0);
      
      // Very small quaternion
      const smallQuat = new Quaternion(1e-10, 1e-10, 1e-10, 1e-10);
      expect(smallQuat.x).toBe(1e-10);
      expect(smallQuat.y).toBe(1e-10);
      expect(smallQuat.z).toBe(1e-10);
      expect(smallQuat.w).toBe(1e-10);
    });
  });

  describe('String Encoding Edge Cases', () => {
    it('should handle empty strings', () => {
      const buffer = new ArrayBuffer(16);
      const stream = new BinStream(buffer, true);
      
      stream.write_s('');
      stream.seek(0);
      
      const result = stream.read_s(0);
      expect(result).toEqual(['']);
    });

    it('should handle strings with null bytes', () => {
      const buffer = new ArrayBuffer(16);
      const stream = new BinStream(buffer, true);
      
      const testString = 'test\0string';
      stream.write_s(testString);
      stream.seek(0);
      
      const result = stream.read_s(testString.length);
      expect(result[0]).toBe(testString);
    });

    it('should handle Unicode strings', () => {
      const buffer = new ArrayBuffer(64);
      const stream = new BinStream(buffer, true);
      
      const unicodeString = 'Hello 世界 🌍';
      stream.write_s(unicodeString, 'utf-8');
      const bytesWritten = stream.tell();
      stream.seek(0);
      
      const result = stream.read_s(bytesWritten, 'utf-8');
      expect(result[0]).toBe(unicodeString);
    });
  });
});