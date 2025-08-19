import { Vector, Quaternion, Matrix4 } from './structs';
import { StreamError } from './errors';

/**
 * BinStream class for binary I/O operations matching Python stream.py exactly
 * Supports ArrayBuffer, Uint8Array, and Buffer input types
 * Handles little-endian byte order operations
 */
export class BinStream {
  private buffer: ArrayBuffer;
  private view: DataView;
  private position: number = 0;
  private isWritable: boolean = false;
  private maxPosition: number = 0;

  /**
   * Creates a new BinStream instance
   * @param data - Input data as ArrayBuffer, Uint8Array, or Buffer
   * @param writable - Whether the stream should be writable (default: false)
   */
  constructor(data?: ArrayBuffer | Uint8Array | Buffer, writable: boolean = false) {
    this.isWritable = writable;
    
    if (!data) {
      // Create empty buffer
      this.buffer = new ArrayBuffer(writable ? 1024 : 0); // Start with 1KB for writable streams
    } else if (data instanceof ArrayBuffer) {
      this.buffer = writable ? data.slice() : data; // Copy if writable
    } else if (data instanceof Uint8Array) {
      // Handle Uint8Array properly - create a new ArrayBuffer from the data
      if (data.buffer instanceof ArrayBuffer) {
        this.buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
      } else {
        // Handle SharedArrayBuffer case by creating a new ArrayBuffer
        const newBuffer = new ArrayBuffer(data.byteLength);
        new Uint8Array(newBuffer).set(data);
        this.buffer = newBuffer;
      }
      if (writable) {
        // If writable, create a copy to avoid modifying the original
        const copy = new ArrayBuffer(this.buffer.byteLength);
        new Uint8Array(copy).set(new Uint8Array(this.buffer));
        this.buffer = copy;
      }
    } else if (this.isBuffer(data)) {
      // Node.js Buffer support with proper type checking
      const buffer = data as Buffer;
      if (buffer.buffer instanceof ArrayBuffer) {
        this.buffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
      } else {
        // Handle SharedArrayBuffer case by creating a new ArrayBuffer
        const newBuffer = new ArrayBuffer(buffer.byteLength);
        new Uint8Array(newBuffer).set(new Uint8Array(buffer));
        this.buffer = newBuffer;
      }
      if (writable) {
        // If writable, create a copy to avoid modifying the original
        const copy = new ArrayBuffer(this.buffer.byteLength);
        new Uint8Array(copy).set(new Uint8Array(this.buffer));
        this.buffer = copy;
      }
    } else {
      throw new StreamError('Unsupported data type. Expected ArrayBuffer, Uint8Array, or Buffer.', 'constructor');
    }
    
    this.view = new DataView(this.buffer);
    this.maxPosition = data ? this.buffer.byteLength : 0;
  }

  /**
   * Checks if the given object is a Node.js Buffer
   * @param obj - Object to check
   * @returns True if the object is a Buffer
   */
  private isBuffer(obj: any): obj is Buffer {
    return typeof Buffer !== 'undefined' && 
           obj != null && 
           obj.constructor != null && 
           typeof obj.constructor.isBuffer === 'function' && 
           obj.constructor.isBuffer(obj);
  }

  /**
   * Context manager support - enter
   * @returns This BinStream instance
   */
  __enter__(): BinStream {
    return this;
  }

  /**
   * Context manager support - exit
   * @param exc_type - Exception type
   * @param exc_value - Exception value
   * @param traceback - Exception traceback
   */
  __exit__(exc_type?: any, exc_value?: any, traceback?: any): void {
    this.close();
  }

  // Stream operations matching Python exactly

  /**
   * Gets the current position in the stream
   * @returns Current byte position
   */
  tell(): number {
    return this.position;
  }

