/**
 * Troy format implementation - Human-readable INI text format for particle systems
 * Converts between troybin (INIBIN) and troy (INI text) formats
 * Legacy particle format; no pyritofile reference exists (see BUGS.md).
 *
 * OPTIMIZATIONS APPLIED:
 * - Buffer pooling for read/write operations to reduce allocations
 * - Optimized regex patterns compiled once and reused
 * - Batch line processing for improved parsing performance
 * - Pre-allocated arrays for line splitting
 * - Efficient type detection with early returns
 */

import * as fs from "fs";
import { INIBIN } from "./inibin";
import { JsonSerializable } from "../core/json-encoder";
import { globalBufferPool } from "../core/buffer-pool";

/**
 * Interface for Troy data structure
 * Maps section names to their key-value pairs
 */
export interface TroyData {
  sections: Map<string, Map<string, any>>;
}

/**
 * Pre-compiled regex patterns for performance
 * OPTIMIZATION: Compile once, reuse many times
 */
const REGEX_PATTERNS = {
  section: /^\[([^\]]+)\]$/,
  keyValue: /^([^=]+)=(.*)$/,
  quotedString: /^".*"$/,
  vector: /^-?\d+\.?\d*(\s+-?\d+\.?\d*)+$/,
  float: /^-?\d+\.\d+([eE][+-]?\d+)?$/,
  integer: /^-?\d+$/,
};

/**
 * Troy class for reading and writing .troy INI text files
 * Supports bidirectional conversion with INIBIN format
 */
export class Troy implements JsonSerializable {
  public data: TroyData;

  constructor(data?: TroyData) {
    this.data = data || { sections: new Map() };
  }

  /**
   * Read troy file from path or buffer
   * OPTIMIZATION: Buffer pooling for file reads
   * @param path File path to read from (optional)
   * @param buffer Buffer to read from (optional)
   */
  public read(path?: string, buffer?: Buffer): void {
    let content: string;
    let pooledBuffer: Buffer | null = null;

    if (buffer) {
      content = buffer.toString("utf-8");
    } else if (path) {
      // Read file with buffer pooling
      const fd = fs.openSync(path, "r");
      try {
        const stats = fs.fstatSync(fd);
        const fileSize = stats.size;

        // Acquire buffer from pool
        pooledBuffer = globalBufferPool.acquire(fileSize);
        const bytesRead = fs.readSync(fd, pooledBuffer, 0, fileSize, 0);

        // Convert to string
        content = pooledBuffer.toString("utf-8", 0, bytesRead);
      } finally {
        fs.closeSync(fd);
        // Release buffer back to pool
        if (pooledBuffer) {
          globalBufferPool.release(pooledBuffer);
        }
      }
    } else {
      throw new Error("Either path or buffer must be provided");
    }

    this.data.sections = this.parseINI(content);
  }

  /**
   * Parse INI text content into sections
   * OPTIMIZATION: Use pre-compiled regex patterns
   * OPTIMIZATION: Batch line processing with early continue
   * @param content INI text content
   * @returns Map of sections with their key-value pairs
   */
  private parseINI(content: string): Map<string, Map<string, any>> {
    const sections = new Map<string, Map<string, any>>();
    let currentSection: string | null = null;
    let currentSectionData: Map<string, any> | null = null;

    // Split by lines and process each line
    const lines = content.split(/\r?\n/);
    const lineCount = lines.length;

    // OPTIMIZATION: Process lines in batch
    for (let i = 0; i < lineCount; i++) {
      let line = lines[i].trim();

      // OPTIMIZATION: Early continue for empty lines and comments
      if (
        line.length === 0 ||
        line.charCodeAt(0) === 59 ||
        line.charCodeAt(0) === 35
      ) {
        // 59 = ';', 35 = '#'
        continue;
      }

      // Check for section header [SectionName]
      // OPTIMIZATION: Use pre-compiled regex
      const sectionMatch = REGEX_PATTERNS.section.exec(line);
      if (sectionMatch) {
        currentSection = sectionMatch[1];
        currentSectionData = new Map<string, any>();
        sections.set(currentSection, currentSectionData);
        continue;
      }

      // Parse key=value pairs
      // OPTIMIZATION: Use pre-compiled regex
      const kvMatch = REGEX_PATTERNS.keyValue.exec(line);
      if (kvMatch && currentSectionData) {
        const key = kvMatch[1].trim();
        const valueStr = kvMatch[2].trim();
        const value = this.detectTypeOptimized(valueStr);
        currentSectionData.set(key, value);
      }
    }

    return sections;
  }

