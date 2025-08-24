/**
 * Convenience functions for writing various file formats
 */

import { SKL } from '../formats/skl';
import { SKN } from '../formats/skn';
import { SO } from '../formats/so';
import { ANM } from '../formats/anm';
import { MAPGEO } from '../formats/mapgeo';
import { BIN } from '../formats/bin';
import { BNK } from '../formats/bnk';
import { WPK } from '../formats/wpk';
import { TEX } from '../formats/tex';
import { WAD } from '../formats/wad';
import { RST } from '../formats/rst';
import { writeJson, toJson } from './json-encoder';

// Type union for supported formats
type SupportedFormat = SKL | SKN | SO | ANM | MAPGEO | BIN | BNK | WPK | TEX | WAD | RST;

export function writeSKL(path: string, skl: SKL): void {
  skl.write(path);
}

// Python-style convenience function
export function write_skl(path: string, skl: SKL): void {
  skl.write(path);
}

export function writeSKN(path: string, skn: SKN): void {
  skn.write(path);
}

// Python-style convenience function
export function write_skn(path: string, skn: SKN): void {
  skn.write(path);
}

export function writeRST(path: string, rst: RST): void {
  rst.write(path);
}

export function writeTEX(path: string, tex: TEX): void {
  tex.write(path);
}

// JSON writing functions matching Python API
export function write_json(path: string, obj: SupportedFormat): void {
  writeJson(path, obj);
}

export function to_json(obj: SupportedFormat): string {
  return toJson(obj);
}

// Python-style convenience functions
export function read_rst(path: string, raw?: Buffer): RST {
  const rst = new RST();
  rst.read(path, raw);
  return rst;
}

export function write_rst(path: string, rst: RST): void {
  rst.write(path);
}

export function write_tex(path: string, tex: TEX): void {
  tex.write(path);
}

// SO convenience functions
export function write_sco(path: string, so: SO): void {
  so.write_sco(path);
}

export function write_scb(path: string, so: SO): void {
  so.write_scb(path);
}

// BIN convenience functions
export function writeBIN(path: string, bin: BIN): void {
  bin.write(path);
}

// Python-style convenience function
export function write_bin(path: string, bin: BIN): void {
  bin.write(path);
}

// WAD convenience functions
export function writeWAD(path: string, wad: WAD): void {
  wad.write(path);
}

// Python-style convenience function
export function write_wad(path: string, wad: WAD): void {
  wad.write(path);
}

// ANM convenience functions
export function writeANM(path: string, anm: ANM): void {
  anm.write(path);
}

// Python-style convenience function
export function write_anm(path: string, anm: ANM): void {
  anm.write(path);
}

// MAPGEO convenience functions
export function writeMAPGEO(path: string, mapgeo: MAPGEO, version: number): void {
  mapgeo.write(path, version);
}

// Python-style convenience function
export function write_mapgeo(path: string, mapgeo: MAPGEO, version: number): void {
  mapgeo.write(path, version);
}

// BNK convenience functions
export function writeBNK(path: string, bnk: BNK, wemDatas: Buffer[]): void {
  bnk.write(path, wemDatas);
}

// Python-style convenience function
export function write_bnk(path: string, bnk: BNK, wemDatas: Buffer[]): void {
  bnk.write(path, wemDatas);
}

// WPK convenience functions
export function writeWPK(path: string, wpk: WPK, wemDatas: Buffer[]): void {
  wpk.write(path, wemDatas);
}

// Python-style convenience function
export function write_wpk(path: string, wpk: WPK, wemDatas: Buffer[]): void {
  wpk.write(path, wemDatas);
}