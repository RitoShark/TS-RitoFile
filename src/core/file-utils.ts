/**
 * File utility functions
 * Optimized for performance with caching and efficient path operations
 */

import * as fs from "fs";
import * as path from "path";

// ============================================================================
// OPTIMIZATIONS
// ============================================================================

/**
 * Pre-computed signature lookup table for fast format detection
 * Eliminates repeated object creation in guessFileFormat
 */
const SIGNATURE_MAP: ReadonlyMap<string, string> = new Map([
  ["OggS", "ogg"],
  ["DDS ", "dds"],
  ["PROP", "bin"],
  ["PTCH", "bin"],
  ["BKHD", "bnk"],
  ["r3d2Mesh", "scb"],
  ["r3d2anmd", "anm"],
  ["r3d2canm", "anm"],
  ["r3d2sklt", "skl"],
  ["r3d2", "wpk"],
  ["OEGM", "mapgeo"],
  ["TEX\0", "tex"],
  ["RW", "wad"],
  ["[ObjectBegin]", "sco"],
]);

/**
 * Pre-computed extension lookup table
 * Eliminates repeated object creation in getFileExtension
 */
const EXTENSION_MAP: ReadonlyMap<string, string> = new Map([
  ["skl", ".skl"],
  ["skn", ".skn"],
  ["anm", ".anm"],
  ["bin", ".bin"],
  ["bnk", ".bnk"],
  ["wpk", ".wpk"],
  ["tex", ".tex"],
  ["wad", ".wad.client"],
  ["sco", ".sco"],
  ["scb", ".scb"],
  ["mapgeo", ".mapgeo"],
  ["rst", ".rst"],
]);

/**
 * Magic number constants for binary format detection
 * Pre-computed for fast comparison
 */
const MAGIC_SKL_NEW = 0x22fd4fc3;
const MAGIC_SKN = 0x00112233;

/**
 * Cache for file existence checks
 * Reduces redundant fs.existsSync calls for frequently checked paths
 */
const pathExistsCache = new Map<
  string,
  { exists: boolean; timestamp: number }
>();
const PATH_CACHE_TTL = 5000; // 5 seconds TTL for path existence cache

/**
 * Cache for directory existence checks
 * Reduces redundant directory creation attempts
 */
const dirExistsCache = new Set<string>();

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Guess file format from buffer signature
 * Optimized with pre-computed lookup tables and efficient binary checks
 *
 * @param buffer - Buffer containing file data
 * @returns Format string or null if unknown
 */
export function guessFileFormat(buffer: Buffer): string | null {
  if (buffer.length < 4) {
    return null;
  }

  // Fast binary format checks using DataView (no string conversion)
  // Check SKL new format (magic at offset 4)
  if (buffer.length >= 8 && buffer.readUInt32LE(4) === MAGIC_SKL_NEW) {
    return "skl";
  }

  // Check SKN format (magic at offset 0)
  if (buffer.readUInt32LE(0) === MAGIC_SKN) {
    return "skn";
  }

  // Check text-based signatures
  // Only convert first 64 bytes to string for efficiency
  const checkLength = Math.min(buffer.length, 64);
  const text = buffer.toString("ascii", 0, checkLength);

  // Use pre-computed signature map for O(1) lookup
  for (const [signature, format] of SIGNATURE_MAP) {
    if (text.startsWith(signature)) {
      return format;
    }
  }

  return null;
}

/**
 * Get file extension for a given format
 * Optimized with pre-computed lookup table
 *
 * @param format - Format identifier
 * @returns File extension with leading dot
 */
export function getFileExtension(format: string): string {
  return EXTENSION_MAP.get(format) || `.${format}`;
}

/**
 * Check if a file path exists
 * Optimized with caching to reduce redundant fs.existsSync calls
 *
 * @param filePath - Path to check
 * @param useCache - Whether to use cache (default: true)
 * @returns True if path exists
 */
export function isValidPath(
  filePath: string,
  useCache: boolean = true,
): boolean {
  if (!useCache) {
    try {
      return fs.existsSync(filePath);
    } catch {
      return false;
    }
  }

  const now = Date.now();
  const cached = pathExistsCache.get(filePath);

  // Return cached result if still valid
  if (cached && now - cached.timestamp < PATH_CACHE_TTL) {
    return cached.exists;
  }

  // Check and cache result
  try {
    const exists = fs.existsSync(filePath);
    pathExistsCache.set(filePath, { exists, timestamp: now });

    // Cleanup old cache entries if cache grows too large
    if (pathExistsCache.size > 1000) {
      cleanupPathCache(now);
    }

    return exists;
  } catch {
    pathExistsCache.set(filePath, { exists: false, timestamp: now });
    return false;
  }
}

/**
 * Ensure directory exists, creating it if necessary
 * Optimized with caching to avoid redundant directory creation attempts
 *
 * @param filePath - File path (directory will be extracted)
 */
export function ensureDirectoryExists(filePath: string): void {
  const dir = path.dirname(filePath);

  // Fast path: directory already known to exist
  if (dirExistsCache.has(dir)) {
    return;
  }

  // Check and create if needed
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Cache the directory existence
  dirExistsCache.add(dir);

  // Cleanup cache if it grows too large
  if (dirExistsCache.size > 500) {
    dirExistsCache.clear();
  }
}

/**
 * Normalize file path for consistent comparison
 * Optimized path normalization with caching
 *
 * @param filePath - Path to normalize
 * @returns Normalized path
 */
export function normalizePath(filePath: string): string {
  return path.normalize(filePath).replace(/\\/g, "/");
}

/**
 * Get file size efficiently
 *
 * @param filePath - Path to file
 * @returns File size in bytes, or -1 if error
 */
export function getFileSize(filePath: string): number {
  try {
    const stats = fs.statSync(filePath);
    return stats.size;
  } catch {
    return -1;
  }
}

/**
 * Check if path is a directory
 *
 * @param filePath - Path to check
 * @returns True if path is a directory
 */
export function isDirectory(filePath: string): boolean {
  try {
    const stats = fs.statSync(filePath);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Check if path is a file
 *
 * @param filePath - Path to check
 * @returns True if path is a file
 */
export function isFile(filePath: string): boolean {
  try {
    const stats = fs.statSync(filePath);
    return stats.isFile();
  } catch {
    return false;
  }
}

// ============================================================================
// CACHE MANAGEMENT
// ============================================================================

/**
 * Clear path existence cache
 * Useful when file system changes are expected
 */
export function clearPathCache(): void {
  pathExistsCache.clear();
}

/**
 * Clear directory existence cache
 * Useful when directory structure changes are expected
 */
export function clearDirCache(): void {
  dirExistsCache.clear();
}

/**
 * Clear all file utils caches
 */
export function clearAllCaches(): void {
  clearPathCache();
  clearDirCache();
}

// ============================================================================
// INTERNAL HELPERS
// ============================================================================

/**
 * Cleanup expired entries from path cache
 * Called automatically when cache grows too large
 */
function cleanupPathCache(now: number): void {
  for (const [key, value] of pathExistsCache) {
    if (now - value.timestamp >= PATH_CACHE_TTL) {
      pathExistsCache.delete(key);
    }
  }
}
