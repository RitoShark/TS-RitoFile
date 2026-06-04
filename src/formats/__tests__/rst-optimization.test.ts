/**
 * RST format optimization tests
 * Validates optimizations maintain correctness and backward compatibility
 */

import { RST, RSTError } from "../rst";
import * as fs from "fs";
import * as path from "path";

describe("RST Optimization Tests", () => {
  describe("Functionality", () => {
    it("should read and write RST data correctly", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "test_string_1",
        "98765432109": "test_string_2",
        "11111111111": "another_test",
      };

      const rst = new RST(testEntries);
      const buffer = rst.write("", true) as Buffer;

      // Verify buffer is created
      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);

      // Read back and verify
      const rst2 = new RST();
      rst2.read("", buffer);

      expect(Object.keys(rst2.entries).length).toBe(3);
      expect(rst2.version).toBe(5);
    });

    it("should handle empty entries correctly", () => {
      const rst = new RST();
      const buffer = rst.write("", true) as Buffer;

      expect(buffer).toBeInstanceOf(Buffer);

      const rst2 = new RST();
      rst2.read("", buffer);

      expect(Object.keys(rst2.entries).length).toBe(0);
      expect(rst2.version).toBe(5);
    });

    it("should handle multiple entries", () => {
      const testEntries: Record<string, string> = {};
      for (let i = 0; i < 100; i++) {
        testEntries[`${1000000000000 + i}`] = `test_string_${i}`;
      }

      const rst = new RST(testEntries);
      const buffer = rst.write("", true) as Buffer;

      const rst2 = new RST();
      rst2.read("", buffer);

      expect(Object.keys(rst2.entries).length).toBe(100);
    });

    it("should handle UTF-8 strings correctly", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "test_with_unicode_🎮",
        "98765432109": "another_test_文字",
        "11111111111": "special_chars_äöü",
      };

      const rst = new RST(testEntries);
      const buffer = rst.write("", true) as Buffer;

      const rst2 = new RST();
      rst2.read("", buffer);

      // Verify UTF-8 strings are preserved
      const entries = Object.values(rst2.entries);
      expect(entries.some((e) => e.includes("🎮"))).toBe(true);
      expect(entries.some((e) => e.includes("文字"))).toBe(true);
      expect(entries.some((e) => e.includes("äöü"))).toBe(true);
    });

    it("should throw error for invalid magic", () => {
      const invalidBuffer = Buffer.from("INVALID_MAGIC");
      const rst = new RST();

      expect(() => {
        rst.read("", invalidBuffer);
      }).toThrow(RSTError);
    });

    it("should throw error for unsupported version", () => {
      const buffer = Buffer.alloc(4);
      buffer.write("RST", 0);
      buffer.writeUInt8(99, 3); // Invalid version

      const rst = new RST();

      expect(() => {
        rst.read("", buffer);
      }).toThrow(RSTError);
    });
  });

  describe("JSON Operations", () => {
    it("should read and write JSON correctly", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "test_string_1",
        "98765432109": "test_string_2",
      };

      const rst = new RST(testEntries);
      const jsonString = rst.writeJson("", true) as string;

      expect(jsonString).toBeDefined();
      expect(typeof jsonString).toBe("string");

      const rst2 = new RST();
      rst2.readJson("", jsonString);

      expect(rst2.entries).toEqual(testEntries);
    });

    it("should serialize to JSON correctly", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "test_string",
      };

      const rst = new RST(testEntries, 5, 38, false, 1);
      const json = rst.toJSON();

      expect(json.entries).toEqual(testEntries);
      expect(json.version).toBe(5);
      expect(json.hash_bits).toBe(38);
      expect(json.has_trenc).toBe(false);
      expect(json.count).toBe(1);
    });
  });

  describe("Hash Resolution", () => {
    it("should resolve hashes using hashtable", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "value1",
        "98765432109": "value2",
        "11111111111": "value3",
      };

      const hashtable: Record<string, string> = {
        "12345678901": "resolved_name_1",
        "98765432109": "resolved_name_2",
      };

      const rst = new RST(testEntries, 5, 38, false, 0, hashtable);
      rst.unHash();

      expect(rst.entries["resolved_name_1"]).toBe("value1");
      expect(rst.entries["resolved_name_2"]).toBe("value2");
      expect(rst.entries["11111111111"]).toBe("value3"); // Unresolved hash kept
    });

    it("should handle empty hashtable", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "value1",
      };

      const rst = new RST(testEntries);
      rst.unHash();

      expect(rst.entries["12345678901"]).toBe("value1");
    });
  });

  describe("Export Compatibility", () => {
    it("should export RST class", () => {
      expect(RST).toBeDefined();
      expect(typeof RST).toBe("function");
    });

    it("should export RSTError class", () => {
      expect(RSTError).toBeDefined();
      expect(typeof RSTError).toBe("function");
    });

    it("should maintain all public methods", () => {
      const rst = new RST();

      expect(typeof rst.read).toBe("function");
      expect(typeof rst.write).toBe("function");
      expect(typeof rst.readJson).toBe("function");
      expect(typeof rst.writeJson).toBe("function");
      expect(typeof rst.toJSON).toBe("function");
      expect(typeof rst.unHash).toBe("function");
    });

    it("should maintain all public properties", () => {
      const rst = new RST();

      expect(rst.entries).toBeDefined();
      expect(rst.version).toBeDefined();
      expect(rst.hash_bits).toBeDefined();
      expect(rst.has_trenc).toBeDefined();
      expect(rst.count).toBeDefined();
      expect(rst.hashtable).toBeDefined();
    });
  });

  describe("Byte-Identical Output", () => {
    it("should produce consistent output for same input", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "test_string_1",
        "98765432109": "test_string_2",
      };

      const rst1 = new RST(testEntries);
      const buffer1 = rst1.write("", true) as Buffer;

      const rst2 = new RST(testEntries);
      const buffer2 = rst2.write("", true) as Buffer;

      expect(buffer1.equals(buffer2)).toBe(true);
    });

    it("should maintain format structure", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "test_string",
      };

      const rst = new RST(testEntries);
      const buffer = rst.write("", true) as Buffer;

      // Verify magic and version
      expect(buffer.toString("utf-8", 0, 3)).toBe("RST");
      expect(buffer.readUInt8(3)).toBe(5);
    });

    it("should handle round-trip correctly", () => {
      const testEntries: Record<string, string> = {
        "12345678901": "test_string_1",
        "98765432109": "test_string_2",
        "11111111111": "test_string_3",
      };

      const rst1 = new RST(testEntries);
      const buffer1 = rst1.write("", true) as Buffer;

      const rst2 = new RST();
      rst2.read("", buffer1);
      const buffer2 = rst2.write("", true) as Buffer;

      // Buffers should be identical after round-trip
      expect(buffer1.equals(buffer2)).toBe(true);
    });
  });

  describe("Performance", () => {
    it("should handle large number of entries efficiently", () => {
      const testEntries: Record<string, string> = {};
      for (let i = 0; i < 1000; i++) {
        testEntries[`${1000000000000 + i}`] = `test_string_${i}`;
      }

      const rst = new RST(testEntries);

      const startWrite = performance.now();
      const buffer = rst.write("", true) as Buffer;
      const writeTime = performance.now() - startWrite;

      const rst2 = new RST();
      const startRead = performance.now();
      rst2.read("", buffer);
      const readTime = performance.now() - startRead;

      // Verify correctness
      expect(Object.keys(rst2.entries).length).toBe(1000);

      // Performance should be reasonable (< 100ms for 1000 entries)
      expect(writeTime).toBeLessThan(100);
      expect(readTime).toBeLessThan(100);
    });
  });
});
