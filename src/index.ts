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
export * from './types/common';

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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeSkl(path: string, skl: SKL, raw?: boolean): ArrayBuffer | void {
  return skl.write(path, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeSkn(path: string, skn: SKN, raw?: boolean): ArrayBuffer | void {
  return skn.write(path, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeSco(path: string, so: SO, raw?: boolean): ArrayBuffer | void {
  return so.writeSCO(path, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeScb(path: string, so: SO, raw?: boolean): ArrayBuffer | void {
  return so.writeSCB(path, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeAnm(path: string, anm: ANM, raw?: boolean): ArrayBuffer | void {
  return anm.write(path, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeMapgeo(path: string, mg: MAPGEO, version: number, raw?: boolean): ArrayBuffer | void {
  return mg.write(path, version, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeBin(path: string, bin: BIN, raw?: boolean): ArrayBuffer | void {
  return bin.write(path, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeBnk(path: string, bnk: BNK, wemDatas: ArrayBuffer[], raw?: boolean): ArrayBuffer | void {
  return bnk.write(path, wemDatas, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeWpk(path: string, wpk: WPK, wemDatas: ArrayBuffer[], raw?: boolean): ArrayBuffer | void {
  return wpk.write(path, wemDatas, raw);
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
 * @param raw Whether to return raw data
 * @returns ArrayBuffer if raw is true, void otherwise
 */
export function writeWad(path: string, wad: WAD, raw?: boolean): ArrayBuffer | void {
  return wad.write(path, raw);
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
   * @returns JSON-serializable object
   */
  static encode(obj: any): any {
    if (obj === null || obj === undefined) {
      return obj;
    }

    // Handle objects with toJSON method
    if (typeof obj === 'object' && typeof obj.toJSON === 'function') {
      return PRFEncoder.encode(obj.toJSON());
    }

    // Handle ArrayBuffer and typed arrays as hex strings
    if (obj instanceof ArrayBuffer) {
      const uint8Array = new Uint8Array(obj);
      return Array.from(uint8Array, byte => byte.toString(16).padStart(2, '0')).join('');
    }

    if (obj instanceof Uint8Array || obj instanceof Int8Array ||
        obj instanceof Uint16Array || obj instanceof Int16Array ||
        obj instanceof Uint32Array || obj instanceof Int32Array ||
        obj instanceof Float32Array || obj instanceof Float64Array) {
      const uint8Array = new Uint8Array(obj.buffer, obj.byteOffset, obj.byteLength);
      return Array.from(uint8Array, byte => byte.toString(16).padStart(2, '0')).join('');
    }

    // Handle arrays
    if (Array.isArray(obj)) {
      return obj.map(item => PRFEncoder.encode(item));
    }

    // Handle plain objects
    if (typeof obj === 'object' && obj.constructor === Object) {
      const result: Record<string, any> = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = PRFEncoder.encode(value);
      }
      return result;
    }

    // Handle primitive types
    return obj;
  }
}

/**
 * Write an object to JSON file (Node.js only)
 * Matches Python write_json function behavior
 * @param path File path to write to
 * @param obj Object to serialize
 */
export function writeJson(path: string, obj: SupportedFileType): void {
  // Check if we're in Node.js environment
  if (typeof require !== 'undefined' && typeof process !== 'undefined') {
    try {
      const fs = require('fs');
      const jsonData = PRFEncoder.encode(obj);
      const jsonString = JSON.stringify(jsonData, null, 2);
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
 * @returns JSON string
 */
export function toJson(obj: SupportedFileType): string {
  const supportedTypes = [SKL, SKN, SO, ANM, MAPGEO, BIN, BNK, WPK, TEX, WAD, RST];
  
  // Check if the object is one of the supported types
  const isSupported = supportedTypes.some(type => obj instanceof type);
  if (!isSupported) {
    throw new Error('Object type not supported for JSON serialization');
  }

  const jsonData = PRFEncoder.encode(obj);
  return JSON.stringify(jsonData, null, 2);
}

/**
 * Convert any object to JSON with custom encoding
 * More flexible version that doesn't restrict types
 * @param obj Object to serialize
 * @returns JSON string
 */
export function objectToJson(obj: any): string {
  const jsonData = PRFEncoder.encode(obj);
  return JSON.stringify(jsonData, null, 2);
}