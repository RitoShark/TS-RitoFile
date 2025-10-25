/**
 * Convenience functions for reading various file formats
 */

import { SKL } from '../formats/skl';
import { SKN } from '../formats/skn';
import { SO } from '../formats/so';
import { RST } from '../formats/rst';
import { TEX } from '../formats/tex';
// Import other formats as they're implemented

export function readSKL(path: string): SKL;
export function readSKL(buffer: Buffer): SKL;
export function readSKL(pathOrBuffer: string | Buffer): SKL {
  if (typeof pathOrBuffer === 'string') {
    return SKL.fromFile(pathOrBuffer);
  } else {
    return SKL.fromBuffer(pathOrBuffer);
  }
}

// Python-style convenience function
export function read_skl(path?: string, raw?: Buffer): SKL {
  const skl = new SKL();
  skl.read(path, raw);
  return skl;
}

export function readSKN(path: string): SKN;
export function readSKN(buffer: Buffer): SKN;
export function readSKN(pathOrBuffer: string | Buffer): SKN {
  if (typeof pathOrBuffer === 'string') {
    return SKN.fromFile(pathOrBuffer);
  } else {
    return SKN.fromBuffer(pathOrBuffer);
  }
}

// Python-style convenience function
export function read_skn(path?: string, raw?: Buffer): SKN {
  const skn = new SKN();
  skn.read(path, raw);
  return skn;
}

export function readRST(path: string, raw?: Buffer): RST {
  const rst = new RST();
  rst.read(path, raw);
  return rst;
}

export function readTEX(path: string, raw?: Buffer): TEX {
  const tex = new TEX();
  tex.read(path, raw);
  return tex;
}

// Python-style convenience function
export function read_tex(path?: string, raw?: Buffer): TEX {
  const tex = new TEX();
  tex.read(path, raw);
  return tex;
}

// SO convenience functions
export function read_sco(path?: string, raw?: Buffer): SO {
  const so = new SO();
  so.read_sco(path!, raw);
  return so;
}

export function read_scb(path?: string, raw?: Buffer): SO {
  const so = new SO();
  so.read_scb(path!, raw);
  return so;
}

import { BIN } from '../formats/bin';

// BIN convenience functions
export function readBIN(path: string): BIN;
export function readBIN(buffer: Buffer): BIN;
export function readBIN(pathOrBuffer: string | Buffer): BIN {
  if (typeof pathOrBuffer === 'string') {
    const bin = new BIN();
    bin.read(pathOrBuffer);
    return bin;
  } else {
    const bin = new BIN();
    bin.read(undefined, pathOrBuffer);
    return bin;
  }
}

// Python-style convenience function
export function read_bin(path?: string, raw?: Buffer): BIN {
  const bin = new BIN();
  bin.read(path, raw);
  return bin;
}

import { WAD } from '../formats/wad';

// WAD convenience functions
export function readWAD(path: string): WAD;
export function readWAD(buffer: Buffer): WAD;
export function readWAD(pathOrBuffer: string | Buffer): WAD {
  if (typeof pathOrBuffer === 'string') {
    const wad = new WAD();
    wad.read(pathOrBuffer);
    return wad;
  } else {
    const wad = new WAD();
    wad.read('', pathOrBuffer);
    return wad;
  }
}

// Python-style convenience function
export function read_wad(path?: string, raw?: Buffer | boolean): WAD {
  const wad = new WAD();
  wad.read(path!, raw);
  return wad;
}

import { ANM } from '../formats/anm';

// ANM convenience functions
export function readANM(path: string): ANM;
export function readANM(buffer: Buffer): ANM;
export function readANM(pathOrBuffer: string | Buffer): ANM {
  if (typeof pathOrBuffer === 'string') {
    const anm = new ANM();
    anm.read(pathOrBuffer);
    return anm;
  } else {
    const anm = new ANM();
    anm.read('', pathOrBuffer);
    return anm;
  }
}

// Python-style convenience function
export function read_anm(path?: string, raw?: Buffer | boolean): ANM {
  const anm = new ANM();
  anm.read(path!, raw);
  return anm;
}

import { MAPGEO } from '../formats/mapgeo';

// MAPGEO convenience functions
export function readMAPGEO(path: string): MAPGEO;
export function readMAPGEO(buffer: Buffer): MAPGEO;
export function readMAPGEO(pathOrBuffer: string | Buffer): MAPGEO {
  if (typeof pathOrBuffer === 'string') {
    const mapgeo = new MAPGEO();
    mapgeo.read(pathOrBuffer);
    return mapgeo;
  } else {
    const mapgeo = new MAPGEO();
    mapgeo.read('', pathOrBuffer);
    return mapgeo;
  }
}

// Python-style convenience function
export function read_mapgeo(path?: string, raw?: Buffer): MAPGEO {
  const mapgeo = new MAPGEO();
  mapgeo.read(path!, raw);
  return mapgeo;
}

import { BNK } from '../formats/bnk';

// BNK convenience functions
export function readBNK(path: string): BNK;
export function readBNK(buffer: Buffer): BNK;
export function readBNK(pathOrBuffer: string | Buffer): BNK {
  if (typeof pathOrBuffer === 'string') {
    const bnk = new BNK();
    bnk.read(pathOrBuffer);
    return bnk;
  } else {
    const bnk = new BNK();
    bnk.read('', pathOrBuffer);
    return bnk;
  }
}

// Python-style convenience function
export function read_bnk(path?: string, raw?: Buffer | boolean): BNK {
  const bnk = new BNK();
  bnk.read(path!, raw);
  return bnk;
}

import { WPK } from '../formats/wpk';

// WPK convenience functions
export function readWPK(path: string): WPK;
export function readWPK(buffer: Buffer): WPK;
export function readWPK(pathOrBuffer: string | Buffer): WPK {
  if (typeof pathOrBuffer === 'string') {
    const wpk = new WPK();
    wpk.read(pathOrBuffer);
    return wpk;
  } else {
    const wpk = new WPK();
    wpk.read('', pathOrBuffer);
    return wpk;
  }
}

// Python-style convenience function
export function read_wpk(path?: string, raw?: Buffer | boolean): WPK {
  const wpk = new WPK();
  wpk.read(path!, raw);
  return wpk;
}

import { INIBIN } from '../formats/inibin';

// INIBIN convenience functions
export function readINIBIN(path: string): INIBIN;
export function readINIBIN(buffer: Buffer): INIBIN;
export function readINIBIN(pathOrBuffer: string | Buffer): INIBIN {
  if (typeof pathOrBuffer === 'string') {
    const inibin = new INIBIN();
    inibin.read(pathOrBuffer);
    return inibin;
  } else {
    const inibin = new INIBIN();
    inibin.read(undefined, pathOrBuffer);
    return inibin;
  }
}

// Python-style convenience function
export function read_inibin(path?: string, raw?: Buffer): INIBIN {
  const inibin = new INIBIN();
  inibin.read(path, raw);
  return inibin;
}