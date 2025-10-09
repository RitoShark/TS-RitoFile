import * as fs from 'fs';
import * as path from 'path';
import { TEX, TEXFormat } from '../tex';

describe('TEX Format', () => {
  const testDir = path.join(__dirname, '..', '..', '..', '..', 'test-files');
  const tempDir = path.join(__dirname, 'temp');
  
  beforeEach(() => {
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
  });

  afterEach(() => {
    // Clean up temp files
    if (fs.existsSync(tempDir)) {
      const files = fs.readdirSync(tempDir);
      for (const file of files) {
        fs.unlinkSync(path.join(tempDir, file));
      }
      fs.rmdirSync(tempDir);
    }
  });

  describe('Read and Write', () => {
    it('should read TEX file from test-files', () => {
      const texPath = path.join(testDir, 'Ashe_Skin32_R_Mask11.tex');
      
      if (!fs.existsSync(texPath)) {
        console.warn('Test file not found, skipping test');
        return;
      }

      const tex = new TEX();
      tex.read(texPath);

      expect(tex.signature).toBe(0x00584554);
      expect(tex.width).toBeGreaterThan(0);
      expect(tex.height).toBeGreaterThan(0);
      expect(tex.format).toBeDefined();
      expect(tex.data).toBeDefined();
      expect(tex.data!.length).toBeGreaterThan(0);
    });

    it('should write and read back identical data', () => {
      const tex = new TEX(
        0x00584554,
        256,
        256,
        TEXFormat.DXT5,
        1,
        0,
        false,
        [Buffer.alloc(32768)] // DXT5: 256x256 = 16x16 blocks * 16 bytes = 4096 bytes (simplified)
      );

      const outputPath = path.join(tempDir, 'test-write.tex');
      tex.write(outputPath);

      const tex2 = new TEX();
      tex2.read(outputPath);

      expect(tex2.signature).toBe(tex.signature);
      expect(tex2.width).toBe(tex.width);
      expect(tex2.height).toBe(tex.height);
      expect(tex2.format).toBe(tex.format);
      expect(tex2.unknown1).toBe(tex.unknown1);
      expect(tex2.unknown2).toBe(tex.unknown2);
      expect(tex2.mipmaps).toBe(tex.mipmaps);
      expect(tex2.data!.length).toBe(tex.data!.length);
    });
  });

  describe('Streaming Write', () => {
    it('should write using streaming method', () => {
      const tex = new TEX(
        0x00584554,
        128,
        128,
        TEXFormat.DXT1,
        1,
        0,
        false,
        [Buffer.alloc(8192)] // DXT1: 128x128 = 8x8 blocks * 8 bytes = 512 bytes (simplified)
      );

      const outputPath = path.join(tempDir, 'test-streaming.tex');
      tex.writeStreaming(outputPath);

      expect(fs.existsSync(outputPath)).toBe(true);
      const stats = fs.statSync(outputPath);
      expect(stats.size).toBeGreaterThan(0);
    });

    it('should produce byte-identical output between write() and writeStreaming()', () => {
      const tex = new TEX(
        0x00584554,
        64,
        64,
        TEXFormat.RGBA8,
        1,
        0,
        false,
        [Buffer.alloc(16384)] // RGBA8: 64x64 * 4 bytes = 16384 bytes
      );

      const bufferedPath = path.join(tempDir, 'test-buffered.tex');
      const streamingPath = path.join(tempDir, 'test-streaming.tex');

      tex.write(bufferedPath);
      tex.writeStreaming(streamingPath);

      const bufferedData = fs.readFileSync(bufferedPath);
      const streamingData = fs.readFileSync(streamingPath);

      expect(streamingData).toEqual(bufferedData);
    });

    it('should handle mipmaps correctly with streaming', () => {
      const mipmapData = [
        Buffer.alloc(16384), // 64x64
        Buffer.alloc(4096),  // 32x32
        Buffer.alloc(1024),  // 16x16
        Buffer.alloc(256),   // 8x8
        Buffer.alloc(64),    // 4x4
        Buffer.alloc(16),    // 2x2
        Buffer.alloc(4)      // 1x1
      ];

      const tex = new TEX(
        0x00584554,
        64,
        64,
        TEXFormat.DXT5,
        1,
        0,
        true,
        mipmapData
      );

      const bufferedPath = path.join(tempDir, 'test-mipmap-buffered.tex');
      const streamingPath = path.join(tempDir, 'test-mipmap-streaming.tex');

      tex.write(bufferedPath);
      tex.writeStreaming(streamingPath);

      const bufferedData = fs.readFileSync(bufferedPath);
      const streamingData = fs.readFileSync(streamingPath);

      expect(streamingData).toEqual(bufferedData);
    });

    it('should read back streaming-written file correctly', () => {
      const originalTex = new TEX(
        0x00584554,
        512,
        512,
        TEXFormat.DXT1,
        1,
        0,
        false,
        [Buffer.alloc(131072)]
      );

      const outputPath = path.join(tempDir, 'test-streaming-readback.tex');
      originalTex.writeStreaming(outputPath);

      const readTex = new TEX();
      readTex.read(outputPath);

      expect(readTex.signature).toBe(originalTex.signature);
      expect(readTex.width).toBe(originalTex.width);
      expect(readTex.height).toBe(originalTex.height);
      expect(readTex.format).toBe(originalTex.format);
      expect(readTex.unknown1).toBe(originalTex.unknown1);
      expect(readTex.unknown2).toBe(originalTex.unknown2);
      expect(readTex.mipmaps).toBe(originalTex.mipmaps);
      expect(readTex.data!.length).toBe(originalTex.data!.length);
    });

    it('should handle real TEX file with streaming', () => {
      const texPath = path.join(testDir, 'Ashe_Skin32_R_Mask11.tex');
      
      if (!fs.existsSync(texPath)) {
        console.warn('Test file not found, skipping test');
        return;
      }

      const tex = new TEX();
      tex.read(texPath);

      const bufferedPath = path.join(tempDir, 'real-buffered.tex');
      const streamingPath = path.join(tempDir, 'real-streaming.tex');

      tex.write(bufferedPath);
      tex.writeStreaming(streamingPath);

      const bufferedData = fs.readFileSync(bufferedPath);
      const streamingData = fs.readFileSync(streamingPath);

      expect(streamingData).toEqual(bufferedData);
    });
  });

  describe('Error Handling', () => {
    it('should throw error for invalid path in streaming write', () => {
      const tex = new TEX(
        0x00584554,
        64,
        64,
        TEXFormat.DXT1,
        1,
        0,
        false,
        [Buffer.alloc(2048)]
      );

      const invalidPath = path.join('/invalid/path/that/does/not/exist', 'test.tex');
      
      expect(() => {
        tex.writeStreaming(invalidPath);
      }).toThrow();
    });
  });
});
