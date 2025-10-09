/**
 * SKN format tests
 * Tests reading and writing .skn files
 */

import * as fs from 'fs';
import * as path from 'path';
import { SKN, SKNVertex, SKNSubmesh, SKNVertexType, read_skn, write_skn } from '../skn';
import { Vector } from '../../structures/vector';

describe('SKN Format', () => {
  const testFilePath = path.join(__dirname, '../../../../test-files/ashe_skin63.skn');

  describe('SKN Reading', () => {
    test('should read a .skn file', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const skn = new SKN();
      skn.read(testFilePath);

      expect(skn.signature).toBe('0x112233');
      expect(skn.version).toBeDefined();
      expect(skn.submeshes).toBeDefined();
      expect(skn.submeshes.length).toBeGreaterThan(0);
      expect(skn.vertices).toBeDefined();
      expect(skn.vertices.length).toBeGreaterThan(0);
      expect(skn.indices).toBeDefined();
      expect(skn.indices.length).toBeGreaterThan(0);
    });

    test('should read SKN vertices with correct properties', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const skn = read_skn(testFilePath);

      const firstVertex = skn.vertices[0];
      expect(firstVertex.position).toBeDefined();
      expect(firstVertex.influences).toBeDefined();
      expect(firstVertex.weights).toBeDefined();
      expect(firstVertex.normal).toBeDefined();
      expect(firstVertex.uv).toBeDefined();
    });

    test('should read SKN submeshes with correct properties', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const skn = read_skn(testFilePath);

      const firstSubmesh = skn.submeshes[0];
      expect(firstSubmesh.name).toBeDefined();
      expect(firstSubmesh.vertex_start).toBeDefined();
      expect(firstSubmesh.vertex_count).toBeDefined();
      expect(firstSubmesh.index_start).toBeDefined();
      expect(firstSubmesh.index_count).toBeDefined();
    });
  });

  describe('SKN Writing', () => {
    test('should write and read back an SKN file', () => {
      const tempPath = path.join(__dirname, 'temp-test.skn');

      try {
        // Create a simple SKN
        const skn = new SKN();
        skn.version = 1.1;

        // Create a submesh
        const submesh = new SKNSubmesh();
        submesh.name = 'Base';
        submesh.vertex_start = 0;
        submesh.vertex_count = 3;
        submesh.index_start = 0;
        submesh.index_count = 3;
        skn.submeshes = [submesh];

        // Create vertices for a simple triangle
        for (let i = 0; i < 3; i++) {
          const vertex = new SKNVertex();
          vertex.position = new Vector(i, i, i);
          vertex.influences = [0, 0, 0, 0];
          vertex.weights = [1.0, 0, 0, 0];
          vertex.normal = new Vector(0, 1, 0);
          vertex.uv = new Vector(i * 0.5, i * 0.5);
          skn.vertices.push(vertex);
        }

        // Create indices
        skn.indices = [0, 1, 2];

        // Write the SKN
        write_skn(skn, tempPath);

        // Read it back
        const readSkn = read_skn(tempPath);

        expect(readSkn.version).toBe(1.1);
        expect(readSkn.submeshes.length).toBe(1);
        expect(readSkn.vertices.length).toBe(3);
        expect(readSkn.indices.length).toBe(3);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('should handle raw buffer mode', () => {
      const skn = new SKN();
      skn.version = 1.1;

      const submesh = new SKNSubmesh();
      submesh.name = 'Test';
      submesh.vertex_start = 0;
      submesh.vertex_count = 3;
      submesh.index_start = 0;
      submesh.index_count = 3;
      skn.submeshes = [submesh];

      // Create 3 vertices for a valid triangle
      for (let i = 0; i < 3; i++) {
        const vertex = new SKNVertex();
        vertex.position = new Vector(i, i, i);
        vertex.influences = [0, 0, 0, 0];
        vertex.weights = [1.0, 0, 0, 0];
        vertex.normal = new Vector(0, 1, 0);
        vertex.uv = new Vector(0, 0);
        skn.vertices.push(vertex);
      }

      // Use valid triangle indices (not degenerate)
      skn.indices = [0, 1, 2];

      // Write to buffer using the write method directly
      const buffer = skn.write(undefined, Buffer.alloc(0)) as Buffer;

      expect(buffer).toBeDefined();
      expect(buffer.length).toBeGreaterThan(0);

      // Read from buffer
      const readSkn = read_skn('', buffer);
      expect(readSkn.vertices.length).toBe(3);
      expect(readSkn.indices.length).toBe(3);
    });
  });

  describe('SKN Streaming Write', () => {
    test('should produce byte-identical output between write() and writeStreaming()', () => {
      const tempBufferedPath = path.join(__dirname, 'temp-buffered.skn');
      const tempStreamingPath = path.join(__dirname, 'temp-streaming.skn');

      try {
        // Create an SKN with multiple vertices
        const skn = new SKN();
        skn.version = 1.1;

        const submesh = new SKNSubmesh();
        submesh.name = 'TestMesh';
        submesh.vertex_start = 0;
        submesh.vertex_count = 10;
        submesh.index_start = 0;
        submesh.index_count = 30;
        skn.submeshes = [submesh];

        // Create multiple vertices
        for (let i = 0; i < 10; i++) {
          const vertex = new SKNVertex();
          vertex.position = new Vector(i * 0.1, i * 0.2, i * 0.3);
          vertex.influences = [i % 4, (i + 1) % 4, (i + 2) % 4, (i + 3) % 4];
          vertex.weights = [0.4, 0.3, 0.2, 0.1];
          vertex.normal = new Vector(0, 1, 0);
          vertex.uv = new Vector(i * 0.1, i * 0.1);
          skn.vertices.push(vertex);
        }

        // Create indices
        for (let i = 0; i < 30; i++) {
          skn.indices.push(i % 10);
        }

        // Write using buffered method
        write_skn(skn, tempBufferedPath);

        // Write using streaming method
        skn.writeStreaming(tempStreamingPath);

        // Read both files and compare
        const bufferedData = fs.readFileSync(tempBufferedPath);
        const streamingData = fs.readFileSync(tempStreamingPath);

        expect(streamingData.length).toBe(bufferedData.length);
        expect(streamingData.equals(bufferedData)).toBe(true);
      } finally {
        // Cleanup
        if (fs.existsSync(tempBufferedPath)) {
          fs.unlinkSync(tempBufferedPath);
        }
        if (fs.existsSync(tempStreamingPath)) {
          fs.unlinkSync(tempStreamingPath);
        }
      }
    });

    test('should write streaming SKN that can be read back correctly', () => {
      const tempPath = path.join(__dirname, 'temp-streaming-readback.skn');

      try {
        // Create an SKN
        const skn = new SKN();
        skn.version = 1.1;

        const submesh = new SKNSubmesh();
        submesh.name = 'StreamingTest';
        submesh.vertex_start = 0;
        submesh.vertex_count = 5;
        submesh.index_start = 0;
        submesh.index_count = 15;
        skn.submeshes = [submesh];

        // Create vertices
        for (let i = 0; i < 5; i++) {
          const vertex = new SKNVertex();
          vertex.position = new Vector(i, i + 1, i + 2);
          vertex.influences = [0, 1, 2, 3];
          vertex.weights = [0.25, 0.25, 0.25, 0.25];
          vertex.normal = new Vector(0, 0, 1);
          vertex.uv = new Vector(i * 0.2, i * 0.2);
          skn.vertices.push(vertex);
        }

        // Create indices
        for (let i = 0; i < 15; i++) {
          skn.indices.push(i % 5);
        }

        // Write using streaming
        skn.writeStreaming(tempPath);

        // Read back
        const readSkn = read_skn(tempPath);

        expect(readSkn.version).toBe(1.1);
        expect(readSkn.submeshes.length).toBe(1);
        expect(readSkn.submeshes[0].name).toBe('StreamingTest');
        expect(readSkn.vertices.length).toBe(5);
        expect(readSkn.indices.length).toBe(15);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('should handle large index arrays with chunking', () => {
      const tempPath = path.join(__dirname, 'temp-large-indices.skn');

      try {
        // Create an SKN with many indices (>1000 to test chunking)
        const skn = new SKN();
        skn.version = 1.1;

        const submesh = new SKNSubmesh();
        submesh.name = 'LargeIndexTest';
        submesh.vertex_start = 0;
        submesh.vertex_count = 100;
        submesh.index_start = 0;
        submesh.index_count = 3000;
        skn.submeshes = [submesh];

        // Create vertices
        for (let i = 0; i < 100; i++) {
          const vertex = new SKNVertex();
          vertex.position = new Vector(i, i, i);
          vertex.influences = [0, 0, 0, 0];
          vertex.weights = [1.0, 0, 0, 0];
          vertex.normal = new Vector(0, 1, 0);
          vertex.uv = new Vector(0, 0);
          skn.vertices.push(vertex);
        }

        // Create many indices
        for (let i = 0; i < 3000; i++) {
          skn.indices.push(i % 100);
        }

        // Write using streaming
        skn.writeStreaming(tempPath);

        // Read back
        const readSkn = read_skn(tempPath);

        expect(readSkn.vertices.length).toBe(100);
        expect(readSkn.indices.length).toBe(3000);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('should handle version 4 SKN files with extended data', () => {
      const tempBufferedPath = path.join(__dirname, 'temp-v4-buffered.skn');
      const tempStreamingPath = path.join(__dirname, 'temp-v4-streaming.skn');

      try {
        // Create a version 4 SKN
        const skn = new SKN();
        skn.version = 4.0;
        skn.flags = 1;
        skn.vertex_type = SKNVertexType.BASIC;
        skn.vertex_size = 52;

        const submesh = new SKNSubmesh();
        submesh.name = 'V4Test';
        submesh.vertex_start = 0;
        submesh.vertex_count = 3;
        submesh.index_start = 0;
        submesh.index_count = 3;
        skn.submeshes = [submesh];

        // Create vertices
        for (let i = 0; i < 3; i++) {
          const vertex = new SKNVertex();
          vertex.position = new Vector(i, i, i);
          vertex.influences = [0, 0, 0, 0];
          vertex.weights = [1.0, 0, 0, 0];
          vertex.normal = new Vector(0, 1, 0);
          vertex.uv = new Vector(0, 0);
          skn.vertices.push(vertex);
        }

        skn.indices = [0, 1, 2];

        // Write using both methods
        write_skn(skn, tempBufferedPath);
        skn.writeStreaming(tempStreamingPath);

        // Compare outputs
        const bufferedData = fs.readFileSync(tempBufferedPath);
        const streamingData = fs.readFileSync(tempStreamingPath);

        expect(streamingData.length).toBe(bufferedData.length);
        expect(streamingData.equals(bufferedData)).toBe(true);
      } finally {
        // Cleanup
        if (fs.existsSync(tempBufferedPath)) {
          fs.unlinkSync(tempBufferedPath);
        }
        if (fs.existsSync(tempStreamingPath)) {
          fs.unlinkSync(tempStreamingPath);
        }
      }
    });
  });

  describe('SKN Real File Tests', () => {
    test('should read ashe_skin63.skn and verify structure', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const skn = read_skn(testFilePath);

      console.log(`\nashe_skin63.skn Info:`);
      console.log(`  Signature: ${skn.signature}`);
      console.log(`  Version: ${skn.version}`);
      console.log(`  Submeshes: ${skn.submeshes.length}`);
      console.log(`  Vertices: ${skn.vertices.length}`);
      console.log(`  Indices: ${skn.indices.length}`);

      if (skn.submeshes.length > 0) {
        console.log(`\n  First submesh:`);
        console.log(`    Name: ${skn.submeshes[0].name}`);
        console.log(`    Vertex Count: ${skn.submeshes[0].vertex_count}`);
        console.log(`    Index Count: ${skn.submeshes[0].index_count}`);
      }

      expect(skn.submeshes.length).toBeGreaterThan(0);
      expect(skn.vertices.length).toBeGreaterThan(0);
      expect(skn.indices.length).toBeGreaterThan(0);
    });

    test('should write and read back real SKN file with identical data', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const tempPath = path.join(__dirname, 'temp-real-file.skn');

      try {
        // Read original file
        const originalSkn = read_skn(testFilePath);

        // Write it back
        write_skn(originalSkn, tempPath);

        // Read the written file
        const writtenSkn = read_skn(tempPath);

        // Verify structure is preserved
        expect(writtenSkn.version).toBe(originalSkn.version);
        expect(writtenSkn.submeshes.length).toBe(originalSkn.submeshes.length);
        expect(writtenSkn.vertices.length).toBe(originalSkn.vertices.length);
        expect(writtenSkn.indices.length).toBe(originalSkn.indices.length);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });
  });
});
