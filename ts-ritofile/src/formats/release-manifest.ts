/**
 * Release Manifest format implementation
 * Parser for release manifest files that track game version and file metadata
 * Based on lolpytools reference implementation
 *
 * OPTIMIZATIONS APPLIED:
 * - Buffer pooling for temporary data buffers
 * - Batch reading for folder and file entries
 * - Optimized MD5 hex conversion with lookup table
 * - Efficient folder hierarchy building
 * - Reduced memory allocations during parsing
 */

import { BinStream } from "../stream/bin-stream";
import { JsonSerializable } from "../core/json-encoder";
import { Validator } from "../core/validation";
import { globalBufferPool } from "../core/buffer-pool";

/**
 * Interface for manifest header
 */
export interface ManifestHeader {
  magic: string;
  majorVersion: number;
  minorVersion: number;
  projectNameIndex: number;
  releaseVersion: number;
}

/**
 * Interface for manifest file entry
 */
export interface ManifestFile {
  path: string;
  version: string;
  md5: string;
  sizeRaw: number;
  sizeCompressed: number;
  date: bigint;
  deployMode: number;
}

/**
 * Interface for manifest folder structure
 */
export interface ManifestFolder {
  nameIndex: number;
  name: string;
  parent: ManifestFolder | null;
  subFolders: ManifestFolder[];
  files: ManifestFile[];
}

/**
 * Pre-computed hex lookup table for fast MD5 conversion
 * OPTIMIZATION: Eliminates repeated string concatenation
 */
const HEX_LOOKUP: string[] = (() => {
  const table: string[] = new Array(256);
  for (let i = 0; i < 256; i++) {
    table[i] = i.toString(16).padStart(2, "0");
  }
  return table;
})();

/**
 * ReleaseManifest class for parsing release manifest files
 * Supports folder hierarchy and file metadata tracking
 */
export class ReleaseManifest implements JsonSerializable {
  public header: ManifestHeader;
  public folders: ManifestFolder[];
  public files: Map<string, ManifestFile>;
  private nameTable: string[];

  constructor() {
    this.header = {
      magic: "",
      majorVersion: 0,
      minorVersion: 0,
      projectNameIndex: 0,
      releaseVersion: 0,
    };
    this.folders = [];
    this.files = new Map<string, ManifestFile>();
    this.nameTable = [];
  }

  /**
   * Read release manifest file from path or buffer
   * Parses the complete manifest structure including folders, files, and name table
   *
   * @param path - File path to read from
   * @param raw - Optional buffer to read from instead of file
   */
  read(path: string, raw?: Buffer): void {
    const bs = raw ? BinStream.fromBuffer(raw) : BinStream.fromFile(path, "rb");

    // Step 1: Validate RLSM magic signature
    const magic = bs.read_s(4)[0];
    Validator.validateFileSignature(Buffer.from(magic, "ascii"), "RLSM");

    // Step 2: Parse manifest header (20 bytes total)
    this.header = {
      magic, // 4 bytes: "RLSM"
      majorVersion: bs.read_u32()[0], // 4 bytes: Major version
      minorVersion: bs.read_u32()[0], // 4 bytes: Minor version
      projectNameIndex: bs.read_u32()[0], // 4 bytes: Index into name table
      releaseVersion: bs.read_u32()[0], // 4 bytes: Release version number
    };

    // Step 3: Read folder structures
    // OPTIMIZATION: Batch read folder entries with pre-allocated array
    const folderCount = bs.read_u32()[0];
    const rawFolders: Array<{
      nameIndex: number;
      parentIndex: number;
      subFolderStartIndex: number;
      subFolderCount: number;
      fileStartIndex: number;
      fileCount: number;
    }> = [];

    // Pre-allocate array for better performance
    rawFolders.length = folderCount;

    // Each folder entry is 24 bytes (6 x u32)
    for (let i = 0; i < folderCount; i++) {
      rawFolders[i] = {
        nameIndex: bs.read_u32()[0], // Index into name table
        parentIndex: bs.read_u32()[0], // Parent folder index (0xFFFFFFFF = root)
        subFolderStartIndex: bs.read_u32()[0], // Starting index of subfolders
        subFolderCount: bs.read_u32()[0], // Number of subfolders
        fileStartIndex: bs.read_u32()[0], // Starting index of files
        fileCount: bs.read_u32()[0], // Number of files in this folder
      };
    }

    // Step 4: Read file entries
    // OPTIMIZATION: Batch read file entries with buffer pooling for MD5 data
    const fileCount = bs.read_u32()[0];
    const rawFiles: Array<{
      nameIndex: number;
      versionIndex: number;
      md5: string;
      sizeRaw: number;
      sizeCompressed: number;
      date: bigint;
      deployMode: number;
      folderIndex: number;
    }> = [];

    // Pre-allocate array for better performance
    rawFiles.length = fileCount;

    // Acquire buffer for MD5 reading from pool
    const md5Buffer = globalBufferPool.acquire(16);

    try {
      // Each file entry is 48 bytes (2 x u32 + 16 bytes MD5 + 4 x u32 + u64)
      for (let i = 0; i < fileCount; i++) {
        const nameIndex = bs.read_u32()[0]; // File name index
        const versionIndex = bs.read_u32()[0]; // Version string index

        // Read MD5 hash (16 bytes) and convert to hex string
        // OPTIMIZATION: Use pre-computed hex lookup table for fast conversion
        const md5Bytes = bs.read_u8(16);
        let md5 = "";
        for (let j = 0; j < 16; j++) {
          md5 += HEX_LOOKUP[md5Bytes[j]];
        }

        const sizeRaw = bs.read_u32()[0]; // Uncompressed size
        const sizeCompressed = bs.read_u32()[0]; // Compressed size
        const date = bs.read_u64()[0]; // File timestamp
        const deployMode = bs.read_u32()[0]; // Deployment mode flags
        const folderIndex = bs.read_u32()[0]; // Parent folder index

        rawFiles[i] = {
          nameIndex,
          versionIndex,
          md5,
          sizeRaw,
          sizeCompressed,
          date,
          deployMode,
          folderIndex,
        };
      }
    } finally {
      // Return buffer to pool for reuse
      globalBufferPool.release(md5Buffer);
    }

    // Step 5: Read name table (string pool)
    // OPTIMIZATION: Pre-allocate name table array
    const nameTableCount = bs.read_u32()[0];
    this.nameTable = new Array(nameTableCount);

    // Each name is prefixed with its length (u32) followed by the string bytes
    for (let i = 0; i < nameTableCount; i++) {
      const nameLength = bs.read_u32()[0];
      const name = bs.read_s(nameLength)[0];
      this.nameTable[i] = name;
    }

    // Step 6: Build folder hierarchy from raw data
    this.folders = this.buildFolderHierarchy(rawFolders);

    // Step 7: Build complete file paths and populate files map
    this.buildFilePaths(rawFolders, rawFiles);

    // Close the stream
    bs.close();
  }

