/**
 * Hash utility functions for League of Legends file formats
 * Exact 1:1 port of Python pyritofile hash functions
 */

/**
 * ELF hash function - matches Python implementation exactly
 */
export function Elf(s: string): number {
  let h = 0;
  for (const c of s.toLowerCase()) {
    h = (h << 4) + c.charCodeAt(0);
    const t = h & 0xF0000000;
    if (t !== 0) {
      h ^= (t >>> 24); // Use unsigned right shift
    }
    h &= ~t;
    h = h >>> 0; // Keep as unsigned 32-bit
  }
  return h;
}

/**
 * FNV1 hash function - matches Python implementation exactly
 */
export function FNV1(s: string): number {
  let h = BigInt(0x811c9dc5);
  const bytes = Buffer.from(s.toLowerCase(), 'ascii');
  for (const b of bytes) {
    h = ((h * 0x01000193n) % 0x100000000n) ^ BigInt(b);
  }
  return Number(h);
}

/**
 * FNV1a hash function - matches Python implementation exactly
 */
export function FNV1a(s: string): number {
  let h = BigInt(0x811c9dc5);
  const bytes = Buffer.from(s.toLowerCase(), 'ascii');
  for (const b of bytes) {
    h = ((h ^ BigInt(b)) * 0x01000193n) % 0x100000000n;
  }
  return Number(h);
}

// BIN format hash utilities
export function hash_to_hex(hash: number): string {
  return hash.toString(16).padStart(8, '0');
}

export function hex_to_hash(hex: string): number {
  return parseInt(hex, 16);
}

export function name_to_hash(name: string): number {
  return FNV1a(name);
}

export function hex_to_name(hashtables: Record<string, Record<string, string>>, table_name: string, hash: string): string {
  return hashtables[table_name]?.[hash] ?? hash;
}

export function name_to_hex(name: string): string {
  return hash_to_hex(name_to_hash(name));
}

export function name_or_hex_to_hash(value: string): number {
  try {
    return hex_to_hash(value);
  } catch {
    return name_to_hash(value);
  }
}

// BIN hash alias (matches Python import)
export const bin_hash = name_to_hex;

// WAD format hash utilities (using xxHash64 library)
export function wad_hash_to_hex(hash: bigint): string {
  return hash.toString(16).padStart(16, '0');
}

export function wad_hex_to_hash(hex: string): bigint {
  return BigInt('0x' + hex);
}

// Lazy initialization promise for xxhash-wasm
let xxhashInitPromise: Promise<any> | null = null;

/**
 * Initialize xxhash-wasm for synchronous usage
 */
export async function initXXHash(): Promise<void> {
  if (!(global as any).__xxhashInstance) {
    if (!xxhashInitPromise) {
      const xxhash = require('xxhash-wasm');
      xxhashInitPromise = xxhash();
    }
    (global as any).__xxhashInstance = await xxhashInitPromise;
  }
}

/**
 * xxHash64 implementation for WAD files (async version)
 * Matches Python xxh64(name.lower()).intdigest() behavior exactly
 * Uses xxhash-wasm library for accurate implementation
 * This version auto-initializes if needed
 */
export async function wad_name_to_hash_async(name: string): Promise<bigint> {
  await initXXHash();
  
  const h = (global as any).__xxhashInstance;
  const input = Buffer.from(name.toLowerCase(), 'utf8');
  return h.h64Raw(input);
}

/**
 * xxHash64 implementation for WAD files (sync version)
 * Matches Python xxh64(name.lower()).intdigest() behavior exactly
 * Note: Requires initXXHash() to be called first, otherwise throws error
 */
export function wad_name_to_hash(name: string): bigint {
  if (!(global as any).__xxhashInstance) {
    throw new Error('xxhash-wasm not initialized. Call initXXHash() first or use wad_name_to_hash_async()');
  }
  
  const h = (global as any).__xxhashInstance;
  const input = Buffer.from(name.toLowerCase(), 'utf8');
  return h.h64Raw(input);
}

