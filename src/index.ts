/**
 * PyritoFile TypeScript Library
 * Main entry point for the League of Legends file format library
 * 
 * This module structure exactly matches Python pyritofile/__init__.py
 * 
 * MIGRATION GUIDE:
 * ================
 * This library has been updated to match Python pyritofile 1:1. Key changes:
 * 
 * 1. Function names now use snake_case (Python style):
 *    - readSkl() → read_skl()
 *    - writeSkn() → write_skn()
 *    - writeJson() → write_json()
 *    - etc.
 * 
 * 2. Class method names use snake_case:
 *    - stream.readU8() → stream.read_u8()
 *    - stream.writeF32() → stream.write_f32()
 *    - etc.
 * 
 * 3. Class properties use snake_case:
 *    - skn.binHash → skn.bin_hash
 *    - skn.vertexStart → skn.vertex_start
 *    - etc.
 * 
 * 4. Backward compatibility:
 *    - All old camelCase function names are still available as deprecated aliases
 *    - They will show deprecation warnings in TypeScript
 *    - Plan to migrate to snake_case names for future compatibility
 * 
 * 5. New features:
 *    - CACHED_BIN_HASHES class for automatic hash caching
 *    - Exact JSON serialization matching Python PRFEncoder
 *    - All hash functions from Python ermmm module
 * 
 * For detailed migration instructions, see the README.md file.
 */

// Import all classes and types to match Python imports exactly
import { SKL, SKLJoint } from './formats/skl';
import { SKN, SKNVertex, SKNSubmesh } from './formats/skn';
import { SO, SOFlag, soFlagToJSON } from './formats/so';
import { ANM, ANMPose, ANMTrack, ANMErrorMetric } from './formats/anm';
import { 
  MAPGEO, 
  MAPGEOModel, 
  MAPGEOVertex, 
  MAPGEOSubmesh, 
  MAPGEOVertexDescription, 
  MAPGEOVertexElement, 
  MAPGEOVertexElementName, 
  MAPGEOVertexElementFormat, 
  MAPGEOVertexUsage, 
  MAPGEORender, 
  MAPGEOQuality, 
  MAPGEOLayer, 
  MAPGEOBucketGridFlag,
  MAPGEOPlanarReflector,
  MAPGEOBucket,
  MAPGEOBucketGrid,
  MAPGEOTextureOverride,
  MAPGEOChannel,
  MAPGEOHelper
} from './formats/mapgeo';
import { BIN, BINEntry, BINPatch, BINField, BINType, BINHelper, name_to_hex as bin_hash } from './formats/bin';
import { BNK, BNKObjectType } from './formats/bnk';
import { WPK, WPKWem } from './formats/wpk';
import { TEX, TEXFormat } from './formats/tex';
import { WAD, WADChunk, WADCompressionType } from './formats/wad';
import { guess_extension } from './hash';
import { wad_hash_sync as wad_hash } from './hash';
import { Elf, FNV1, FNV1a, CACHED_BIN_HASHES } from './hash';
import { RST } from './formats/rst';
import * as stream from './stream';

// Export all classes and types exactly as Python does
export {
  SKL, SKLJoint,
  SKN, SKNVertex, SKNSubmesh,
  SO, SOFlag, soFlagToJSON,
  ANM, ANMPose, ANMTrack, ANMErrorMetric,
  MAPGEO, 
  MAPGEOModel, 
  MAPGEOVertex, 
  MAPGEOSubmesh, 
  MAPGEOVertexDescription, 
  MAPGEOVertexElement, 
  MAPGEOVertexElementName, 
  MAPGEOVertexElementFormat, 
  MAPGEOVertexUsage, 
  MAPGEORender, 
  MAPGEOQuality, 
  MAPGEOLayer, 
  MAPGEOBucketGridFlag,
  MAPGEOPlanarReflector,
  MAPGEOBucket,
  MAPGEOBucketGrid,
  MAPGEOTextureOverride,
  MAPGEOChannel,
  MAPGEOHelper,
  BIN, BINEntry, BINPatch, BINField, BINType, BINHelper, bin_hash,
  BNK, BNKObjectType,
  WPK, WPKWem,
  TEX, TEXFormat,
  WAD, WADChunk, WADCompressionType, wad_hash, guess_extension,
  Elf, FNV1, FNV1a,
  RST,
  stream,
  CACHED_BIN_HASHES
};