  /**
   * Sets the position in the stream
   * @param pos - New position in bytes
   * @param mode - Seek mode: 0=absolute, 1=relative to current, 2=relative to end
   */
  seek(pos: number, mode: number = 0): void {
    let newPosition: number;
    
    switch (mode) {
      case 0: // Absolute position
        newPosition = pos;
        break;
      case 1: // Relative to current position
        newPosition = this.position + pos;
        break;
      case 2: // Relative to end
        newPosition = this.buffer.byteLength + pos;
        break;
      default:
        throw new StreamError(`Invalid mode value: ${mode}. Must be 0, 1, or 2.`, 'seek');
    }
    
    if (newPosition < 0 || newPosition > this.buffer.byteLength) {
      throw new StreamError(`Seek position ${newPosition} is out of bounds (0-${this.buffer.byteLength})`, 'seek');
    }
    this.position = newPosition;
  }

  /**
   * Advances the position by the specified number of bytes
   * @param length - Number of bytes to skip
   */
  pad(length: number): void {
    this.seek(this.position + length, 0);
  }

  /**
   * Gets the end position of the stream
   * @returns End position in bytes
   */
  end(): number {
    const returnOffset = this.position;
    this.seek(0, 2); // Seek to end
    const endPos = this.position;
    this.seek(returnOffset, 0); // Return to original position
    return endPos;
  }

  /**
   * Closes the stream
   */
  close(): void {
    // No-op in JavaScript, but matches Python API
  }

  /**
   * Gets the raw buffer data
   * @returns The internal ArrayBuffer
   */
  raw(): ArrayBuffer {
    const originalPos = this.position;
    this.seek(0, 0);
    const result = this.buffer.slice(0);
    this.seek(originalPos, 0);
    return result;
  }

  /**
   * Ensures the buffer has enough capacity for writing
   * @param bytesNeeded - Number of bytes needed from current position
   */
  private ensureCapacity(bytesNeeded: number): void {
    if (!this.isWritable) {
      throw new StreamError('Stream is not writable. Create stream with writable=true to enable writing.', 'write');
    }
    
    const requiredSize = this.position + bytesNeeded;
    if (requiredSize > this.buffer.byteLength) {
      // Expand buffer by doubling size or required size, whichever is larger
      const newSize = Math.max(this.buffer.byteLength * 2, requiredSize);
      const newBuffer = new ArrayBuffer(newSize);
      const newView = new Uint8Array(newBuffer);
      const oldView = new Uint8Array(this.buffer);
      
      // Copy existing data
      newView.set(oldView);
      
      this.buffer = newBuffer;
      this.view = new DataView(this.buffer);
    }
  }

  /**
   * Helper method to get struct format size
   * @param fmt - Struct format string
   * @returns Size in bytes
   */
  private getFormatSize(fmt: string): number {
    // Simple implementation for basic formats
    let size = 0;
    let i = 0;
    while (i < fmt.length) {
      const char = fmt[i];
      if (char === '<' || char === '>' || char === '=' || char === '@') {
        i++;
        continue;
      }
      
      // Parse count
      let count = '';
      while (i < fmt.length && /\d/.test(fmt[i])) {
        count += fmt[i];
        i++;
      }
      const num = count ? parseInt(count) : 1;
      
      // Get format character
      const formatChar = fmt[i];
      switch (formatChar) {
        case 'b': case 'B': case '?': size += num * 1; break;
        case 'h': case 'H': size += num * 2; break;
        case 'i': case 'I': case 'l': case 'L': case 'f': size += num * 4; break;
        case 'q': case 'Q': case 'd': size += num * 8; break;
        default: throw new StreamError(`Unsupported format character: ${formatChar}`, 'read_fmt');
      }
      i++;
    }
    return size;
  }