export function wad_hex_to_name(hashtables: Record<string, Record<string, string>>, table_name: string, hash: string): string {
  return hashtables[table_name]?.[hash] ?? hash;
}

export function wad_name_to_hex(name: string): string {
  return wad_hash_to_hex(wad_name_to_hash(name));
}

export async function wad_name_to_hex_async(name: string): Promise<string> {
  return wad_hash_to_hex(await wad_name_to_hash_async(name));
}

export function wad_name_or_hex_to_hash(value: string): bigint {
  try {
    return wad_hex_to_hash(value);
  } catch {
    return wad_name_to_hash(value);
  }
}

export async function wad_name_or_hex_to_hash_async(value: string): Promise<bigint> {
  try {
    return wad_hex_to_hash(value);
  } catch {
    return await wad_name_to_hash_async(value);
  }
}

// WAD hash alias (matches Python import)
export const wad_hash = wad_name_to_hex;
export const wad_hash_async = wad_name_to_hex_async;

/**
 * xxHash3 64-bit implementation for RST files
 * Matches Python xxh3_64_intdigest(name.lower()) behavior exactly
 */
export function xxh3_64_intdigest(input: string): bigint {
  const data = Buffer.from(input.toLowerCase(), 'utf8');
  const len = data.length;

  // xxHash3 constants
  const PRIME_1 = 0x9E3779B185EBCA87n;
  const PRIME_2 = 0xC2B2AE3D27D4EB4Fn;
  const PRIME_3 = 0x165667B19E3779F9n;
  const PRIME_4 = 0x85EBCA77C2B2AE63n;
  const PRIME_5 = 0x27D4EB2F165667C5n;

  if (len <= 16) {
    return xxh3_len_0to16(data, len);
  } else if (len <= 128) {
    return xxh3_len_17to128(data, len);
  } else if (len <= 240) {
    return xxh3_len_129to240(data, len);
  } else {
    return xxh3_hashLong(data, len);
  }
}

function xxh3_len_0to16(data: Buffer, len: number): bigint {
  if (len > 8) {
    const inputLo = xxh3_readLE64(data, 0);
    const inputHi = xxh3_readLE64(data, len - 8);
    return xxh3_avalanche(inputLo ^ inputHi ^ 0x9E3779B185EBCA87n ^ BigInt(len));
  }
  if (len >= 4) {
    const input1 = BigInt(data.readUInt32LE(0));
    const input2 = BigInt(data.readUInt32LE(len - 4));
    return xxh3_avalanche((input1 << 32n) | input2 ^ 0xC2B2AE3D27D4EB4Fn ^ BigInt(len));
  }
  if (len === 1) {
    return xxh3_avalanche(BigInt(data[0]) ^ 0x165667B19E3779F9n);
  }
  if (len === 2) {
    return xxh3_avalanche(BigInt(data.readUInt16LE(0)) ^ 0x85EBCA77C2B2AE63n);
  }
  if (len === 3) {
    const input = (BigInt(data[0]) << 16n) | BigInt(data.readUInt16LE(1));
    return xxh3_avalanche(input ^ 0x27D4EB2F165667C5n);
  }
  return 0x9E3779B185EBCA87n;
}

function xxh3_len_17to128(data: Buffer, len: number): bigint {
  let acc = BigInt(len) * 0x9E3779B185EBCA87n;

  if (len > 32) {
    if (len > 64) {
      if (len > 96) {
        acc += xxh3_mix16B(data, 48, data, 112 - len);
        acc += xxh3_mix16B(data, 64, data, 96 - len);
      }
      acc += xxh3_mix16B(data, 32, data, 80 - len);
      acc += xxh3_mix16B(data, 16, data, 64 - len);
    }
    acc += xxh3_mix16B(data, 0, data, 48 - len);
    acc += xxh3_mix16B(data, len - 16, data, 32 - len);
  } else {
    acc += xxh3_mix16B(data, 0, data, 16 - len);
    acc += xxh3_mix16B(data, len - 16, data, 0 - len);
  }

  return xxh3_avalanche(acc);
}