// Export all other hash functions and utilities
export * from './hash';
export * from './structs';
export * from './errors';

// Version constant matching Python __version__
export const __version__ = "0.2.4";

// Classes are already imported above for exports

// Convenience functions matching Python module-level functions exactly

/**
 * Read an SKL file - matches Python read_skl function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns SKL instance
 */
export function read_skl(path: string | ArrayBuffer, raw?: ArrayBuffer): SKL {
  const skl = new SKL();
  if (typeof path === 'string') {
    skl.read(path, raw);
  } else {
    skl.read('', path);
  }
  return skl;
}

/**
 * Write an SKL file - matches Python write_skl function
 * @param path File path
 * @param skl SKL instance to write
 */
export function write_skl(path: string, skl: SKL): void {
  skl.write(path);
}

// Backward compatibility aliases with deprecation warnings
/**
 * @deprecated Use read_skl instead. This camelCase alias will be removed in a future version.
 */
export const readSkl = read_skl;

/**
 * @deprecated Use write_skl instead. This camelCase alias will be removed in a future version.
 */
export const writeSkl = write_skl;

/**
 * Read an SKN file - matches Python read_skn function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns SKN instance
 */
export function read_skn(path: string | ArrayBuffer, raw?: ArrayBuffer): SKN {
  const skn = new SKN();
  if (typeof path === 'string') {
    skn.read(path, raw);
  } else {
    skn.read('', path);
  }
  return skn;
}

/**
 * Write an SKN file - matches Python write_skn function
 * @param path File path
 * @param skn SKN instance to write
 */
export function write_skn(path: string, skn: SKN): void {
  skn.write(path);
}

// Backward compatibility aliases with deprecation warnings
/**
 * @deprecated Use read_skn instead. This camelCase alias will be removed in a future version.
 */
export const readSkn = read_skn;

/**
 * @deprecated Use write_skn instead. This camelCase alias will be removed in a future version.
 */
export const writeSkn = write_skn;

/**
 * Read an SCO file - matches Python read_sco function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns SO instance
 */
export function read_sco(path: string | ArrayBuffer, raw?: ArrayBuffer): SO {
  const so = new SO();
  if (typeof path === 'string') {
    so.read_sco(path, raw);
  } else {
    so.read_sco('', path);
  }
  return so;
}

/**
 * Write an SCO file - matches Python write_sco function
 * @param path File path
 * @param so SO instance to write
 */
export function write_sco(path: string, so: SO): void {
  so.write_sco(path);
}

/**
 * Read an SCB file - matches Python read_scb function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns SO instance
 */
export function read_scb(path: string | ArrayBuffer, raw?: ArrayBuffer): SO {
  const so = new SO();
  if (typeof path === 'string') {
    so.read_scb(path, raw);
  } else {
    so.read_scb('', path);
  }
  return so;
}

/**
 * Write an SCB file - matches Python write_scb function
 * @param path File path
 * @param so SO instance to write
 */
export function write_scb(path: string, so: SO): void {
  so.write_scb(path);
}

// Backward compatibility aliases with deprecation warnings
/**
 * @deprecated Use read_sco instead. This camelCase alias will be removed in a future version.
 */
export const readSco = read_sco;

/**
 * @deprecated Use write_sco instead. This camelCase alias will be removed in a future version.
 */
export const writeSco = write_sco;

/**
 * @deprecated Use read_scb instead. This camelCase alias will be removed in a future version.
 */
