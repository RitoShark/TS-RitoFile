/**
 * Troy format implementation - Human-readable INI text format for particle systems
 * Converts between troybin (INIBIN) and troy (INI text) formats
 * Based on lolpytools and Leischii reference implementations
 */

import * as fs from 'fs';
import { INIBIN } from './inibin';
import { JsonSerializable } from '../core/json-encoder';

/**
 * Interface for Troy data structure
 * Maps section names to their key-value pairs
 */
export interface TroyData {
  sections: Map<string, Map<string, any>>;
}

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
   * @param path File path to read from (optional)
   * @param buffer Buffer to read from (optional)
   */
  public read(path?: string, buffer?: Buffer): void {
    let content: string;
    
    if (buffer) {
      content = buffer.toString('utf-8');
    } else if (path) {
      content = fs.readFileSync(path, 'utf-8');
    } else {
      throw new Error('Either path or buffer must be provided');
    }
    
    this.data.sections = this.parseINI(content);
  }

  /**
   * Parse INI text content into sections
   * @param content INI text content
   * @returns Map of sections with their key-value pairs
   */
  private parseINI(content: string): Map<string, Map<string, any>> {
    const sections = new Map<string, Map<string, any>>();
    let currentSection: string | null = null;
    let currentSectionData: Map<string, any> | null = null;
    
    // Split by lines and process each line
    const lines = content.split(/\r?\n/);
    
    for (let line of lines) {
      // Trim whitespace
      line = line.trim();
      
      // Skip empty lines and comments
      if (line === '' || line.startsWith(';') || line.startsWith('#')) {
        continue;
      }
      
      // Check for section header [SectionName]
      const sectionMatch = line.match(/^\[([^\]]+)\]$/);
      if (sectionMatch) {
        currentSection = sectionMatch[1];
        currentSectionData = new Map<string, any>();
        sections.set(currentSection, currentSectionData);
        continue;
      }
      
      // Parse key=value pairs
      const kvMatch = line.match(/^([^=]+)=(.*)$/);
      if (kvMatch && currentSectionData) {
        const key = kvMatch[1].trim();
        const valueStr = kvMatch[2].trim();
        const value = this.detectType(valueStr);
        currentSectionData.set(key, value);
      }
    }
    
    return sections;
  }

  /**
   * Detect and convert value type from string
   * @param valueStr String representation of value
   * @returns Converted value (boolean, number, array, or string)
   */
  private detectType(valueStr: string): any {
    // Handle quoted strings (JSON format)
    if (valueStr.startsWith('"') && valueStr.endsWith('"')) {
      try {
        return JSON.parse(valueStr);
      } catch {
        // If JSON parse fails, remove quotes manually
        return valueStr.slice(1, -1);
      }
    }
    
    // Handle boolean values
    if (valueStr === 'true' || valueStr === 'True' || valueStr === 'TRUE') {
      return true;
    }
    if (valueStr === 'false' || valueStr === 'False' || valueStr === 'FALSE') {
      return false;
    }
    if (valueStr === '1') {
      return 1; // Could be boolean or integer
    }
    if (valueStr === '0') {
      return 0; // Could be boolean or integer
    }
    
    // Handle vector values (space-separated numbers)
    if (/^-?\d+\.?\d*(\s+-?\d+\.?\d*)+$/.test(valueStr)) {
      return valueStr.split(/\s+/).map(v => {
        if (v.includes('.')) {
          return parseFloat(v);
        } else {
          return parseInt(v, 10);
        }
      });
    }
    
    // Handle float values
    if (/^-?\d+\.\d+([eE][+-]?\d+)?$/.test(valueStr)) {
      return parseFloat(valueStr);
    }
    
    // Handle integer values
    if (/^-?\d+$/.test(valueStr)) {
      return parseInt(valueStr, 10);
    }
    
    // Default to string
    return valueStr;
  }

  /**
   * Write troy file to path or return buffer
   * @param path File path to write to (optional)
   * @param rawBuffer If true, return buffer instead of writing to file
   * @returns Buffer if rawBuffer is true, void otherwise
   */
  public write(path?: string, rawBuffer?: boolean): Buffer | void {
    const content = this.toINIString();
    const buffer = Buffer.from(content, 'utf-8');
    
    if (rawBuffer) {
      return buffer;
    }
    
    if (path) {
      fs.writeFileSync(path, buffer);
    } else {
      throw new Error('Either path must be provided or rawBuffer must be true');
    }
  }

  /**
   * Convert Troy data to INI string format with CRLF line endings
   * @returns INI formatted string
   */
  private toINIString(): string {
    const lines: string[] = [];
    
    // Process all sections except UNKNOWN_HASHES first
    for (const [sectionName, sectionData] of this.data.sections) {
      if (sectionName === 'UNKNOWN_HASHES') {
        continue; // Handle this last
      }
      
      // Write section header
      lines.push(`[${sectionName}]`);
      
      // Write key=value pairs
      for (const [key, value] of sectionData) {
        const formattedValue = this.formatValue(value);
        lines.push(`${key}=${formattedValue}`);
      }
      
      // Add blank line after section
      lines.push('');
    }
    
    // Write UNKNOWN_HASHES section if present
    if (this.data.sections.has('UNKNOWN_HASHES')) {
      lines.push('[UNKNOWN_HASHES]');
      const unknownSection = this.data.sections.get('UNKNOWN_HASHES')!;
      
      for (const [key, value] of unknownSection) {
        const formattedValue = this.formatValue(value);
        lines.push(`${key}=${formattedValue}`);
      }
      
      lines.push('');
    }
    
    // Join with CRLF line endings
    return lines.join('\r\n');
  }

  /**
   * Format a value for INI output
   * @param value Value to format
   * @returns Formatted string representation
   */
  private formatValue(value: any): string {
    // Handle boolean values - format as 0/1
    if (typeof value === 'boolean') {
      return value ? '1' : '0';
    }
    
    // Handle numeric boolean values (0/1)
    if (value === 0 || value === 1) {
      return value.toString();
    }
    
    // Handle arrays (vectors)
    if (Array.isArray(value)) {
      return value.map(v => {
        if (typeof v === 'number') {
          // Preserve float precision
          return v.toString();
        }
        return v;
      }).join(' ');
    }
    
    // Handle strings - use JSON quotes
    if (typeof value === 'string') {
      return JSON.stringify(value);
    }
    
    // Handle numbers
    if (typeof value === 'number') {
      return value.toString();
    }
    
    // Default: convert to string
    return String(value);
  }

  /**
   * Convert Troy data to INIBIN structure
   * @returns INIBIN instance
   */
  public toInibin(): INIBIN {
    const Values: Record<string, Record<string, any>> = {};
    const UNKNOWN_HASHES: Record<number, any> = {};
    
    for (const [sectionName, sectionData] of this.data.sections) {
      // Handle UNKNOWN_HASHES section specially
      if (sectionName === 'UNKNOWN_HASHES') {
        for (const [key, value] of sectionData) {
          // Parse hex hash keys (e.g., "unk12345678" or "0x12345678")
          let hash: number;
          if (key.startsWith('unk')) {
            hash = parseInt(key.substring(3), 16);
          } else if (key.startsWith('0x')) {
            hash = parseInt(key, 16);
          } else {
            hash = parseInt(key, 16);
          }
          UNKNOWN_HASHES[hash] = value;
        }
      } else {
        // Regular sections
        Values[sectionName] = {};
        for (const [key, value] of sectionData) {
          Values[sectionName][key] = value;
        }
      }
    }
    
    return new INIBIN({
      version: 2,
      Values,
      UNKNOWN_HASHES
    });
  }

  /**
   * Create Troy instance from INIBIN structure
   * @param inibin INIBIN instance to convert
   * @returns Troy instance
   */
  public static fromInibin(inibin: INIBIN): Troy {
    const sections = new Map<string, Map<string, any>>();
    
    // Convert Values sections
    for (const [sectionName, sectionData] of Object.entries(inibin.Values)) {
      const section = new Map<string, any>();
      for (const [key, value] of Object.entries(sectionData)) {
        section.set(key, value);
      }
      sections.set(sectionName, section);
    }
    
    // Convert UNKNOWN_HASHES if present
    if (Object.keys(inibin.UNKNOWN_HASHES).length > 0) {
      const unknownSection = new Map<string, any>();
      for (const [hashStr, value] of Object.entries(inibin.UNKNOWN_HASHES)) {
        // Format hash as hex with 'unk' prefix
        const hash = Number(hashStr);
        const hexKey = `unk${hash.toString(16).toUpperCase().padStart(8, '0')}`;
        unknownSection.set(hexKey, value);
      }
      sections.set('UNKNOWN_HASHES', unknownSection);
    }
    
    return new Troy({ sections });
  }

  /**
   * Convert to JSON representation
   */
  public toJSON(): any {
    const sections: Record<string, Record<string, any>> = {};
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
   */
  public static fromJSON(json: any): Troy {
    const sections = new Map<string, Map<string, any>>();
    for (const [sectionName, sectionData] of Object.entries(json.sections || {})) {
      const section = new Map<string, any>();
      for (const [key, value] of Object.entries(sectionData as Record<string, any>)) {
        section.set(key, value);
      }
      sections.set(sectionName, section);
    }
    return new Troy({ sections });
  }

  public __json__(): any {
    return this.toJSON();
  }
}
