/**
 * PRELOAD format optimization tests
 * Validates optimizations maintain correctness and backward compatibility
 */

import { PRELOAD, PreloadData } from "../preload";
import * as fs from "fs";
import * as path from "path";

describe("PRELOAD Optimization Tests", () => {
  describe("Functionality", () => {
    it("should read and write preload data correctly", () => {
      const testData: PreloadData = {
        particles: ["particle1", "particle2", "particle3"],
        spells: ["spell1", "spell2"],
        characters: ["character1"],
      };

      const preload = new PRELOAD(testData);
      const buffer = preload.write("", true) as Buffer;

      // Verify buffer is created
      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);

      // Read back and verify
      const preload2 = new PRELOAD();
      preload2.read("", buffer);

      expect(preload2.data.particles).toEqual(testData.particles);
      expect(preload2.data.spells).toEqual(testData.spells);
      expect(preload2.data.characters).toEqual(testData.characters);
    });

    it("should handle empty data correctly", () => {
      const preload = new PRELOAD();
      const buffer = preload.write("", true) as Buffer;

      expect(buffer).toBeInstanceOf(Buffer);

      const preload2 = new PRELOAD();
      preload2.read("", buffer);

      expect(preload2.data.particles).toEqual([]);
      expect(preload2.data.spells).toEqual([]);
      expect(preload2.data.characters).toEqual([]);
    });

    it("should convert names to lowercase", () => {
      const content = `
{Function=BBPreloadParticle, Params={Name="UPPERCASE_PARTICLE"}}
{Function=BBPreloadSpell, Params={Name="MixedCase_Spell"}}
{Function=BBPreloadCharacter, Params={Name="Character_NAME"}}
`;
      const buffer = Buffer.from(content, "utf-8");

      const preload = new PRELOAD();
      preload.read("", buffer);

      expect(preload.data.particles).toEqual(["uppercase_particle"]);
      expect(preload.data.spells).toEqual(["mixedcase_spell"]);
      expect(preload.data.characters).toEqual(["character_name"]);
    });

    it("should handle multiple entries of same type", () => {
      const testData: PreloadData = {
        particles: ["p1", "p2", "p3", "p4", "p5"],
        spells: ["s1", "s2", "s3"],
        characters: ["c1", "c2"],
      };

      const preload = new PRELOAD(testData);
      const buffer = preload.write("", true) as Buffer;

      const preload2 = new PRELOAD();
      preload2.read("", buffer);

      expect(preload2.data.particles.length).toBe(5);
      expect(preload2.data.spells.length).toBe(3);
      expect(preload2.data.characters.length).toBe(2);
    });
  });

  describe("JSON Serialization", () => {
    it("should serialize to JSON correctly", () => {
      const testData: PreloadData = {
        particles: ["particle1"],
        spells: ["spell1"],
        characters: ["character1"],
      };

      const preload = new PRELOAD(testData);
      const json = preload.toJSON();

      expect(json.particles).toEqual(testData.particles);
      expect(json.spells).toEqual(testData.spells);
      expect(json.characters).toEqual(testData.characters);
    });

    it("should deserialize from JSON correctly", () => {
      const json = {
        particles: ["particle1"],
        spells: ["spell1"],
        characters: ["character1"],
      };

      const preload = new PRELOAD();
      preload.fromJSON(json);

      expect(preload.data.particles).toEqual(json.particles);
      expect(preload.data.spells).toEqual(json.spells);
      expect(preload.data.characters).toEqual(json.characters);
    });
  });

  describe("Export Compatibility", () => {
    it("should export PRELOAD class", () => {
      expect(PRELOAD).toBeDefined();
      expect(typeof PRELOAD).toBe("function");
    });

    it("should maintain all public methods", () => {
      const preload = new PRELOAD();

      expect(typeof preload.read).toBe("function");
      expect(typeof preload.write).toBe("function");
      expect(typeof preload.readJson).toBe("function");
      expect(typeof preload.writeJson).toBe("function");
      expect(typeof preload.toJSON).toBe("function");
      expect(typeof preload.fromJSON).toBe("function");
    });

    it("should maintain data property", () => {
      const preload = new PRELOAD();

      expect(preload.data).toBeDefined();
      expect(preload.data.particles).toBeDefined();
      expect(preload.data.spells).toBeDefined();
      expect(preload.data.characters).toBeDefined();
    });
  });

  describe("Byte-Identical Output", () => {
    it("should produce consistent output for same input", () => {
      const testData: PreloadData = {
        particles: ["particle1", "particle2"],
        spells: ["spell1"],
        characters: ["character1"],
      };

      const preload1 = new PRELOAD(testData);
      const buffer1 = preload1.write("", true) as Buffer;

      const preload2 = new PRELOAD(testData);
      const buffer2 = preload2.write("", true) as Buffer;

      expect(buffer1.equals(buffer2)).toBe(true);
    });

    it("should maintain format structure", () => {
      const testData: PreloadData = {
        particles: ["particle1"],
        spells: ["spell1"],
        characters: ["character1"],
      };

      const preload = new PRELOAD(testData);
      const buffer = preload.write("", true) as Buffer;
      const content = buffer.toString("utf-8");

      // Verify format structure
      expect(content).toContain("// Particles");
      expect(content).toContain(
        '{Function=BBPreloadParticle, Params={Name="particle1"}}',
      );
      expect(content).toContain("// Spells");
      expect(content).toContain(
        '{Function=BBPreloadSpell, Params={Name="spell1"}}',
      );
      expect(content).toContain("// Characters");
      expect(content).toContain(
        '{Function=BBPreloadCharacter, Params={Name="character1"}}',
      );
    });
  });
});
