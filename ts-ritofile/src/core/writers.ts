/**
 * Convenience functions for writing various file formats
 *
 * This module provides two styles of writer functions:
 * 1. TypeScript-style (writeFORMAT)
 * 2. Python-style (write_format)
 *
 * All writers use optimized format implementations and include
 * consistent error handling for invalid inputs.
 */

// Import all format classes
import { SKL } from "../formats/skl";
import { SKN } from "../formats/skn";
import { SO } from "../formats/so";
import { ANM } from "../formats/anm";
import { MAPGEO } from "../formats/mapgeo";
import { BIN } from "../formats/bin";
import { BNK } from "../formats/bnk";
import { WPK } from "../formats/wpk";
import { TEX } from "../formats/tex";
import { WAD } from "../formats/wad";
import { RST } from "../formats/rst";
import { INIBIN } from "../formats/inibin";
import { writeJson, toJson } from "./json-encoder";

// Type union for JSON-supported formats (matches json-encoder.ts)
type JsonSupportedFormat =
  | SKL
  | SKN
  | SO
  | ANM
  | MAPGEO
  | BIN
  | BNK
  | WPK
  | TEX
  | WAD
  | RST;

// ============================================================================
// SKL (Skeleton) Format Writers
// ============================================================================

export function writeSKL(path: string, skl: SKL): void {
  try {
    skl.write(path);
  } catch (error) {
    throw new Error(
      `Failed to write SKL: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_skl(path: string, skl: SKL): void {
  writeSKL(path, skl);
}

// ============================================================================
// SKN (Skin/Mesh) Format Writers
// ============================================================================

export function writeSKN(path: string, skn: SKN): void {
  try {
    skn.write(path);
  } catch (error) {
    throw new Error(
      `Failed to write SKN: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_skn(path: string, skn: SKN): void {
  writeSKN(path, skn);
}

// ============================================================================
// RST Format Writers
// ============================================================================

export function writeRST(path: string, rst: RST): void {
  try {
    rst.write(path);
  } catch (error) {
    throw new Error(
      `Failed to write RST: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// ============================================================================
// TEX (Texture) Format Writers
// ============================================================================

export function writeTEX(path: string, tex: TEX): void {
  try {
    tex.write(path);
  } catch (error) {
    throw new Error(
      `Failed to write TEX: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_tex(path: string, tex: TEX): void {
  writeTEX(path, tex);
}

// ============================================================================
// JSON Writing Functions
// ============================================================================

export function write_json(path: string, obj: JsonSupportedFormat): void {
  try {
    writeJson(path, obj);
  } catch (error) {
    throw new Error(
      `Failed to write JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function to_json(obj: JsonSupportedFormat): string {
  try {
    return toJson(obj);
  } catch (error) {
    throw new Error(
      `Failed to convert to JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// ============================================================================
// SO (Static Object) Format Writers
// ============================================================================

export function write_sco(path: string, so: SO): void {
  try {
    so.write_sco(path);
  } catch (error) {
    throw new Error(
      `Failed to write SCO: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_scb(path: string, so: SO): void {
  try {
    so.write_scb(path);
  } catch (error) {
    throw new Error(
      `Failed to write SCB: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// ============================================================================
// BIN (Property) Format Writers
// ============================================================================

export function writeBIN(path: string, bin: BIN): void {
  try {
    bin.write(path);
  } catch (error) {
    throw new Error(
      `Failed to write BIN: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_bin(path: string, bin: BIN): void {
  writeBIN(path, bin);
}

// ============================================================================
// WAD (Archive) Format Writers
// ============================================================================

export function writeWAD(path: string, wad: WAD): void {
  try {
    wad.write(path);
  } catch (error) {
    throw new Error(
      `Failed to write WAD: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_wad(path: string, wad: WAD): void {
  writeWAD(path, wad);
}

// ============================================================================
// ANM (Animation) Format Writers
// ============================================================================

export function writeANM(path: string, anm: ANM): void {
  try {
    anm.write(path);
  } catch (error) {
    throw new Error(
      `Failed to write ANM: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_anm(path: string, anm: ANM): void {
  writeANM(path, anm);
}

// ============================================================================
// MAPGEO (Map Geometry) Format Writers
// ============================================================================

export function writeMAPGEO(
  path: string,
  mapgeo: MAPGEO,
  version: number,
): void {
  try {
    mapgeo.write(path, version);
  } catch (error) {
    throw new Error(
      `Failed to write MAPGEO: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_mapgeo(
  path: string,
  mapgeo: MAPGEO,
  version: number,
): void {
  writeMAPGEO(path, mapgeo, version);
}

// ============================================================================
// BNK (Audio Bank) Format Writers
// ============================================================================

export function writeBNK(path: string, bnk: BNK, wemDatas: Buffer[]): void {
  try {
    bnk.write(path, wemDatas);
  } catch (error) {
    throw new Error(
      `Failed to write BNK: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_bnk(path: string, bnk: BNK, wemDatas: Buffer[]): void {
  writeBNK(path, bnk, wemDatas);
}

// ============================================================================
// WPK (Audio Package) Format Writers
// ============================================================================

export function writeWPK(path: string, wpk: WPK, wemDatas: Buffer[]): void {
  try {
    wpk.write(path, wemDatas);
  } catch (error) {
    throw new Error(
      `Failed to write WPK: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_wpk(path: string, wpk: WPK, wemDatas: Buffer[]): void {
  writeWPK(path, wpk, wemDatas);
}

// ============================================================================
// INIBIN (Legacy Config) Format Writers
// ============================================================================

export function writeINIBIN(path: string, inibin: INIBIN): void {
  try {
    inibin.write(path);
  } catch (error) {
    throw new Error(
      `Failed to write INIBIN: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function write_inibin(path: string, inibin: INIBIN): void {
  writeINIBIN(path, inibin);
}