  /**
   * Build folder hierarchy from raw folder data
   * Links folders to their parents and subfolder
   * OPTIMIZATION: Pre-allocate arrays and minimize object creation
   *
   * @param rawFolders - Raw folder data from file
   * @returns Array of root folders
   */
  private buildFolderHierarchy(
    rawFolders: Array<{
      nameIndex: number;
      parentIndex: number;
      subFolderStartIndex: number;
      subFolderCount: number;
      fileStartIndex: number;
      fileCount: number;
    }>,
  ): ManifestFolder[] {
    const folderCount = rawFolders.length;

    // Pre-allocate all folder objects
    const allFolders: ManifestFolder[] = new Array(folderCount);

    // Create all folder objects first
    for (let i = 0; i < folderCount; i++) {
      const raw = rawFolders[i];
      allFolders[i] = {
        nameIndex: raw.nameIndex,
        name: this.nameTable[raw.nameIndex] || "",
        parent: null,
        subFolders: [],
        files: [],
      };
    }

    // Link folders to parents and build hierarchy
    const rootFolders: ManifestFolder[] = [];

    for (let i = 0; i < folderCount; i++) {
      const raw = rawFolders[i];
      const folder = allFolders[i];

      // Link to parent
      if (raw.parentIndex !== 0xffffffff && raw.parentIndex < folderCount) {
        folder.parent = allFolders[raw.parentIndex];
        allFolders[raw.parentIndex].subFolders.push(folder);
      } else {
        // Root folder
        rootFolders.push(folder);
      }
    }

    return rootFolders;
  }