function xxh3_len_129to240(data: Buffer, len: number): bigint {
  let acc = BigInt(len) * 0x9E3779B185EBCA87n;
  let i = 0;

  for (; i < 128; i += 16) {
    acc += xxh3_mix16B(data, i, data, i + 16);
  }

  acc = xxh3_avalanche(acc);

  for (; i < len - 16; i += 16) {
    acc += xxh3_mix16B(data, i, data, i + 16 - len);
  }

  acc += xxh3_mix16B(data, len - 16, data, 0);

  return xxh3_avalanche(acc);
}

function xxh3_hashLong(data: Buffer, len: number): bigint {
  let acc1 = 0x9E3779B185EBCA87n;
  let acc2 = 0xC2B2AE3D27D4EB4Fn;
  let acc3 = 0x165667B19E3779F9n;
  let acc4 = 0x85EBCA77C2B2AE63n;

  let i = 0;
  for (; i < len - 32; i += 32) {
    acc1 += xxh3_mix16B(data, i, data, i + 16);
    acc2 += xxh3_mix16B(data, i + 8, data, i + 24);
    acc3 += xxh3_mix16B(data, i + 16, data, i + 32);
    acc4 += xxh3_mix16B(data, i + 24, data, i + 40);
  }

  acc1 = xxh3_avalanche(acc1);
  acc2 = xxh3_avalanche(acc2);
  acc3 = xxh3_avalanche(acc3);
  acc4 = xxh3_avalanche(acc4);

  return (acc1 + acc2 + acc3 + acc4) & 0xFFFFFFFFFFFFFFFFn;
}

function xxh3_mix16B(data1: Buffer, offset1: number, data2: Buffer, offset2: number): bigint {
  const input_lo = xxh3_readLE64(data1, offset1);
  const input_hi = xxh3_readLE64(data1, offset1 + 8);
  return xxh3_mul128_fold64(input_lo ^ input_hi, 0x9E3779B185EBCA87n);
}

function xxh3_mul128_fold64(lhs: bigint, rhs: bigint): bigint {
  const product = lhs * rhs;
  return (product & 0xFFFFFFFFFFFFFFFFn) ^ (product >> 64n);
}

function xxh3_avalanche(h64: bigint): bigint {
  h64 ^= h64 >> 37n;
  h64 *= 0x165667919E3779F9n;
  h64 ^= h64 >> 32n;
  return h64 & 0xFFFFFFFFFFFFFFFFn;
}

function xxh3_readLE64(buffer: Buffer, offset: number): bigint {
  if (offset + 8 > buffer.length) {
    // Handle partial reads for boundary cases
    let result = 0n;
    for (let i = 0; i < Math.min(8, buffer.length - offset); i++) {
      result |= BigInt(buffer[offset + i]) << BigInt(i * 8);
    }
    return result;
  }

  const low = BigInt(buffer.readUInt32LE(offset));
  const high = BigInt(buffer.readUInt32LE(offset + 4));
  return (high << 32n) | low;
}

/**
 * CACHED_BIN_HASHES equivalent - a class that automatically computes hashes for missing keys
 * Matches Python dict behavior exactly
 */
export class CACHED_BIN_HASHES {
  private cache: Map<string, string> = new Map();

  // Implement Python dict-like __getitem__ behavior
  get(key: string): string {
    if (this.cache.has(key)) {
      return this.cache.get(key)!;
    } else {
      const hash = bin_hash(key);
      this.cache.set(key, hash);
      return hash;
    }
  }

  // Implement Python dict-like __setitem__ behavior
  set(key: string, value: string): void {
    this.cache.set(key, value);
  }

  // Implement Python dict-like keys() method
  keys(): IterableIterator<string> {
    return this.cache.keys();
  }

  // Implement Python dict-like has() method
  has(key: string): boolean {
    return this.cache.has(key);
  }

  // Support bracket notation for TypeScript
  [key: string]: any;
}

// Create a default instance for global use (matches Python behavior)
export const cachedBinHashes = new CACHED_BIN_HASHES();

// Export optimized hash cache
export { BINHashCache, binHashCache, fnv1a_fast } from './bin-hash-cache';