export const readScb = read_scb;

/**
 * @deprecated Use write_scb instead. This camelCase alias will be removed in a future version.
 */
export const writeScb = write_scb;

/**
 * Read an ANM file - matches Python read_anm function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns ANM instance
 */
export function read_anm(path: string | ArrayBuffer, raw?: ArrayBuffer): ANM {
  const anm = new ANM();
  if (typeof path === 'string') {
    anm.read(path, raw);
  } else {
    anm.read('', path);
  }
  return anm;
}

/**
 * Write an ANM file - matches Python write_anm function
 * @param path File path
 * @param anm ANM instance to write
 */
export function write_anm(path: string, anm: ANM): void {
  anm.write(path);
}

/**
 * Read a MAPGEO file - matches Python read_mapgeo function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns MAPGEO instance
 */
export function read_mapgeo(path: string | ArrayBuffer, raw?: ArrayBuffer): MAPGEO {
  const mg = new MAPGEO();
  if (typeof path === 'string') {
    mg.read(path, raw);
  } else {
    mg.read('', path);
  }
  return mg;
}

/**
 * Write a MAPGEO file - matches Python write_mapgeo function
 * @param path File path
 * @param mg MAPGEO instance to write
 * @param version Version to write
 */
export function write_mapgeo(path: string, mg: MAPGEO, version: number): void {
  mg.write(path, version);
}

// Backward compatibility aliases with deprecation warnings
/**
 * @deprecated Use read_anm instead. This camelCase alias will be removed in a future version.
 */
export const readAnm = read_anm;

/**
 * @deprecated Use write_anm instead. This camelCase alias will be removed in a future version.
 */
export const writeAnm = write_anm;

/**
 * @deprecated Use read_mapgeo instead. This camelCase alias will be removed in a future version.
 */
export const readMapgeo = read_mapgeo;

/**
 * @deprecated Use write_mapgeo instead. This camelCase alias will be removed in a future version.
 */
export const writeMapgeo = write_mapgeo;

/**
 * Read a BIN file - matches Python read_bin function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns BIN instance
 */
export function read_bin(path: string | ArrayBuffer, raw?: ArrayBuffer): BIN {
  const bin = new BIN();
  if (typeof path === 'string') {
    bin.read(path, raw);
  } else {
    bin.read('', path);
  }
  return bin;
}

/**
 * Write a BIN file - matches Python write_bin function
 * @param path File path
 * @param bin BIN instance to write
 */
export function write_bin(path: string, bin: BIN): void {
  bin.write(path);
}

/**
 * Read a BNK file - matches Python read_bnk function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns BNK instance
 */
export function read_bnk(path: string | ArrayBuffer, raw?: ArrayBuffer): BNK {
  const bnk = new BNK();
  if (typeof path === 'string') {
    bnk.read(path, raw);
  } else {
    bnk.read('', path);
  }
  return bnk;
}

/**
 * Write a BNK file - matches Python write_bnk function
 * @param path File path
 * @param bnk BNK instance to write
 * @param wem_datas WEM data array (matches Python parameter name)
 */
export function write_bnk(path: string, bnk: BNK, wem_datas: ArrayBuffer[] | Uint8Array[]): void {
  bnk.write(path, wem_datas);
}

/**
 * Read a WPK file - matches Python read_wpk function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns WPK instance
 */
export function read_wpk(path: string | ArrayBuffer, raw?: ArrayBuffer): WPK {
  const wpk = new WPK();
  if (typeof path === 'string') {
    wpk.read(path, raw);
  } else {
    wpk.read('', path);
  }
  return wpk;
}

/**
 * Write a WPK file - matches Python write_wpk function
 * @param path File path
 * @param wpk WPK instance to write
 * @param wem_datas WEM data array (matches Python parameter name)
 */