  /**
   * Helper method to unpack struct data
   * @param fmt - Struct format string
   * @param data - Data to unpack
   * @returns Unpacked values
   */
  private unpackStruct(fmt: string, data: ArrayBuffer): any[] {
    const view = new DataView(data);
    const values: any[] = [];
    let offset = 0;
    let i = 0;
    
    while (i < fmt.length) {
      const char = fmt[i];
      if (char === '<' || char === '>' || char === '=' || char === '@') {
        i++;
        continue;
      }
      
      // Parse count
      let count = '';
      while (i < fmt.length && /\d/.test(fmt[i])) {
        count += fmt[i];
        i++;
      }
      const num = count ? parseInt(count) : 1;
      
      // Get format character
      const formatChar = fmt[i];
      for (let j = 0; j < num; j++) {
        switch (formatChar) {
          case 'b': values.push(view.getInt8(offset)); offset += 1; break;
          case 'B': values.push(view.getUint8(offset)); offset += 1; break;
          case '?': values.push(view.getUint8(offset) !== 0); offset += 1; break;
          case 'h': values.push(view.getInt16(offset, true)); offset += 2; break;
          case 'H': values.push(view.getUint16(offset, true)); offset += 2; break;
          case 'i': values.push(view.getInt32(offset, true)); offset += 4; break;
          case 'I': case 'L': values.push(view.getUint32(offset, true)); offset += 4; break;
          case 'l': values.push(view.getInt32(offset, true)); offset += 4; break;
          case 'q': values.push(Number(view.getBigInt64(offset, true))); offset += 8; break;
          case 'Q': values.push(Number(view.getBigUint64(offset, true))); offset += 8; break;
          case 'f': values.push(view.getFloat32(offset, true)); offset += 4; break;
          case 'd': values.push(view.getFloat64(offset, true)); offset += 8; break;
          default: throw new StreamError(`Unsupported format character: ${formatChar}`, 'read_fmt');
        }
      }
      i++;
    }
    return values;
  }

  /**
   * Helper method to pack struct data
   * @param fmt - Struct format string
   * @param values - Values to pack
   * @returns Packed data
   */
  private packStruct(fmt: string, values: any[]): ArrayBuffer {
    const size = this.getFormatSize(fmt);
    const buffer = new ArrayBuffer(size);
    const view = new DataView(buffer);
    let offset = 0;
    let valueIndex = 0;
    let i = 0;
    
    while (i < fmt.length) {
      const char = fmt[i];
      if (char === '<' || char === '>' || char === '=' || char === '@') {
        i++;
        continue;
      }
      
      // Parse count
      let count = '';
      while (i < fmt.length && /\d/.test(fmt[i])) {
        count += fmt[i];
        i++;
      }
      const num = count ? parseInt(count) : 1;
      
      // Get format character
      const formatChar = fmt[i];
      for (let j = 0; j < num; j++) {
        const value = values[valueIndex++];
        switch (formatChar) {
          case 'b': view.setInt8(offset, value); offset += 1; break;
          case 'B': view.setUint8(offset, value); offset += 1; break;
          case '?': view.setUint8(offset, value ? 1 : 0); offset += 1; break;
          case 'h': view.setInt16(offset, value, true); offset += 2; break;
          case 'H': view.setUint16(offset, value, true); offset += 2; break;
          case 'i': view.setInt32(offset, value, true); offset += 4; break;
          case 'I': case 'L': view.setUint32(offset, value, true); offset += 4; break;
          case 'l': view.setInt32(offset, value, true); offset += 4; break;
          case 'q': view.setBigInt64(offset, BigInt(value), true); offset += 8; break;
          case 'Q': view.setBigUint64(offset, BigInt(value), true); offset += 8; break;
          case 'f': view.setFloat32(offset, value, true); offset += 4; break;
          case 'd': view.setFloat64(offset, value, true); offset += 8; break;
          default: throw new StreamError(`Unsupported format character: ${formatChar}`, 'write_fmt');
        }
      }
      i++;
    }
    return buffer;
  }

