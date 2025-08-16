// WPK file format handler
import { BinStream } from '../stream';
import { WrongFileSignatureError } from '../errors';

/**
 * WPK WEM file entry
 */
export class WPKWem {
  id?: number;
  offset?: number;
  size?: number;

  constructor(id?: number, offset?: number, size?: number) {
    this.id = id;
    this.offset = offset;
    this.size = size;
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      offset: this.offset,
      size: this.size
    };
  }
}

/**
 * WPK file format handler
 */
export class WPK {
  signature?: string;
  version?: number;
  wems?: WPKWem[];

  constructor(signature?: string, version?: number, wems?: WPKWem[]) {
    this.signature = signature;
    this.version = version;
    this.wems = wems;
  }

  /**
   * Reads WPK data from a file or raw buffer
   * @param path - File path (ignored if raw is provided)
   * @param raw - Raw buffer data to read from
   */
  read(path: string, raw?: ArrayBuffer): void {
    const bs = new BinStream(raw);

    // Read signature
    this.signature = bs.readString(4);
    if (this.signature !== 'r3d2') {
      // Convert signature to number for error
      const actualBytes = new TextEncoder().encode(this.signature);
      const actualNum = (actualBytes[3] << 24) | (actualBytes[2] << 16) | (actualBytes[1] << 8) | actualBytes[0];
      throw new WrongFileSignatureError(0x32643372, actualNum); // 'r3d2' as number
    }

    // Read version
    this.version = bs.readU32() as number;

    // Read WEMs offset in WPK
    const wemCount = bs.readU32() as number;
    this.wems = [];
    
    // Read WEM offsets
    const wemOffsets: number[] = [];
    for (let i = 0; i < wemCount; i++) {
      const offset = bs.readU32() as number;
      wemOffsets.push(offset);
    }

    // Remove any WEM that has offset 0
    const validOffsets = wemOffsets.filter(offset => offset !== 0);

    // Now actually read WEM info
    for (const offset of validOffsets) {
      const wem = new WPKWem();
      bs.seek(offset);
      
      // Update wem.offset as data offset, not WEM offset in WPK
      const offsetAndSize = bs.readU32(2) as number[];
      wem.offset = offsetAndSize[0];
      wem.size = offsetAndSize[1];
      
      // Read WEM ID
      const idLength = bs.readU32() as number;
      const wemIdString = bs.readString(idLength);
      // Remove null terminator and .wem extension
      const cleanId = wemIdString.replace(/\0/g, '').replace('.wem', '');
      wem.id = parseInt(cleanId, 10);
      
      this.wems.push(wem);
    }
  }

  /**
   * Writes WPK data to a file or returns raw buffer
   * @param path - File path (ignored if raw is true)
   * @param wemDatas - Array of WEM data buffers
   * @param raw - Whether to return raw buffer instead of writing to file
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, wemDatas: ArrayBuffer[] | Uint8Array[], raw?: boolean): ArrayBuffer | void {
    const bs = new BinStream(undefined, true);

    // Magic, version
    bs.writeU8(0x72, 0x33, 0x64, 0x32); // 'r3d2'
    bs.writeU32(1);

    // WEMs offsets - write later
    const wemCount = this.wems!.length;
    bs.writeU32(wemCount);
    
    // Reserve space for WEM offsets
    const wemOffsetsPosition = bs.tell();
    for (let i = 0; i < wemCount; i++) {
      bs.writeU32(0); // Placeholder
    }

    // WEM infos
    const wemOffsets: number[] = [];
    const wemDataOffsets: number[] = [];
    
    for (let i = 0; i < this.wems!.length; i++) {
      const wem = this.wems![i];
      wemOffsets.push(bs.tell());
      wem.size = wemDatas[i] instanceof ArrayBuffer ? (wemDatas[i] as ArrayBuffer).byteLength : (wemDatas[i] as Uint8Array).length;
      
      // Reserve space for data offset
      wemDataOffsets.push(bs.tell());
      bs.writeU32(0); // Placeholder for data offset
      bs.writeU32(wem.size!);
      
      const wemId = wem.id!.toString() + '.wem\0';
      bs.writeU32(wemId.length);
      for (let j = 0; j < wemId.length; j++) {
        bs.writeU8(wemId.charCodeAt(j));
      }
    }

    // WEM datas
    for (let i = 0; i < wemDatas.length; i++) {
      const dataOffset = bs.tell();
      
      // Update data offset
      const currentPos = bs.tell();
      bs.seek(wemDataOffsets[i]);
      bs.writeU32(dataOffset);
      bs.seek(currentPos);
      
      // Write WEM data
      const wemData = wemDatas[i] instanceof ArrayBuffer ? new Uint8Array(wemDatas[i] as ArrayBuffer) : wemDatas[i] as Uint8Array;
      bs.writeU8(...Array.from(wemData));
    }

    // Update WEM offsets
    const finalPos = bs.tell();
    bs.seek(wemOffsetsPosition);
    for (const wemOffset of wemOffsets) {
      bs.writeU32(wemOffset);
    }
    bs.seek(finalPos);

    if (raw) {
      return bs.getBuffer();
    }
    // File writing would be handled by the caller
  }

  /**
   * Converts the WPK to a JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      signature: this.signature,
      version: this.version,
      wems: this.wems
    };
  }
}