// WPK file format handler
import { BinStream } from '../stream';
import { WrongSignatureFileError } from '../errors';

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

  __json__(): Record<string, any> {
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

  __json__(): Record<string, any> {
    return {
      signature: this.signature,
      version: this.version,
      wems: this.wems
    };
  }

  stream(path: string, mode: string, raw?: ArrayBuffer | boolean): BinStream {
    if (raw !== undefined && raw !== null) {
      if (raw === true) {  // the bool True value
        return new BinStream(undefined, mode === 'wb');
      } else {
        return new BinStream(raw as ArrayBuffer, mode === 'wb');
      }
    }
    // For file operations, we'll create a BinStream that can handle file I/O
    // This is a simplified version since we're working with ArrayBuffers
    return new BinStream(undefined, mode === 'wb');
  }

  read(path: string, raw?: ArrayBuffer): void {
    const bs = this.stream(path, 'rb', raw);
    
    this.signature = bs.read_s(4)[0];
    if (this.signature !== 'r3d2') {
      throw new WrongSignatureFileError('WPK', path, this.signature);
    }
    
    this.version = bs.read_u32()[0];
    
    // read wems offset in wpk
    const wem_count = bs.read_u32()[0];
    this.wems = [];
    for (let i = 0; i < wem_count; i++) {
      this.wems.push(new WPKWem());
    }
    
    for (const wem of this.wems) {
      wem.offset = bs.read_u32()[0];
    }
    
    // remove any wem that has offset 0
    this.wems = this.wems.filter(wem => wem.offset !== 0);
    
    // now actually read wem info
    for (const wem of this.wems) {
      bs.seek(wem.offset!);
      // update wem.offset as data offset, not wem offset in wpk
      const offsetAndSize = bs.read_u32(2);
      wem.offset = offsetAndSize[0];
      wem.size = offsetAndSize[1];
      
      const idLength = bs.read_u32()[0];
      const wemIdString = bs.read_c_sep_0(idLength)[0];
      wem.id = parseInt(wemIdString.replace('.wem', ''), 10);
    }
  }

  write(path: string, wem_datas: ArrayBuffer[] | Uint8Array[], raw?: ArrayBuffer | boolean): ArrayBuffer | void {
    const bs = this.stream(path, 'wb', raw);
    
    // magic, version
    bs.write_s('r3d2');
    bs.write_u32(1);
    
    // wems offsets - write later
    const wem_count = this.wems!.length;
    bs.write_u32(wem_count);
    
    // Reserve space for wem offsets
    for (let i = 0; i < wem_count; i++) {
      bs.pad(4);
    }
    
    // wem infos
    const wem_offsets: number[] = [];
    const wem_data_offsets: number[] = [];
    
    for (let i = 0; i < this.wems!.length; i++) {
      const wem = this.wems![i];
      wem_offsets.push(bs.tell());
      wem.size = wem_datas[i] instanceof ArrayBuffer ? 
        (wem_datas[i] as ArrayBuffer).byteLength : 
        (wem_datas[i] as Uint8Array).length;
      
      wem_data_offsets.push(bs.tell());
      bs.pad(4);
      bs.write_u32(wem.size);
      
      const wem_id = wem.id!.toString() + '.wem';
      bs.write_u32(wem_id.length);
      bs.write_c_sep_0(wem_id);
    }
    
    // wem datas
    for (let i = 0; i < wem_datas.length; i++) {
      const data_offset = bs.tell();
      bs.seek(wem_data_offsets[i]);
      bs.write_u32(data_offset);
      bs.seek(data_offset);
      bs.write(wem_datas[i]);
    }
    
    // wem offsets
    bs.seek(12);
    for (const wem_offset of wem_offsets) {
      bs.write_u32(wem_offset);
    }

    return raw ? bs.raw() : undefined;
  }
}