  /**
   * Encodes a string to bytes using the specified encoding
   * @param value - String to encode
   * @param encoding - Text encoding
   * @returns Encoded bytes
   */
  private encodeString(value: string, encoding: string): Uint8Array {
    encoding = encoding.toLowerCase();
    
    switch (encoding) {
      case 'utf-8':
      case 'utf8':
        return new TextEncoder().encode(value);
      
      case 'ascii': {
        // ASCII encoding (7-bit)
        const asciiBytes = new Uint8Array(value.length);
        for (let i = 0; i < value.length; i++) {
          const charCode = value.charCodeAt(i);
          if (charCode > 127) {
            throw new StreamError(`Non-ASCII character found: ${value[i]} (code ${charCode})`, 'encodeString');
          }
          asciiBytes[i] = charCode;
        }
        return asciiBytes;
      }
      
      case 'latin1':
      case 'iso-8859-1': {
        // Latin-1 encoding (8-bit)
        const latin1Bytes = new Uint8Array(value.length);
        for (let i = 0; i < value.length; i++) {
          const charCode = value.charCodeAt(i);
          if (charCode > 255) {
            throw new StreamError(`Character outside Latin-1 range: ${value[i]} (code ${charCode})`, 'encodeString');
          }
          latin1Bytes[i] = charCode;
        }
        return latin1Bytes;
      }
      
      case 'utf-16le':
      case 'utf16le': {
        // UTF-16 Little Endian
        const utf16Bytes = new Uint8Array(value.length * 2);
        for (let i = 0; i < value.length; i++) {
          const charCode = value.charCodeAt(i);
          utf16Bytes[i * 2] = charCode & 0xFF;
          utf16Bytes[i * 2 + 1] = (charCode >> 8) & 0xFF;
        }
        return utf16Bytes;
      }
      
      default:
        throw new StreamError(`Unsupported encoding: ${encoding}`, 'encodeString');
    }
  }

  /**
   * Decodes bytes to a string using the specified encoding
   * @param bytes - Bytes to decode
   * @param encoding - Text encoding
   * @returns Decoded string
   */
  private decodeString(bytes: Uint8Array, encoding: string): string {
    encoding = encoding.toLowerCase();
    
    switch (encoding) {
      case 'utf-8':
      case 'utf8':
        return new TextDecoder('utf-8').decode(bytes);
      
      case 'ascii': {
        // ASCII decoding (7-bit)
        let asciiResult = '';
        for (let i = 0; i < bytes.length; i++) {
          if (bytes[i] > 127) {
            throw new StreamError(`Non-ASCII byte found: ${bytes[i]}`, 'decodeString');
          }
          asciiResult += String.fromCharCode(bytes[i]);
        }
        return asciiResult;
      }
      
      case 'latin1':
      case 'iso-8859-1': {
        // Latin-1 decoding (8-bit)
        let latin1Result = '';
        for (let i = 0; i < bytes.length; i++) {
          latin1Result += String.fromCharCode(bytes[i]);
        }
        return latin1Result;
      }
      
      case 'utf-16le':
      case 'utf16le': {
        // UTF-16 Little Endian
        if (bytes.length % 2 !== 0) {
          throw new StreamError('UTF-16LE requires even number of bytes', 'decodeString');
        }
        let utf16Result = '';
        for (let i = 0; i < bytes.length; i += 2) {
          const charCode = bytes[i] | (bytes[i + 1] << 8);
          utf16Result += String.fromCharCode(charCode);
        }
        return utf16Result;
      }
      
      default:
        throw new StreamError(`Unsupported encoding: ${encoding}`, 'decodeString');
    }
  }

  // Read operations matching Python exactly

  /**
   * Reads using struct format string
   * @param fmt - Struct format string
   * @param fmt_size - Optional format size
   * @returns Unpacked values as tuple
   */
  read_fmt(fmt: string, fmt_size?: number): any[] {
    if (!fmt_size) {
      fmt_size = this.getFormatSize(fmt);
    }
    const data = this.read(fmt_size);
    return this.unpackStruct(fmt, data);
  }

  /**
   * Reads raw bytes
   * @param length - Number of bytes to read
   * @returns ArrayBuffer with read data
   */
  read(length: number): ArrayBuffer {
    if (this.position + length > this.buffer.byteLength) {
      throw new StreamError('Cannot read beyond end of stream', 'read');
    }
    const result = this.buffer.slice(this.position, this.position + length);
    this.position += length;
    return result;
  }

