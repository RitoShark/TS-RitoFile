declare module 'zstd-napi' {
  export function compress(data: Buffer, level?: number): Buffer;
  export function decompress(data: Buffer): Buffer;
  
  export class Compressor {
    constructor(level?: number);
    compress(data: Buffer, mode?: number): Buffer;
  }
  
  export class Decompressor {
    constructor();
    decompress(data: Buffer): Buffer;
  }
  
  export class CompressStream {
    // Stream interface
  }
  
  export class DecompressStream {
    // Stream interface  
  }
}