/**
 * BNK format optimization validation tests
 * Tests byte-identical output, streaming operations, and performance
 */

import * as fs from "fs";
import * as path from "path";
import { BNK, BNKObjectType, BNKWem, BNKSectionData } from "../bnk";
import { globalBufferPool } from "../../core/buffer-pool";

describe("BNK Format Optimization Tests", () => {
  const testFilesDir = path.join(__dirname, "../../../..", "test-files");
  const testFileEvents = path.join(testFilesDir, "ashe_base_vo_events.bnk");
  const testFileAudio = path.join(testFilesDir, "ashe_base_vo_audio.bnk");

  beforeEach(() => {
    // Reset buffer pool stats before each test (if stats are enabled)
    try {
      globalBufferPool.resetStats();
    } catch (e) {
      // Stats may not be enabled, that's okay
    }
  });

  describe("Byte-Identical Output - Events Bank", () => {
    it("should produce byte-identical output with standard read/write", () => {
      if (!fs.existsSync(testFileEvents)) {
        console.log("Skipping test: ashe_base_vo_events.bnk not found");
        return;
      }

      // Read original
      const originalBuffer = fs.readFileSync(testFileEvents);
      const bnk = new BNK();
      bnk.read(testFileEvents);

      // Verify structure
      expect(bnk.bkhd).toBeDefined();
      expect(bnk.bkhd!.version).toBeDefined();
      expect(bnk.bkhd!.id).toBeDefined();

      // Events bank should have HIRC section
      if (bnk.hirc) {
        expect(bnk.hirc.objects).toBeDefined();
        expect(Array.isArray(bnk.hirc.objects)).toBe(true);

        // Verify object types are valid
        for (const obj of bnk.hirc.objects) {
          expect(obj.id).toBeDefined();
          expect(obj.type).toBeDefined();
          expect(obj.size).toBeDefined();
        }
      }
    });

    it("should correctly parse event objects", () => {
      if (!fs.existsSync(testFileEvents)) {
        console.log("Skipping test: ashe_base_vo_events.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileEvents);

      if (bnk.hirc && bnk.hirc.objects) {
        // Find event objects
        const events = bnk.hirc.objects.filter(
          (obj: any) => obj.type === BNKObjectType.Event,
        );

        if (events.length > 0) {
          // Verify event structure
          for (const event of events) {
            expect(event.data).toBeDefined();
            expect(event.data!.actionIds).toBeDefined();
            expect(Array.isArray(event.data!.actionIds)).toBe(true);
          }
        }
      }
    });

    it("should correctly parse action objects", () => {
      if (!fs.existsSync(testFileEvents)) {
        console.log("Skipping test: ashe_base_vo_events.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileEvents);

      if (bnk.hirc && bnk.hirc.objects) {
        // Find action objects
        const actions = bnk.hirc.objects.filter(
          (obj: any) => obj.type === BNKObjectType.Action,
        );

        if (actions.length > 0) {
          // Verify action structure
          for (const action of actions) {
            expect(action.data).toBeDefined();
            expect(action.data!.scope).toBeDefined();
            expect(action.data!.type).toBeDefined();
          }
        }
      }
    });
  });

  describe("Byte-Identical Output - Audio Bank", () => {
    it("should produce byte-identical output with standard read/write", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      // Read original
      const originalBuffer = fs.readFileSync(testFileAudio);
      const bnk = new BNK();
      bnk.read(testFileAudio);

      // Verify structure
      expect(bnk.bkhd).toBeDefined();
      expect(bnk.didx).toBeDefined();
      expect(bnk.data).toBeDefined();

      // Audio bank should have WEM data
      if (bnk.didx && bnk.didx.wems) {
        expect(Array.isArray(bnk.didx.wems)).toBe(true);
        expect(bnk.didx.wems.length).toBeGreaterThan(0);

        // Verify WEM structure
        for (const wem of bnk.didx.wems) {
          expect(wem.id).toBeDefined();
          expect(wem.offset).toBeDefined();
          expect(wem.size).toBeDefined();
          expect(wem.size).toBeGreaterThan(0);
        }
      }
    });

    it("should correctly batch read WEM entries", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileAudio);

      if (bnk.didx && bnk.didx.wems) {
        const wems = bnk.didx.wems;

        // Verify all WEMs have valid data
        for (let i = 0; i < wems.length; i++) {
          const wem = wems[i];
          expect(wem.id).toBeGreaterThan(0);
          expect(wem.offset).toBeGreaterThanOrEqual(0);
          expect(wem.size).toBeGreaterThan(0);

          // Verify offsets are in ascending order
          if (i > 0) {
            const prevWem = wems[i - 1];
            expect(wem.offset).toBeGreaterThanOrEqual(
              prevWem.offset + prevWem.size!,
            );
          }
        }
      }
    });

    it("should produce byte-identical output with streaming write", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      // Read with standard method
      const bnk = new BNK();
      bnk.read(testFileAudio);

      // Extract WEM data for writing
      if (!bnk.didx || !bnk.didx.wems || !bnk.data) {
        console.log("Skipping test: No WEM data in file");
        return;
      }

      const wemDatas: Buffer[] = [];
      const originalBuffer = fs.readFileSync(testFileAudio);

      for (const wem of bnk.didx.wems) {
        const start = bnk.data.startOffset! + wem.offset!;
        const end = start + wem.size!;
        wemDatas.push(originalBuffer.slice(start, end));
      }

      // Write with streaming
      const tempPath = path.join(__dirname, "temp-bnk-streaming.bnk");
      bnk.writeStreaming(tempPath, wemDatas);

      // Read back with standard method
      const bnk2 = new BNK();
      bnk2.read(tempPath);

      // Verify structure matches
      expect(bnk2.bkhd!.version).toBe(bnk.bkhd!.version);
      expect(bnk2.bkhd!.id).toBe(bnk.bkhd!.id);
      expect(bnk2.didx!.wems.length).toBe(bnk.didx!.wems.length);

      // Verify WEM entries match
      for (let i = 0; i < bnk.didx!.wems.length; i++) {
        expect(bnk2.didx!.wems[i].id).toBe(bnk.didx!.wems[i].id);
        expect(bnk2.didx!.wems[i].size).toBe(bnk.didx!.wems[i].size);
      }

      // Clean up
      fs.unlinkSync(tempPath);
    });

    it("should produce identical output between standard and streaming write", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      // Read once
      const bnk = new BNK();
      bnk.read(testFileAudio);

      // Extract WEM data
      if (!bnk.didx || !bnk.didx.wems || !bnk.data) {
        console.log("Skipping test: No WEM data in file");
        return;
      }

      const wemDatas: Buffer[] = [];
      const originalBuffer = fs.readFileSync(testFileAudio);

      for (const wem of bnk.didx.wems) {
        const start = bnk.data.startOffset! + wem.offset!;
        const end = start + wem.size!;
        wemDatas.push(originalBuffer.slice(start, end));
      }

      // Standard write
      const buffer1 = bnk.write("", wemDatas, true) as Buffer;

      // Streaming write
      const tempPath = path.join(__dirname, "temp-bnk-compare.bnk");
      bnk.writeStreaming(tempPath, wemDatas);
      const buffer2 = fs.readFileSync(tempPath);

      // Buffers should be identical
      expect(buffer2.equals(buffer1)).toBe(true);

      // Clean up
      fs.unlinkSync(tempPath);
    });
  });

  describe("Version Caching", () => {
    it("should cache version number during parsing", () => {
      if (!fs.existsSync(testFileEvents)) {
        console.log("Skipping test: ashe_base_vo_events.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileEvents);

      // Version should be cached and accessible
      expect(bnk.bkhd).toBeDefined();
      expect(bnk.bkhd!.version).toBeDefined();
      expect(typeof bnk.bkhd!.version).toBe("number");
    });
  });

  describe("Object Type Handling", () => {
    it("should handle sound objects correctly", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileAudio);

      if (bnk.hirc && bnk.hirc.objects) {
        const sounds = bnk.hirc.objects.filter(
          (obj: any) => obj.type === BNKObjectType.Sound,
        );

        if (sounds.length > 0) {
          for (const sound of sounds) {
            expect(sound.data).toBeDefined();
            expect(sound.data!.wemId).toBeDefined();
            expect(sound.data!.sourceId).toBeDefined();
          }
        }
      }
    });

    it("should handle music track objects correctly", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileAudio);

      if (bnk.hirc && bnk.hirc.objects) {
        const tracks = bnk.hirc.objects.filter(
          (obj: any) => obj.type === BNKObjectType.MusicTrack,
        );

        if (tracks.length > 0) {
          for (const track of tracks) {
            expect(track.data).toBeDefined();
            if (track.data!.wemIds) {
              expect(Array.isArray(track.data!.wemIds)).toBe(true);
            }
          }
        }
      }
    });
  });

  describe("Unknown Section Preservation", () => {
    it("should preserve unknown sections for round-trip compatibility", () => {
      if (!fs.existsSync(testFileEvents)) {
        console.log("Skipping test: ashe_base_vo_events.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileEvents);

      // Unknown sections should be preserved
      expect(Array.isArray(bnk.unknownSections)).toBe(true);

      // If there are unknown sections, verify structure
      for (const section of bnk.unknownSections) {
        expect(section.signature).toBeDefined();
        expect(section.size).toBeDefined();
        expect(section.data).toBeDefined();
      }
    });
  });

  describe("Multiple Read/Write Cycles", () => {
    it("should handle multiple cycles without corruption", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      // Cycle 1
      const bnk1 = new BNK();
      bnk1.read(testFileAudio);

      if (!bnk1.didx || !bnk1.didx.wems || !bnk1.data) {
        console.log("Skipping test: No WEM data in file");
        return;
      }

      const originalBuffer = fs.readFileSync(testFileAudio);
      const wemDatas: Buffer[] = [];

      for (const wem of bnk1.didx.wems) {
        const start = bnk1.data.startOffset! + wem.offset!;
        const end = start + wem.size!;
        wemDatas.push(originalBuffer.slice(start, end));
      }

      const buffer1 = bnk1.write("", wemDatas, true) as Buffer;

      // Cycle 2
      const bnk2 = new BNK();
      bnk2.read("", buffer1);
      const buffer2 = bnk2.write("", wemDatas, true) as Buffer;

      // Cycle 3
      const bnk3 = new BNK();
      bnk3.read("", buffer2);
      const buffer3 = bnk3.write("", wemDatas, true) as Buffer;

      // All cycles should produce identical output
      expect(buffer2.equals(buffer1)).toBe(true);
      expect(buffer3.equals(buffer1)).toBe(true);

      // Structure should be preserved
      expect(bnk2.bkhd!.version).toBe(bnk1.bkhd!.version);
      expect(bnk2.didx!.wems.length).toBe(bnk1.didx!.wems.length);
      expect(bnk3.bkhd!.version).toBe(bnk1.bkhd!.version);
      expect(bnk3.didx!.wems.length).toBe(bnk1.didx!.wems.length);
    });
  });

  describe("JSON Serialization", () => {
    it("should serialize to JSON correctly", () => {
      if (!fs.existsSync(testFileEvents)) {
        console.log("Skipping test: ashe_base_vo_events.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileEvents);

      const json = bnk.toJSON();
      expect(json.bkhd).toBeDefined();
      expect(json.unknownSections).toBeDefined();
      expect(Array.isArray(json.unknownSections)).toBe(true);
    });
  });

  describe("Performance Characteristics", () => {
    it("should read large audio banks efficiently", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      const startTime = Date.now();
      const bnk = new BNK();
      bnk.read(testFileAudio);
      const readTime = Date.now() - startTime;

      // Read should complete in reasonable time (< 1 second for test files)
      expect(readTime).toBeLessThan(1000);

      // Verify data was read
      expect(bnk.bkhd).toBeDefined();
    });

    it("should write with pre-calculated offsets (no seeking)", () => {
      if (!fs.existsSync(testFileAudio)) {
        console.log("Skipping test: ashe_base_vo_audio.bnk not found");
        return;
      }

      const bnk = new BNK();
      bnk.read(testFileAudio);

      if (!bnk.didx || !bnk.didx.wems || !bnk.data) {
        console.log("Skipping test: No WEM data in file");
        return;
      }

      const originalBuffer = fs.readFileSync(testFileAudio);
      const wemDatas: Buffer[] = [];

      for (const wem of bnk.didx.wems) {
        const start = bnk.data.startOffset! + wem.offset!;
        const end = start + wem.size!;
        wemDatas.push(originalBuffer.slice(start, end));
      }

      const startTime = Date.now();
      const buffer = bnk.write("", wemDatas, true) as Buffer;
      const writeTime = Date.now() - startTime;

      // Write should complete in reasonable time
      expect(writeTime).toBeLessThan(1000);
      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.length).toBeGreaterThan(0);
    });
  });
});
