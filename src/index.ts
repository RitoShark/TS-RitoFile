/**
 * PyritoFile TypeScript Library
 * Main entry point for the League of Legends file format library
 */

// Core exports
export * from './stream';
export * from './structs';
export * from './hash';
export * from './errors';
export * from './formats';

// Import classes for convenience functions
import { SKL } from './formats/skl';
import { SKN } from './formats/skn';
import { SO } from './formats/so';
import { ANM } from './formats/anm';
import { MAPGEO } from './formats/mapgeo';
import { BIN } from './formats/bin';
import { BNK } from './formats/bnk';
import { WPK } from './formats/wpk';
import { TEX } from './formats/tex';
import { WAD } from './formats/wad';
import { RST } from './formats/rst';

// Convenience functions matching Python module-level functions

/**
 * Read an SKL file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns SKL instance
 */
export function readSkl(path: string | ArrayBuffer, raw?: ArrayBuffer): SKL {
  const skl = new SKL();
  if (typeof path === 'string') {
    skl.read(path, raw);
  } else {
    skl.read('', path);
  }
  return skl;
}

/**
 * Write an SKL file
 * @param path File path
 * @param skl SKL instance to write
 */
export function writeSkl(path: string, skl: SKL): void {
  skl.write(path);
}

/**
 * Read an SKN file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns SKN instance
 */
export function readSkn(path: string | ArrayBuffer, raw?: ArrayBuffer): SKN {
  const skn = new SKN();
  if (typeof path === 'string') {
    skn.read(path, raw);
  } else {
    skn.read('', path);
  }
  return skn;
}

/**
 * Write an SKN file
 * @param path File path
 * @param skn SKN instance to write
 */
export function writeSkn(path: string, skn: SKN): void {
  skn.write(path);
}

/**
 * Read an SCO file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns SO instance
 */
export function readSco(path: string | ArrayBuffer, raw?: ArrayBuffer): SO {
  const so = new SO();
  if (typeof path === 'string') {
    so.readSCO(path, raw);
  } else {
    so.readSCO('', path);
  }
  return so;
}

/**
 * Write an SCO file
 * @param path File path
 * @param so SO instance to write
 */
export function writeSco(path: string, so: SO): void {
  so.writeSCO(path);
}

/**
 * Read an SCB file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns SO instance
 */
export function readScb(path: string | ArrayBuffer, raw?: ArrayBuffer): SO {
  const so = new SO();
  if (typeof path === 'string') {
    so.readSCB(path, raw);
  } else {
    so.readSCB('', path);
  }
  return so;
}

/**
 * Write an SCB file
 * @param path File path
 * @param so SO instance to write
 */
export function writeScb(path: string, so: SO): void {
  so.writeSCB(path);
}

/**
 * Read an ANM file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns ANM instance
 */
export function readAnm(path: string | ArrayBuffer, raw?: ArrayBuffer): ANM {
  const anm = new ANM();
  if (typeof path === 'string') {
    anm.read(path, raw);
  } else {
    anm.read('', path);
  }
  return anm;
}

/**
 * Write an ANM file
 * @param path File path
 * @param anm ANM instance to write
 */
export function writeAnm(path: string, anm: ANM): void {
  anm.write(path);
}

/**
 * Read a MAPGEO file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns MAPGEO instance
 */
export function readMapgeo(path: string | ArrayBuffer, raw?: ArrayBuffer): MAPGEO {
  const mg = new MAPGEO();
  if (typeof path === 'string') {
    mg.read(path, raw);
  } else {
    mg.read('', path);
  }
  return mg;
}

/**
 * Write a MAPGEO file
 * @param path File path
 * @param mg MAPGEO instance to write
 * @param version Version to write
 */
export function writeMapgeo(path: string, mg: MAPGEO, version: number): void {
  mg.write(path, version);
}

/**
 * Read a BIN file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns BIN instance
 */
export function readBin(path: string | ArrayBuffer, raw?: ArrayBuffer): BIN {
  const bin = new BIN();
  if (typeof path === 'string') {
    bin.read(path, raw);
  } else {
    bin.read('', path);
  }
  return bin;
}

/**
 * Write a BIN file
 * @param path File path
 * @param bin BIN instance to write
 */
export function writeBin(path: string, bin: BIN): void {
  bin.write(path);
}

/**
 * Read a BNK file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns BNK instance
 */
export function readBnk(path: string | ArrayBuffer, raw?: ArrayBuffer): BNK {
  const bnk = new BNK();
  if (typeof path === 'string') {
    bnk.read(path, raw);
  } else {
    bnk.read('', path);
  }
  return bnk;
}

/**
 * Write a BNK file
 * @param path File path
 * @param bnk BNK instance to write
 * @param wemDatas WEM data array
 */
export function writeBnk(path: string, bnk: BNK, wemDatas: ArrayBuffer[] | Uint8Array[]): void {
  bnk.write(path, wemDatas);
}

/**
 * Read a WPK file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns WPK instance
 */
export function readWpk(path: string | ArrayBuffer, raw?: ArrayBuffer): WPK {
  const wpk = new WPK();
  if (typeof path === 'string') {
    wpk.read(path, raw);
  } else {
    wpk.read('', path);
  }
  return wpk;
}

/**
 * Write a WPK file
 * @param path File path
 * @param wpk WPK instance to write
 * @param wemDatas WEM data array
 */
export function writeWpk(path: string, wpk: WPK, wemDatas: ArrayBuffer[] | Uint8Array[]): void {
  wpk.write(path, wemDatas);
}

/**
 * Read a TEX file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns TEX instance
 */
export function readTex(path: string | ArrayBuffer, raw?: ArrayBuffer): TEX {
  const tex = new TEX();
  if (typeof path === 'string') {
    tex.read(path, raw);
  } else {
    tex.read('', path);
  }
  return tex;
}

