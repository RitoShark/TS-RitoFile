/**
 * Convenience functions for reading various file formats
 *
 * This module provides two styles of reader functions:
 * 1. TypeScript-style with overloads (readFORMAT)
 * 2. Python-style with optional parameters (read_format)
 *
 * All readers use optimized format implementations and include
 * consistent error handling for invalid inputs.
 */

// Import all format classes
import { SKL } from "../formats/skl";
import { SKN } from "../formats/skn";
import { SO } from "../formats/so";
import { RST } from "../formats/rst";
import { TEX } from "../formats/tex";
import { BIN } from "../formats/bin";
import { WAD } from "../formats/wad";
import { ANM } from "../formats/anm";
import { MAPGEO } from "../formats/mapgeo";
import { BNK } from "../formats/bnk";
import { WPK } from "../formats/wpk";
import { INIBIN } from "../formats/inibin";

/**
 * Generic reader helper that handles both path and buffer inputs
 * Provides consistent error handling across all format readers
 */
function createReader<T>(
  FormatClass: new () => T,
  readMethod: (instance: T, path?: string, buffer?: Buffer) => void,
): (pathOrBuffer: string | Buffer) => T {
  return (pathOrBuffer: string | Buffer): T => {
    try {
      const instance = new FormatClass();
      if (typeof pathOrBuffer === "string") {
        readMethod(instance, pathOrBuffer, undefined);
      } else {
        readMethod(instance, undefined, pathOrBuffer);
      }
      return instance;
    } catch (error) {
      throw new Error(
        `Failed to read ${FormatClass.name}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };
}

/**
 * Generic Python-style reader helper
 * Provides consistent error handling for optional parameter style
 */
function createPythonReader<T>(
  FormatClass: new () => T,
  readMethod: (instance: T, path?: string, buffer?: Buffer | boolean) => void,
): (path?: string, raw?: Buffer | boolean) => T {
  return (path?: string, raw?: Buffer | boolean): T => {
    try {
      const instance = new FormatClass();
      readMethod(instance, path, raw);
      return instance;
    } catch (error) {
      throw new Error(
        `Failed to read ${FormatClass.name}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };
}

// ============================================================================
// SKL (Skeleton) Format Readers
// ============================================================================

export function readSKL(path: string): SKL;
export function readSKL(buffer: Buffer): SKL;
export function readSKL(pathOrBuffer: string | Buffer): SKL {
  if (typeof pathOrBuffer === "string") {
    return SKL.fromFile(pathOrBuffer);
  } else {
    return SKL.fromBuffer(pathOrBuffer);
  }
}

export function read_skl(path?: string, raw?: Buffer): SKL {
  return createPythonReader(SKL, (instance, p, r) =>
    instance.read(p, r as Buffer),
  )(path, raw);
}

// ============================================================================
// SKN (Skin/Mesh) Format Readers
// ============================================================================

export function readSKN(path: string): SKN;
export function readSKN(buffer: Buffer): SKN;
export function readSKN(pathOrBuffer: string | Buffer): SKN {
  if (typeof pathOrBuffer === "string") {
    return SKN.fromFile(pathOrBuffer);
  } else {
    return SKN.fromBuffer(pathOrBuffer);
  }
}

export function read_skn(path?: string, raw?: Buffer): SKN {
  return createPythonReader(SKN, (instance, p, r) =>
    instance.read(p, r as Buffer),
  )(path, raw);
}

// ============================================================================
// RST Format Readers
// ============================================================================

export function readRST(path: string, raw?: Buffer): RST {
  return createReader(RST, (instance, p, r) => instance.read(p!, r))(path);
}

// ============================================================================
// TEX (Texture) Format Readers
// ============================================================================

export function readTEX(path: string, raw?: Buffer): TEX {
  return createReader(TEX, (instance, p, r) => instance.read(p!, r))(path);
}

export function read_tex(path?: string, raw?: Buffer): TEX {
  return createPythonReader(TEX, (instance, p, r) =>
    instance.read(p, r as Buffer),
  )(path, raw);
}

// ============================================================================
// SO (Static Object) Format Readers
// ============================================================================

export function read_sco(path?: string, raw?: Buffer): SO {
  try {
    const so = new SO();
    so.read_sco(path!, raw);
    return so;
  } catch (error) {
    throw new Error(
      `Failed to read SCO: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function read_scb(path?: string, raw?: Buffer): SO {
  try {
    const so = new SO();
    so.read_scb(path!, raw);
    return so;
  } catch (error) {
    throw new Error(
      `Failed to read SCB: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// ============================================================================
// BIN (Property) Format Readers
// ============================================================================

export function readBIN(path: string): BIN;
export function readBIN(buffer: Buffer): BIN;
export function readBIN(pathOrBuffer: string | Buffer): BIN {
  return createReader(BIN, (instance, p, r) => instance.read(p, r))(
    pathOrBuffer,
  );
}

export function read_bin(path?: string, raw?: Buffer): BIN {
  return createPythonReader(BIN, (instance, p, r) =>
    instance.read(p, r as Buffer),
  )(path, raw);
}

// ============================================================================
// WAD (Archive) Format Readers
// ============================================================================

export function readWAD(path: string): WAD;
export function readWAD(buffer: Buffer): WAD;
export function readWAD(pathOrBuffer: string | Buffer): WAD {
  return createReader(WAD, (instance, p, r) => instance.read(p || "", r))(
    pathOrBuffer,
  );
}

export function read_wad(path?: string, raw?: Buffer | boolean): WAD {
  return createPythonReader(WAD, (instance, p, r) => instance.read(p!, r))(
    path,
    raw,
  );
}

// ============================================================================
// ANM (Animation) Format Readers
// ============================================================================

export function readANM(path: string): ANM;
export function readANM(buffer: Buffer): ANM;
export function readANM(pathOrBuffer: string | Buffer): ANM {
  return createReader(ANM, (instance, p, r) => instance.read(p || "", r))(
    pathOrBuffer,
  );
}

export function read_anm(path?: string, raw?: Buffer | boolean): ANM {
  return createPythonReader(ANM, (instance, p, r) => instance.read(p!, r))(
    path,
    raw,
  );
}

// ============================================================================
// MAPGEO (Map Geometry) Format Readers
// ============================================================================

export function readMAPGEO(path: string): MAPGEO;
export function readMAPGEO(buffer: Buffer): MAPGEO;
export function readMAPGEO(pathOrBuffer: string | Buffer): MAPGEO {
  return createReader(MAPGEO, (instance, p, r) => instance.read(p || "", r))(
    pathOrBuffer,
  );
}

export function read_mapgeo(path?: string, raw?: Buffer): MAPGEO {
  return createPythonReader(MAPGEO, (instance, p, r) =>
    instance.read(p, r as Buffer),
  )(path, raw);
}

// ============================================================================
// BNK (Audio Bank) Format Readers
// ============================================================================

export function readBNK(path: string): BNK;
export function readBNK(buffer: Buffer): BNK;
export function readBNK(pathOrBuffer: string | Buffer): BNK {
  return createReader(BNK, (instance, p, r) => instance.read(p || "", r))(
    pathOrBuffer,
  );
}

export function read_bnk(path?: string, raw?: Buffer | boolean): BNK {
  return createPythonReader(BNK, (instance, p, r) => instance.read(p!, r))(
    path,
    raw,
  );
}

// ============================================================================
// WPK (Audio Package) Format Readers
// ============================================================================

export function readWPK(path: string): WPK;
export function readWPK(buffer: Buffer): WPK;
export function readWPK(pathOrBuffer: string | Buffer): WPK {
  return createReader(WPK, (instance, p, r) => instance.read(p || "", r))(
    pathOrBuffer,
  );
}

export function read_wpk(path?: string, raw?: Buffer | boolean): WPK {
  return createPythonReader(WPK, (instance, p, r) => instance.read(p!, r))(
    path,
    raw,
  );
}

// ============================================================================
// INIBIN (Legacy Config) Format Readers
// ============================================================================

export function readINIBIN(path: string): INIBIN;
export function readINIBIN(buffer: Buffer): INIBIN;
export function readINIBIN(pathOrBuffer: string | Buffer): INIBIN {
  return createReader(INIBIN, (instance, p, r) => instance.read(p, r))(
    pathOrBuffer,
  );
}

export function read_inibin(path?: string, raw?: Buffer): INIBIN {
  return createPythonReader(INIBIN, (instance, p, r) =>
    instance.read(p, r as Buffer),
  )(path, raw);
}
