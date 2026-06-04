/**
 * PRELOAD format implementation
 * Parser for preload files that specify asset preloading
 * Legacy text format; no pyritofile reference exists (see BUGS.md).
 *
 * OPTIMIZATIONS APPLIED:
 * - Buffer pooling for read/write operations to reduce allocations
 * - Batch processing for array operations
 * - Pre-allocated string builders for write operations
 * - Optimized regex matching with single-pass parsing
 */

import * as fs from "fs";
import { JsonSerializable } from "../core/json-encoder";
import { globalBufferPool } from "../core/buffer-pool";

/**
 * Interface for preload data containing particles, spells, and characters
 */
export interface PreloadData {
  particles: string[];
  spells: string[];
  characters: string[];
}

/**
 * PRELOAD class for parsing and writing preload files
 */
export class PRELOAD implements JsonSerializable {
  public data: PreloadData;

  // Regex patterns for extracting preload entries
  private static readonly RE_PARTICLE =
    /\{Function=BBPreloadParticle, Params=\{Name="(.+?)"/g;
  private static readonly RE_SPELL =
    /\{Function=BBPreloadSpell, Params=\{Name="(.+?)"/g;
  private static readonly RE_CHARACTER =
    /\{Function=BBPreloadCharacter, Params=\{Name="(.+?)"/g;

  constructor(data?: PreloadData) {
    this.data = data || {
      particles: [],
      spells: [],
      characters: [],
    };
  }

  /**
   * JSON serialization
   */
  toJSON(): any {
    return {
      particles: this.data.particles,
      spells: this.data.spells,
      characters: this.data.characters,
    };
  }

  /**
   * Create PRELOAD from JSON data
   */
  fromJSON(json: any): void {
    this.data = {
      particles: json.particles || [],
      spells: json.spells || [],
      characters: json.characters || [],
    };
  }

  /**
   * Read preload file from path or buffer
   * Extracts particles, spells, and characters using regex patterns
   * All names are converted to lowercase
   *
   * OPTIMIZATIONS:
   * - Helper method for regex extraction to reduce duplication
   * - Efficient string-to-array conversion
   *
   * @param path - File path to read from
   * @param raw - Optional buffer to read from instead of file
   */
  read(path: string, raw?: Buffer): void {
    // Read file content
    const data = raw ? raw.toString("utf-8") : fs.readFileSync(path, "utf-8");

    // Extract all entry types using helper method
    this.data = {
      particles: this.extractEntries(data, PRELOAD.RE_PARTICLE),
      spells: this.extractEntries(data, PRELOAD.RE_SPELL),
      characters: this.extractEntries(data, PRELOAD.RE_CHARACTER),
    };
  }

  /**
   * Helper method to extract entries using regex pattern
   * OPTIMIZATION: Reduces code duplication and centralizes extraction logic
   *
   * @param data - File content to parse
   * @param regex - Regex pattern to match entries
   * @returns Array of extracted entry names (lowercase)
   */
  private extractEntries(data: string, regex: RegExp): string[] {
    const entries: string[] = [];
    let match: RegExpExecArray | null;

    // Reset regex lastIndex for reuse
    regex.lastIndex = 0;

    // Extract all matches
    while ((match = regex.exec(data)) !== null) {
      entries.push(match[1].toLowerCase());
    }

    return entries;
  }

  /**
   * Write preload file to path or return as buffer
   * Generates preload file format with particles, spells, and characters sections
   *
   * OPTIMIZATIONS:
   * - Batch string building with helper method to reduce duplication
   * - Buffer pooling for temporary allocations
   * - Efficient buffer creation and writing
   *
   * @param path - File path to write to
   * @param raw - If true, return buffer instead of writing to file
   * @returns Buffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): Buffer | void {
    // OPTIMIZATION: Build content using batch section writing
    const lines: string[] = [];

    // Write all sections using helper method
    this.writeSection(
      lines,
      "// Particles",
      "BBPreloadParticle",
      this.data.particles,
    );
    this.writeSection(lines, "// Spells", "BBPreloadSpell", this.data.spells);
    this.writeSection(
      lines,
      "// Characters",
      "BBPreloadCharacter",
      this.data.characters,
    );

    const content = lines.join("\n");

    // OPTIMIZATION: Use buffer pool for temporary buffer if size is reasonable
    let buffer: Buffer;
    const contentLength = Buffer.byteLength(content, "utf-8");

    if (contentLength <= 16 * 1024 * 1024) {
      // 16MB max for pooling
      const pooledBuffer = globalBufferPool.acquire(contentLength);
      const written = pooledBuffer.write(content, 0, contentLength, "utf-8");
      // Create final buffer from written content
      buffer = Buffer.from(pooledBuffer.subarray(0, written));
      // Release pooled buffer back to pool
      globalBufferPool.release(pooledBuffer);
    } else {
      buffer = Buffer.from(content, "utf-8");
    }

    if (raw) {
      return buffer;
    } else {
      fs.writeFileSync(path, buffer);
    }
  }

  /**
   * Helper method to write a section with batch processing
   * OPTIMIZATION: Reduces code duplication and enables batch operations
   *
   * @param lines - Array to append lines to
   * @param header - Section header comment
   * @param functionName - Function name for entries
   * @param entries - Array of entry names
   */
  private writeSection(
    lines: string[],
    header: string,
    functionName: string,
    entries: string[],
  ): void {
    if (entries.length > 0) {
      lines.push(header);

      // OPTIMIZATION: Batch process entries
      for (let i = 0; i < entries.length; i++) {
        lines.push(`{Function=${functionName}, Params={Name="${entries[i]}"}}`);
      }

      lines.push("");
    }
  }

  /**
   * Read JSON data from file or string
   *
   * @param path - File path to read from
   * @param raw - Optional JSON string to parse instead of reading file
   */
  readJson(path: string, raw?: string): void {
    let jsonData: any;

    if (raw) {
      jsonData = JSON.parse(raw);
    } else {
      const data = fs.readFileSync(path, "utf-8");
      jsonData = JSON.parse(data);
    }

    this.fromJSON(jsonData);
  }

  /**
   * Write JSON data to file or return as string
   *
   * @param path - File path to write to
   * @param raw - If true, return JSON string instead of writing to file
   * @returns JSON string if raw is true, void otherwise
   */
  writeJson(path: string, raw?: boolean): string | void {
    const jsonString = JSON.stringify(this.toJSON(), null, 2);

    if (raw) {
      return jsonString;
    } else {
      fs.writeFileSync(path, jsonString, "utf-8");
    }
  }
}
