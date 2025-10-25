/**
 * PRELOAD format implementation
 * Parser for preload files that specify asset preloading
 * Based on lolpytools preload.py implementation
 */

import * as fs from 'fs';
import { JsonSerializable } from '../core/json-encoder';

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
  private static readonly RE_PARTICLE = /\{Function=BBPreloadParticle, Params=\{Name="(.+?)"/g;
  private static readonly RE_SPELL = /\{Function=BBPreloadSpell, Params=\{Name="(.+?)"/g;
  private static readonly RE_CHARACTER = /\{Function=BBPreloadCharacter, Params=\{Name="(.+?)"/g;

  constructor(data?: PreloadData) {
    this.data = data || {
      particles: [],
      spells: [],
      characters: []
    };
  }

  /**
   * JSON serialization
   */
  toJSON(): any {
    return {
      particles: this.data.particles,
      spells: this.data.spells,
      characters: this.data.characters
    };
  }

  /**
   * Create PRELOAD from JSON data
   */
  fromJSON(json: any): void {
    this.data = {
      particles: json.particles || [],
      spells: json.spells || [],
      characters: json.characters || []
    };
  }

  /**
   * Read preload file from path or buffer
   * Extracts particles, spells, and characters using regex patterns
   * All names are converted to lowercase
   * 
   * @param path - File path to read from
   * @param raw - Optional buffer to read from instead of file
   */
  read(path: string, raw?: Buffer): void {
    let data: string;

    if (raw) {
      data = raw.toString('utf-8');
    } else {
      data = fs.readFileSync(path, 'utf-8');
    }

    // Extract particles
    const particles: string[] = [];
    let match: RegExpExecArray | null;
    
    // Reset regex lastIndex
    PRELOAD.RE_PARTICLE.lastIndex = 0;
    while ((match = PRELOAD.RE_PARTICLE.exec(data)) !== null) {
      particles.push(match[1].toLowerCase());
    }

    // Extract spells
    const spells: string[] = [];
    PRELOAD.RE_SPELL.lastIndex = 0;
    while ((match = PRELOAD.RE_SPELL.exec(data)) !== null) {
      spells.push(match[1].toLowerCase());
    }

    // Extract characters
    const characters: string[] = [];
    PRELOAD.RE_CHARACTER.lastIndex = 0;
    while ((match = PRELOAD.RE_CHARACTER.exec(data)) !== null) {
      characters.push(match[1].toLowerCase());
    }

    this.data = {
      particles,
      spells,
      characters
    };
  }

  /**
   * Write preload file to path or return as buffer
   * Generates preload file format with particles, spells, and characters sections
   * 
   * @param path - File path to write to
   * @param raw - If true, return buffer instead of writing to file
   * @returns Buffer if raw is true, void otherwise
   */
  write(path: string, raw?: boolean): Buffer | void {
    const lines: string[] = [];

    // Write particles section
    if (this.data.particles.length > 0) {
      lines.push('// Particles');
      for (const particle of this.data.particles) {
        lines.push(`{Function=BBPreloadParticle, Params={Name="${particle}"}}`);
      }
      lines.push('');
    }

    // Write spells section
    if (this.data.spells.length > 0) {
      lines.push('// Spells');
      for (const spell of this.data.spells) {
        lines.push(`{Function=BBPreloadSpell, Params={Name="${spell}"}}`);
      }
      lines.push('');
    }

    // Write characters section
    if (this.data.characters.length > 0) {
      lines.push('// Characters');
      for (const character of this.data.characters) {
        lines.push(`{Function=BBPreloadCharacter, Params={Name="${character}"}}`);
      }
      lines.push('');
    }

    const content = lines.join('\n');
    const buffer = Buffer.from(content, 'utf-8');

    if (raw) {
      return buffer;
    } else {
      fs.writeFileSync(path, buffer);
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
      const data = fs.readFileSync(path, 'utf-8');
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
      fs.writeFileSync(path, jsonString, 'utf-8');
    }
  }
}