/**
 * Read a WAD file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns WAD instance
 */
export function readWad(path: string | ArrayBuffer, raw?: ArrayBuffer): WAD {
  const wad = new WAD();
  if (typeof path === 'string') {
    wad.read(path, raw);
  } else {
    wad.read('', path);
  }
  return wad;
}

/**
 * Write a WAD file
 * @param path File path
 * @param wad WAD instance to write
 */
export function writeWad(path: string, wad: WAD): void {
  wad.write(path);
}

/**
 * Read an RST file
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns RST instance
 */
export function readRst(path: string | ArrayBuffer, raw?: ArrayBuffer): RST {
  const rst = new RST();
  if (typeof path === 'string') {
    rst.read(path, raw);
  } else {
    rst.read('', path);
  }
  return rst;
}

// JSON serialization utilities

/**
 * Supported file types for JSON serialization
 */
type SupportedFileType = SKL | SKN | SO | ANM | MAPGEO | BIN | BNK | WPK | TEX | WAD | RST;

/**
 * Custom JSON encoder that handles binary data as hex strings
 * Matches the Python PRFEncoder behavior
 */
export class PRFEncoder {
  /**
   * Convert an object to JSON with custom encoding
   * @param obj Object to encode
   * @param visited Set to track visited objects for circular reference detection
   * @returns JSON-serializable object
   */
  static encode(obj: any, visited: WeakSet<object> = new WeakSet()): any {
    if (obj === null || obj === undefined) {
      return obj;
    }

    // Handle primitive types early
    if (typeof obj !== 'object') {
      return obj;
    }

    // Circular reference detection
    if (visited.has(obj)) {
      throw new Error('Converting circular structure to JSON');
    }

    // Handle objects with __json__ method (Python equivalent of toJSON)
    if (typeof obj.toJSON === 'function') {
      // Add to visited set before calling toJSON to detect circular references
      visited.add(obj);
      try {
        const result = PRFEncoder.encode(obj.toJSON(), visited);
        visited.delete(obj);
        return result;
      } catch (error) {
        visited.delete(obj);
        throw error;
      }
    }

    // Handle ArrayBuffer and typed arrays as hex strings with spaces and uppercase
    // Matches Python bytes.hex(' ').upper() behavior
    if (obj instanceof ArrayBuffer) {
      const uint8Array = new Uint8Array(obj);
      return Array.from(uint8Array, byte => byte.toString(16).padStart(2, '0').toUpperCase()).join(' ');
    }

    if (obj instanceof Uint8Array || obj instanceof Int8Array ||
        obj instanceof Uint16Array || obj instanceof Int16Array ||
        obj instanceof Uint32Array || obj instanceof Int32Array ||
        obj instanceof Float32Array || obj instanceof Float64Array) {
      const uint8Array = new Uint8Array(obj.buffer, obj.byteOffset, obj.byteLength);
      return Array.from(uint8Array, byte => byte.toString(16).padStart(2, '0').toUpperCase()).join(' ');
    }

    // Add to visited set for complex objects
    visited.add(obj);

    try {
      // Handle arrays
      if (Array.isArray(obj)) {
        const result = obj.map(item => PRFEncoder.encode(item, visited));
        visited.delete(obj);
        return result;
      }

      // Handle plain objects and class instances
      if (typeof obj === 'object') {
        const result: Record<string, any> = {};
        for (const [key, value] of Object.entries(obj)) {
          result[key] = PRFEncoder.encode(value, visited);
        }
        visited.delete(obj);
        return result;
      }

      visited.delete(obj);
      return obj;
    } catch (error) {
      visited.delete(obj);
      throw error;
    }
  }
}

/**
 * Write an object to JSON file (Node.js only)
 * Matches Python write_json function behavior
 * @param path File path to write to
 * @param obj Object to serialize
 */
export function writeJson(path: string, obj: SupportedFileType): void {
  const supportedTypes = [SKL, SKN, SO, ANM, MAPGEO, BIN, BNK, WPK, TEX, WAD];
  
  // Check if the object is one of the supported types
  const isSupported = supportedTypes.some(type => obj instanceof type);
  if (!isSupported) {
    return; // Python version silently returns if type not supported
  }

  // Check if we're in Node.js environment
  if (typeof require !== 'undefined' && typeof process !== 'undefined') {
    try {
      const fs = require('fs');
      const jsonData = PRFEncoder.encode(obj);
      const jsonString = JSON.stringify(jsonData, null, 4); // Python uses indent=4
      fs.writeFileSync(path, jsonString, 'utf8');
    } catch (error) {
      throw new Error(`Failed to write JSON file: ${error}`);
    }
  } else {
    throw new Error('writeJson is only available in Node.js environment');
  }
}

/**
 * Convert an object to JSON string
 * Matches Python to_json function behavior
 * @param obj Object to serialize
 * @returns JSON string or undefined if type not supported
 */
export function toJson(obj: SupportedFileType): string | undefined {
  const supportedTypes = [SKL, SKN, SO, ANM, MAPGEO, BIN, BNK, WPK, TEX, WAD];
  
  // Check if the object is one of the supported types
  for (const type of supportedTypes) {
    if (obj instanceof type) {
      const jsonData = PRFEncoder.encode(obj);
      return JSON.stringify(jsonData, null, 4); // Python uses indent=4
    }
  }
  
  // Python version returns None (undefined) if type not supported
  return undefined;
}

/**
 * Convert any object to JSON with custom encoding
 * More flexible version that doesn't restrict types
 * @param obj Object to serialize
 * @returns JSON string
 */
export function objectToJson(obj: any): string {
  const jsonData = PRFEncoder.encode(obj);
  return JSON.stringify(jsonData, null, 4);
}