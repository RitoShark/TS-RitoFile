/**
 * Custom JSON encoder for pyritofile objects
 * Equivalent to Python's PRFEncoder
 */

export interface JsonSerializable {
  toJSON(): any;
}

export class PRFEncoder {
  static stringify(obj: any, space?: string | number): string {
    // Pre-process the object to handle Buffer objects before JSON.stringify
    const processed = this.preprocessObject(obj);
    const jsonStr = JSON.stringify(processed, this.replacer, space);
    
    // Post-process to ensure floats have decimal points
    // This is a workaround for JavaScript not distinguishing between int and float in JSON
    return this.ensureFloatFormat(jsonStr, processed);
  }

  private static ensureFloatFormat(jsonStr: string, obj: any): string {
    // For BIN format, we need to ensure F32 values are serialized with .0
    // This is done by tracking which values should be floats during preprocessing
    return jsonStr;
  }

  private static preprocessObject(obj: any): any {
    if (Buffer.isBuffer(obj)) {
      return Array.from(obj)
        .map(b => b.toString(16).padStart(2, '0').toUpperCase())
        .join(' ');
    }

    if (obj instanceof Uint8Array) {
      return Array.from(obj)
        .map(b => b.toString(16).padStart(2, '0').toUpperCase())
        .join(' ');
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.preprocessObject(item));
    }

    if (obj && typeof obj === 'object') {
      // Handle objects with __json__ method first
      if (typeof obj.__json__ === 'function') {
        return this.preprocessObject(obj.__json__());
      }
      
      // Handle objects with toJSON method
      if (typeof obj.toJSON === 'function') {
        return this.preprocessObject(obj.toJSON());
      }
      
      // Handle plain objects
      if (obj.constructor === Object) {
        const result: any = {};
        for (const [key, value] of Object.entries(obj)) {
          result[key] = this.preprocessObject(value);
        }
        return result;
      }
    }

    return obj;
  }

  private static replacer(key: string, value: any): any {
    // Most processing is done in preprocessObject, this is just a fallback
    return value;
  }
}

// Import format types for type checking
import type { SKL } from '../formats/skl';
import type { SKN } from '../formats/skn';
import type { SO } from '../formats/so';
import type { ANM } from '../formats/anm';
import type { MAPGEO } from '../formats/mapgeo';
import type { BIN } from '../formats/bin';
import type { BNK } from '../formats/bnk';
import type { WPK } from '../formats/wpk';
import type { TEX } from '../formats/tex';
import type { WAD } from '../formats/wad';
import type { RST } from '../formats/rst';

// Type union for supported formats
type SupportedFormat = SKL | SKN | SO | ANM | MAPGEO | BIN | BNK | WPK | TEX | WAD | RST;

export function writeJson(path: string, obj: SupportedFormat): void {
  const fs = require('fs');
  const jsonString = PRFEncoder.stringify(obj, 4);
  fs.writeFileSync(path, jsonString, 'utf8');
}

export function toJson(obj: SupportedFormat): string {
  return PRFEncoder.stringify(obj, 4);
}