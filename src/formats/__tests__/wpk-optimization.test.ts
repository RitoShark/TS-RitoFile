/**
 * WPK Format Optimization Tests
 *
 * Tests for WPK format optimizations including:
 * - Byte-identical output validation
 * - Performance benchmarks
 * - Memory usage validation
 * - Export compatibility
 */

import { WPK, WPKWem } from "../wpk";
import * as path from "path";
import * as fs from "fs";

describe("WPK Format Optimizations", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");
  const testFile = path.join(testFilesDir, "ashe_base_vo_audio.wpk");

  describe("Byte-Identical Output", () => {
    it("should produce byte-identical output for ashe_base_vo_audio.wpk", () => {
      // Skip if test file doesn't exist
      if (!fs.existsSync(testFile)) {
        console.warn(`Test file not found: ${testFile}`);
        return;
      }

      // Read original file
      const originalBuffer = fs.readFileSync(testFile);

      // Parse WPK
      const wpk = new WPK();
      wpk.read(testFile);

      // Extract WEM data from original file
      const wemDatas: Buffer[] = [];
      for (const wem of wpk.wems) {
        if (wem.offset !== undefined && wem.size !== undefined) {
          const wemData = originalBuffer.slice(
            wem.offset,
            wem.offset + wem.size,
          );
          wemDatas.push(wemData);
        }
      }

      // Write back using optimized write
      const outputBuffer = wpk.write(undefined, wemDatas, true) as Buffer;

      // Compare buffers
      expect(outputBuffer.length).toBe(originalBuffer.length);
      expect(outputBuffer.equals(originalBuffer)).toBe(true);
    });

    it("should produce byte-identical output with streaming write", () => {
      // Skip if test file doesn't exist
      if (!fs.existsSync(testFile)) {
        console.warn(`Test file not found: ${testFile}`);
        return;
      }

      // Read original file
      const originalBuffer = fs.readFileSync(testFile);

      // Parse WPK
      const wpk = new WPK();
      wpk.read(testFile);

      // Extract WEM data
      const wemDatas: Buffer[] = [];
      for (const wem of wpk.wems) {
        if (wem.offset !== undefined && wem.size !== undefined) {
          const wemData = originalBuffer.slice(
            wem.offset,
            wem.offset + wem.size,
          );
          wemDatas.push(wemData);
        }
      }

      // Write using streaming
      const tempFile = path.join(testFilesDir, "temp_wpk_streaming_test.wpk");
      try {
        wpk.writeStreaming(tempFile, wemDatas);

        // Read back and compare
        const outputBuffer = fs.readFileSync(tempFile);
        expect(outputBuffer.length).toBe(originalBuffer.length);
        expect(outputBuffer.equals(originalBuffer)).toBe(true);
      } finally {
        // Cleanup
        if (fs.existsSync(tempFile)) {
          fs.unlinkSync(tempFile);
        }
      }
    });
  });

  describe("Read Optimizations", () => {
    it("should correctly read WPK file with batch operations", () => {
      // Skip if test file doesn't exist
      if (!fs.existsSync(testFile)) {
        console.warn(`Test file not found: ${testFile}`);
        return;
      }

      const wpk = new WPK();
      wpk.read(testFile);

      // Verify basic structure
      expect(wpk.signature).toBe("r3d2");
      expect(wpk.version).toBeDefined();
      expect(wpk.wems).toBeDefined();
      expect(Array.isArray(wpk.wems)).toBe(true);
      expect(wpk.wems.length).toBeGreaterThan(0);

      // Verify WEM entries
      for (const wem of wpk.wems) {
        expect(wem.id).toBeDefined();
        expect(wem.offset).toBeDefined();
        expect(wem.size).toBeDefined();
        expect(typeof wem.id).toBe("number");
        expect(typeof wem.offset).toBe("number");
        expect(typeof wem.size).toBe("number");
      }
    });

    it("should handle buffer input correctly", () => {
      // Skip if test file doesn't exist
      if (!fs.existsSync(testFile)) {
        console.warn(`Test file not found: ${testFile}`);
        return;
      }

      const buffer = fs.readFileSync(testFile);
      const wpk = new WPK();
      wpk.read(undefined, buffer);

      expect(wpk.signature).toBe("r3d2");
      expect(wpk.wems.length).toBeGreaterThan(0);
    });
  });

  describe("Write Optimizations", () => {
    it("should write WPK with pre-calculated offsets", () => {
      // Create test WPK
      const wpk = new WPK("r3d2", 1);

      // Add test WEMs
      wpk.wems = [
        new WPKWem(12345, 0, 1000),
        new WPKWem(67890, 0, 2000),
        new WPKWem(11111, 0, 1500),
      ];

      // Create test WEM data
      const wemDatas = [
        Buffer.alloc(1000, 0xaa),
        Buffer.alloc(2000, 0xbb),
        Buffer.alloc(1500, 0xcc),
      ];

      // Write
      const buffer = wpk.write(undefined, wemDatas, true) as Buffer;

      // Verify output
      expect(buffer).toBeDefined();
      expect(buffer.length).toBeGreaterThan(0);

      // Read back and verify
      const wpk2 = new WPK();
      wpk2.read(undefined, buffer);

      expect(wpk2.signature).toBe("r3d2");
      expect(wpk2.version).toBe(1);
      expect(wpk2.wems.length).toBe(3);
      expect(wpk2.wems[0].id).toBe(12345);
      expect(wpk2.wems[1].id).toBe(67890);
      expect(wpk2.wems[2].id).toBe(11111);
    });

    it("should handle empty WEM list", () => {
      const wpk = new WPK("r3d2", 1);
      wpk.wems = [];

      const buffer = wpk.write(undefined, [], true) as Buffer;
      expect(buffer).toBeDefined();

      // Read back
      const wpk2 = new WPK();
      wpk2.read(undefined, buffer);
      expect(wpk2.wems.length).toBe(0);
    });
  });

  describe("Performance Benchmarks", () => {
    it("should benchmark read performance", () => {
      // Skip if test file doesn't exist
      if (!fs.existsSync(testFile)) {
        console.warn(`Test file not found: ${testFile}`);
        return;
      }

      const iterations = 10;
      const times: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const start = process.hrtime.bigint();

        const wpk = new WPK();
        wpk.read(testFile);

        const end = process.hrtime.bigint();
        times.push(Number(end - start) / 1_000_000); // Convert to ms
      }

      const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
      console.log(`WPK Read Performance: ${avgTime.toFixed(2)}ms average`);

      // Performance should be reasonable (adjust threshold as needed)
      expect(avgTime).toBeLessThan(100); // Should complete in <100ms
    });

    it("should benchmark write performance", () => {
      // Skip if test file doesn't exist
      if (!fs.existsSync(testFile)) {
        console.warn(`Test file not found: ${testFile}`);
        return;
      }

      // Read original file
      const originalBuffer = fs.readFileSync(testFile);
      const wpk = new WPK();
      wpk.read(testFile);

      // Extract WEM data
      const wemDatas: Buffer[] = [];
      for (const wem of wpk.wems) {
        if (wem.offset !== undefined && wem.size !== undefined) {
          const wemData = originalBuffer.slice(
            wem.offset,
            wem.offset + wem.size,
          );
          wemDatas.push(wemData);
        }
      }

      const iterations = 10;
      const times: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const start = process.hrtime.bigint();

        wpk.write(undefined, wemDatas, true);

        const end = process.hrtime.bigint();
        times.push(Number(end - start) / 1_000_000); // Convert to ms
      }

      const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
      console.log(`WPK Write Performance: ${avgTime.toFixed(2)}ms average`);

      // Performance should be reasonable
      expect(avgTime).toBeLessThan(100); // Should complete in <100ms
    });
  });

  describe("Export Compatibility", () => {
    it("should export WPK class", () => {
      expect(WPK).toBeDefined();
      expect(typeof WPK).toBe("function");
    });

    it("should export WPKWem class", () => {
      expect(WPKWem).toBeDefined();
      expect(typeof WPKWem).toBe("function");
    });

    it("should maintain WPK class interface", () => {
      const wpk = new WPK();

      // Check properties
      expect(wpk).toHaveProperty("signature");
      expect(wpk).toHaveProperty("version");
      expect(wpk).toHaveProperty("wems");

      // Check methods
      expect(typeof wpk.read).toBe("function");
      expect(typeof wpk.write).toBe("function");
      expect(typeof wpk.writeStreaming).toBe("function");
      expect(typeof wpk.toJSON).toBe("function");
    });

    it("should maintain WPKWem class interface", () => {
      const wem = new WPKWem();

      // Check properties
      expect(wem).toHaveProperty("id");
      expect(wem).toHaveProperty("offset");
      expect(wem).toHaveProperty("size");

      // Check methods
      expect(typeof wem.toJSON).toBe("function");
    });
  });

  describe("Memory Usage", () => {
    it("should not leak memory during multiple read/write cycles", () => {
      // Skip if test file doesn't exist
      if (!fs.existsSync(testFile)) {
        console.warn(`Test file not found: ${testFile}`);
        return;
      }

      const originalBuffer = fs.readFileSync(testFile);
      const initialMemory = process.memoryUsage().heapUsed;

      // Perform multiple cycles
      for (let i = 0; i < 10; i++) {
        const wpk = new WPK();
        wpk.read(testFile);

        const wemDatas: Buffer[] = [];
        for (const wem of wpk.wems) {
          if (wem.offset !== undefined && wem.size !== undefined) {
            const wemData = originalBuffer.slice(
              wem.offset,
              wem.offset + wem.size,
            );
            wemDatas.push(wemData);
          }
        }

        wpk.write(undefined, wemDatas, true);
      }

      // Force GC if available
      if (global.gc) {
        global.gc();
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be reasonable (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });
  });

  describe("Error Handling", () => {
    it("should throw error for invalid signature", () => {
      const invalidBuffer = Buffer.from("INVALID_SIGNATURE");
      const wpk = new WPK();

      expect(() => {
        wpk.read(undefined, invalidBuffer);
      }).toThrow();
    });

    it("should throw error when path is missing", () => {
      const wpk = new WPK();

      expect(() => {
        wpk.read(undefined, undefined);
      }).toThrow("Path is required when raw is not provided");
    });
  });
});