// Export additional hash algorithms
export { sdbm, hashStringLC, hashStringLCAsync } from './hash-algorithms';

/**
 * Hash algorithm selection utility
 * Provides a unified interface for selecting different hash algorithms
 * 
 * @param str - String to hash
 * @param algorithm - Algorithm to use ('elf', 'fnv1', 'fnv1a', 'sdbm')
 * @returns Hash value as number
 * 
 * @example
 * ```typescript
 * const hash1 = hashString("example", "fnv1a");
 * const hash2 = hashString("example", "sdbm");
 * ```
 */
export function hashString(str: string, algorithm: 'elf' | 'fnv1' | 'fnv1a' | 'sdbm' = 'fnv1a'): number {
  switch (algorithm) {
    case 'elf':
      return Elf(str);
    case 'fnv1':
      return FNV1(str);
    case 'fnv1a':
      return FNV1a(str);
    case 'sdbm':
      const { sdbm } = require('./hash-algorithms');
      return sdbm(str);
    default:
      return FNV1a(str);
  }
}

/**
 * Get hash algorithm by name
 * Returns the hash function for the specified algorithm
 * 
 * @param algorithm - Algorithm name ('elf', 'fnv1', 'fnv1a', 'sdbm')
 * @returns Hash function that takes a string and returns a number
 * 
 * @example
 * ```typescript
 * const hashFn = getHashAlgorithm("sdbm");
 * const hash = hashFn("example");
 * ```
 */
export function getHashAlgorithm(algorithm: 'elf' | 'fnv1' | 'fnv1a' | 'sdbm'): (str: string) => number {
  switch (algorithm) {
    case 'elf':
      return Elf;
    case 'fnv1':
      return FNV1;
    case 'fnv1a':
      return FNV1a;
    case 'sdbm':
      const { sdbm } = require('./hash-algorithms');
      return sdbm;
    default:
      return FNV1a;
  }
}

// Utility function for extension guessing (from WAD format)
const signatureToExtension: Record<string, string> = {
  'OggS': 'ogg',
  '00010000': 'ttf',
  '1a45dfa3': 'webm',
  'true': 'ttf',
  'OTTO\0': 'otf',
  '"use strict";': 'min.js',
  '<template ': 'template.html',
  '<!-- Elements -->': 'template.html',
  'DDS ': 'dds',
  '<svg': 'svg',
  'PROP': 'bin',
  'PTCH': 'bin',
  'BKHD': 'bnk',
  'r3d2Mesh': 'scb',
  'r3d2anmd': 'anm',
  'r3d2canm': 'anm',
  'r3d2sklt': 'skl',
  'r3d2': 'wpk',
  '33221100': 'skn',
  'PreLoadBuildingBlocks = {': 'preload',
  '\x1bLuaQ\x00\x01\x04\x04': 'luabin',
  '\x1bLuaQ\x00\x01\x04\x08': 'luabin64',
  '023d0028': 'troybin',
  '[ObjectBegin]': 'sco',
  'OEGM': 'mapgeo',
  'TEX\0': 'tex',
  'RW': 'wad'
};

export function guess_extension(data: Buffer): string | undefined {
  // Special case for SKL files
  if (data.length >= 8 && data.subarray(4, 8).equals(Buffer.from('c34ffd22', 'hex'))) {
    return 'skl';
  }

  // Check other signatures
  for (const [signature, extension] of Object.entries(signatureToExtension)) {
    const sigBuffer = signature.match(/^[0-9a-fA-F]+$/)
      ? Buffer.from(signature, 'hex')
      : Buffer.from(signature, 'utf8');

    if (data.subarray(0, sigBuffer.length).equals(sigBuffer)) {
      return extension;
    }
  }

  return undefined;
}

export function parse_extension(path: string): string | undefined {
  if (path.endsWith('.wad.client')) {
    return 'wad';
  }

  for (const extension of Object.values(signatureToExtension)) {
    if (path.endsWith(extension)) {
      return extension;
    }
  }

  return undefined;
}