export function write_wpk(path: string, wpk: WPK, wem_datas: ArrayBuffer[] | Uint8Array[]): void {
  wpk.write(path, wem_datas);
}

// Backward compatibility aliases with deprecation warnings
/**
 * @deprecated Use read_bin instead. This camelCase alias will be removed in a future version.
 */
export const readBin = read_bin;

/**
 * @deprecated Use write_bin instead. This camelCase alias will be removed in a future version.
 */
export const writeBin = write_bin;

/**
 * @deprecated Use read_bnk instead. This camelCase alias will be removed in a future version.
 */
export const readBnk = read_bnk;

/**
 * @deprecated Use write_bnk instead. This camelCase alias will be removed in a future version.
 */
export const writeBnk = write_bnk;

/**
 * @deprecated Use read_wpk instead. This camelCase alias will be removed in a future version.
 */
export const readWpk = read_wpk;

/**
 * @deprecated Use write_wpk instead. This camelCase alias will be removed in a future version.
 */
export const writeWpk = write_wpk;

/**
 * Read a TEX file - matches Python read_tex function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns TEX instance
 */
export function read_tex(path: string | ArrayBuffer, raw?: ArrayBuffer): TEX {
  const tex = new TEX();
  if (typeof path === 'string') {
    tex.read(path, raw);
  } else {
    tex.read('', path);
  }
  return tex;
}

/**
 * Read a WAD file - matches Python read_wad function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns WAD instance
 */
export function read_wad(path: string | ArrayBuffer, raw?: ArrayBuffer): WAD {
  const wad = new WAD();
  if (typeof path === 'string') {
    wad.read(path, raw);
  } else {
    wad.read('', path);
  }
  return wad;
}

/**
 * Write a WAD file - matches Python write_wad function
 * @param path File path
 * @param wad WAD instance to write
 */
export function write_wad(path: string, wad: WAD): void {
  wad.write(path);
}

/**
 * Write a TEX file - matches Python write_tex function
 * @param path File path
 * @param tex TEX instance to write
 */
export function write_tex(path: string, tex: TEX): void {
  tex.write(path);
}

// Backward compatibility aliases with deprecation warnings
/**
 * @deprecated Use read_tex instead. This camelCase alias will be removed in a future version.
 */
export const readTex = read_tex;

/**
 * @deprecated Use write_tex instead. This camelCase alias will be removed in a future version.
 */
export const writeTex = write_tex;

/**
 * @deprecated Use read_wad instead. This camelCase alias will be removed in a future version.
 */
export const readWad = read_wad;

/**
 * @deprecated Use write_wad instead. This camelCase alias will be removed in a future version.
 */
export const writeWad = write_wad;

/**
 * Read an RST file - matches Python read_rst function
 * @param path File path or ArrayBuffer
 * @param raw Optional raw data
 * @returns RST instance
 */
export function read_rst(path: string | ArrayBuffer, raw?: ArrayBuffer): RST {
  const rst = new RST();
  if (typeof path === 'string') {
    rst.read(path, raw);
  } else {
    rst.read('', path);
  }
  return rst;
}

/**
 * Write an RST file - matches Python write_rst function
 * @param path File path
 * @param rst RST instance to write
 */
export function write_rst(path: string, rst: RST): void {
  rst.write(path);
}

// Backward compatibility aliases with deprecation warnings
/**
 * @deprecated Use read_rst instead. This camelCase alias will be removed in a future version.
 */
export const readRst = read_rst;

/**
 * @deprecated Use write_rst instead. This camelCase alias will be removed in a future version.
 */
export const writeRst = write_rst;

// JSON serialization utilities

/**
 * Supported file types for JSON serialization
 */
type SupportedFileType = SKL | SKN | SO | ANM | MAPGEO | BIN | BNK | WPK | TEX | WAD | RST;

/**
 * Custom JSON encoder that handles binary data as hex strings
 * Matches the Python PRFEncoder behavior exactly
 */
