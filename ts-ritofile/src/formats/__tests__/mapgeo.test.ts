/**
 * MAPGEO format tests
 * Tests reading and writing .mapgeo files
 */

import * as fs from 'fs';
import * as path from 'path';
import { MAPGEO } from '../mapgeo';

describe('MAPGEO Format', () => {
  const testFilePath = path.join(__dirname, '../../../../test-files/npe_1.mapgeo');

  describe('MAPGEO Reading', () => {
    test('should read a .mapgeo file', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const mapgeo = new MAPGEO();
      mapgeo.read(testFilePath);

      expect(mapgeo.signature).toBe('OEGM');
      expect(mapgeo.version).toBeDefined();
      expect(mapgeo.models).toBeDefined();
      expect(mapgeo.vertexDescriptions).toBeDefined();
    });

    test('should read MAPGEO models with correct properties', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const mapgeo = new MAPGEO();
      mapgeo.read(testFilePath);

      if (mapgeo.models && mapgeo.models.length > 0) {
        const firstModel = mapgeo.models[0];
        expect(firstModel.vertices).toBeDefined();
        expect(firstModel.indices).toBeDefined();
        expect(firstModel.boundingBox).toBeDefined();
      }
    });
  });

  describe('MAPGEO Writing', () => {
    test('should write and read back a MAPGEO file', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const tempPath = path.join(__dirname, 'temp-test.mapgeo');

      try {
        // Read original file
        const mapgeo = new MAPGEO();
        mapgeo.read(testFilePath);

        // Only test if version is supported for writing (13 or 17)
        if (![13, 17].includes(mapgeo.version!)) {
          console.warn(`Skipping test: version ${mapgeo.version} not supported for writing`);
          return;
        }

        // Write it back
        mapgeo.write(tempPath, mapgeo.version!);

        // Read it again
        const readMapgeo = new MAPGEO();
        readMapgeo.read(tempPath);

        expect(readMapgeo.signature).toBe('OEGM');
        expect(readMapgeo.version).toBe(mapgeo.version);
        expect(readMapgeo.models?.length).toBe(mapgeo.models?.length);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });
  });

  describe('MAPGEO Streaming Write', () => {
    test('should produce byte-identical output between write() and writeStreaming()', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const tempBufferedPath = path.join(__dirname, 'temp-buffered.mapgeo');
      const tempStreamingPath = path.join(__dirname, 'temp-streaming.mapgeo');

      try {
        // Read original file
        const mapgeo = new MAPGEO();
        mapgeo.read(testFilePath);

        // Only test if version is supported for writing (13 or 17)
        if (![13, 17].includes(mapgeo.version!)) {
          console.warn(`Skipping test: version ${mapgeo.version} not supported for writing`);
          return;
        }

        const version = mapgeo.version!;

        // Write using buffered method
        mapgeo.write(tempBufferedPath, version);

        // Write using streaming method
        mapgeo.writeStreaming(tempStreamingPath, version);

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

    test('should write streaming MAPGEO that can be read back correctly', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const tempPath = path.join(__dirname, 'temp-streaming-readback.mapgeo');

      try {
        // Read original file
        const mapgeo = new MAPGEO();
        mapgeo.read(testFilePath);

        // Only test if version is supported for writing (13 or 17)
        if (![13, 17].includes(mapgeo.version!)) {
          console.warn(`Skipping test: version ${mapgeo.version} not supported for writing`);
          return;
        }

        const version = mapgeo.version!;
        const originalModelCount = mapgeo.models?.length || 0;

        // Write using streaming
        mapgeo.writeStreaming(tempPath, version);

        // Read back
        const readMapgeo = new MAPGEO();
        readMapgeo.read(tempPath);

        expect(readMapgeo.signature).toBe('OEGM');
        expect(readMapgeo.version).toBe(version);
        expect(readMapgeo.models?.length).toBe(originalModelCount);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('should handle version 13 correctly', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const tempPath = path.join(__dirname, 'temp-version13.mapgeo');

      try {
        // Read original file
        const mapgeo = new MAPGEO();
        mapgeo.read(testFilePath);

        // Only test if original is version 13 or we can convert to it
        if (mapgeo.version === 13 || mapgeo.version === 17) {
          const version = 13;

          // Write using streaming with version 13
          mapgeo.writeStreaming(tempPath, version);

          // Read back
          const readMapgeo = new MAPGEO();
          readMapgeo.read(tempPath);

          expect(readMapgeo.signature).toBe('OEGM');
          expect(readMapgeo.version).toBe(version);
        }
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('should handle version 17 correctly', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const tempPath = path.join(__dirname, 'temp-version17.mapgeo');

      try {
        // Read original file
        const mapgeo = new MAPGEO();
        mapgeo.read(testFilePath);

        // Only test if original is version 17 or we can convert to it
        if (mapgeo.version === 13 || mapgeo.version === 17) {
          const version = 17;

          // Write using streaming with version 17
          mapgeo.writeStreaming(tempPath, version);

          // Read back
          const readMapgeo = new MAPGEO();
          readMapgeo.read(tempPath);

          expect(readMapgeo.signature).toBe('OEGM');
          expect(readMapgeo.version).toBe(version);
        }
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('should throw error for unsupported versions', () => {
      const mapgeo = new MAPGEO();
      const tempPath = path.join(__dirname, 'temp-invalid.mapgeo');

      expect(() => {
        mapgeo.writeStreaming(tempPath, 99);
      }).toThrow('Unsupported file version');
    });
  });

  describe('MAPGEO Backward Compatibility', () => {
    test('existing write() method should remain unchanged', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const tempPath = path.join(__dirname, 'temp-backward-compat.mapgeo');

      try {
        // Read original file
        const mapgeo = new MAPGEO();
        mapgeo.read(testFilePath);

        // Only test if version is supported for writing (13 or 17)
        if (![13, 17].includes(mapgeo.version!)) {
          console.warn(`Skipping test: version ${mapgeo.version} not supported for writing`);
          return;
        }

        // Ensure write() method still works
        mapgeo.write(tempPath, mapgeo.version!);

        // Verify file was created
        expect(fs.existsSync(tempPath)).toBe(true);

        // Read back and verify
        const readMapgeo = new MAPGEO();
        readMapgeo.read(tempPath);

        expect(readMapgeo.signature).toBe('OEGM');
        expect(readMapgeo.version).toBe(mapgeo.version);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('write() should support raw buffer mode', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      // Read original file
      const mapgeo = new MAPGEO();
      mapgeo.read(testFilePath);

      // Only test if version is supported for writing (13 or 17)
      if (![13, 17].includes(mapgeo.version!)) {
        console.warn(`Skipping test: version ${mapgeo.version} not supported for writing`);
        return;
      }

      // Write to buffer
      const buffer = mapgeo.write('', mapgeo.version!, true);

      expect(buffer).toBeDefined();
      expect(buffer!.length).toBeGreaterThan(0);

      // Read from buffer
      const readMapgeo = new MAPGEO();
      readMapgeo.read('', buffer!);

      expect(readMapgeo.signature).toBe('OEGM');
      expect(readMapgeo.version).toBe(mapgeo.version);
    });
  });
});
