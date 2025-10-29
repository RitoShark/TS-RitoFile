/**
 * Tests for validation utilities
 */

import { Validator, ValidationType } from "../validation";
import {
  InvalidFileSignatureException,
  InvalidFileVersionException,
  RangeValidationException,
  BufferTooSmallException,
} from "../exceptions";

describe("Validator", () => {
  beforeEach(() => {
    // Clear caches before each test for isolation
    Validator.clearCaches();
  });

  describe("validateFileSignature", () => {
    it("should validate correct signature", () => {
      const buffer = Buffer.from("PROP\x00\x00\x00\x00");
      expect(() =>
        Validator.validateFileSignature(buffer, "PROP"),
      ).not.toThrow();
    });

    it("should throw on incorrect signature", () => {
      const buffer = Buffer.from("WRONG\x00\x00\x00");
      expect(() => Validator.validateFileSignature(buffer, "PROP")).toThrow(
        InvalidFileSignatureException,
      );
    });

    it("should throw on buffer too small", () => {
      const buffer = Buffer.from("PR");
      expect(() => Validator.validateFileSignature(buffer, "PROP")).toThrow(
        BufferTooSmallException,
      );
    });

    it("should use cached signature length", () => {
      const buffer = Buffer.from("PROP\x00\x00\x00\x00");
      // First call caches the length
      Validator.validateFileSignature(buffer, "PROP");
      // Second call should use cached length
      expect(() =>
        Validator.validateFileSignature(buffer, "PROP"),
      ).not.toThrow();
    });
  });

  describe("validateVersion", () => {
    it("should validate supported version", () => {
      expect(() => Validator.validateVersion(3, [1, 2, 3])).not.toThrow();
    });

    it("should throw on unsupported version", () => {
      expect(() => Validator.validateVersion(4, [1, 2, 3])).toThrow(
        InvalidFileVersionException,
      );
    });

    it("should handle single version fast-path", () => {
      expect(() => Validator.validateVersion(3, [3])).not.toThrow();
      expect(() => Validator.validateVersion(2, [3])).toThrow(
        InvalidFileVersionException,
      );
    });

    it("should use cached version set", () => {
      // First call caches the set
      Validator.validateVersion(2, [1, 2, 3]);
      // Second call should use cached set
      expect(() => Validator.validateVersion(3, [1, 2, 3])).not.toThrow();
    });
  });

  describe("validateRange", () => {
    it("should validate value in range", () => {
      expect(() => Validator.validateRange(5, 0, 10, "test")).not.toThrow();
    });

    it("should validate value at min boundary", () => {
      expect(() => Validator.validateRange(0, 0, 10, "test")).not.toThrow();
    });

    it("should validate value at max boundary", () => {
      expect(() => Validator.validateRange(10, 0, 10, "test")).not.toThrow();
    });

    it("should throw on value below min", () => {
      expect(() => Validator.validateRange(-1, 0, 10, "test")).toThrow(
        RangeValidationException,
      );
    });

    it("should throw on value above max", () => {
      expect(() => Validator.validateRange(11, 0, 10, "test")).toThrow(
        RangeValidationException,
      );
    });
  });

  describe("validateType", () => {
    it("should validate uint8 values", () => {
      expect(() => Validator.validateType(0, "uint8", "test")).not.toThrow();
      expect(() => Validator.validateType(255, "uint8", "test")).not.toThrow();
      expect(() => Validator.validateType(-1, "uint8", "test")).toThrow(
        RangeValidationException,
      );
      expect(() => Validator.validateType(256, "uint8", "test")).toThrow(
        RangeValidationException,
      );
    });

    it("should validate uint16 values", () => {
      expect(() => Validator.validateType(0, "uint16", "test")).not.toThrow();
      expect(() =>
        Validator.validateType(65535, "uint16", "test"),
      ).not.toThrow();
      expect(() => Validator.validateType(-1, "uint16", "test")).toThrow(
        RangeValidationException,
      );
      expect(() => Validator.validateType(65536, "uint16", "test")).toThrow(
        RangeValidationException,
      );
    });

    it("should validate uint32 values", () => {
      expect(() => Validator.validateType(0, "uint32", "test")).not.toThrow();
      expect(() =>
        Validator.validateType(4294967295, "uint32", "test"),
      ).not.toThrow();
      expect(() => Validator.validateType(-1, "uint32", "test")).toThrow(
        RangeValidationException,
      );
    });

    it("should validate int8 values", () => {
      expect(() => Validator.validateType(-128, "int8", "test")).not.toThrow();
      expect(() => Validator.validateType(127, "int8", "test")).not.toThrow();
      expect(() => Validator.validateType(-129, "int8", "test")).toThrow(
        RangeValidationException,
      );
      expect(() => Validator.validateType(128, "int8", "test")).toThrow(
        RangeValidationException,
      );
    });

    it("should validate positive values", () => {
      expect(() => Validator.validateType(1, "positive", "test")).not.toThrow();
      expect(() => Validator.validateType(0, "positive", "test")).toThrow(
        RangeValidationException,
      );
    });

    it("should validate non-negative values", () => {
      expect(() =>
        Validator.validateType(0, "non-negative", "test"),
      ).not.toThrow();
      expect(() => Validator.validateType(-1, "non-negative", "test")).toThrow(
        RangeValidationException,
      );
    });
  });

  describe("validateBuffer", () => {
    it("should validate buffer with sufficient size", () => {
      const buffer = Buffer.alloc(100);
      expect(() => Validator.validateBuffer(buffer, 50)).not.toThrow();
    });

    it("should validate buffer with exact size", () => {
      const buffer = Buffer.alloc(100);
      expect(() => Validator.validateBuffer(buffer, 100)).not.toThrow();
    });

    it("should throw on buffer too small", () => {
      const buffer = Buffer.alloc(50);
      expect(() => Validator.validateBuffer(buffer, 100)).toThrow(
        BufferTooSmallException,
      );
    });
  });

  describe("validateRangeBatch", () => {
    it("should validate all values in range", () => {
      const values = [1, 5, 10];
      expect(() =>
        Validator.validateRangeBatch(values, 0, 10, "test"),
      ).not.toThrow();
    });

    it("should throw on first invalid value", () => {
      const values = [1, 5, 15];
      expect(() => Validator.validateRangeBatch(values, 0, 10, "test")).toThrow(
        RangeValidationException,
      );
    });

    it("should handle empty array", () => {
      expect(() =>
        Validator.validateRangeBatch([], 0, 10, "test"),
      ).not.toThrow();
    });
  });

  describe("validateTypeBatch", () => {
    it("should validate all uint8 values", () => {
      const values = [0, 128, 255];
      expect(() =>
        Validator.validateTypeBatch(values, "uint8", "test"),
      ).not.toThrow();
    });

    it("should throw on invalid uint8 value", () => {
      const values = [0, 128, 256];
      expect(() =>
        Validator.validateTypeBatch(values, "uint8", "test"),
      ).toThrow(RangeValidationException);
    });

    it("should handle empty array", () => {
      expect(() =>
        Validator.validateTypeBatch([], "uint8", "test"),
      ).not.toThrow();
    });
  });

  describe("validateBufferBatch", () => {
    it("should validate all buffers", () => {
      const buffers = [Buffer.alloc(100), Buffer.alloc(200), Buffer.alloc(150)];
      const minSizes = [50, 100, 150];
      expect(() =>
        Validator.validateBufferBatch(buffers, minSizes),
      ).not.toThrow();
    });

    it("should throw on first invalid buffer", () => {
      const buffers = [Buffer.alloc(100), Buffer.alloc(50), Buffer.alloc(150)];
      const minSizes = [50, 100, 150];
      expect(() => Validator.validateBufferBatch(buffers, minSizes)).toThrow(
        BufferTooSmallException,
      );
    });

    it("should handle empty arrays", () => {
      expect(() => Validator.validateBufferBatch([], [])).not.toThrow();
    });
  });

  describe("checkFileSignature", () => {
    it("should return true for correct signature", () => {
      const buffer = Buffer.from("PROP\x00\x00\x00\x00");
      expect(Validator.checkFileSignature(buffer, "PROP")).toBe(true);
    });

    it("should return false for incorrect signature", () => {
      const buffer = Buffer.from("WRONG\x00\x00\x00");
      expect(Validator.checkFileSignature(buffer, "PROP")).toBe(false);
    });

    it("should return false for buffer too small", () => {
      const buffer = Buffer.from("PR");
      expect(Validator.checkFileSignature(buffer, "PROP")).toBe(false);
    });
  });

  describe("checkVersion", () => {
    it("should return true for supported version", () => {
      expect(Validator.checkVersion(3, [1, 2, 3])).toBe(true);
    });

    it("should return false for unsupported version", () => {
      expect(Validator.checkVersion(4, [1, 2, 3])).toBe(false);
    });

    it("should handle single version fast-path", () => {
      expect(Validator.checkVersion(3, [3])).toBe(true);
      expect(Validator.checkVersion(2, [3])).toBe(false);
    });
  });

  describe("checkRange", () => {
    it("should return true for value in range", () => {
      expect(Validator.checkRange(5, 0, 10)).toBe(true);
    });

    it("should return true for value at boundaries", () => {
      expect(Validator.checkRange(0, 0, 10)).toBe(true);
      expect(Validator.checkRange(10, 0, 10)).toBe(true);
    });

    it("should return false for value out of range", () => {
      expect(Validator.checkRange(-1, 0, 10)).toBe(false);
      expect(Validator.checkRange(11, 0, 10)).toBe(false);
    });
  });

  describe("checkType", () => {
    it("should return true for valid uint8", () => {
      expect(Validator.checkType(0, "uint8")).toBe(true);
      expect(Validator.checkType(255, "uint8")).toBe(true);
    });

    it("should return false for invalid uint8", () => {
      expect(Validator.checkType(-1, "uint8")).toBe(false);
      expect(Validator.checkType(256, "uint8")).toBe(false);
    });

    it("should return true for valid positive", () => {
      expect(Validator.checkType(1, "positive")).toBe(true);
    });

    it("should return false for invalid positive", () => {
      expect(Validator.checkType(0, "positive")).toBe(false);
    });
  });

  describe("clearCaches", () => {
    it("should clear all caches", () => {
      // Populate caches
      const buffer = Buffer.from("PROP\x00\x00\x00\x00");
      Validator.validateFileSignature(buffer, "PROP");
      Validator.validateVersion(3, [1, 2, 3]);

      // Clear caches
      Validator.clearCaches();

      // Should still work after clearing
      expect(() =>
        Validator.validateFileSignature(buffer, "PROP"),
      ).not.toThrow();
      expect(() => Validator.validateVersion(3, [1, 2, 3])).not.toThrow();
    });
  });

  describe("Performance", () => {
    it("should be fast for repeated signature validation", () => {
      const buffer = Buffer.from("PROP\x00\x00\x00\x00");
      const iterations = 10000;

      const start = Date.now();
      for (let i = 0; i < iterations; i++) {
        Validator.validateFileSignature(buffer, "PROP");
      }
      const duration = Date.now() - start;

      // Should complete 10k validations in under 100ms
      expect(duration).toBeLessThan(100);
    });

    it("should be fast for repeated version validation", () => {
      const versions = [1, 2, 3, 4, 5];
      const iterations = 10000;

      const start = Date.now();
      for (let i = 0; i < iterations; i++) {
        Validator.validateVersion(3, versions);
      }
      const duration = Date.now() - start;

      // Should complete 10k validations in under 50ms
      expect(duration).toBeLessThan(50);
    });

    it("should be fast for batch range validation", () => {
      const values = Array.from({ length: 1000 }, (_, i) => i);
      const iterations = 100;

      const start = Date.now();
      for (let i = 0; i < iterations; i++) {
        Validator.validateRangeBatch(values, 0, 1000, "test");
      }
      const duration = Date.now() - start;

      // Should complete 100 batch validations (100k values) in under 100ms
      expect(duration).toBeLessThan(100);
    });
  });
});