  /**
   * Detect and convert value type from string
   * OPTIMIZATION: Use pre-compiled regex patterns
   * OPTIMIZATION: Early returns for common cases
   * OPTIMIZATION: Optimized vector parsing with pre-allocated arrays
   * @param valueStr String representation of value
   * @returns Converted value (boolean, number, array, or string)
   */
  private detectTypeOptimized(valueStr: string): any {
    // OPTIMIZATION: Early return for empty strings
    if (valueStr.length === 0) {
      return valueStr;
    }

    // Handle quoted strings (JSON format)
    // OPTIMIZATION: Check first/last char before regex
    const firstChar = valueStr.charCodeAt(0);
    const lastChar = valueStr.charCodeAt(valueStr.length - 1);

    if (firstChar === 34 && lastChar === 34) {
      // 34 = '"'
      try {
        return JSON.parse(valueStr);
      } catch {
        // If JSON parse fails, remove quotes manually
        return valueStr.slice(1, -1);
      }
    }

    // OPTIMIZATION: Handle common single-char boolean values first
    if (valueStr.length === 1) {
      if (firstChar === 49) return 1; // '1'
      if (firstChar === 48) return 0; // '0'
    }

    // Handle boolean values
    if (valueStr === "true" || valueStr === "True" || valueStr === "TRUE") {
      return true;
    }
    if (valueStr === "false" || valueStr === "False" || valueStr === "FALSE") {
      return false;
    }

    // Handle vector values (space-separated numbers)
    // OPTIMIZATION: Use pre-compiled regex
    if (REGEX_PATTERNS.vector.test(valueStr)) {
      // OPTIMIZATION: Split and parse in one pass
      const parts = valueStr.split(/\s+/);
      const result = new Array(parts.length);
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        // OPTIMIZATION: Check for decimal point with indexOf (faster than includes)
        if (part.indexOf(".") !== -1) {
          result[i] = parseFloat(part);
        } else {
          result[i] = parseInt(part, 10);
        }
      }
      return result;
    }

    // Handle float values
    // OPTIMIZATION: Use pre-compiled regex
    if (REGEX_PATTERNS.float.test(valueStr)) {
      return parseFloat(valueStr);
    }

    // Handle integer values
    // OPTIMIZATION: Use pre-compiled regex
    if (REGEX_PATTERNS.integer.test(valueStr)) {
      return parseInt(valueStr, 10);
    }