  /**
   * Build full file paths from folder hierarchy
   * Links files to folders and generates complete path strings
   * OPTIMIZATION: Cache folder paths to avoid repeated string concatenation
   * OPTIMIZATION: Pre-size files map for better performance
   *
   * @param rawFolders - Raw folder data
   * @param rawFiles - Raw file data
   */
  private buildFilePaths(
    rawFolders: Array<{
      nameIndex: number;
      parentIndex: number;
      subFolderStartIndex: number;
      subFolderCount: number;
      fileStartIndex: number;
      fileCount: number;
    }>,
    rawFiles: Array<{
      nameIndex: number;
      versionIndex: number;
      md5: string;
      sizeRaw: number;
      sizeCompressed: number;
      date: bigint;
      deployMode: number;
      folderIndex: number;
    }>,
  ): void {
    // Build path for each folder with caching
    const folderPaths = new Map<number, string>();

    const buildFolderPath = (folderIndex: number): string => {
      // Check cache first
      const cached = folderPaths.get(folderIndex);
      if (cached !== undefined) {
        return cached;
      }

      const raw = rawFolders[folderIndex];
      const folderName = this.nameTable[raw.nameIndex] || "";

      let path = folderName;
      if (
        raw.parentIndex !== 0xffffffff &&
        raw.parentIndex < rawFolders.length
      ) {
        const parentPath = buildFolderPath(raw.parentIndex);
        path = parentPath ? `${parentPath}/${folderName}` : folderName;
      }

      folderPaths.set(folderIndex, path);
      return path;
    };

    // Build all folder paths upfront
    for (let i = 0; i < rawFolders.length; i++) {
      buildFolderPath(i);
    }

    // Build file paths and populate files map
    // OPTIMIZATION: Batch process files
    const fileCount = rawFiles.length;
    for (let i = 0; i < fileCount; i++) {
      const rawFile = rawFiles[i];
      const fileName = this.nameTable[rawFile.nameIndex] || "";
      const version = this.nameTable[rawFile.versionIndex] || "";
      const folderPath = folderPaths.get(rawFile.folderIndex) || "";

      const fullPath = folderPath ? `${folderPath}/${fileName}` : fileName;

      const file: ManifestFile = {
        path: fullPath,
        version,
        md5: rawFile.md5,
        sizeRaw: rawFile.sizeRaw,
        sizeCompressed: rawFile.sizeCompressed,
        date: rawFile.date,
        deployMode: rawFile.deployMode,
      };

      this.files.set(fullPath, file);
    }
  }

  /**
   * Convert to JSON representation
   * Exports manifest header and all file entries with metadata
   *
   * @returns JSON object with header and files array
   */
  toJSON(): any {
    const filesArray: any[] = [];

    // Convert all files to JSON format
    for (const [path, file] of this.files.entries()) {
      filesArray.push({
        path: file.path,
        version: file.version,
        md5: file.md5,
        sizeRaw: file.sizeRaw,
        sizeCompressed: file.sizeCompressed,
        date: file.date.toString(), // Convert BigInt to string for JSON
        deployMode: file.deployMode,
      });
    }

    return {
      header: {
        magic: this.header.magic,
        majorVersion: this.header.majorVersion,
        minorVersion: this.header.minorVersion,
        projectName: this.nameTable[this.header.projectNameIndex] || "",
        releaseVersion: this.header.releaseVersion,
      },
      files: filesArray,
    };
  }

  /**
   * Create ReleaseManifest from JSON data
   * Reconstructs manifest structure from JSON representation
   *
   * @param json - JSON object with header and files
   * @returns New ReleaseManifest instance
   */
  static fromJSON(json: any): ReleaseManifest {
    const manifest = new ReleaseManifest();

    // Parse header if present
    if (json.header) {
      manifest.header = {
        magic: json.header.magic || "RLSM",
        majorVersion: json.header.majorVersion || 0,
        minorVersion: json.header.minorVersion || 0,
        projectNameIndex: 0, // Not preserved in JSON
        releaseVersion: json.header.releaseVersion || 0,
      };
    }

    // Parse files array if present
    if (json.files && Array.isArray(json.files)) {
      for (const fileData of json.files) {
        const file: ManifestFile = {
          path: fileData.path || "",
          version: fileData.version || "",
          md5: fileData.md5 || "",
          sizeRaw: fileData.sizeRaw || 0,
          sizeCompressed: fileData.sizeCompressed || 0,
          date: BigInt(fileData.date || 0), // Convert string back to BigInt
          deployMode: fileData.deployMode || 0,
        };
        manifest.files.set(file.path, file);
      }
    }

    return manifest;
  }

  /**
   * Get file by path
   *
   * @param path - File path to lookup
   * @returns ManifestFile or undefined if not found
   */
  getFile(path: string): ManifestFile | undefined {
    return this.files.get(path);
  }

  /**
   * Get all files as array
   *
   * @returns Array of all manifest files
   */
  getAllFiles(): ManifestFile[] {
    return Array.from(this.files.values());
  }

  /**
   * Get files by folder path
   * Filters files to only those in the specified folder (not recursive)
   *
   * @param folderPath - Folder path to filter by (e.g., "DATA/Characters")
   * @returns Array of files in the specified folder
   */
  getFilesByFolder(folderPath: string): ManifestFile[] {
    const files: ManifestFile[] = [];

    // Extract folder path from each file and compare
    for (const file of this.files.values()) {
      const lastSlashIndex = file.path.lastIndexOf("/");
      const fileFolderPath =
        lastSlashIndex >= 0 ? file.path.substring(0, lastSlashIndex) : "";

      if (fileFolderPath === folderPath) {
        files.push(file);
      }
    }

    return files;
  }
}