export class PRFEncoder {
  /**
   * Default method that handles custom object serialization
   * Matches Python PRFEncoder.default() method behavior
   * @param obj Object to encode
   * @returns JSON-serializable object
   */
  static default(obj: any): any {
    // Check for __json__ method (Python equivalent)
    // In TypeScript, we check for both __json__ and toJSON for compatibility
    if (typeof obj.__json__ === 'function') {
      return obj.__json__();
    } else if (typeof obj.toJSON === 'function') {
      return obj.toJSON();
    }
    
    // Handle ArrayBuffer and typed arrays as hex strings with spaces and uppercase
    // Matches Python bytes.hex(' ').upper() behavior exactly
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

    // For any other type, throw an error (matches Python JSONEncoder.default behavior)
    throw new TypeError(`Object of type ${obj.constructor.name} is not JSON serializable`);
  }

  /**
   * Custom replacer function for JSON.stringify that mimics Python PRFEncoder behavior
   * @param _key Property key (unused, matches Python signature)
   * @param value Property value
   * @returns Processed value
   */
  static replacer(_key: string, value: any): any {
    if (value === null || value === undefined) {
      return value;
    }

    try {
      // Try to use the default method for custom serialization
      return PRFEncoder.default(value);
    } catch (error) {
      // If default method throws, return the original value
      // This allows JSON.stringify to handle primitive types normally
      return value;
    }
  }
}

/**
 * Write an object to JSON file
 * Matches Python write_json function behavior exactly
 * @param path File path to write to
 * @param obj Object to serialize
 */
export function write_json(path: string, obj: SupportedFileType): void {
  const goodTypes = [SKL, SKN, SO, ANM, MAPGEO, BIN, BNK, WPK, TEX, WAD];
  
  // Check if we're in Node.js environment
  if (typeof require !== 'undefined' && typeof process !== 'undefined') {
    try {
      const fs = require('fs');
      
      // Check if the object is one of the supported types and write if it is
      // Matches Python logic exactly: for good_type in good_types: if isinstance(obj, good_type):
      for (const goodType of goodTypes) {
        if (obj instanceof goodType) {
          const jsonString = JSON.stringify(obj, PRFEncoder.replacer, 4); // Python uses indent=4
          fs.writeFileSync(path, jsonString, 'utf8');
          return; // Exit after first match, like Python
        }
      }
      // If no type matches, function returns without doing anything (like Python)
    } catch (error) {
      throw new Error(`Failed to write JSON file: ${error}`);
    }
  } else {
    throw new Error('write_json is only available in Node.js environment');
  }
}

/**
 * Convert an object to JSON string
 * Matches Python to_json function behavior exactly
 * @param obj Object to serialize
 * @returns JSON string or undefined if type not supported
 */
export function to_json(obj: SupportedFileType): string | undefined {
  const goodTypes = [SKL, SKN, SO, ANM, MAPGEO, BIN, BNK, WPK, TEX, WAD];
  
  // Check if the object is one of the supported types
  // Matches Python logic exactly: for good_type in good_types: if isinstance(obj, good_type):
  for (const goodType of goodTypes) {
    if (obj instanceof goodType) {
      return JSON.stringify(obj, PRFEncoder.replacer, 4); // Python uses indent=4
    }
  }
  
  // Python version returns None (undefined) if type not supported
  return undefined;
}

// Backward compatibility aliases (camelCase versions) with deprecation warnings
/**
 * @deprecated Use write_json instead. This camelCase alias will be removed in a future version.
 */
export const writeJson = write_json;

/**
 * @deprecated Use to_json instead. This camelCase alias will be removed in a future version.
 */
export const toJson = to_json;

/**
 * Convert any object to JSON with custom encoding
 * More flexible version that doesn't restrict types
 * @param obj Object to serialize
 * @returns JSON string
 */
export function objectToJson(obj: any): string {
  return JSON.stringify(obj, PRFEncoder.replacer, 4);
}