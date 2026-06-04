/**
 * Byte-exact read -> write round-trip for the BIN/PROP format against real
 * fixtures. This is the headline correctness contract: a faithful reader+writer
 * must reproduce the input bytes exactly.
 */

import * as fs from "fs";
import { BIN } from "../bin";
import { maybeFixture } from "../../__tests__/fixtures";

const samples = [
  "aatrox.bin",
  "aatrox_multi_skins_skin0_skins_skin2_skins_skin20_skins_skin3_skins_skin4_skins_skin40_skins_skin5_skins_skin6_skins_skin7_skins_skin8.bin",
];

describe("BIN round-trip (real fixtures)", () => {
  for (const name of samples) {
    const file = maybeFixture(name);
    const t = file ? it : it.skip;
    t(`reads and re-writes ${name} byte-identically`, () => {
      const original = fs.readFileSync(file as string);
      const bin = new BIN();
      bin.read(file as string);
      const written = bin.toBuffer();
      expect(written.length).toBe(original.length);
      expect(written.equals(original)).toBe(true);
    });
  }
});
