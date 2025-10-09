/**
 * WAD format tests
 * Tests reading and writing .wad.client files
 */

import * as fs from 'fs';
import * as path from 'path';
import { WAD, WADChunk, WADCompressionType, read_wad, write_wad } from '../wad';
import { wad_name_to_hash, wad_hash_to_hex, initXXHash } from '../../hash/hash-utils';

describe('WAD Format', () => {
  const testFilePath = path.join(__dirname, '../../../../test-files/Kayn.wad.client');
  
  beforeAll(async () => {
    // Initialize xxhash for all tests
    await initXXHash();
  });

  describe('WAD Reading', () => {
    test('should read a .wad.client file', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const wad = new WAD();
      wad.read(testFilePath);

      expect(wad.signature).toBe('RW');
      expect(wad.version).toBeGreaterThanOrEqual(1.0);
      expect(wad.chunks).toBeDefined();
      expect(wad.chunks.length).toBeGreaterThan(0);
    });

    test('should read WAD chunks with correct properties', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const wad = read_wad(testFilePath);

      const firstChunk = wad.chunks[0];
      expect(firstChunk.id).toBeDefined();
      expect(firstChunk.hash).toBeDefined();
      expect(firstChunk.offset).toBeGreaterThanOrEqual(0);
      expect(firstChunk.compressedSize).toBeGreaterThanOrEqual(0);
      expect(firstChunk.decompressedSize).toBeGreaterThanOrEqual(0);
      expect(firstChunk.compressionType).toBeDefined();
      expect(firstChunk.duplicated).toBeDefined();
    });

    test('should read chunk data and decompress', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const wad = read_wad(testFilePath);
      const chunk = wad.chunks[0];

      // Read the file again to get a stream for reading chunk data
      const buffer = fs.readFileSync(testFilePath);
      const { BinStream } = require('../../stream/bin-stream');
      const bs = BinStream.fromBuffer(buffer);

      chunk.readData(bs);
      
      expect(chunk.data).toBeDefined();
      if (chunk.compressionType !== WADCompressionType.Satellite) {
        expect(chunk.data!.length).toBe(chunk.decompressedSize);
      }
      
      bs.close();
    });
  });

  describe('WAD Writing', () => {
    test('should write and read back a WAD file', () => {
      const tempPath = path.join(__dirname, 'temp-test.wad.client');

      try {
        // Create a simple WAD
        const wad = new WAD('RW', 3.3);
        
        const chunk = new WADChunk();
        chunk.hash = wad_hash_to_hex(wad_name_to_hash('test/file.txt'));
        chunk.data = Buffer.from('Hello, WAD!', 'utf8');
        chunk.compressedSize = chunk.data.length;
        chunk.decompressedSize = chunk.data.length;
        chunk.compressionType = WADCompressionType.Raw;
        chunk.duplicated = false;
        chunk.offset = 272 + 32; // Header + one chunk entry
        chunk.subchunkStart = 0;
        chunk.subchunkCount = 0;
        chunk.checksum = 0n;
        chunk.extension = 'txt';

        wad.chunks = [chunk];

        // Write the WAD
        write_wad(wad, tempPath);

        // Read it back
        const readWad = read_wad(tempPath);

        expect(readWad.signature).toBe('RW');
        expect(readWad.version).toBe(3.3);
        expect(readWad.chunks.length).toBe(1);
        expect(readWad.chunks[0].hash).toBe(chunk.hash);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('should handle raw buffer mode', () => {
      const wad = new WAD('RW', 3.3);
      
      const chunk = WADChunk.default({
        hash: wad_hash_to_hex(wad_name_to_hash('test.bin')),
        compressionType: WADCompressionType.Raw
      });
      chunk.data = Buffer.from('test data');
      chunk.compressedSize = chunk.data.length;
      chunk.decompressedSize = chunk.data.length;
      chunk.offset = 272 + 32;
      
      wad.chunks = [chunk];

      // Write to buffer
      const buffer = write_wad(wad, '', true);
      
      expect(buffer).toBeDefined();
      expect(buffer!.length).toBeGreaterThan(0);

      // Read from buffer
      const readWad = read_wad('', buffer);
      expect(readWad.chunks.length).toBe(1);
    });
  });

  describe('WAD Chunk Operations', () => {
    test('should create default chunk', () => {
      const chunk = WADChunk.default({
        id: 5,
        hash: 'abc123',
        compressionType: WADCompressionType.Zstd
      });

      expect(chunk.id).toBe(5);
      expect(chunk.hash).toBe('abc123');
      expect(chunk.compressionType).toBe(WADCompressionType.Zstd);
      expect(chunk.offset).toBe(0);
      expect(chunk.duplicated).toBe(false);
    });

    test('should free chunk data', () => {
      const chunk = new WADChunk();
      chunk.data = Buffer.from('test data');
      
      expect(chunk.data).toBeDefined();
      
      chunk.freeData();
      
      expect(chunk.data).toBeUndefined();
    });

    test('should serialize to JSON', () => {
      const chunk = new WADChunk(
        0,
        'abc123',
        100,
        50,
        100,
        WADCompressionType.Gzip,
        false,
        0,
        0,
        12345n
      );

      const json = chunk.toJSON();
      
      expect(json.id).toBe(0);
      expect(json.hash).toBe('abc123');
      expect(json.checksum).toBe('12345');
      expect(json.data).toBeUndefined(); // data should not be in JSON
    });
  });

  describe('WAD Compression Types', () => {
    test('should handle Raw compression', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const wad = read_wad(testFilePath);
      const rawChunks = wad.chunks.filter(c => c.compressionType === WADCompressionType.Raw);
      
      if (rawChunks.length > 0) {
        const buffer = fs.readFileSync(testFilePath);
        const { BinStream } = require('../../stream/bin-stream');
        const bs = BinStream.fromBuffer(buffer);
        
        const chunk = rawChunks[0];
        chunk.readData(bs);
        
        expect(chunk.data).toBeDefined();
        expect(chunk.data!.length).toBe(chunk.decompressedSize);
        
        bs.close();
      }
    });

    test('should handle Gzip compression', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const wad = read_wad(testFilePath);
      const gzipChunks = wad.chunks.filter(c => c.compressionType === WADCompressionType.Gzip);
      
      if (gzipChunks.length > 0) {
        const buffer = fs.readFileSync(testFilePath);
        const { BinStream } = require('../../stream/bin-stream');
        const bs = BinStream.fromBuffer(buffer);
        
        const chunk = gzipChunks[0];
        chunk.readData(bs);
        
        expect(chunk.data).toBeDefined();
        expect(chunk.data!.length).toBe(chunk.decompressedSize);
        
        bs.close();
      }
    });

    test('should handle Zstd compression', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const wad = read_wad(testFilePath);
      const zstdChunks = wad.chunks.filter(c => c.compressionType === WADCompressionType.Zstd);
      
      if (zstdChunks.length > 0) {
        const buffer = fs.readFileSync(testFilePath);
        const { BinStream } = require('../../stream/bin-stream');
        const bs = BinStream.fromBuffer(buffer);
        
        const chunk = zstdChunks[0];
        chunk.readData(bs);
        
        expect(chunk.data).toBeDefined();
        expect(chunk.data!.length).toBe(chunk.decompressedSize);
        
        bs.close();
      }
    });
  });

  describe('WAD Hash Operations', () => {
    test('should convert names to hashes', () => {
      const hash = wad_name_to_hash('test/file.txt');
      expect(hash).toBeDefined();
      expect(typeof hash).toBe('bigint');
    });

    test('should convert hash to hex', () => {
      const hash = wad_name_to_hash('test/file.txt');
      const hex = wad_hash_to_hex(hash);
      
      expect(hex).toBeDefined();
      expect(typeof hex).toBe('string');
      expect(hex.length).toBe(16);
    });

    test('should handle unhashing with hash tables', () => {
      const wad = new WAD('RW', 3.3);
      
      const testHash = wad_hash_to_hex(wad_name_to_hash('assets/test.dds'));
      wad.chunks = [
        new WADChunk(0, testHash, 0, 0, 0, WADCompressionType.Raw)
      ];

      const hashtables = {
        'hashes.game.txt': {
          [testHash]: 'assets/test.dds'
        }
      };

      wad.unHash(hashtables);

      expect(wad.chunks[0].hash).toBe('assets/test.dds');
      expect(wad.chunks[0].extension).toBe('dds');
    });
  });

  describe('WAD Extension Detection', () => {
    test('should guess extension from data', () => {
      const { guess_extension } = require('../wad');
      
      // DDS file signature
      const ddsData = Buffer.from('DDS ');
      expect(guess_extension(ddsData)).toBe('dds');

      // OGG file signature
      const oggData = Buffer.from('OggS');
      expect(guess_extension(oggData)).toBe('ogg');

      // BIN file signature
      const binData = Buffer.from('PROP');
      expect(guess_extension(binData)).toBe('bin');
    });

    test('should parse extension from path', () => {
      const { parse_extension } = require('../../hash/hash-utils');
      
      expect(parse_extension('test.wad.client')).toBe('wad');
      expect(parse_extension('audio.ogg')).toBe('ogg');
      expect(parse_extension('texture.dds')).toBe('dds');
    });
  });

  describe('WAD Streaming Write', () => {
    test('should produce byte-identical output between write() and writeStreaming()', () => {
      const tempBufferedPath = path.join(__dirname, 'temp-buffered.wad.client');
      const tempStreamingPath = path.join(__dirname, 'temp-streaming.wad.client');

      try {
        // Create a WAD with multiple chunks
        const wad = new WAD('RW', 3.3);
        
        // Add multiple chunks with different data
        for (let i = 0; i < 5; i++) {
          const chunk = new WADChunk();
          chunk.hash = wad_hash_to_hex(wad_name_to_hash(`test/file${i}.txt`));
          chunk.data = Buffer.from(`Test data for chunk ${i}`, 'utf8');
          chunk.compressedSize = chunk.data.length;
          chunk.decompressedSize = chunk.data.length;
          chunk.compressionType = WADCompressionType.Raw;
          chunk.duplicated = false;
          chunk.subchunkStart = 0;
          chunk.subchunkCount = 0;
          chunk.checksum = BigInt(i);
          chunk.extension = 'txt';
          wad.chunks.push(chunk);
        }

        // Write using buffered method
        write_wad(wad, tempBufferedPath);

        // Write using streaming method
        wad.writeStreaming(tempStreamingPath);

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

    test('should handle duplicate chunks correctly in streaming mode', () => {
      const tempPath = path.join(__dirname, 'temp-duplicates.wad.client');

      try {
        // Create a WAD with duplicate chunks
        const wad = new WAD('RW', 3.3);
        
        const testData = Buffer.from('Duplicate test data', 'utf8');
        
        // Add two chunks with identical data
        for (let i = 0; i < 2; i++) {
          const chunk = new WADChunk();
          chunk.hash = wad_hash_to_hex(wad_name_to_hash(`test/duplicate${i}.txt`));
          chunk.data = testData;
          chunk.compressedSize = testData.length;
          chunk.decompressedSize = testData.length;
          chunk.compressionType = WADCompressionType.Raw;
          chunk.duplicated = false;
          chunk.subchunkStart = 0;
          chunk.subchunkCount = 0;
          chunk.checksum = 12345n; // Same checksum
          chunk.extension = 'txt';
          wad.chunks.push(chunk);
        }

        // Write using streaming method
        wad.writeStreaming(tempPath);

        // Read back and verify
        const readWad = read_wad(tempPath);
        
        expect(readWad.chunks.length).toBe(2);
        // Both chunks should be marked as duplicated
        expect(readWad.chunks[0].duplicated).toBe(true);
        expect(readWad.chunks[1].duplicated).toBe(true);
        // Both should have the same offset
        expect(readWad.chunks[0].offset).toBe(readWad.chunks[1].offset);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });

    test('should write streaming WAD that can be read back correctly', () => {
      const tempPath = path.join(__dirname, 'temp-streaming-readback.wad.client');

      try {
        // Create a WAD
        const wad = new WAD('RW', 3.3);
        
        const chunk = new WADChunk();
        chunk.hash = wad_hash_to_hex(wad_name_to_hash('test/streaming.txt'));
        chunk.data = Buffer.from('Streaming write test', 'utf8');
        chunk.compressedSize = chunk.data.length;
        chunk.decompressedSize = chunk.data.length;
        chunk.compressionType = WADCompressionType.Raw;
        chunk.duplicated = false;
        chunk.subchunkStart = 0;
        chunk.subchunkCount = 0;
        chunk.checksum = 99999n;
        chunk.extension = 'txt';
        wad.chunks = [chunk];

        // Write using streaming
        wad.writeStreaming(tempPath);

        // Read back
        const readWad = read_wad(tempPath);

        expect(readWad.signature).toBe('RW');
        expect(readWad.version).toBe(3.3);
        expect(readWad.chunks.length).toBe(1);
        expect(readWad.chunks[0].hash).toBe(chunk.hash);
        expect(readWad.chunks[0].compressedSize).toBe(chunk.compressedSize);
        expect(readWad.chunks[0].decompressedSize).toBe(chunk.decompressedSize);
      } finally {
        // Cleanup
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });
  });

  describe('WAD Real File Tests', () => {
    test('should read Kayn.wad.client and list chunks', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const wad = read_wad(testFilePath);

      console.log(`\nKayn.wad.client Info:`);
      console.log(`  Signature: ${wad.signature}`);
      console.log(`  Version: ${wad.version}`);
      console.log(`  Total Chunks: ${wad.chunks.length}`);

      // Count compression types
      const compressionCounts = wad.chunks.reduce((acc, chunk) => {
        const type = WADCompressionType[chunk.compressionType!];
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      console.log(`  Compression Types:`, compressionCounts);

      // Show first few chunks
      console.log(`\n  First 5 chunks:`);
      wad.chunks.slice(0, 5).forEach((chunk, i) => {
        console.log(`    [${i}] Hash: ${chunk.hash}, Size: ${chunk.decompressedSize}, Type: ${WADCompressionType[chunk.compressionType!]}`);
      });

      expect(wad.chunks.length).toBeGreaterThan(0);
    });

    test('should extract and verify chunk data integrity', () => {
      if (!fs.existsSync(testFilePath)) {
        console.warn(`Test file not found: ${testFilePath}`);
        return;
      }

      const wad = read_wad(testFilePath);
      const buffer = fs.readFileSync(testFilePath);
      const { BinStream } = require('../../stream/bin-stream');
      const bs = BinStream.fromBuffer(buffer);

      // Test first 3 chunks
      const chunksToTest = wad.chunks.slice(0, 3);
      
      for (const chunk of chunksToTest) {
        chunk.readData(bs);
        
        if (chunk.compressionType !== WADCompressionType.Satellite) {
          expect(chunk.data).toBeDefined();
          expect(chunk.data!.length).toBe(chunk.decompressedSize);
          
          // Verify extension was guessed
          if (chunk.data!.length > 0) {
            expect(chunk.extension).toBeDefined();
          }
        }
      }

      bs.close();
    });
  });
});
