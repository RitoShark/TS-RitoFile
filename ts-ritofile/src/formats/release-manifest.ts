/**
 * Release Manifest format implementation
 * Parser for release manifest files that track game version and file metadata
 * Based on lolpytools reference implementation
 */

import { BinStream } from '../stream/bin-stream';
import { JsonSerializable } from '../core/json-encoder';
import { Validator } from '../core/validation';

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
      magic: '',
      majorVersion: 0,
      minorVersion: 0,
      projectNameIndex: 0,
      releaseVersion: 0
    };
    this.folders = [];
    this.files = new Map<string, ManifestFile>();
    this.nameTable = [];
  }

  /**
   * Read release manifest file from path or buffer
   * 
   * @param path - File path to read from
   * @param raw - Optional buffer to read from instead of file
   */
  read(path: string, raw?: Buffer): void {
    const bs = raw ? BinStream.fromBuffer(raw) : BinStream.fromFile(path, 'rb');

    // Validate RLSM magic signature
    const magic = bs.read_s(4)[0];
    Validator.validateFileSignature(Buffer.from(magic, 'ascii'), 'RLSM');

    // Parse header
    this.header = {
      magic,
      majorVersion: bs.read_u32()[0],
      minorVersion: bs.read_u32()[0],
      projectNameIndex: bs.read_u32()[0],
      releaseVersion: bs.read_u32()[0]
    };

    // Read folder count and folder structures
    const folderCount = bs.read_u32()[0];
    const rawFolders: Array<{
      nameIndex: number;
      parentIndex: number;
      subFolderStartIndex: number;
      subFolderCount: number;
      fileStartIndex: number;
      fileCount: number;
    }> = [];

    for (let i = 0; i < folderCount; i++) {
      rawFolders.push({
        nameIndex: bs.read_u32()[0],
        parentIndex: bs.read_u32()[0],
        subFolderStartIndex: bs.read_u32()[0],
        subFolderCount: bs.read_u32()[0],
        fileStartIndex: bs.read_u32()[0],
        fileCount: bs.read_u32()[0]
      });
    }

    // Read file count and file entries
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

    for (let i = 0; i < fileCount; i++) {
      const nameIndex = bs.read_u32()[0];
      const versionIndex = bs.read_u32()[0];
      
      // Read MD5 hash (16 bytes)
      const md5Bytes = bs.read_u8(16);
      const md5 = md5Bytes.map(b => b.toString(16).padStart(2, '0')).join('');
      
      const sizeRaw = bs.read_u32()[0];
      const sizeCompressed = bs.read_u32()[0];
      const date = bs.read_u64()[0];
      const deployMode = bs.read_u32()[0];
      const folderIndex = bs.read_u32()[0];

      rawFiles.push({
        nameIndex,
        versionIndex,
        md5,
        sizeRaw,
        sizeCompressed,
        date,
        deployMode,
        folderIndex
      });
    }

    // Read name table
    const nameTableCount = bs.read_u32()[0];
    this.nameTable = [];
    
    for (let i = 0; i < nameTableCount; i++) {
      const nameLength = bs.read_u32()[0];
      const name = bs.read_s(nameLength)[0];
      this.nameTable.push(name);
    }

    // Build folder hierarchy
    this.folders = this.buildFolderHierarchy(rawFolders);

    // Build file paths and populate files map
    this.buildFilePaths(rawFolders, rawFiles);
  }

  /**
   * Build folder hierarchy from raw folder data
   * Links folders to their parents and subfolder
   * 
   * @param rawFolders - Raw folder data from file
   * @returns Array of root folders
   */
  private buildFolderHierarchy(rawFolders: Array<{
    nameIndex: number;
    parentIndex: number;
    subFolderStartIndex: number;
    subFolderCount: number;
    fileStartIndex: number;
    fileCount: number;
  }>): ManifestFolder[] {
    // Create all folder objects first
    const allFolders: ManifestFolder[] = rawFolders.map(raw => ({
      nameIndex: raw.nameIndex,
      name: this.nameTable[raw.nameIndex] || '',
      parent: null,
      subFolders: [],
      files: []
    }));

    // Link folders to parents and build hierarchy
    const rootFolders: ManifestFolder[] = [];

    for (let i = 0; i < rawFolders.length; i++) {
      const raw = rawFolders[i];
      const folder = allFolders[i];

      // Link to parent
      if (raw.parentIndex !== 0xFFFFFFFF && raw.parentIndex < allFolders.length) {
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
    }>
  ): void {
    // Build path for each folder
    const folderPaths = new Map<number, string>();
    
    const buildFolderPath = (folderIndex: number): string => {
      if (folderPaths.has(folderIndex)) {
        return folderPaths.get(folderIndex)!;
      }

      const raw = rawFolders[folderIndex];
      const folderName = this.nameTable[raw.nameIndex] || '';

      let path = folderName;
      if (raw.parentIndex !== 0xFFFFFFFF && raw.parentIndex < rawFolders.length) {
        const parentPath = buildFolderPath(raw.parentIndex);
        path = parentPath ? `${parentPath}/${folderName}` : folderName;
      }

      folderPaths.set(folderIndex, path);
      return path;
    };

    // Build all folder paths
    for (let i = 0; i < rawFolders.length; i++) {
      buildFolderPath(i);
    }

    // Build file paths and populate files map
    for (const rawFile of rawFiles) {
      const fileName = this.nameTable[rawFile.nameIndex] || '';
      const version = this.nameTable[rawFile.versionIndex] || '';
      const folderPath = folderPaths.get(rawFile.folderIndex) || '';
      
      const fullPath = folderPath ? `${folderPath}/${fileName}` : fileName;

      const file: ManifestFile = {
        path: fullPath,
        version,
        md5: rawFile.md5,
        sizeRaw: rawFile.sizeRaw,
        sizeCompressed: rawFile.sizeCompressed,
        date: rawFile.date,
        deployMode: rawFile.deployMode
      };

      this.files.set(fullPath, file);
    }
  }

  /**
   * Convert to JSON representation
   * Exports file paths with metadata
   */
  toJSON(): any {
    const filesArray: any[] = [];
    
    for (const [path, file] of this.files.entries()) {
      filesArray.push({
        path: file.path,
        version: file.version,
        md5: file.md5,
        sizeRaw: file.sizeRaw,
        sizeCompressed: file.sizeCompressed,
        date: file.date.toString(),
        deployMode: file.deployMode
      });
    }

    return {
      header: {
        magic: this.header.magic,
        majorVersion: this.header.majorVersion,
        minorVersion: this.header.minorVersion,
        projectName: this.nameTable[this.header.projectNameIndex] || '',
        releaseVersion: this.header.releaseVersion
      },
      files: filesArray
    };
  }

  /**
   * Create ReleaseManifest from JSON data
   */
  static fromJSON(json: any): ReleaseManifest {
    const manifest = new ReleaseManifest();
    
    if (json.header) {
      manifest.header = {
        magic: json.header.magic || 'RLSM',
        majorVersion: json.header.majorVersion || 0,
        minorVersion: json.header.minorVersion || 0,
        projectNameIndex: 0,
        releaseVersion: json.header.releaseVersion || 0
      };
    }

    if (json.files && Array.isArray(json.files)) {
      for (const fileData of json.files) {
        const file: ManifestFile = {
          path: fileData.path || '',
          version: fileData.version || '',
          md5: fileData.md5 || '',
          sizeRaw: fileData.sizeRaw || 0,
          sizeCompressed: fileData.sizeCompressed || 0,
          date: BigInt(fileData.date || 0),
          deployMode: fileData.deployMode || 0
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
   * 
   * @param folderPath - Folder path to filter by
   * @returns Array of files in the specified folder
   */
  getFilesByFolder(folderPath: string): ManifestFile[] {
    const files: ManifestFile[] = [];
    
    for (const file of this.files.values()) {
      const fileFolderPath = file.path.substring(0, file.path.lastIndexOf('/'));
      if (fileFolderPath === folderPath) {
        files.push(file);
      }
    }

    return files;
  }
}
