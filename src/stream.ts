import { Vector, Quaternion, Matrix4 } from './structs';

/**
 * BinStream class for binary I/O operations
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
      throw new Error('Unsupported data type. Expected ArrayBuffer, Uint8Array, or Buffer.');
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
   * Gets the current position in the stream
   * @returns Current byte position
   */
  tell(): number {
    return this.position;
  }

  /**
   * Sets the position in the stream
   * @param position - New position in bytes
   * @param whence - Seek mode: 0=absolute, 1=relative to current, 2=relative to end
   */
  seek(position: number, whence: number = 0): void {
    let newPosition: number;
    
    switch (whence) {
      case 0: // Absolute position
        newPosition = position;
        break;
      case 1: // Relative to current position
        newPosition = this.position + position;
        break;
      case 2: // Relative to end
        newPosition = this.buffer.byteLength + position;
        break;
      default:
        throw new Error(`Invalid whence value: ${whence}. Must be 0, 1, or 2.`);
    }
    
    if (newPosition < 0 || newPosition > this.buffer.byteLength) {
      throw new Error(`Seek position ${newPosition} is out of bounds (0-${this.buffer.byteLength})`);
    }
    this.position = newPosition;
  }

  /**
   * Gets the total size of the buffer
   * @returns Buffer size in bytes
   */
  size(): number {
    return this.buffer.byteLength;
  }

  /**
   * Checks if we've reached the end of the stream
   * @returns True if at end of stream
   */
  eof(): boolean {
    return this.position >= this.buffer.byteLength;
  }

  /**
   * Gets the remaining bytes in the stream
   * @returns Number of bytes remaining
   */
  remaining(): number {
    return this.buffer.byteLength - this.position;
  }

  /**
   * Advances the position by the specified number of bytes
   * @param bytes - Number of bytes to skip
   */
  skip(bytes: number): void {
    this.seek(this.position + bytes);
  }

  /**
   * Gets the underlying ArrayBuffer
   * @returns The internal ArrayBuffer
   */
  getBuffer(): ArrayBuffer {
    return this.buffer;
  }

  /**
   * Gets a Uint8Array view of the buffer
   * @returns Uint8Array view of the internal buffer
   */
  getUint8Array(): Uint8Array {
    return new Uint8Array(this.buffer);
  }

  // Primitive data type read operations (little-endian)

  /**
   * Reads unsigned 8-bit integer(s)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readU8(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getUint8(this.position);
      this.position += 1;
      this.maxPosition = Math.max(this.maxPosition, this.position);
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readU8() as number);
      }
      return values;
    }
  }

  /**
   * Reads signed 8-bit integer(s)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readI8(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getInt8(this.position);
      this.position += 1;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readI8() as number);
      }
      return values;
    }
  }

  /**
   * Reads unsigned 16-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readU16(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position + 1 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getUint16(this.position, true); // true = little-endian
      this.position += 2;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readU16() as number);
      }
      return values;
    }
  }

  /**
   * Reads signed 16-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readI16(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position + 1 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getInt16(this.position, true); // true = little-endian
      this.position += 2;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readI16() as number);
      }
      return values;
    }
  }

  /**
   * Reads unsigned 32-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readU32(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position + 3 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getUint32(this.position, true); // true = little-endian
      this.position += 4;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readU32() as number);
      }
      return values;
    }
  }

  /**
   * Reads signed 32-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readI32(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position + 3 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getInt32(this.position, true); // true = little-endian
      this.position += 4;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readI32() as number);
      }
      return values;
    }
  }

  /**
   * Reads 32-bit float(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readF32(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position + 3 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getFloat32(this.position, true); // true = little-endian
      this.position += 4;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readF32() as number);
      }
      return values;
    }
  }

  /**
   * Reads 64-bit float(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readF64(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position + 7 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = this.view.getFloat64(this.position, true); // true = little-endian
      this.position += 8;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readF64() as number);
      }
      return values;
    }
  }

  /**
   * Reads unsigned 64-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readU64(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position + 7 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = Number(this.view.getBigUint64(this.position, true)); // true = little-endian
      this.position += 8;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readU64() as number);
      }
      return values;
    }
  }

  /**
   * Reads signed 64-bit integer(s) (little-endian)
   * @param count - Number of values to read (default: 1)
   * @returns Single number or array of numbers
   */
  readI64(count: number = 1): number | number[] {
    if (count === 1) {
      if (this.position + 7 >= this.buffer.byteLength) {
        throw new Error('Cannot read beyond end of stream');
      }
      const value = Number(this.view.getBigInt64(this.position, true)); // true = little-endian
      this.position += 8;
      return value;
    } else {
      const values: number[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readI64() as number);
      }
      return values;
    }
  }

  /**
   * Reads boolean value(s) (1 byte each)
   * @param count - Number of values to read (default: 1)
   * @returns Single boolean or array of booleans
   */
  readBool(count: number = 1): boolean | boolean[] {
    if (count === 1) {
      const value = this.readU8() as number;
      return value !== 0;
    } else {
      const values: boolean[] = [];
      for (let i = 0; i < count; i++) {
        values.push(this.readBool() as boolean);
      }
      return values;
    }
  }

  /**
   * Ensures the buffer has enough capacity for writing
   * @param bytesNeeded - Number of bytes needed from current position
   */
  private ensureCapacity(bytesNeeded: number): void {
    if (!this.isWritable) {
      throw new Error('Stream is not writable. Create stream with writable=true to enable writing.');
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

  // Primitive data type write operations (little-endian)

  /**
   * Writes unsigned 8-bit integer(s)
   * @param values - Values to write
   */
  writeU8(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(1);
      this.view.setUint8(this.position, value);
      this.position += 1;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes signed 8-bit integer(s)
   * @param values - Values to write
   */
  writeI8(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(1);
      this.view.setInt8(this.position, value);
      this.position += 1;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned 16-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  writeU16(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(2);
      this.view.setUint16(this.position, value, true); // true = little-endian
      this.position += 2;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes signed 16-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  writeI16(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(2);
      this.view.setInt16(this.position, value, true); // true = little-endian
      this.position += 2;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned 32-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  writeU32(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(4);
      this.view.setUint32(this.position, value, true); // true = little-endian
      this.position += 4;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes signed 32-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  writeI32(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(4);
      this.view.setInt32(this.position, value, true); // true = little-endian
      this.position += 4;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes 32-bit float(s) (little-endian)
   * @param values - Values to write
   */
  writeF32(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(4);
      this.view.setFloat32(this.position, value, true); // true = little-endian
      this.position += 4;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes 64-bit float(s) (little-endian)
   * @param values - Values to write
   */
  writeF64(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(8);
      this.view.setFloat64(this.position, value, true); // true = little-endian
      this.position += 8;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes unsigned 64-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  writeU64(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(8);
      this.view.setBigUint64(this.position, BigInt(value), true);
      this.position += 8;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes signed 64-bit integer(s) (little-endian)
   * @param values - Values to write
   */
  writeI64(...values: number[]): void {
    for (const value of values) {
      this.ensureCapacity(8);
      this.view.setBigInt64(this.position, BigInt(value), true);
      this.position += 8;
      this.maxPosition = Math.max(this.maxPosition, this.position);
    }
  }

  /**
   * Writes boolean value(s) (1 byte each)
   * @param values - Values to write
   */
  writeBool(...values: boolean[]): void {
    for (const value of values) {
      this.writeU8(value ? 1 : 0);
    }
  }

  // Vector and matrix I/O operations

  /**
   * Reads Vector2 (2D vector)
   * @param count - Number of vectors to read (default: 1)
   * @returns Single Vector or array of Vectors
   */
  readVec2(count: number = 1): Vector | Vector[] {
    if (count === 1) {
      const x = this.readF32() as number;
      const y = this.readF32() as number;
      return new Vector(x, y);
    } else {
      const vectors: Vector[] = [];
      for (let i = 0; i < count; i++) {
        vectors.push(this.readVec2() as Vector);
      }
      return vectors;
    }
  }

  /**
   * Reads Vector3 (3D vector)
   * @param count - Number of vectors to read (default: 1)
   * @returns Single Vector or array of Vectors
   */
  readVec3(count: number = 1): Vector | Vector[] {
    if (count === 1) {
      const x = this.readF32() as number;
      const y = this.readF32() as number;
      const z = this.readF32() as number;
      return new Vector(x, y, z);
    } else {
      const vectors: Vector[] = [];
      for (let i = 0; i < count; i++) {
        vectors.push(this.readVec3() as Vector);
      }
      return vectors;
    }
  }

  /**
   * Reads Vector4 (4D vector)
   * @param count - Number of vectors to read (default: 1)
   * @returns Single Vector or array of Vectors
   */
  readVec4(count: number = 1): Vector | Vector[] {
    if (count === 1) {
      const x = this.readF32() as number;
      const y = this.readF32() as number;
      const z = this.readF32() as number;
      const w = this.readF32() as number;
      return new Vector(x, y, z, w);
    } else {
      const vectors: Vector[] = [];
      for (let i = 0; i < count; i++) {
        vectors.push(this.readVec4() as Vector);
      }
      return vectors;
    }
  }

  /**
   * Reads Quaternion
   * @param count - Number of quaternions to read (default: 1)
   * @returns Single Quaternion or array of Quaternions
   */
  readQuat(count: number = 1): Quaternion | Quaternion[] {
    if (count === 1) {
      const x = this.readF32() as number;
      const y = this.readF32() as number;
      const z = this.readF32() as number;
      const w = this.readF32() as number;
      return new Quaternion(x, y, z, w);
    } else {
      const quaternions: Quaternion[] = [];
      for (let i = 0; i < count; i++) {
        quaternions.push(this.readQuat() as Quaternion);
      }
      return quaternions;
    }
  }

  /**
   * Reads Matrix4 (4x4 matrix)
   * @param count - Number of matrices to read (default: 1)
   * @returns Single Matrix4 or array of Matrix4
   */
  readMat4(count: number = 1): Matrix4 | Matrix4[] {
    if (count === 1) {
      const values: number[] = [];
      for (let i = 0; i < 16; i++) {
        values.push(this.readF32() as number);
      }
      return new Matrix4(...values);
    } else {
      const matrices: Matrix4[] = [];
      for (let i = 0; i < count; i++) {
        matrices.push(this.readMat4() as Matrix4);
      }
      return matrices;
    }
  }

  /**
   * Writes Vector2 (2D vector)
   * @param vectors - Vectors to write
   */
  writeVec2(...vectors: Vector[]): void {
    for (const vector of vectors) {
      this.writeF32(vector.x, vector.y);
    }
  }

  /**
   * Writes Vector3 (3D vector)
   * @param vectors - Vectors to write
   */
  writeVec3(...vectors: Vector[]): void {
    for (const vector of vectors) {
      const z = vector.z !== undefined ? vector.z : 0;
      this.writeF32(vector.x, vector.y, z);
    }
  }

  /**
   * Writes Vector4 (4D vector)
   * @param vectors - Vectors to write
   */
  writeVec4(...vectors: Vector[]): void {
    for (const vector of vectors) {
      const z = vector.z !== undefined ? vector.z : 0;
      const w = vector.w !== undefined ? vector.w : 0;
      this.writeF32(vector.x, vector.y, z, w);
    }
  }

  /**
   * Writes Quaternion
   * @param quaternions - Quaternions to write
   */
  writeQuat(...quaternions: Quaternion[]): void {
    for (const quat of quaternions) {
      this.writeF32(quat.x, quat.y, quat.z, quat.w);
    }
  }

  /**
   * Writes Matrix4 (4x4 matrix)
   * @param matrices - Matrices to write
   */
  writeMat4(...matrices: Matrix4[]): void {
    for (const matrix of matrices) {
      const values = Array.from(matrix);
      this.writeF32(...values);
    }
  }

  // String I/O operations with encoding support

  /**
   * Reads a null-terminated string
   * @param encoding - Text encoding (default: 'utf-8')
   * @returns String value
   */
  readCString(encoding: string = 'utf-8'): string {
    encoding = encoding.toLowerCase();
    const bytes: number[] = [];
    
    if (encoding === 'utf-16le' || encoding === 'utf16le') {
      // UTF-16LE uses 2-byte null terminator
      while (this.position < this.buffer.byteLength - 1) {
        const byte1 = this.readU8() as number;
        const byte2 = this.readU8() as number;
        
        if (byte1 === 0 && byte2 === 0) {
          break; // Null terminator found
        }
        
        bytes.push(byte1, byte2);
      }
    } else {
      // Single-byte encodings
      while (this.position < this.buffer.byteLength) {
        const byte = this.readU8() as number;
        if (byte === 0) {
          break; // Null terminator found
        }
        bytes.push(byte);
      }
    }
    
    return this.decodeString(new Uint8Array(bytes), encoding);
  }

  /**
   * Reads a fixed-size string
   * @param size - Number of bytes to read
   * @param encoding - Text encoding (default: 'utf-8')
   * @param nullTerminated - Whether to stop at null terminator (default: false)
   * @returns String value
   */
  readString(size: number, encoding: string = 'utf-8', nullTerminated: boolean = false): string {
    if (this.position + size > this.buffer.byteLength) {
      throw new Error('Cannot read beyond end of stream');
    }
    
    const bytes = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      bytes[i] = this.readU8() as number;
    }
    
    if (nullTerminated) {
      // Find null terminator and truncate
      const nullIndex = bytes.indexOf(0);
      if (nullIndex !== -1) {
        return this.decodeString(bytes.slice(0, nullIndex), encoding);
      }
    }
    
    return this.decodeString(bytes, encoding);
  }

  /**
   * Reads a length-prefixed string (length as U32)
   * @param encoding - Text encoding (default: 'utf-8')
   * @returns String value
   */
  readLengthPrefixedString(encoding: string = 'utf-8'): string {
    const length = this.readU32() as number;
    if (length === 0) {
      return '';
    }
    return this.readString(length, encoding);
  }

  /**
   * Writes a null-terminated string
   * @param value - String to write
   * @param encoding - Text encoding (default: 'utf-8')
   */
  writeCString(value: string, encoding: string = 'utf-8'): void {
    const bytes = this.encodeString(value, encoding);
    this.writeU8(...Array.from(bytes));
    
    encoding = encoding.toLowerCase();
    if (encoding === 'utf-16le' || encoding === 'utf16le') {
      // UTF-16LE uses 2-byte null terminator
      this.writeU8(0, 0);
    } else {
      // Single-byte encodings
      this.writeU8(0);
    }
  }

  /**
   * Writes a fixed-size string with padding
   * @param value - String to write
   * @param size - Total size in bytes
   * @param encoding - Text encoding (default: 'utf-8')
   * @param padByte - Byte value for padding (default: 0)
   */
  writeString(value: string, size: number, encoding: string = 'utf-8', padByte: number = 0): void {
    const bytes = this.encodeString(value, encoding);
    
    if (bytes.length > size) {
      throw new Error(`String too long: ${bytes.length} bytes, maximum ${size} bytes`);
    }
    
    // Write string bytes
    this.writeU8(...Array.from(bytes));
    
    // Write padding
    const paddingSize = size - bytes.length;
    for (let i = 0; i < paddingSize; i++) {
      this.writeU8(padByte);
    }
  }

  /**
   * Writes a length-prefixed string (length as U32)
   * @param value - String to write
   * @param encoding - Text encoding (default: 'utf-8')
   */
  writeLengthPrefixedString(value: string, encoding: string = 'utf-8'): void {
    const bytes = this.encodeString(value, encoding);
    this.writeU32(bytes.length);
    if (bytes.length > 0) {
      this.writeU8(...Array.from(bytes));
    }
  }

  /**
   * Encodes a string to bytes using the specified encoding
   * @param value - String to encode
   * @param encoding - Text encoding
   * @returns Encoded bytes
   */
  public encodeString(value: string, encoding: string): Uint8Array {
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
            throw new Error(`Non-ASCII character found: ${value[i]} (code ${charCode})`);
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
            throw new Error(`Character outside Latin-1 range: ${value[i]} (code ${charCode})`);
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
        throw new Error(`Unsupported encoding: ${encoding}`);
    }
  }

  /**
   * Reads a null-terminated string (alias for readCString)
   * @returns String value
   */
  readStringUntil0(): string {
    return this.readCString();
  }

  /**
   * Decodes bytes to a string using the specified encoding
   * @param bytes - Bytes to decode
   * @param encoding - Text encoding
   * @returns Decoded string
   */
  public decodeString(bytes: Uint8Array, encoding: string): string {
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
            throw new Error(`Non-ASCII byte found: ${bytes[i]}`);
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
          throw new Error('UTF-16LE requires even number of bytes');
        }
        let utf16Result = '';
        for (let i = 0; i < bytes.length; i += 2) {
          const charCode = bytes[i] | (bytes[i + 1] << 8);
          utf16Result += String.fromCharCode(charCode);
        }
        return utf16Result;
      }
      
      default:
        throw new Error(`Unsupported encoding: ${encoding}`);
    }
  }

  /**
   * Reads a string with 16-bit length prefix
   * @param encoding - Text encoding (default: 'utf-8')
   * @returns Array with string value
   */
  readStringSized16(encoding: string = 'utf-8'): [string] {
    const length = this.readU16() as number;
    if (length === 0) {
      return [''];
    }
    return [this.readString(length, encoding)];
  }

  /**
   * Writes a string with 16-bit length prefix
   * @param value - String to write
   * @param encoding - Text encoding (default: 'utf-8')
   */
  writeStringSized16(value: string, encoding: string = 'utf-8'): void {
    const bytes = this.encodeString(value, encoding);
    this.writeU16(bytes.length);
    this.writeU8(...Array.from(bytes));
  }

  /**
   * Writes raw bytes to the stream
   * @param data - Bytes to write as Uint8Array
   */
  writeBytes(data: Uint8Array): void {
    if (!this.isWritable) {
      throw new Error('Stream is not writable');
    }
    
    this.ensureCapacity(data.length);
    const uint8View = new Uint8Array(this.buffer);
    uint8View.set(data, this.position);
    this.position += data.length;
    this.maxPosition = Math.max(this.maxPosition, this.position);
  }

  /**
   * Reads raw bytes from the stream
   * @param count - Number of bytes to read
   * @returns Uint8Array containing the read bytes
   */
  read(count: number): Uint8Array {
    if (this.position + count > this.buffer.byteLength) {
      throw new Error(`Cannot read ${count} bytes: would exceed buffer bounds`);
    }
    
    const result = new Uint8Array(this.buffer, this.position, count);
    this.position += count;
    return result;
  }

  /**
   * Pads the stream position to the specified alignment
   * @param alignment - Byte alignment (e.g., 4 for 4-byte alignment)
   */
  padAlign(alignment: number): void {
    if (alignment <= 0) {
      throw new Error('Alignment must be positive');
    }
    
    const remainder = this.position % alignment;
    if (remainder !== 0) {
      const paddingBytes = alignment - remainder;
      if (this.isWritable) {
        // Write padding bytes (zeros)
        for (let i = 0; i < paddingBytes; i++) {
          this.writeU8(0);
        }
      } else {
        // Just skip padding bytes when reading
        this.skip(paddingBytes);
      }
    }
  }

  /**
   * Advances the position by the specified number of bytes (Python-style)
   * @param length - Number of bytes to skip
   */
  pad(length: number): void {
    this.skip(length);
  }

  /**
   * Gets the end position of the stream (Python-style)
   * @returns End position in bytes
   */
  end(): number {
    const currentPos = this.tell();
    this.seek(0, 2); // Seek to end
    const endPos = this.tell();
    this.seek(currentPos); // Return to original position
    return endPos;
  }

  /**
   * Reads Matrix4 (4x4 matrix) - alias for readMat4()
   * @param count - Number of matrices to read (default: 1)
   * @returns Single Matrix4 or array of Matrix4
   */
  readMtx4(count: number = 1): Matrix4 | Matrix4[] {
    return this.readMat4(count);
  }

  // Python-style method aliases for compatibility

  /**
   * Python-style alias for readU8
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_u8(count: number = 1): number[] {
    const result = this.readU8(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readI8
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_i8(count: number = 1): number[] {
    const result = this.readI8(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readU16
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_u16(count: number = 1): number[] {
    const result = this.readU16(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readI16
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_i16(count: number = 1): number[] {
    const result = this.readI16(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readU32
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_u32(count: number = 1): number[] {
    const result = this.readU32(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readI32
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_i32(count: number = 1): number[] {
    const result = this.readI32(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readU64
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_u64(count: number = 1): number[] {
    const result = this.readU64(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readI64
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_i64(count: number = 1): number[] {
    const result = this.readI64(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readF32
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_f32(count: number = 1): number[] {
    const result = this.readF32(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readF64
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_f64(count: number = 1): number[] {
    const result = this.readF64(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readBool
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array when count=1, array when count>1
   */
  read_b(count: number = 1): boolean[] {
    const result = this.readBool(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readVec2
   * @param count - Number of vectors to read (default: 1)
   * @returns Array of vectors
   */
  read_vec2(count: number = 1): Vector[] {
    const result = this.readVec2(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readVec3
   * @param count - Number of vectors to read (default: 1)
   * @returns Array of vectors
   */
  read_vec3(count: number = 1): Vector[] {
    const result = this.readVec3(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readVec4
   * @param count - Number of vectors to read (default: 1)
   * @returns Array of vectors
   */
  read_vec4(count: number = 1): Vector[] {
    const result = this.readVec4(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readQuat
   * @param count - Number of quaternions to read (default: 1)
   * @returns Array of quaternions
   */
  read_quat(count: number = 1): Quaternion[] {
    const result = this.readQuat(count);
    return Array.isArray(result) ? result : [result];
  }

  /**
   * Python-style alias for readMat4 - returns tuple format
   * @returns Tuple-like array with single Matrix4
   */
  read_mtx4(): [Matrix4] {
    return [this.readMat4() as Matrix4];
  }

  /**
   * Python-style alias for readString - returns tuple format
   * @param length - Number of bytes to read
   * @param encoding - Text encoding (default: 'ascii')
   * @returns Tuple-like array with single string
   */
  read_s(length: number, encoding: string = 'ascii'): [string] {
    return [this.readString(length, encoding)];
  }

  /**
   * Python-style alias for readCString - returns tuple format
   * @returns Tuple-like array with single string
   */
  read_c_until0(): [string] {
    return [this.readCString('ascii')];
  }

  // Python-style write method aliases

  /**
   * Python-style alias for writeU8
   * @param values - Values to write
   */
  write_u8(...values: number[]): void {
    this.writeU8(...values);
  }

  /**
   * Python-style alias for writeI8
   * @param values - Values to write
   */
  write_i8(...values: number[]): void {
    this.writeI8(...values);
  }

  /**
   * Python-style alias for writeU16
   * @param values - Values to write
   */
  write_u16(...values: number[]): void {
    this.writeU16(...values);
  }

  /**
   * Python-style alias for writeI16
   * @param values - Values to write
   */
  write_i16(...values: number[]): void {
    this.writeI16(...values);
  }

  /**
   * Python-style alias for writeU32
   * @param values - Values to write
   */
  write_u32(...values: number[]): void {
    this.writeU32(...values);
  }

  /**
   * Python-style alias for writeI32
   * @param values - Values to write
   */
  write_i32(...values: number[]): void {
    this.writeI32(...values);
  }

  /**
   * Python-style alias for writeU64
   * @param values - Values to write
   */
  write_u64(...values: number[]): void {
    this.writeU64(...values);
  }

  /**
   * Python-style alias for writeI64
   * @param values - Values to write
   */
  write_i64(...values: number[]): void {
    this.writeI64(...values);
  }

  /**
   * Python-style alias for writeF32
   * @param values - Values to write
   */
  write_f32(...values: number[]): void {
    this.writeF32(...values);
  }

  /**
   * Python-style alias for writeF64
   * @param values - Values to write
   */
  write_f64(...values: number[]): void {
    this.writeF64(...values);
  }

  /**
   * Python-style alias for writeBool
   * @param values - Values to write
   */
  write_b(...values: boolean[]): void {
    this.writeBool(...values);
  }

  /**
   * Python-style alias for writeVec2
   * @param values - Vectors to write
   */
  write_vec2(...values: Vector[]): void {
    this.writeVec2(...values);
  }

  /**
   * Python-style alias for writeVec3
   * @param values - Vectors to write
   */
  write_vec3(...values: Vector[]): void {
    this.writeVec3(...values);
  }

  /**
   * Python-style alias for writeVec4
   * @param values - Vectors to write
   */
  write_vec4(...values: Vector[]): void {
    this.writeVec4(...values);
  }

  /**
   * Python-style alias for writeQuat
   * @param values - Quaternions to write
   */
  write_quat(...values: Quaternion[]): void {
    this.writeQuat(...values);
  }

  /**
   * Python-style alias for writeMat4
   * @param matrix - Matrix to write
   */
  write_mtx4(matrix: Matrix4): void {
    this.writeMat4(matrix);
  }

  /**
   * Python-style string write method
   * @param value - String to write
   * @param encoding - Text encoding (default: 'ascii')
   */
  write_s(value: string, encoding: string = 'ascii'): void {
    const bytes = this.encodeString(value, encoding);
    this.writeU8(...Array.from(bytes));
  }

  // Missing Python methods

  /**
   * Reads a padded string, removing null bytes
   * @param length - Number of bytes to read
   * @param encoding - Text encoding (default: 'ascii')
   * @returns Tuple-like array with single string
   */
  read_s_padded(length: number, encoding: string = 'ascii'): [string] {
    if (this.position + length > this.buffer.byteLength) {
      throw new Error('Cannot read beyond end of stream');
    }
    
    const bytes: number[] = [];
    for (let i = 0; i < length; i++) {
      const byte = this.readU8() as number;
      if (byte !== 0) {
        bytes.push(byte);
      }
    }
    
    const result = this.decodeString(new Uint8Array(bytes), encoding);
    return [result];
  }

  /**
   * Reads a 16-bit length-prefixed string
   * @param encoding - Text encoding (default: 'ascii')
   * @returns Tuple-like array with single string
   */
  read_s_sized16(encoding: string = 'ascii'): [string] {
    const length = this.readU16() as number;
    if (length === 0) {
      return [''];
    }
    return this.read_s(length, encoding);
  }

  /**
   * Reads a 32-bit length-prefixed string
   * @param encoding - Text encoding (default: 'ascii')
   * @returns Tuple-like array with single string
   */
  read_s_sized32(encoding: string = 'ascii'): [string] {
    const length = this.readU32() as number;
    if (length === 0) {
      return [''];
    }
    return this.read_s(length, encoding);
  }

  /**
   * Reads characters separated by null bytes
   * @param length - Number of characters to read
   * @returns Tuple-like array with single string
   */
  read_c_sep_0(length: number): [string] {
    let result = '';
    for (let i = 0; i < length; i++) {
      const char = this.readU8() as number;
      result += String.fromCharCode(char);
      this.skip(1); // Skip null separator
    }
    return [result];
  }

  /**
   * Reads unsigned long (32-bit) for RST format
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array
   */
  read_ul(count: number = 1): number[] {
    return this.read_u32(count);
  }

  /**
   * Reads unsigned long long (64-bit) for RST format
   * @param count - Number of values to read (default: 1)
   * @returns Tuple-like array
   */
  read_ull(count: number = 1): number[] {
    return this.read_u64(count);
  }



  // Additional Python-style write methods

  /**
   * Writes unsigned long (32-bit) for RST format
   * @param values - Values to write
   */
  write_ul(...values: number[]): void {
    this.write_u32(...values);
  }

  /**
   * Writes unsigned long long (64-bit) for RST format
   * @param values - Values to write
   */
  write_ull(...values: number[]): void {
    this.write_u64(...values);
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
    this.writeU8(...Array.from(bytes));
    
    // Write null padding
    const paddingSize = length - bytes.length;
    for (let i = 0; i < paddingSize; i++) {
      this.writeU8(0);
    }
  }

  /**
   * Writes a 16-bit length-prefixed string
   * @param value - String to write
   * @param encoding - Text encoding (default: 'ascii')
   */
  write_s_sized16(value: string, encoding: string = 'ascii'): void {
    const bytes = this.encodeString(value, encoding);
    this.writeU16(bytes.length);
    this.writeU8(...Array.from(bytes));
  }

  /**
   * Writes a 32-bit length-prefixed string
   * @param value - String to write
   * @param encoding - Text encoding (default: 'ascii')
   */
  write_s_sized32(value: string, encoding: string = 'ascii'): void {
    const bytes = this.encodeString(value, encoding);
    this.writeU32(bytes.length);
    this.writeU8(...Array.from(bytes));
  }

  /**
   * Writes characters separated by null bytes
   * @param value - String to write
   */
  write_c_sep_0(value: string): void {
    for (const char of value) {
      this.writeU8(char.charCodeAt(0));
      this.writeU8(0); // Null separator
    }
  }

}