  /**
   * Reads boolean value(s)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of boolean values
   */
  read_b(count: number = 1): boolean[] {
    const values: boolean[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position >= this.buffer.byteLength) {
        throw new StreamError('Cannot read beyond end of stream', 'read_b');
      }
      const value = this.view.getUint8(this.position) !== 0;
      this.position += 1;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads signed 8-bit integer(s)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of signed 8-bit integers
   */
  read_i8(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position >= this.buffer.byteLength) {
        throw new StreamError('Cannot read beyond end of stream', 'read_i8');
      }
      const value = this.view.getInt8(this.position);
      this.position += 1;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads unsigned 8-bit integer(s)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of unsigned 8-bit integers
   */
  read_u8(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position >= this.buffer.byteLength) {
        throw new StreamError('Cannot read beyond end of stream', 'read_u8');
      }
      const value = this.view.getUint8(this.position);
      this.position += 1;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads signed 16-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of signed 16-bit integers
   */
  read_i16(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 1 >= this.buffer.byteLength) {
        throw new StreamError('Cannot read beyond end of stream', 'read_i16');
      }
      const value = this.view.getInt16(this.position, true);
      this.position += 2;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads unsigned 16-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of unsigned 16-bit integers
   */
  read_u16(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 1 >= this.buffer.byteLength) {
        throw new StreamError('Cannot read beyond end of stream', 'read_u16');
      }
      const value = this.view.getUint16(this.position, true);
      this.position += 2;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads signed 32-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of signed 32-bit integers
   */
  read_i32(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 3 >= this.buffer.byteLength) {
        throw new StreamError('Cannot read beyond end of stream', 'read_i32');
      }
      const value = this.view.getInt32(this.position, true);
      this.position += 4;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads unsigned 32-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of unsigned 32-bit integers
   */
  read_u32(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 3 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getUint32(this.position, true);
      this.position += 4;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads signed 64-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of signed 64-bit integers
   */
  read_i64(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 7 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = Number(this.view.getBigInt64(this.position, true));
      this.position += 8;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads unsigned 64-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of unsigned 64-bit integers
   */
  read_u64(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 7 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = Number(this.view.getBigUint64(this.position, true));
      this.position += 8;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads 32-bit float(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of 32-bit floats
   */
  read_f32(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 3 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getFloat32(this.position, true);
      this.position += 4;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads 64-bit float(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of 64-bit floats
   */
  read_f64(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 7 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getFloat64(this.position, true);
      this.position += 8;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads unsigned long(s) for RST format (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of unsigned longs
   */
  read_ul(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 3 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getUint32(this.position, true);
      this.position += 4;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads unsigned long long(s) for RST format (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Tuple of unsigned long longs
   */
  read_ull(count: number = 1): number[] {
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      if (this.position + 7 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = Number(this.view.getBigUint64(this.position, true));
      this.position += 8;
      values.push(value);
    }
    return values;
  }

  /**
   * Reads Vector2(s)
   * @param count - Number of vectors to read (default: 1)
   * @returns Array of Vector2 objects
   */
  read_vec2(count: number = 1): Vector[] {
    const floats = this.read_f32(count * 2);
    const vectors: Vector[] = [];
    for (let i = 0; i < floats.length; i += 2) {
      vectors.push(new Vector(floats[i], floats[i + 1]));
    }
    return vectors;
  }

  /**
   * Reads Vector3(s)
   * @param count - Number of vectors to read (default: 1)
   * @returns Array of Vector3 objects
   */
  read_vec3(count: number = 1): Vector[] {
    const floats = this.read_f32(count * 3);
    const vectors: Vector[] = [];
    for (let i = 0; i < floats.length; i += 3) {
      vectors.push(new Vector(floats[i], floats[i + 1], floats[i + 2]));
    }
    return vectors;
  }

  /**
   * Reads Vector4(s)
   * @param count - Number of vectors to read (default: 1)
   * @returns Array of Vector4 objects
   */
  read_vec4(count: number = 1): Vector[] {
    const floats = this.read_f32(count * 4);
    const vectors: Vector[] = [];
    for (let i = 0; i < floats.length; i += 4) {
      vectors.push(new Vector(floats[i], floats[i + 1], floats[i + 2], floats[i + 3]));
    }
    return vectors;
  }

  /**
   * Reads Quaternion(s)
   * @param count - Number of quaternions to read (default: 1)
   * @returns Array of Quaternion objects
   */
  read_quat(count: number = 1): Quaternion[] {
    const floats = this.read_f32(count * 4);
    const quaternions: Quaternion[] = [];
    for (let i = 0; i < floats.length; i += 4) {
      quaternions.push(new Quaternion(floats[i], floats[i + 1], floats[i + 2], floats[i + 3]));
    }
    return quaternions;
  }

  /**
   * Reads Matrix4
   * @returns Tuple containing single Matrix4 object
   */
  read_mtx4(): [Matrix4] {
    const floats = this.read_f32(16);
    return [new Matrix4(...floats)];
  }

  /**
   * Reads a fixed-length string
   * @param length - Number of bytes to read
   * @param encoding - Text encoding (default: 'ascii')
   * @returns Tuple containing decoded string
   */
  read_s(length: number, encoding: string = 'ascii'): [string] {
    const data = this.read(length);
    const bytes = new Uint8Array(data);
    return [this.decodeString(bytes, encoding)];
  }

  /**
   * Reads a fixed-length string with null padding removed
   * @param length - Number of bytes to read
   * @param encoding - Text encoding (default: 'ascii')
   * @returns Tuple containing decoded string
   */
  read_s_padded(length: number, encoding: string = 'ascii'): [string] {
    const data = this.read(length);
    const bytes = new Uint8Array(data);
    // Remove null bytes
    const filteredBytes = bytes.filter(b => b !== 0);
    return [this.decodeString(new Uint8Array(filteredBytes), encoding)];
  }

  /**
   * Reads a 16-bit length-prefixed string
   * @param encoding - Text encoding (default: 'ascii')
   * @returns Tuple containing decoded string
   */
  read_s_sized16(encoding: string = 'ascii'): [string] {
    const [length] = this.read_u16(1);
    const data = this.read(length);
    const bytes = new Uint8Array(data);
    return [this.decodeString(bytes, encoding)];
  }

  /**
   * Reads a 32-bit length-prefixed string
   * @param encoding - Text encoding (default: 'ascii')
   * @returns Tuple containing decoded string
   */
  read_s_sized32(encoding: string = 'ascii'): [string] {
    const [length] = this.read_u32(1);
    const data = this.read(length);
    const bytes = new Uint8Array(data);
    return [this.decodeString(bytes, encoding)];
  }

  /**
   * Reads a null-terminated string
   * @returns Tuple containing decoded string
   */
  read_c_until0(): [string] {
    let s = '';
    while (this.position < this.buffer.byteLength) {
      const [c] = this.read_u8(1);
      if (c === 0) {
        break;
      }
      s += String.fromCharCode(c);
    }
    return [s];
  }

  /**
   * Reads characters separated by null bytes
   * @param length - Number of characters to read
   * @returns Tuple containing decoded string
   */
  read_c_sep_0(length: number): [string] {
    let s = '';
    for (let i = 0; i < length; i++) {
      const [c] = this.read_u8(1);
      s += String.fromCharCode(c);
      this.pad(1); // Skip null separator
    }
    return [s];
  }

  // Write operations matching Python exactly

  /**
   * Writes using struct format string
   * @param fmt - Struct format string
   * @param values - Values to pack and write
   */
  write_fmt(fmt: string, ...values: any[]): void {
    const data = this.packStruct(fmt, values);
    this.write(data);
  }

  /**
   * Writes raw bytes
   * @param values - ArrayBuffer or Uint8Array to write
   */
  write(values: ArrayBuffer | Uint8Array): void {
    const bytes = values instanceof ArrayBuffer ? new Uint8Array(values) : values;
    this.ensureCapacity(bytes.length);
    
    const targetView = new Uint8Array(this.buffer, this.position, bytes.length);
    targetView.set(bytes);
    this.position += bytes.length;
    this.maxPosition = Math.max(this.maxPosition, this.position);
  }

  /**
   * Writes boolean value(s)
   * @param values - Boolean values to write
   */
  write_b(...values: boolean[]): void {
    for (const value of values) {
      this.ensureCapacity(1);
      this.view.setUint8(this.position, value ? 1 : 0);
      this.position += 1;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes signed 8-bit integer(s)
   * @param values - Values to write
   */
  write_i8(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(1);
      this.view.setInt8(this.position, value);
      this.position += 1;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned 8-bit integer(s)
   * @param values - Values to write
   */
  write_u8(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(1);
      this.view.setUint8(this.position, value);
      this.position += 1;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes signed 16-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  write_i16(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(2);
      this.view.setInt16(this.position, value, true);
      this.position += 2;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned 16-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  write_u16(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(2);
      this.view.setUint16(this.position, value, true);
      this.position += 2;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes signed 32-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  write_i32(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(4);
      this.view.setInt32(this.position, value, true);
      this.position += 4;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned 32-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  write_u32(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(4);
      this.view.setUint32(this.position, value, true);
      this.position += 4;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes signed 64-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  write_i64(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(8);
      this.view.setBigInt64(this.position, BigInt(value), true);
      this.position += 8;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned 64-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  write_u64(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(8);
      this.view.setBigUint64(this.position, BigInt(value), true);
      this.position += 8;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes 32-bit float(s) (little-endian)
   * @param values - Values to write
   */
  write_f32(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(4);
      this.view.setFloat32(this.position, value, true);
      this.position += 4;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes 64-bit float(s) (little-endian)
   * @param values - Values to write
   */
  write_f64(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(8);
      this.view.setFloat64(this.position, value, true);
      this.position += 8;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned long(s) for RST format (little-endian)
   * @param values - Values to write
   */
  write_ul(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(4);
      this.view.setUint32(this.position, value, true);
      this.position += 4;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned long long(s) for RST format (little-endian)
   * @param values - Values to write
   */
  write_ull(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(8);
      this.view.setBigUint64(this.position, BigInt(value), true);
      this.position += 8;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes Vector2(s)
   * @param values - Vector values to write
   */
  write_vec2(...values: Vector[]): void {
    const floats: number[] = [];
    for (const vec of values) {
      floats.push(vec.x, vec.y);
    }
    this.write_f32(...floats);
  }

  /**
   * Writes Vector3(s)
   * @param values - Vector values to write
   */
  write_vec3(...values: Vector[]): void {
    const floats: number[] = [];
    for (const vec of values) {
      floats.push(vec.x, vec.y, vec.z !== undefined ? vec.z : 0);
    }
    this.write_f32(...floats);
  }

  /**
   * Writes Vector4(s)
   * @param values - Vector values to write
   */
  write_vec4(...values: Vector[]): void {
    const floats: number[] = [];
    for (const vec of values) {
      floats.push(
        vec.x, 
        vec.y, 
        vec.z !== undefined ? vec.z : 0, 
        vec.w !== undefined ? vec.w : 0
      );
    }
    this.write_f32(...floats);
  }

  /**
   * Writes Quaternion(s)
   * @param values - Quaternion values to write
   */
  write_quat(...values: Quaternion[]): void {
    const floats: number[] = [];
    for (const quat of values) {
      floats.push(quat.x, quat.y, quat.z, quat.w);
    }
    this.write_f32(...floats);
  }

  /**
   * Writes Matrix4
   * @param mtx4 - Matrix4 to write
   */
  write_mtx4(mtx4: Matrix4): void {
    const floats: number[] = Array.from(mtx4);
    this.write_f32(...floats);
  }

  /**
   * Writes a string
   * @param value - String to write
   * @param encoding - Text encoding (default: 'ascii')
   */
  write_s(value: string, encoding: string = 'ascii'): void {
    const bytes = this.encodeString(value, encoding);
    this.write(bytes);
  }

  /**
   * Writes a padded string
   * @param value - String to write
   * @param length - Total length in bytes
   * @param encoding - Text encoding (default: 'ascii')
   */
  write_s_padded(value: string, length: number, encoding: string = 'ascii'): void {
    if (value.length > length) {
      value = value.substring(0, length);
    }
    
    const bytes = this.encodeString(value, encoding);
    this.write(bytes);
    
    // Write null padding
    const paddingSize = length - bytes.length;
    for (let i = 0; i < paddingSize; i++) {
      this.write_u8(0);
    }
  }

  /**
   * Writes a 16-bit length-prefixed string
   * @param value - String to write
   * @param encoding - Text encoding (default: 'ascii')
   */
  write_s_sized16(value: string, encoding: string = 'ascii'): void {
    const bytes = this.encodeString(value, encoding);
    this.write_u16(bytes.length);
    this.write(bytes);
  }

  /**
   * Writes a 32-bit length-prefixed string
   * @param value - String to write
   * @param encoding - Text encoding (default: 'ascii')
   */
  write_s_sized32(value: string, encoding: string = 'ascii'): void {
    const bytes = this.encodeString(value, encoding);
    this.write_u32(bytes.length);
    this.write(bytes);
  }

  /**
   * Writes characters separated by null bytes
   * @param value - String to write
   */
  write_c_sep_0(value: string): void {
    for (const char of value) {
      this.write_u8(char.charCodeAt(0));
      this.write_u8(0); // Null separator
    }
  }

  /**
   * Gets the actual used size of the buffer (up to the highest written position)
   * @returns Used size in bytes
   */
  getUsedSize(): number {
    return this.isWritable ? this.maxPosition : this.buffer.byteLength;
  }

  /**
   * Gets a copy of the buffer containing only the used portion
   * @returns ArrayBuffer with used data
   */
  getUsedBuffer(): ArrayBuffer {
    const usedSize = this.getUsedSize();
    return this.buffer.slice(0, usedSize);
  }

  // Backward compatibility methods for tests

  /**
   * Backward compatibility - reads single U8 value
   * @returns Single number
   */
  readU8(): number {
    return this.read_u8(1)[0];
  }

  /**
   * Backward compatibility - reads single U16 value
   * @returns Single number
   */
  readU16(): number {
    return this.read_u16(1)[0];
  }

  /**
   * Backward compatibility - reads single U32 value
   * @returns Single number
   */
  readU32(): number {
    return this.read_u32(1)[0];
  }

  /**
   * Backward compatibility - reads single U64 value
   * @returns Single number
   */
  readU64(): number {
    return this.read_u64(1)[0];
  }

  /**
   * Backward compatibility - reads single F32 value
   * @returns Single number
   */
  readF32(): number {
    return this.read_f32(1)[0];
  }

  /**
   * Backward compatibility - writes single U8 value
   * @param values - Values to write
   */
  writeU8(...values: number[]): void {
    this.write_u8(...values);
  }

  /**
   * Backward compatibility - writes single U16 value
   * @param values - Values to write
   */
  writeU16(...values: number[]): void {
    this.write_u16(...values);
  }

  /**
   * Backward compatibility - writes single U32 value
   * @param values - Values to write
   */
  writeU32(...values: number[]): void {
    this.write_u32(...values);
  }

  /**
   * Backward compatibility - writes single U64 value
   * @param values - Values to write
   */
  writeU64(...values: number[]): void {
    this.write_u64(...values);
  }

  /**
   * Backward compatibility - writes single F32 value
   * @param values - Values to write
   */
  writeF32(...values: number[]): void {
    this.write_f32(...values);
  }

  /**
   * Backward compatibility - reads string
   * @param size - Number of bytes to read
   * @param encoding - Text encoding (default: 'utf-8')
   * @param nullTerminated - Whether to stop at null terminator (default: false)
   * @returns String value
   */
  readString(size: number, encoding: string = 'utf-8', nullTerminated: boolean = false): string {
    const [result] = this.read_s(size, encoding);
    if (nullTerminated) {
      const nullIndex = result.indexOf('\0');
      return nullIndex !== -1 ? result.substring(0, nullIndex) : result;
    }
    return result;
  }
}