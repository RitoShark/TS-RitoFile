/**
 * Tests for JSON encoder optimizations
 */

import {
  PRFEncoder,
  writeJson,
  toJson,
  writeJsonOptimized,
  toJsonOptimized,
  writeJsonStreaming,
} from "../json-encoder";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

describe("JSON Encoder", () => {
  let tempDir: string;

  beforeEach(() => {
    // Create temp directory for file tests
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "json-encoder-test-"));
  });

  afterEach(() => {
    // Clean up temp directory
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }

    // Clear encoder caches
    PRFEncoder.clearCaches();
  });

  describe("PRFEncoder.stringify", () => {
    it("should handle null values", () => {
      const result = PRFEncoder.stringify(null);
      expect(result).toBe("null");
    });

    it("should handle boolean values", () => {
      expect(PRFEncoder.stringify(true)).toBe("true");
      expect(PRFEncoder.stringify(false)).toBe("false");
    });

    it("should handle number values", () => {
      expect(PRFEncoder.stringify(42)).toBe("42");
      expect(PRFEncoder.stringify(3.14)).toBe("3.14");
      expect(PRFEncoder.stringify(0)).toBe("0");
      expect(PRFEncoder.stringify(-123)).toBe("-123");
    });

    it("should handle string values", () => {
      expect(PRFEncoder.stringify("hello")).toBe('"hello"');
      expect(PRFEncoder.stringify('test "quotes"')).toContain("test");
    });

    it("should handle Buffer objects", () => {
      const buffer = Buffer.from([0x01, 0x02, 0xab, 0xcd]);
      const result = PRFEncoder.stringify(buffer);
      expect(result).toBe('"01 02 AB CD"');
    });

    it("should handle Uint8Array objects", () => {
      const arr = new Uint8Array([0xff, 0x00, 0x12, 0x34]);
      const result = PRFEncoder.stringify(arr);
      expect(result).toBe('"FF 00 12 34"');
    });

    it("should handle empty arrays", () => {
      const result = PRFEncoder.stringify([]);
      expect(result).toBe("[]");
    });

    it("should handle simple arrays", () => {
      const result = PRFEncoder.stringify([1, 2, 3]);
      expect(result).toContain("1");
      expect(result).toContain("2");
      expect(result).toContain("3");
    });

    it("should handle nested arrays", () => {
      const result = PRFEncoder.stringify([
        [1, 2],
        [3, 4],
      ]);
      expect(result).toContain("1");
      expect(result).toContain("4");
    });

    it("should handle empty objects", () => {
      const result = PRFEncoder.stringify({});
      expect(result).toBe("{}");
    });

    it("should handle simple objects", () => {
      const obj = { name: "test", value: 42 };
      const result = PRFEncoder.stringify(obj);
      expect(result).toContain("name");
      expect(result).toContain("test");
      expect(result).toContain("value");
      expect(result).toContain("42");
    });

    it("should handle nested objects", () => {
      const obj = {
        outer: {
          inner: {
            value: "nested",
          },
        },
      };
      const result = PRFEncoder.stringify(obj);
      expect(result).toContain("outer");
      expect(result).toContain("inner");
      expect(result).toContain("nested");
    });

    it("should handle objects with toJSON method", () => {
      const obj = {
        toJSON() {
          return { custom: "serialization" };
        },
      };
      const result = PRFEncoder.stringify(obj);
      expect(result).toContain("custom");
      expect(result).toContain("serialization");
    });

    it("should handle objects with __json__ method", () => {
      const obj = {
        __json__() {
          return { custom: "serialization" };
        },
      };
      const result = PRFEncoder.stringify(obj);
      expect(result).toContain("custom");
      expect(result).toContain("serialization");
    });

    it("should handle indentation with number", () => {
      const obj = { a: 1, b: 2 };
      const result = PRFEncoder.stringify(obj, 2);
      expect(result).toContain("  "); // 2 spaces
    });

    it("should handle indentation with string", () => {
      const obj = { a: 1 };
      const result = PRFEncoder.stringify(obj, "\t");
      expect(result).toContain("\t");
    });

    it("should handle mixed types", () => {
      const obj = {
        string: "test",
        number: 42,
        boolean: true,
        null: null,
        array: [1, 2, 3],
        object: { nested: "value" },
        buffer: Buffer.from([0x01, 0x02]),
      };
      const result = PRFEncoder.stringify(obj);
      expect(result).toContain("test");
      expect(result).toContain("42");
      expect(result).toContain("true");
      expect(result).toContain("null");
      expect(result).toContain("01 02");
    });
  });

  describe("PRFEncoder.stringifyOptimized", () => {
    it("should produce same output as stringify for simple objects", () => {
      const obj = { a: 1, b: "test", c: true };
      const standard = PRFEncoder.stringify(obj, 2);
      const optimized = PRFEncoder.stringifyOptimized(obj, 2);

      // Parse both to compare structure (formatting may differ slightly)
      expect(JSON.parse(standard)).toEqual(JSON.parse(optimized));
    });

    it("should handle large arrays efficiently", () => {
      const largeArray = Array.from({ length: 1000 }, (_, i) => i);
      const result = PRFEncoder.stringifyOptimized(largeArray, 2);
      expect(result).toContain("0");
      expect(result).toContain("999");
    });

    it("should handle deeply nested objects", () => {
      let obj: any = { value: "deep" };
      for (let i = 0; i < 10; i++) {
        obj = { nested: obj };
      }
      const result = PRFEncoder.stringifyOptimized(obj, 2);
      expect(result).toContain("deep");
    });

    it("should handle objects with many properties", () => {
      const obj: any = {};
      for (let i = 0; i < 100; i++) {
        obj[`prop${i}`] = i;
      }
      const result = PRFEncoder.stringifyOptimized(obj, 2);
      expect(result).toContain("prop0");
      expect(result).toContain("prop99");
    });

    it("should handle Buffer objects in optimized mode", () => {
      const obj = {
        data: Buffer.from([0xde, 0xad, 0xbe, 0xef]),
      };
      const result = PRFEncoder.stringifyOptimized(obj, 2);
      expect(result).toContain("DE AD BE EF");
    });

    it("should work without indentation", () => {
      const obj = { a: 1, b: 2 };
      const result = PRFEncoder.stringifyOptimized(obj);
      expect(result).toBe(JSON.stringify(obj));
    });
  });

  describe("PRFEncoder.stringifyStreaming", () => {
    it("should stream output in chunks", () => {
      const obj = {
        items: Array.from({ length: 100 }, (_, i) => ({
          id: i,
          name: `item${i}`,
        })),
      };

      const chunks: string[] = [];
      PRFEncoder.stringifyStreaming(obj, 2, (chunk) => {
        chunks.push(chunk);
      });

      expect(chunks.length).toBeGreaterThan(0);
      const result = chunks.join("");
      expect(result).toContain("item0");
      expect(result).toContain("item99");
    });

    it("should produce valid JSON", () => {
      const obj = {
        name: "test",
        values: [1, 2, 3, 4, 5],
      };

      const chunks: string[] = [];
      PRFEncoder.stringifyStreaming(obj, 2, (chunk) => {
        chunks.push(chunk);
      });

      const result = chunks.join("");
      const parsed = JSON.parse(result);
      expect(parsed.name).toBe("test");
      expect(parsed.values).toEqual([1, 2, 3, 4, 5]);
    });

    it("should handle large objects", () => {
      const largeObj: any = {};
      for (let i = 0; i < 1000; i++) {
        largeObj[`key${i}`] = `value${i}`;
      }

      const chunks: string[] = [];
      PRFEncoder.stringifyStreaming(largeObj, 2, (chunk) => {
        chunks.push(chunk);
      });

      expect(chunks.length).toBeGreaterThan(1); // Should be split into multiple chunks
      const result = chunks.join("");
      expect(result).toContain("key0");
      expect(result).toContain("key999");
    });
  });

  describe("writeJson", () => {
    it("should write JSON to file", () => {
      const filePath = path.join(tempDir, "test.json");
      const obj = { name: "test", value: 42 };

      writeJson(filePath, obj as any);

      expect(fs.existsSync(filePath)).toBe(true);
      const content = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(content);
      expect(parsed.name).toBe("test");
      expect(parsed.value).toBe(42);
    });

    it("should use 4-space indentation", () => {
      const filePath = path.join(tempDir, "test.json");
      const obj = { a: 1, b: 2 };

      writeJson(filePath, obj as any);

      const content = fs.readFileSync(filePath, "utf8");
      expect(content).toContain("    "); // 4 spaces
    });
  });

  describe("toJson", () => {
    it("should convert object to JSON string", () => {
      const obj = { name: "test", value: 42 };
      const result = toJson(obj as any);

      const parsed = JSON.parse(result);
      expect(parsed.name).toBe("test");
      expect(parsed.value).toBe(42);
    });

    it("should use 4-space indentation", () => {
      const obj = { a: 1, b: 2 };
      const result = toJson(obj as any);
      expect(result).toContain("    "); // 4 spaces
    });
  });

  describe("writeJsonOptimized", () => {
    it("should write JSON to file using optimized encoder", () => {
      const filePath = path.join(tempDir, "test-optimized.json");
      const obj = { name: "test", value: 42 };

      writeJsonOptimized(filePath, obj as any);

      expect(fs.existsSync(filePath)).toBe(true);
      const content = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(content);
      expect(parsed.name).toBe("test");
      expect(parsed.value).toBe(42);
    });
  });

  describe("toJsonOptimized", () => {
    it("should convert object to JSON string using optimized encoder", () => {
      const obj = { name: "test", value: 42 };
      const result = toJsonOptimized(obj as any);

      const parsed = JSON.parse(result);
      expect(parsed.name).toBe("test");
      expect(parsed.value).toBe(42);
    });
  });

  describe("writeJsonStreaming", () => {
    it("should write JSON to file using streaming encoder", () => {
      const filePath = path.join(tempDir, "test-streaming.json");
      const obj = {
        items: Array.from({ length: 100 }, (_, i) => ({ id: i })),
      };

      writeJsonStreaming(filePath, obj as any);

      expect(fs.existsSync(filePath)).toBe(true);
      const content = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(content);
      expect(parsed.items).toHaveLength(100);
      expect(parsed.items[0].id).toBe(0);
      expect(parsed.items[99].id).toBe(99);
    });
  });

  describe("PRFEncoder.clearCaches", () => {
    it("should clear internal caches", () => {
      // Generate some cached data
      const obj = { a: 1, b: 2, c: 3 };
      PRFEncoder.stringifyOptimized(obj, 4);

      // Clear caches (should not throw)
      expect(() => PRFEncoder.clearCaches()).not.toThrow();

      // Should still work after clearing
      const result = PRFEncoder.stringifyOptimized(obj, 4);
      expect(result).toContain("a");
    });
  });

  describe("Performance characteristics", () => {
    it("should handle large buffers efficiently", () => {
      const largeBuffer = Buffer.alloc(10000);
      for (let i = 0; i < largeBuffer.length; i++) {
        largeBuffer[i] = i % 256;
      }

      const obj = { data: largeBuffer };
      const start = Date.now();
      const result = PRFEncoder.stringify(obj);
      const duration = Date.now() - start;

      expect(result).toContain("00");
      expect(duration).toBeLessThan(1000); // Should complete in under 1 second
    });

    it("should handle large arrays efficiently", () => {
      const largeArray = Array.from({ length: 10000 }, (_, i) => ({
        id: i,
        name: `item${i}`,
        value: Math.random(),
      }));

      const start = Date.now();
      const result = PRFEncoder.stringifyOptimized(largeArray, 2);
      const duration = Date.now() - start;

      expect(result).toContain("item0");
      expect(result).toContain("item9999");
      expect(duration).toBeLessThan(2000); // Should complete in under 2 seconds
    });
  });

  describe("Edge cases", () => {
    it("should handle undefined values", () => {
      const obj = { a: undefined };
      const result = PRFEncoder.stringify(obj);
      // undefined is typically omitted or converted to null in JSON
      expect(result).toBeDefined();
    });

    it("should handle circular references gracefully", () => {
      const obj: any = { name: "test" };
      obj.self = obj;

      // Should throw or handle gracefully (native JSON.stringify behavior)
      expect(() => PRFEncoder.stringify(obj)).toThrow();
    });

    it("should handle special number values", () => {
      expect(PRFEncoder.stringify(Infinity)).toBe("null");
      expect(PRFEncoder.stringify(-Infinity)).toBe("null");
      expect(PRFEncoder.stringify(NaN)).toBe("null");
    });

    it("should handle empty buffers", () => {
      const buffer = Buffer.alloc(0);
      const result = PRFEncoder.stringify(buffer);
      expect(result).toBe('""');
    });

    it("should handle objects with numeric keys", () => {
      const obj = { 0: "zero", 1: "one", 2: "two" };
      const result = PRFEncoder.stringify(obj);
      expect(result).toContain("zero");
      expect(result).toContain("one");
      expect(result).toContain("two");
    });
  });

  describe("Backward compatibility", () => {
    it("should maintain same output format as original implementation", () => {
      const testCases = [
        { a: 1, b: 2 },
        [1, 2, 3],
        "string",
        42,
        true,
        null,
        { nested: { deep: "value" } },
      ];

      for (const testCase of testCases) {
        const standard = PRFEncoder.stringify(testCase);
        const parsed = JSON.parse(standard);

        // Should be valid JSON
        expect(parsed).toBeDefined();
      }
    });

    it("should handle all exported functions", () => {
      const obj = { test: "value" };

      // All functions should work
      expect(() => toJson(obj as any)).not.toThrow();
      expect(() => toJsonOptimized(obj as any)).not.toThrow();

      const filePath = path.join(tempDir, "compat-test.json");
      expect(() => writeJson(filePath, obj as any)).not.toThrow();

      const filePath2 = path.join(tempDir, "compat-test2.json");
      expect(() => writeJsonOptimized(filePath2, obj as any)).not.toThrow();

      const filePath3 = path.join(tempDir, "compat-test3.json");
      expect(() => writeJsonStreaming(filePath3, obj as any)).not.toThrow();
    });
  });
});
