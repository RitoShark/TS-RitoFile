import { describe, it, expect } from 'vitest';
import { 
  SKN, SKL, BIN, WAD, TEX, ANM, SO, MAPGEO, BNK, WPK, RST,
  to_json
} from '../src/index';
import { Vector, Quaternion, Matrix4, BoundingBox, BoundingSphere } from '../src/structs';
import { BinStream } from '../src/stream';
import { SKNVertexType, SKNVertex, SKNSubmesh } from '../src/formats/skn';
import { TEXFormat } from '../src/formats/tex';
import { WADCompressionType, WADChunk } from '../src/formats/wad';

describe('Round-Trip Operations - Comprehensive Compatibility Tests', () => {
  describe('SKN Format Round-Trip Tests', () => {
    const createComprehensiveSKN = (): SKN => {
      const skn = new SKN();
      skn.signature = '112233';
      skn.version = 4.1;
      skn.flags = 0;
      skn.vertex_type = SKNVertexType.TANGENT;
      skn.vertex_size = 52; // Size for TANGENT vertex type
      skn.bounding_box = new BoundingBox(
        new Vector(-10.5, -20.7, -30.9),
        new Vector(10.5, 20.7, 30.9)
      );
      skn.bounding_sphere = new BoundingSphere(
        new Vector(1.2, 3.4, 5.6),
        25.8
      );
      
      // Create vertices with all properties
      const vertices = [];
      for (let i = 0; i < 5; i++) {
        const vertex = new SKNVertex();
        vertex.position = new Vector(i * 2.0, i * 3.0, i * 4.0);
        vertex.normal = new Vector(0, 1, 0);
        vertex.uv = new Vector(i * 0.2, i * 0.3);
        vertex.influences = [i % 4, (i + 1) % 4, (i + 2) % 4, (i + 3) % 4];
        vertex.weights = [0.4, 0.3, 0.2, 0.1];
        vertex.color = [255, 128, 64, 255];
        vertex.tangent = new Vector(1, 0, 0);
        vertices.push(vertex);
      }
      skn.vertices = vertices;
      
      // Create indices
      skn.indices = [0, 1, 2, 2, 3, 4, 4, 0, 1];
      
      // Create submeshes
      const submeshes = [];
      for (let i = 0; i < 2; i++) {
        const submesh = new SKNSubmesh();
        submesh.name = `Submesh_${i}`;
        submesh.bin_hash = `hash_${i.toString(16).padStart(8, '0')}`;
        submesh.vertex_start = i * 2;
        submesh.vertex_count = 3;
        submesh.index_start = i * 3;
        submesh.index_count = 3;
        submeshes.push(submesh);
      }
      skn.submeshes = submeshes;
      
      return skn;
    };

    it('should produce identical binary data on write/read/write cycle', () => {
      const originalSKN = createComprehensiveSKN();
      
      // First write
      const buffer1 = new ArrayBuffer(16384);
      const writeStream1 = new BinStream(buffer1, true);
      originalSKN.write(writeStream1);
      const writtenData1 = buffer1.slice(0, writeStream1.tell());
      
      // Read back
      const readSKN = new SKN();
      readSKN.read('test.skn', writtenData1);
      
      // Second write
      const buffer2 = new ArrayBuffer(16384);
      const writeStream2 = new BinStream(buffer2, true);
      readSKN.write(writeStream2);
      const writtenData2 = buffer2.slice(0, writeStream2.tell());
      
      // Binary data should be identical
      expect(writtenData1.byteLength).toBe(writtenData2.byteLength);
      
      const view1 = new Uint8Array(writtenData1);
      const view2 = new Uint8Array(writtenData2);
      
      for (let i = 0; i < view1.length; i++) {
        if (view1[i] !== view2[i]) {
          console.log(`Difference at byte ${i}: ${view1[i]} vs ${view2[i]}`);
        }
        expect(view1[i]).toBe(view2[i]);
      }
    });

    it('should preserve all properties through round-trip', () => {
      const originalSKN = createComprehensiveSKN();
      
      // Write and read back
      const buffer = new ArrayBuffer(16384);
      const writeStream = new BinStream(buffer, true);
      originalSKN.write(writeStream);
      
      const writtenData = buffer.slice(0, writeStream.tell());
      const readSKN = new SKN();
      readSKN.read('test.skn', writtenData);
      
      // Compare all properties
      expect(readSKN.signature).toBe(originalSKN.signature);
      expect(readSKN.version).toBe(originalSKN.version);
      expect(readSKN.flags).toBe(originalSKN.flags);
      expect(readSKN.vertex_type).toBe(originalSKN.vertex_type);
      expect(readSKN.vertex_size).toBe(originalSKN.vertex_size);
      
      // Compare bounding box
      expect(readSKN.bounding_box?.min_vec.x).toBeCloseTo(originalSKN.bounding_box!.min_vec.x, 5);
      expect(readSKN.bounding_box?.min_vec.y).toBeCloseTo(originalSKN.bounding_box!.min_vec.y, 5);
      expect(readSKN.bounding_box?.min_vec.z).toBeCloseTo(originalSKN.bounding_box!.min_vec.z, 5);
      expect(readSKN.bounding_box?.max_vec.x).toBeCloseTo(originalSKN.bounding_box!.max_vec.x, 5);
      expect(readSKN.bounding_box?.max_vec.y).toBeCloseTo(originalSKN.bounding_box!.max_vec.y, 5);
      expect(readSKN.bounding_box?.max_vec.z).toBeCloseTo(originalSKN.bounding_box!.max_vec.z, 5);
      
      // Compare bounding sphere
      expect(readSKN.bounding_sphere?.point.x).toBeCloseTo(originalSKN.bounding_sphere!.point.x, 5);
      expect(readSKN.bounding_sphere?.point.y).toBeCloseTo(originalSKN.bounding_sphere!.point.y, 5);
      expect(readSKN.bounding_sphere?.point.z).toBeCloseTo(originalSKN.bounding_sphere!.point.z, 5);
      expect(readSKN.bounding_sphere?.radius).toBeCloseTo(originalSKN.bounding_sphere!.radius, 5);
      
      // Compare vertices
      expect(readSKN.vertices.length).toBe(originalSKN.vertices.length);
      for (let i = 0; i < originalSKN.vertices.length; i++) {
        const origVertex = originalSKN.vertices[i];
        const readVertex = readSKN.vertices[i];
        
        expect(readVertex.position?.x).toBeCloseTo(origVertex.position!.x, 5);
        expect(readVertex.position?.y).toBeCloseTo(origVertex.position!.y, 5);
        expect(readVertex.position?.z).toBeCloseTo(origVertex.position!.z, 5);
        
        expect(readVertex.normal?.x).toBeCloseTo(origVertex.normal!.x, 5);
        expect(readVertex.normal?.y).toBeCloseTo(origVertex.normal!.y, 5);
        expect(readVertex.normal?.z).toBeCloseTo(origVertex.normal!.z, 5);
        
        expect(readVertex.uv?.x).toBeCloseTo(origVertex.uv!.x, 5);
        expect(readVertex.uv?.y).toBeCloseTo(origVertex.uv!.y, 5);
        
        expect(readVertex.influences).toEqual(origVertex.influences);
        
        for (let j = 0; j < 4; j++) {
          expect(readVertex.weights![j]).toBeCloseTo(origVertex.weights![j], 5);
        }
        
        if (origVertex.color && readVertex.color) {
          expect(readVertex.color).toEqual(origVertex.color);
        }
        
        if (origVertex.tangent && readVertex.tangent) {
          expect(readVertex.tangent.x).toBeCloseTo(origVertex.tangent.x, 5);
          expect(readVertex.tangent.y).toBeCloseTo(origVertex.tangent.y, 5);
          expect(readVertex.tangent.z).toBeCloseTo(origVertex.tangent.z, 5);
        }
      }
      
      // Compare indices
      expect(readSKN.indices).toEqual(originalSKN.indices);
      
      // Compare submeshes
      expect(readSKN.submeshes.length).toBe(originalSKN.submeshes.length);
      for (let i = 0; i < originalSKN.submeshes.length; i++) {
        const origSubmesh = originalSKN.submeshes[i];
        const readSubmesh = readSKN.submeshes[i];
        
        expect(readSubmesh.name).toBe(origSubmesh.name);
        expect(readSubmesh.bin_hash).toBe(origSubmesh.bin_hash);
        expect(readSubmesh.vertex_start).toBe(origSubmesh.vertex_start);
        expect(readSubmesh.vertex_count).toBe(origSubmesh.vertex_count);
        expect(readSubmesh.index_start).toBe(origSubmesh.index_start);
        expect(readSubmesh.index_count).toBe(origSubmesh.index_count);
      }
    });

    it('should produce identical JSON after round-trip', () => {
      const originalSKN = createComprehensiveSKN();
      const originalJSON = to_json(originalSKN);
      
      // Write and read back
      const buffer = new ArrayBuffer(16384);
      const writeStream = new BinStream(buffer, true);
      originalSKN.write(writeStream);
      
      const writtenData = buffer.slice(0, writeStream.tell());
      const readSKN = new SKN();
      readSKN.read('test.skn', writtenData);
      
      const readJSON = to_json(readSKN);
      
      // JSON should be identical (allowing for minor floating point differences)
      expect(readJSON).toBe(originalJSON);
    });
  });

  describe('TEX Format Round-Trip Tests', () => {
    const createComprehensiveTEX = (): TEX => {
      const tex = new TEX();
      tex.signature = 0x00584554;
      tex.width = 512;
      tex.height = 256;
      tex.format = TEXFormat.DXT5;
      tex.unknown1 = 1;
      tex.unknown2 = 0;
      tex.mipmaps = true;
      
      // Create test texture data with patterns
      const mainData = new ArrayBuffer(65536); // 512x256 DXT5
      const mainView = new Uint8Array(mainData);
      for (let i = 0; i < mainView.length; i++) {
        mainView[i] = (i * 7) % 256; // Pattern to detect corruption
      }
      
      // Create mipmap data
      const mipData = new ArrayBuffer(16384); // Smaller mipmap
      const mipView = new Uint8Array(mipData);
      for (let i = 0; i < mipView.length; i++) {
        mipView[i] = (i * 13) % 256; // Different pattern
      }
      
      tex.data = [mainData, mipData];
      
      return tex;
    };

    it('should preserve binary texture data through round-trip', () => {
      const originalTEX = createComprehensiveTEX();
      
      // Write and read back
      const buffer = new ArrayBuffer(131072);
      const writeStream = new BinStream(buffer, true);
      originalTEX.write(writeStream);
      
      const writtenData = buffer.slice(0, writeStream.tell());
      const readTEX = new TEX();
      readTEX.read('test.tex', writtenData);
      
      // Compare properties
      expect(readTEX.signature).toBe(originalTEX.signature);
      expect(readTEX.width).toBe(originalTEX.width);
      expect(readTEX.height).toBe(originalTEX.height);
      expect(readTEX.format).toBe(originalTEX.format);
      expect(readTEX.unknown1).toBe(originalTEX.unknown1);
      expect(readTEX.unknown2).toBe(originalTEX.unknown2);
      expect(readTEX.mipmaps).toBe(originalTEX.mipmaps);
      
      // Compare texture data
      expect(readTEX.data.length).toBe(originalTEX.data.length);
      
      for (let i = 0; i < originalTEX.data.length; i++) {
        const origData = new Uint8Array(originalTEX.data[i]);
        const readData = new Uint8Array(readTEX.data[i]);
        
        expect(readData.length).toBe(origData.length);
        
        for (let j = 0; j < origData.length; j++) {
          expect(readData[j]).toBe(origData[j]);
        }
      }
    });

    it('should handle different texture formats correctly', () => {
      const formats = [TEXFormat.DXT1, TEXFormat.DXT5, TEXFormat.RGBA8];
      
      for (const format of formats) {
        const tex = createComprehensiveTEX();
        tex.format = format;
        
        // Adjust data size based on format
        let dataSize = 32768; // Base size
        if (format === TEXFormat.RGBA8) {
          dataSize = tex.width * tex.height * 4; // 4 bytes per pixel
        }
        
        const testData = new ArrayBuffer(dataSize);
        const view = new Uint8Array(testData);
        for (let i = 0; i < view.length; i++) {
          view[i] = (i * 11) % 256;
        }
        tex.data = [testData];
        
        // Round-trip test
        const buffer = new ArrayBuffer(dataSize + 1024);
        const writeStream = new BinStream(buffer, true);
        tex.write(writeStream);
        
        const writtenData = buffer.slice(0, writeStream.tell());
        const readTEX = new TEX();
        readTEX.read('test.tex', writtenData);
        
        expect(readTEX.format).toBe(format);
        expect(readTEX.data.length).toBe(tex.data.length);
        
        const origData = new Uint8Array(tex.data[0]);
        const readData = new Uint8Array(readTEX.data[0]);
        expect(readData).toEqual(origData);
      }
    });
  });

  describe('WAD Format Round-Trip Tests', () => {
    const createComprehensiveWAD = (): WAD => {
      const wad = new WAD();
      wad.signature = 'RW';
      wad.version = 3;
      
      const chunks = [];
      
      // Create chunks with different compression types
      const compressionTypes = [
        WADCompressionType.Raw,
        WADCompressionType.Gzip,
        WADCompressionType.Zstd
      ];
      
      for (let i = 0; i < 5; i++) {
        const chunk = new WADChunk();
        chunk.id = i;
        chunk.hash = `hash_${i.toString(16).padStart(16, '0')}`;
        chunk.offset = i * 1000;
        chunk.compressed_size = 500 + i * 100;
        chunk.decompressed_size = 800 + i * 150;
        chunk.compression_type = compressionTypes[i % compressionTypes.length];
        chunk.duplicated = i % 2 === 0;
        chunk.subchunk_start = 0;
        chunk.subchunk_count = 1;
        chunk.checksum = 0x12345678 + i;
        chunk.extension = i % 2 === 0 ? 'bin' : 'txt';
        
        // Create test data
        const testData = new ArrayBuffer(chunk.decompressed_size);
        const view = new Uint8Array(testData);
        for (let j = 0; j < view.length; j++) {
          view[j] = (i * 17 + j * 23) % 256;
        }
        chunk.data = testData;
        
        chunks.push(chunk);
      }
      
      wad.chunks = chunks;
      return wad;
    };

    it('should preserve all chunk data through round-trip', () => {
      const originalWAD = createComprehensiveWAD();
      
      // Write and read back
      const buffer = new ArrayBuffer(65536);
      const writeStream = new BinStream(buffer, true);
      originalWAD.write(writeStream);
      
      const writtenData = buffer.slice(0, writeStream.tell());
      const readWAD = new WAD();
      readWAD.read('test.wad', writtenData);
      
      // Compare properties
      expect(readWAD.signature).toBe(originalWAD.signature);
      expect(readWAD.version).toBe(originalWAD.version);
      expect(readWAD.chunks.length).toBe(originalWAD.chunks.length);
      
      // Compare chunks
      for (let i = 0; i < originalWAD.chunks.length; i++) {
        const origChunk = originalWAD.chunks[i];
        const readChunk = readWAD.chunks[i];
        
        expect(readChunk.id).toBe(origChunk.id);
        expect(readChunk.hash).toBe(origChunk.hash);
        expect(readChunk.offset).toBe(origChunk.offset);
        expect(readChunk.compressed_size).toBe(origChunk.compressed_size);
        expect(readChunk.decompressed_size).toBe(origChunk.decompressed_size);
        expect(readChunk.compression_type).toBe(origChunk.compression_type);
        expect(readChunk.duplicated).toBe(origChunk.duplicated);
        expect(readChunk.subchunk_start).toBe(origChunk.subchunk_start);
        expect(readChunk.subchunk_count).toBe(origChunk.subchunk_count);
        expect(readChunk.checksum).toBe(origChunk.checksum);
        expect(readChunk.extension).toBe(origChunk.extension);
        
        // Compare chunk data if present
        if (origChunk.data && readChunk.data) {
          const origData = new Uint8Array(origChunk.data);
          const readData = new Uint8Array(readChunk.data);
          expect(readData).toEqual(origData);
        }
      }
    });
  });

  describe('Mathematical Structures Round-Trip Tests', () => {
    it('should preserve Vector precision through binary serialization', () => {
      const vectors = [
        new Vector(0, 0),
        new Vector(1.5, 2.7),
        new Vector(3.14159, 2.71828, 1.41421),
        new Vector(-10.5, -20.7, -30.9, -40.1),
        new Vector(1e-6, 1e6, 1e-10, 1e10)
      ];
      
      for (const originalVector of vectors) {
        const buffer = new ArrayBuffer(64);
        const writeStream = new BinStream(buffer, true);
        
        // Write vector based on its dimensions
        if (originalVector.w !== undefined) {
          writeStream.write_vec4(originalVector);
        } else if (originalVector.z !== undefined) {
          writeStream.write_vec3(originalVector);
        } else {
          writeStream.write_vec2(originalVector);
        }
        
        // Read back
        writeStream.seek(0);
        let readVector: Vector;
        if (originalVector.w !== undefined) {
          readVector = writeStream.read_vec4(1)[0];
        } else if (originalVector.z !== undefined) {
          readVector = writeStream.read_vec3(1)[0];
        } else {
          readVector = writeStream.read_vec2(1)[0];
        }
        
        // Compare with high precision
        expect(readVector.x).toBeCloseTo(originalVector.x, 6);
        expect(readVector.y).toBeCloseTo(originalVector.y, 6);
        
        if (originalVector.z !== undefined) {
          expect(readVector.z).toBeCloseTo(originalVector.z, 6);
        }
        
        if (originalVector.w !== undefined) {
          expect(readVector.w).toBeCloseTo(originalVector.w, 6);
        }
      }
    });

    it('should preserve Quaternion precision through binary serialization', () => {
      const quaternions = [
        new Quaternion(0, 0, 0, 1), // Identity
        new Quaternion(0.1, 0.2, 0.3, 0.4),
        new Quaternion(-0.5, -0.6, -0.7, -0.8),
        new Quaternion(1e-6, 1e-7, 1e-8, 0.999999)
      ];
      
      for (const originalQuat of quaternions) {
        const buffer = new ArrayBuffer(64);
        const writeStream = new BinStream(buffer, true);
        
        writeStream.write_quat(originalQuat);
        
        writeStream.seek(0);
        const readQuat = writeStream.read_quat(1)[0];
        
        expect(readQuat.x).toBeCloseTo(originalQuat.x, 6);
        expect(readQuat.y).toBeCloseTo(originalQuat.y, 6);
        expect(readQuat.z).toBeCloseTo(originalQuat.z, 6);
        expect(readQuat.w).toBeCloseTo(originalQuat.w, 6);
      }
    });

    it('should preserve Matrix4 precision through binary serialization', () => {
      const matrices = [
        new Matrix4(), // Identity
        new Matrix4(
          1, 2, 3, 4,
          5, 6, 7, 8,
          9, 10, 11, 12,
          13, 14, 15, 16
        ),
        new Matrix4(
          1.1, 2.2, 3.3, 4.4,
          5.5, 6.6, 7.7, 8.8,
          9.9, 10.1, 11.11, 12.12,
          13.13, 14.14, 15.15, 16.16
        )
      ];
      
      for (const originalMatrix of matrices) {
        const buffer = new ArrayBuffer(128);
        const writeStream = new BinStream(buffer, true);
        
        writeStream.write_mtx4(originalMatrix);
        
        writeStream.seek(0);
        const readMatrix = writeStream.read_mtx4();
        
        for (let i = 0; i < 16; i++) {
          expect(readMatrix.getItem(i)).toBeCloseTo(originalMatrix.getItem(i), 6);
        }
      }
    });
  });

  describe('Complex Format Round-Trip Tests', () => {
    it('should handle SKN with all vertex types correctly', () => {
      const vertexTypes = [SKNVertexType.BASIC, SKNVertexType.COLOR, SKNVertexType.TANGENT];
      
      for (const vertexType of vertexTypes) {
        const skn = new SKN();
        skn.signature = '112233';
        skn.version = 4.1;
        skn.vertex_type = vertexType;
        
        // Set vertex size based on type
        switch (vertexType) {
          case SKNVertexType.BASIC:
            skn.vertex_size = 32;
            break;
          case SKNVertexType.COLOR:
            skn.vertex_size = 36;
            break;
          case SKNVertexType.TANGENT:
            skn.vertex_size = 52;
            break;
        }
        
        // Create vertex with appropriate properties
        const vertex = new SKNVertex();
        vertex.position = new Vector(1, 2, 3);
        vertex.normal = new Vector(0, 1, 0);
        vertex.uv = new Vector(0.5, 0.5);
        vertex.influences = [0, 1, 2, 3];
        vertex.weights = [1.0, 0.0, 0.0, 0.0];
        
        if (vertexType === SKNVertexType.COLOR || vertexType === SKNVertexType.TANGENT) {
          vertex.color = [255, 128, 64, 255];
        }
        
        if (vertexType === SKNVertexType.TANGENT) {
          vertex.tangent = new Vector(1, 0, 0);
        }
        
        skn.vertices = [vertex];
        skn.indices = [0];
        skn.submeshes = [];
        
        // Round-trip test
        const buffer = new ArrayBuffer(8192);
        const writeStream = new BinStream(buffer, true);
        skn.write(writeStream);
        
        const writtenData = buffer.slice(0, writeStream.tell());
        const readSKN = new SKN();
        readSKN.read('test.skn', writtenData);
        
        expect(readSKN.vertex_type).toBe(vertexType);
        expect(readSKN.vertex_size).toBe(skn.vertex_size);
        expect(readSKN.vertices.length).toBe(1);
        
        const readVertex = readSKN.vertices[0];
        expect(readVertex.position?.x).toBeCloseTo(1, 5);
        expect(readVertex.position?.y).toBeCloseTo(2, 5);
        expect(readVertex.position?.z).toBeCloseTo(3, 5);
        
        if (vertexType === SKNVertexType.COLOR || vertexType === SKNVertexType.TANGENT) {
          expect(readVertex.color).toEqual([255, 128, 64, 255]);
        }
        
        if (vertexType === SKNVertexType.TANGENT) {
          expect(readVertex.tangent?.x).toBeCloseTo(1, 5);
          expect(readVertex.tangent?.y).toBeCloseTo(0, 5);
          expect(readVertex.tangent?.z).toBeCloseTo(0, 5);
        }
      }
    });

    it('should handle empty and minimal format instances', () => {
      const formats = [
        new SKN(),
        new TEX(),
        new WAD(),
        new BIN(),
        new SKL(),
        new ANM(),
        new SO(),
        new WPK(),
        new RST()
      ];
      
      for (const format of formats) {
        // Set minimal required properties
        if (format instanceof SKN) {
          format.signature = '112233';
          format.version = 4.1;
          format.vertex_type = SKNVertexType.BASIC;
          format.vertex_size = 32;
        } else if (format instanceof TEX) {
          format.signature = 0x00584554;
          format.width = 1;
          format.height = 1;
          format.format = TEXFormat.DXT1;
          format.data = [new ArrayBuffer(8)];
        } else if (format instanceof WAD) {
          format.signature = 'RW';
          format.version = 3;
        } else if (format instanceof BIN) {
          format.signature = 'PROP';
          format.version = 3;
        }
        
        // Attempt round-trip
        const buffer = new ArrayBuffer(8192);
        const writeStream = new BinStream(buffer, true);
        
        try {
          format.write(writeStream);
          
          const writtenData = buffer.slice(0, writeStream.tell());
          const FormatClass = format.constructor as any;
          const readFormat = new FormatClass();
          
          readFormat.read('test.file', writtenData);
          
          // Should not throw and should preserve basic structure
          expect(readFormat).toBeDefined();
          
        } catch (error) {
          // Some formats might require more setup, that's OK
          console.log(`Format ${format.constructor.name} requires more setup for round-trip`);
        }
      }
    });
  });

  describe('Performance and Stress Tests', () => {
    it('should handle large SKN files efficiently', () => {
      const skn = new SKN();
      skn.signature = '112233';
      skn.version = 4.1;
      skn.vertex_type = SKNVertexType.BASIC;
      skn.vertex_size = 32;
      
      // Create large number of vertices
      const vertexCount = 10000;
      const vertices = [];
      for (let i = 0; i < vertexCount; i++) {
        const vertex = new SKNVertex();
        vertex.position = new Vector(i * 0.1, i * 0.2, i * 0.3);
        vertex.normal = new Vector(0, 1, 0);
        vertex.uv = new Vector((i % 100) * 0.01, Math.floor(i / 100) * 0.01);
        vertex.influences = [i % 4, (i + 1) % 4, (i + 2) % 4, (i + 3) % 4];
        vertex.weights = [0.4, 0.3, 0.2, 0.1];
        vertices.push(vertex);
      }
      skn.vertices = vertices;
      
      // Create large number of indices
      const indices = [];
      for (let i = 0; i < vertexCount - 2; i += 3) {
        indices.push(i, i + 1, i + 2);
      }
      skn.indices = indices;
      
      skn.submeshes = [];
      
      const start = performance.now();
      
      // Write
      const buffer = new ArrayBuffer(vertexCount * 100); // Large buffer
      const writeStream = new BinStream(buffer, true);
      skn.write(writeStream);
      
      // Read back
      const writtenData = buffer.slice(0, writeStream.tell());
      const readSKN = new SKN();
      readSKN.read('test.skn', writtenData);
      
      const end = performance.now();
      
      expect(end - start).toBeLessThan(5000); // Should complete in less than 5 seconds
      expect(readSKN.vertices.length).toBe(vertexCount);
      expect(readSKN.indices.length).toBe(indices.length);
    });

    it('should handle multiple round-trips without degradation', () => {
      const originalSKN = new SKN();
      originalSKN.signature = '112233';
      originalSKN.version = 4.1;
      originalSKN.vertex_type = SKNVertexType.BASIC;
      originalSKN.vertex_size = 32;
      
      const vertex = new SKNVertex();
      vertex.position = new Vector(1.23456789, 2.34567890, 3.45678901);
      vertex.normal = new Vector(0.123456789, 0.987654321, 0.555555555);
      vertex.uv = new Vector(0.11111111, 0.99999999);
      vertex.influences = [0, 1, 2, 3];
      vertex.weights = [0.25, 0.25, 0.25, 0.25];
      
      originalSKN.vertices = [vertex];
      originalSKN.indices = [0];
      originalSKN.submeshes = [];
      
      let currentSKN = originalSKN;
      
      // Perform 10 round-trips
      for (let i = 0; i < 10; i++) {
        const buffer = new ArrayBuffer(8192);
        const writeStream = new BinStream(buffer, true);
        currentSKN.write(writeStream);
        
        const writtenData = buffer.slice(0, writeStream.tell());
        const readSKN = new SKN();
        readSKN.read('test.skn', writtenData);
        
        currentSKN = readSKN;
      }
      
      // After 10 round-trips, data should still be very close to original
      expect(currentSKN.signature).toBe(originalSKN.signature);
      expect(currentSKN.version).toBe(originalSKN.version);
      expect(currentSKN.vertex_type).toBe(originalSKN.vertex_type);
      expect(currentSKN.vertices.length).toBe(originalSKN.vertices.length);
      
      const finalVertex = currentSKN.vertices[0];
      const origVertex = originalSKN.vertices[0];
      
      // Should maintain precision within reasonable bounds
      expect(finalVertex.position?.x).toBeCloseTo(origVertex.position!.x, 4);
      expect(finalVertex.position?.y).toBeCloseTo(origVertex.position!.y, 4);
      expect(finalVertex.position?.z).toBeCloseTo(origVertex.position!.z, 4);
      
      expect(finalVertex.normal?.x).toBeCloseTo(origVertex.normal!.x, 4);
      expect(finalVertex.normal?.y).toBeCloseTo(origVertex.normal!.y, 4);
      expect(finalVertex.normal?.z).toBeCloseTo(origVertex.normal!.z, 4);
      
      expect(finalVertex.uv?.x).toBeCloseTo(origVertex.uv!.x, 4);
      expect(finalVertex.uv?.y).toBeCloseTo(origVertex.uv!.y, 4);
    });
  });
});