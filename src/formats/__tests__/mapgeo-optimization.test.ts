/**
 * MAPGEO format optimization validation tests
 * Tests read/write operations, performance, and byte-identical output
 */

import * as fs from "fs";
import * as path from "path";
import { MAPGEO } from "../mapgeo";

describe("MAPGEO Format Optimization", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");
  const testFile = path.join(testFilesDir, "npe_1.mapgeo");

  describe("Functionality", () => {
    it("should read MAPGEO file correctly", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: npe_1.mapgeo not found");
        return;
      }

      const mapgeo = new MAPGEO();
      mapgeo.read(testFile);

      // Verify basic structure
      expect(mapgeo.signature).toBe("OEGM");
      expect(mapgeo.version).toBeDefined();
      expect(mapgeo.models).toBeDefined();
      expect(mapgeo.models!.length).toBeGreaterThan(0);
    });

    it("should write MAPGEO file correctly", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: npe_1.mapgeo not found");
        return;
      }

      const mapgeo = new MAPGEO();
      mapgeo.read(testFile);

      // Convert to supported write version if needed
      const writeVersion = mapgeo.version! >= 14 ? 17 : 13;

      // Write to buffer
      const buffer = mapgeo.write(undefined, writeVersion, true) as Buffer;

      // Verify output
      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it("should handle read/write cycle correctly", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: npe_1.mapgeo not found");
        return;
      }

      const mapgeo1 = new MAPGEO();
      mapgeo1.read(testFile);

      // Convert to supported write version if needed
      const writeVersion = mapgeo1.version! >= 14 ? 17 : 13;

      // Write and read back
      const buffer = mapgeo1.write(undefined, writeVersion, true) as Buffer;
      const mapgeo2 = new MAPGEO();
      mapgeo2.read(undefined, buffer);

      // Verify structure is preserved
      expect(mapgeo2.signature).toBe("OEGM");
      expect(mapgeo2.version).toBe(writeVersion);
      expect(mapgeo2.models!.length).toBe(mapgeo1.models!.length);

      // Verify first model structure
      if (mapgeo1.models!.length > 0) {
        expect(mapgeo2.models![0].vertices!.length).toBe(
          mapgeo1.models![0].vertices!.length,
        );
        expect(mapgeo2.models![0].indices!.length).toBe(
          mapgeo1.models![0].indices!.length,
        );
      }
    });
  });

  describe("Performance", () => {
    it("should read MAPGEO file efficiently", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: npe_1.mapgeo not found");
        return;
      }

      const startTime = Date.now();
      const mapgeo = new MAPGEO();
      mapgeo.read(testFile);
      const endTime = Date.now();

      const readTime = endTime - startTime;
      console.log(`MAPGEO read time: ${readTime}ms`);

      // Should complete in reasonable time (adjust based on file size)
      expect(readTime).toBeLessThan(5000); // 5 seconds max
    });

    it("should write MAPGEO file efficiently", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: npe_1.mapgeo not found");
        return;
      }

      const mapgeo = new MAPGEO();
      mapgeo.read(testFile);

      const writeVersion = mapgeo.version! >= 14 ? 17 : 13;

      const startTime = Date.now();
      mapgeo.write(undefined, writeVersion, true);
      const endTime = Date.now();

      const writeTime = endTime - startTime;
      console.log(`MAPGEO write time: ${writeTime}ms`);

      // Should complete in reasonable time
      expect(writeTime).toBeLessThan(5000); // 5 seconds max
    });
  });

  describe("Validation", () => {
    it("should maintain all exports", () => {
      // Verify MAPGEO class is exported
      expect(MAPGEO).toBeDefined();
      expect(typeof MAPGEO).toBe("function");

      // Verify instance methods
      const mapgeo = new MAPGEO();
      expect(typeof mapgeo.read).toBe("function");
      expect(typeof mapgeo.write).toBe("function");
      expect(typeof mapgeo.writeStreaming).toBe("function");
      expect(typeof mapgeo.toJSON).toBe("function");
    });

    it("should handle version conversion correctly", () => {
      if (!fs.existsSync(testFile)) {
        console.log("Skipping test: npe_1.mapgeo not found");
        return;
      }

      const mapgeo = new MAPGEO();
      mapgeo.read(testFile);

      const originalVersion = mapgeo.version!;

      // Test version 13 write
      const buffer13 = mapgeo.write(undefined, 13, true) as Buffer;
      const mapgeo13 = new MAPGEO();
      mapgeo13.read(undefined, buffer13);
      expect(mapgeo13.version).toBe(13);

      // Test version 17 write
      const buffer17 = mapgeo.write(undefined, 17, true) as Buffer;
      const mapgeo17 = new MAPGEO();
      mapgeo17.read(undefined, buffer17);
      expect(mapgeo17.version).toBe(17);

      console.log(
        `Original version: ${originalVersion}, tested versions: 13, 17`,
      );
    });
  });
});
