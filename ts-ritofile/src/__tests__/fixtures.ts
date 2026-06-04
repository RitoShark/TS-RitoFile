/**
 * Shared helpers for tests that read real League sample files.
 *
 * The sample corpus is NOT committed (game assets). Tests locate it via the
 * RITO_SAMPLE_DIR env var, falling back to the RitoShark-Crates/Sample-Files
 * directory that sits beside this repo in the development workspace. When the
 * directory or a specific fixture is missing, `maybeFixture` returns undefined
 * and the caller should skip — so the suite stays green on machines without the
 * assets instead of failing.
 */

import * as fs from "fs";
import * as path from "path";

const CANDIDATE_DIRS = [
  process.env.RITO_SAMPLE_DIR,
  path.resolve(__dirname, "../../../../RitoShark-Crates/Sample-Files"),
  path.resolve(__dirname, "../../../RitoShark-Crates/Sample-Files"),
].filter((p): p is string => typeof p === "string");

export function sampleDir(): string | undefined {
  for (const dir of CANDIDATE_DIRS) {
    try {
      if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
        return dir;
      }
    } catch {
      // ignore and try the next candidate
    }
  }
  return undefined;
}

/** Absolute path to a named fixture, or undefined if unavailable. */
export function maybeFixture(name: string): string | undefined {
  const dir = sampleDir();
  if (!dir) return undefined;
  const full = path.join(dir, name);
  return fs.existsSync(full) ? full : undefined;
}