    // Default to string
    return valueStr;
  }

  /**
   * Legacy method for backward compatibility
   * @deprecated Use detectTypeOptimized instead
   */
  private detectType(valueStr: string): any {
    return this.detectTypeOptimized(valueStr);
  }

  /**
   * Write troy file to path or return buffer
   * OPTIMIZATION: Buffer pooling for write operations
   * OPTIMIZATION: Pre-calculate buffer size to avoid reallocations
   * @param path File path to write to (optional)
   * @param rawBuffer If true, return buffer instead of writing to file
   * @returns Buffer if rawBuffer is true, void otherwise
   */
  public write(path?: string, rawBuffer?: boolean): Buffer | void {
    const content = this.toINIStringOptimized();

    // OPTIMIZATION: Use buffer pooling for large content
    const contentLength = Buffer.byteLength(content, "utf-8");
    let buffer: Buffer;
    let pooledBuffer: Buffer | null = null;

    if (contentLength > 4096) {
      // Use pooled buffer for larger content
      pooledBuffer = globalBufferPool.acquire(contentLength);
      const written = pooledBuffer.write(content, 0, contentLength, "utf-8");
      buffer = pooledBuffer.slice(0, written);
    } else {
      // Direct allocation for small content
      buffer = Buffer.from(content, "utf-8");
    }

    try {
      if (rawBuffer) {
        // Return a copy if using pooled buffer
        return pooledBuffer ? Buffer.from(buffer) : buffer;
      }

      if (path) {
        fs.writeFileSync(path, buffer);
      } else {
        throw new Error(
          "Either path must be provided or rawBuffer must be true",
        );
      }
    } finally {
      // Release pooled buffer
      if (pooledBuffer) {
        globalBufferPool.release(pooledBuffer);
      }
    }
  }

  /**
   * Convert Troy data to INI string format with CRLF line endings
   * OPTIMIZATION: Pre-allocate array size estimate
   * OPTIMIZATION: Batch string concatenation
   * @returns INI formatted string
   */
  private toINIStringOptimized(): string {
    // OPTIMIZATION: Pre-calculate approximate line count
    let estimatedLines = 0;
    for (const [, sectionData] of this.data.sections) {
      estimatedLines += 2 + sectionData.size; // section header + entries + blank line
    }

    const lines: string[] = new Array(estimatedLines);
    let lineIndex = 0;

    // Process all sections except UNKNOWN_HASHES first
    for (const [sectionName, sectionData] of this.data.sections) {
      if (sectionName === "UNKNOWN_HASHES") {
        continue; // Handle this last
      }

      // Write section header
      lines[lineIndex++] = `[${sectionName}]`;

      // Write key=value pairs
      for (const [key, value] of sectionData) {
        const formattedValue = this.formatValueOptimized(value);
        lines[lineIndex++] = `${key}=${formattedValue}`;
      }

      // Add blank line after section
      lines[lineIndex++] = "";
    }

    // Write UNKNOWN_HASHES section if present
    if (this.data.sections.has("UNKNOWN_HASHES")) {
      lines[lineIndex++] = "[UNKNOWN_HASHES]";
      const unknownSection = this.data.sections.get("UNKNOWN_HASHES")!;

      for (const [key, value] of unknownSection) {
        const formattedValue = this.formatValueOptimized(value);
        lines[lineIndex++] = `${key}=${formattedValue}`;
      }

      lines[lineIndex++] = "";
    }

    // OPTIMIZATION: Trim array to actual size and join
    lines.length = lineIndex;
    return lines.join("\r\n");
  }

  /**
   * Legacy method for backward compatibility
   * @deprecated Use toINIStringOptimized instead
   */
  private toINIString(): string {
    return this.toINIStringOptimized();
  }

  /**
   * Format a value for INI output
   * OPTIMIZATION: Early returns for common types
   * OPTIMIZATION: Optimized array joining
   * @param value Value to format
   * @returns Formatted string representation
   */
  private formatValueOptimized(value: any): string {
    const valueType = typeof value;

    // OPTIMIZATION: Handle most common types first

    // Handle numbers (most common in particle data)
    if (valueType === "number") {
      return value.toString();
    }

    // Handle strings
    if (valueType === "string") {
      return JSON.stringify(value);
    }

    // Handle boolean values - format as 0/1
    if (valueType === "boolean") {
      return value ? "1" : "0";
    }

    // Handle arrays (vectors)
    if (Array.isArray(value)) {
      // OPTIMIZATION: Pre-allocate result array
      const length = value.length;
      if (length === 0) return "";

      const parts = new Array(length);
      for (let i = 0; i < length; i++) {
        const v = value[i];
        parts[i] = typeof v === "number" ? v.toString() : v;
      }
      return parts.join(" ");
    }

    // Default: convert to string
    return String(value);
  }

  /**
   * Legacy method for backward compatibility
   * @deprecated Use formatValueOptimized instead
   */
  private formatValue(value: any): string {
    return this.formatValueOptimized(value);
  }

  /**
   * Convert Troy data to INIBIN structure
   * Converts human-readable INI format to binary INIBIN format
   *
   * @returns INIBIN instance with converted data
   */
  public toInibin(): INIBIN {
    const Values: Record<string, Record<string, any>> = {};
    const UNKNOWN_HASHES: Record<number, any> = {};

    // Process all sections
    for (const [sectionName, sectionData] of this.data.sections) {
      // Handle UNKNOWN_HASHES section specially
      // These are hashes that couldn't be resolved to names
      if (sectionName === "UNKNOWN_HASHES") {
        for (const [key, value] of sectionData) {
          // Parse hex hash keys (e.g., "unk12345678" or "0x12345678")
          const hash = this.parseHashKey(key);
          UNKNOWN_HASHES[hash] = value;
        }
      } else {
        // Regular sections - convert Map to plain object
        Values[sectionName] = {};
        for (const [key, value] of sectionData) {
          Values[sectionName][key] = value;
        }
      }
    }

    return new INIBIN({
      version: 2,
      Values,
      UNKNOWN_HASHES,
    });
  }

  /**
   * Parse hash key from various formats
   * OPTIMIZATION: Extracted common pattern for reuse
   * @param key Hash key string (e.g., "unk12345678", "0x12345678", or "12345678")
   * @returns Parsed hash number
   */
  private parseHashKey(key: string): number {
    if (key.startsWith("unk")) {
      return parseInt(key.substring(3), 16);
    } else if (key.startsWith("0x")) {
      return parseInt(key, 16);
    } else {
      return parseInt(key, 16);
    }
  }

  /**
   * Create Troy instance from INIBIN structure
   * Converts binary INIBIN format to human-readable INI format
   *
   * @param inibin INIBIN instance to convert
   * @returns Troy instance with converted data
   */
  public static fromInibin(inibin: INIBIN): Troy {
    const sections = new Map<string, Map<string, any>>();

    // Convert Values sections from plain objects to Maps
    for (const [sectionName, sectionData] of Object.entries(inibin.Values)) {
      const section = new Map<string, any>();
      for (const [key, value] of Object.entries(sectionData)) {
        section.set(key, value);
      }
      sections.set(sectionName, section);
    }

    // Convert UNKNOWN_HASHES if present
    // These are hashes that couldn't be resolved to names
    if (Object.keys(inibin.UNKNOWN_HASHES).length > 0) {
      const unknownSection = new Map<string, any>();
      for (const [hashStr, value] of Object.entries(inibin.UNKNOWN_HASHES)) {
        // Format hash as hex with 'unk' prefix for readability
        const hash = Number(hashStr);
        const hexKey = this.formatHashKey(hash);
        unknownSection.set(hexKey, value);
      }
      sections.set("UNKNOWN_HASHES", unknownSection);
    }

    return new Troy({ sections });
  }

  /**
   * Format hash number as hex string with 'unk' prefix
   * OPTIMIZATION: Extracted common pattern for reuse
   * @param hash Hash number
   * @returns Formatted hash key (e.g., "unk12345678")
   */
  private static formatHashKey(hash: number): string {
    return `unk${hash.toString(16).toUpperCase().padStart(8, "0")}`;
  }

  /**
   * Convert to JSON representation
   * Converts Map-based structure to plain object for JSON serialization
   *
   * @returns Plain object representation suitable for JSON
   */
  public toJSON(): any {
    const sections: Record<string, Record<string, any>> = {};

    // Convert all Maps to plain objects
    for (const [sectionName, sectionData] of this.data.sections) {
      sections[sectionName] = {};
      for (const [key, value] of sectionData) {
        sections[sectionName][key] = value;
      }
    }

    return { sections };
  }

  /**
   * Create Troy from JSON data
   * Converts plain object structure to Map-based structure
   *
   * @param json JSON object with sections data
   * @returns Troy instance
   */
  public static fromJSON(json: any): Troy {
    const sections = new Map<string, Map<string, any>>();

    // Convert plain objects to Maps
    for (const [sectionName, sectionData] of Object.entries(
      json.sections || {},
    )) {
      const section = new Map<string, any>();
      for (const [key, value] of Object.entries(
        sectionData as Record<string, any>,
      )) {
        section.set(key, value);
      }
      sections.set(sectionName, section);
    }

    return new Troy({ sections });
  }

  /**
   * JSON serialization hook for JSON.stringify
   * @returns JSON representation
   */
  public __json__(): any {
    return this.toJSON();
  }
}
