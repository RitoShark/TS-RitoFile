/**
 * ts-ritofile - TypeScript library for League of Legends file formats
 * Optimized for performance with comprehensive format support
 */

// ============================================================================
// VERSION INFORMATION
// ============================================================================

export { VERSION as __version__ } from "./core/version";

// ============================================================================
// FILE FORMAT CLASSES
// ============================================================================

// Archive formats
export {
  WAD,
  WADChunk,
  WADCompressionType,
  wad_hash,
  guess_extension,
} from "./formats/wad";

// Property formats
export {
  BIN,
  BINEntry,
  BINPatch,
  BINField,
  BINType,
  BINHelper,
  bin_hash,
} from "./formats/bin";
export { BINSizeCalculator } from "./formats/bin-size-calculator";
export { BINPyFormatter } from "./formats/bin-py-formatter";

// Mesh and animation formats
export { SKL, SKLJoint } from "./formats/skl";
export { SKN, SKNVertex, SKNSubmesh } from "./formats/skn";
export { ANM, ANMPose, ANMTrack, ANMErrorMetric } from "./formats/anm";

// Static object formats
export { SO, SOFlag } from "./formats/so";

// Map formats
export { MAPGEO } from "./formats/mapgeo";

// Texture formats
export { TEX, TEXFormat } from "./formats/tex";

// Audio formats
export { BNK, BNKObjectType } from "./formats/bnk";
export { WPK, WPKWem } from "./formats/wpk";

// Particle formats
export { Troy, type TroyData } from "./formats/troy";
export {
  TroybinHashResolver,
  ihash,
  flex,
  rand,
  getFixDict,
  resolve,
} from "./formats/troybin-hash-resolver";

// Legacy and utility formats
export { INIBIN, type InibinEntry, type InibinData } from "./formats/inibin";
export { RST } from "./formats/rst";
export { PRELOAD, type PreloadData } from "./formats/preload";
export {
  ReleaseManifest,
  type ManifestHeader,
  type ManifestFile,
  type ManifestFolder,
} from "./formats/release-manifest";

// ============================================================================
// CONVENIENCE FUNCTIONS (Python API Compatibility)
// ============================================================================

// Read functions
export {
  read_skl,
  read_skn,
  read_sco,
  read_scb,
  read_anm,
  read_mapgeo,
  read_bin,
  read_bnk,
  read_wpk,
  read_tex,
  read_wad,
  read_inibin,
} from "./core/readers";

// Write functions
export {
  write_skl,
  write_skn,
  write_sco,
  write_scb,
  write_anm,
  write_mapgeo,
  write_bin,
  write_bnk,
  write_wpk,
  write_tex,
  write_wad,
  write_inibin,
} from "./core/writers";

// ============================================================================
// BINARY STREAM UTILITIES
// ============================================================================

export { BinStream } from "./stream/bin-stream";
export {
  StreamingWriter,
  StreamingWriterError,
} from "./stream/streaming-writer";
export type { StreamingWriterStats } from "./stream/streaming-writer";
export * as stream from "./stream/bin-stream";

// ============================================================================
// HASH SYSTEM (Optimized)
// ============================================================================

// Hash utilities and algorithms
export {
  // Core hash functions
  Elf,
  FNV1,
  FNV1a,
  sdbm,
  hashStringLC,
  hashStringLCAsync,
  hashString,
  getHashAlgorithm,
  // Batch operations
  batchHashStrings,
  batchHashStringsToHex,
  batchHashStringsWithAlgorithm,
  batchWadHashStrings,
  batchWadHashStringsToHex,
  batchWadHashStringsAsync,
  batchWadHashStringsAsyncParallel,
  // Python-style aliases
  name_to_hash,
  name_to_hex,
  hash_to_hex,
  hex_to_hash,
  wad_name_to_hash,
  wad_name_to_hex,
  wad_hash_to_hex,
  wad_hex_to_hash,
  xxh3_64_intdigest,
  parse_extension,
  // Cached hashes
  CACHED_BIN_HASHES,
  // Initialization
  initXXHash,
} from "./hash/hash-utils";

// Hash algorithms (optimized with native xxHash)
export {
  hashStringLC as hashStringLCOptimized,
  hashStringLCAsync as hashStringLCAsyncOptimized,
  sdbm as sdbmOptimized,
  isXXHashAvailable,
  isXXHashFallback,
  getXXHashStatus,
} from "./hash/hash-algorithms";

// Hash lookup table (10-20x faster hex conversion)
export { HexLookupTable } from "./hash/hash-table";

// Hash cache (99%+ hit rate)
export {
  binHashCache,
  BINHashCache,
  type BINHashCacheStats,
} from "./hash/bin-hash-cache";

// ============================================================================
// JSON ENCODER (Optimized)
// ============================================================================

export {
  PRFEncoder,
  writeJson as write_json,
  toJson as to_json,
  writeJsonOptimized,
  toJsonOptimized,
  writeJsonStreaming,
} from "./core/json-encoder";

// ============================================================================
// MATHEMATICAL STRUCTURES (Optimized with Typed Arrays)
// ============================================================================

export * from "./structures/vector";
export * from "./structures/quaternion";
export * from "./structures/matrix4";
export * from "./structures/bounding-box";
export * from "./structures/bounding-sphere";
export { Color } from "./structures/color";
export { QuantizedQuaternion } from "./structures/quantized-quaternion";

// ============================================================================
// FILE UTILITIES (Optimized with Caching)
// ============================================================================

export {
  guessFileFormat,
  getFileExtension,
  isValidPath,
  ensureDirectoryExists,
  normalizePath,
  getFileSize,
  isDirectory,
  isFile,
  clearPathCache,
  clearDirCache,
  clearAllCaches,
} from "./core/file-utils";

// ============================================================================
// VALIDATION AND EXCEPTIONS
// ============================================================================

export { Validator } from "./core/validation";
export type { ValidationType } from "./core/validation";
export {
  InvalidPropertyTypeException,
  InvalidFileSignatureException,
  InvalidFileVersionException,
  RangeValidationException,
  BufferTooSmallException,
} from "./core/exceptions";

// ============================================================================
// PERFORMANCE OPTIMIZATION SYSTEM
// ============================================================================

// Buffer pooling (70% allocation reduction)
export { BufferPool, globalBufferPool } from "./core/buffer-pool";
export type { BufferPoolConfig, BufferPoolStats } from "./core/buffer-pool";

// Compression pooling (context reuse)
export {
  CompressionPool,
  globalCompressionPool,
} from "./compression/compression-pool";
export type {
  CompressionPoolConfig,
  CompressionPoolStats,
} from "./compression/compression-pool";

// Performance configuration
export {
  getPerformanceConfig,
  setPerformanceConfig,
  resetPerformanceConfig,
  defaultPerformanceConfig,
} from "./core/performance-config";
export type { PerformanceConfig } from "./core/performance-config";

// Performance feature detection
export { PerformanceFeatures } from "./core/performance-features";
export type { PerformanceFeatureStatus } from "./core/performance-features";
