import * as fs from 'fs';
import { Vector } from '../structures/vector';
import { Quaternion } from '../structures/quaternion';
import { Matrix4 } from '../structures/matrix4';

export class BinStreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BinStreamError';
  }
}

export class BinStream {
  private buffer: Buffer;
  private position: number = 0;
  private isWritable: boolean = false;
  private filePath?: string;
  private fileMode?: string;

  constructor(buffer: Buffer, writable: boolean = false, filePath?: string, fileMode?: string) {
    this.buffer = buffer;
    this.isWritable = writable;
    this.filePath = filePath;
    this.fileMode = fileMode;
  }

  static fromFile(path: string, mode?: string): BinStream {
    try {
      if (mode === 'wb' || mode === 'w') {
        // Write mode - create empty writable stream with path
        return new BinStream(Buffer.alloc(0), true, path, mode);
      } else {
        // Read mode (default)
        const buffer = fs.readFileSync(path);
        return new BinStream(buffer, false, path, mode);
      }
    } catch (error) {
      throw new BinStreamError(`Failed to read file: ${path}`);
    }
  }

  static create(size: number = 0): BinStream {
    return new BinStream(Buffer.alloc(size), true);
  }

  static fromBuffer(buffer: Buffer, writable: boolean = false): BinStream {
    return new BinStream(buffer, writable);
  }

  // Stream management
  tell(): number {
    return this.position;
  }

  seek(pos: number, mode: number = 0): void {
    let targetPos: number;
    
    if (mode === 0) {
      // Absolute position
      targetPos = Math.max(0, pos);
    } else if (mode === 1) {
      // Relative to current position
      targetPos = Math.max(0, this.position + pos);
    } else if (mode === 2) {
      // Relative to end
      targetPos = Math.max(0, this.buffer.length + pos);
    } else {
      targetPos = Math.max(0, pos);
    }

    // If writable and seeking beyond buffer, expand it
    if (this.isWritable && targetPos > this.buffer.length) {
      this.expandBuffer(targetPos);
    }
    
    // Clamp to buffer bounds
    this.position = Math.min(targetPos, this.buffer.length);
  }

  pad(length: number): void {
    this.position = Math.min(this.position + length, this.buffer.length);
  }

  end(): number {
    return this.buffer.length;
  }

  close(): void {
    // If we have a file path and we're in write mode, write the buffer to the file
    if (this.filePath && (this.fileMode === 'wb' || this.fileMode === 'w')) {
      // Write the entire buffer up to the current position
      const dataToWrite = this.buffer.subarray(0, this.position);
      fs.writeFileSync(this.filePath, dataToWrite);
    }
  }

  raw(): Buffer {
    return this.buffer;
  }

  private checkBounds(length: number): void {
    if (this.position + length > this.buffer.length) {
      throw new BinStreamError(`Read beyond buffer bounds: position ${this.position}, length ${length}, buffer size ${this.buffer.length}`);
    }
  }

  private ensureWritable(): void {
    if (!this.isWritable) {
      throw new BinStreamError('Stream is not writable');
    }
  }

  private expandBuffer(requiredSize: number): void {
    if (requiredSize > this.buffer.length) {
      // Expand to exactly the required size (Python behavior)
      const newBuffer = Buffer.alloc(requiredSize);
      this.buffer.copy(newBuffer);
      this.buffer = newBuffer;
    }
  }

  // Read methods - matching Python API exactly
  read_fmt(fmt: string, fmt_size?: number): number[] | boolean[] {
    // Simple format string parser for basic types
    const match = fmt.match(/^<(\d*)([bBhHiIqQfd?])$/);
    if (!match) {
      throw new BinStreamError(`Unsupported format string: ${fmt}`);
    }

    const count = match[1] ? parseInt(match[1]) : 1;
    const type = match[2];
    const actualSize = fmt_size || this.getFormatSize(fmt);

    this.checkBounds(actualSize);

    const result: number[] = [];
    switch (type) {
      case '?': // bool
        return this.read_b(count);
      case 'b': // signed char
        return this.read_i8(count);
      case 'B': // unsigned char
        return this.read_u8(count);
      case 'h': // short
        return this.read_i16(count);
      case 'H': // unsigned short
        return this.read_u16(count);
      case 'i': // int
        return this.read_i32(count);
      case 'I': // unsigned int
        return this.read_u32(count);
      case 'q': // long long
        return this.read_i64(count).map(n => Number(n));
      case 'Q': // unsigned long long
        return this.read_u64(count).map(n => Number(n));
      case 'f': // float
        return this.read_f32(count);
      case 'd': // double
        return this.read_f64(count);
      default:
        throw new BinStreamError(`Unsupported format type: ${type}`);
    }
  }

  private getFormatSize(fmt: string): number {
    const match = fmt.match(/^<(\d*)([bBhHiIqQfd?])$/);
    if (!match) return 0;

    const count = match[1] ? parseInt(match[1]) : 1;
    const type = match[2];

    const sizes: { [key: string]: number } = {
      '?': 1, 'b': 1, 'B': 1,
      'h': 2, 'H': 2,
      'i': 4, 'I': 4,
      'q': 8, 'Q': 8,
      'f': 4, 'd': 8
    };

    return (sizes[type] || 0) * count;
  }

  read(length: number): Buffer {
    this.checkBounds(length);
    const result = this.buffer.subarray(this.position, this.position + length);
    this.position += length;
    return result;
  }

  read_b(count: number = 1): boolean[] {
    this.checkBounds(count);
    const result: boolean[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readUInt8(this.position) !== 0);
      this.position += 1;
    }
    return result;
  }

  read_i8(count: number = 1): number[] {
    this.checkBounds(count);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readInt8(this.position));
      this.position += 1;
    }
    return result;
  }

  read_u8(count: number = 1): number[] {
    this.checkBounds(count);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readUInt8(this.position));
      this.position += 1;
    }
    return result;
  }

  read_i16(count: number = 1): number[] {
    this.checkBounds(count * 2);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readInt16LE(this.position));
      this.position += 2;
    }
    return result;
  }

  read_u16(count: number = 1): number[] {
    this.checkBounds(count * 2);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readUInt16LE(this.position));
      this.position += 2;
    }
    return result;
  }

  read_i32(count: number = 1): number[] {
    this.checkBounds(count * 4);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readInt32LE(this.position));
      this.position += 4;
    }
    return result;
  }

  read_u32(count: number = 1): number[] {
    this.checkBounds(count * 4);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readUInt32LE(this.position));
      this.position += 4;
    }
    return result;
  }

  read_i64(count: number = 1): bigint[] {
    this.checkBounds(count * 8);
    const result: bigint[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readBigInt64LE(this.position));
      this.position += 8;
    }
    return result;
  }

  read_u64(count: number = 1): bigint[] {
    this.checkBounds(count * 8);
    const result: bigint[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readBigUInt64LE(this.position));
      this.position += 8;
    }
    return result;
  }

  read_f32(count: number = 1): number[] {
    this.checkBounds(count * 4);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readFloatLE(this.position));
      this.position += 4;
    }
    return result;
  }

  read_f64(count: number = 1): number[] {
    this.checkBounds(count * 8);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push(this.buffer.readDoubleLE(this.position));
      this.position += 8;
    }
    return result;
  }

  read_ul(count: number = 1): number[] {
    // For RST - unsigned long (32-bit)
    return this.read_u32(count);
  }

  read_ull(count: number = 1): bigint[] {
    // For RST - unsigned long long (64-bit)
    return this.read_u64(count);
  }

  read_vec2(count: number = 1): Vector[] {
    this.checkBounds(count * 8);
    const result: Vector[] = [];
    for (let i = 0; i < count; i++) {
      const x = this.buffer.readFloatLE(this.position);
      const y = this.buffer.readFloatLE(this.position + 4);
      result.push(new Vector(x, y));
      this.position += 8;
    }
    return result;
  }

  read_vec3(count: number = 1): Vector[] {
    this.checkBounds(count * 12);
    const result: Vector[] = [];
    for (let i = 0; i < count; i++) {
      const x = this.buffer.readFloatLE(this.position);
      const y = this.buffer.readFloatLE(this.position + 4);
      const z = this.buffer.readFloatLE(this.position + 8);
      result.push(new Vector(x, y, z));
      this.position += 12;
    }
    return result;
  }

  read_vec4(count: number = 1): Vector[] {
    this.checkBounds(count * 16);
    const result: Vector[] = [];
    for (let i = 0; i < count; i++) {
      const x = this.buffer.readFloatLE(this.position);
      const y = this.buffer.readFloatLE(this.position + 4);
      const z = this.buffer.readFloatLE(this.position + 8);
      const w = this.buffer.readFloatLE(this.position + 12);
      result.push(new Vector(x, y, z, w));
      this.position += 16;
    }
    return result;
  }

  read_quat(count: number = 1): Quaternion[] {
    this.checkBounds(count * 16);
    const result: Quaternion[] = [];
    for (let i = 0; i < count; i++) {
      const x = this.buffer.readFloatLE(this.position);
      const y = this.buffer.readFloatLE(this.position + 4);
      const z = this.buffer.readFloatLE(this.position + 8);
      const w = this.buffer.readFloatLE(this.position + 12);
      result.push(new Quaternion(x, y, z, w));
      this.position += 16;
    }
    return result;
  }

  read_mtx4(): [Matrix4] {
    this.checkBounds(64);
    const values: number[] = [];
    for (let i = 0; i < 16; i++) {
      values.push(this.buffer.readFloatLE(this.position + i * 4));
    }
    this.position += 64;
    return [new Matrix4(...values)];
  }

  read_s(length: number, encoding: BufferEncoding = 'ascii'): [string] {
    this.checkBounds(length);
    const result = this.buffer.subarray(this.position, this.position + length).toString(encoding);
    this.position += length;
    return [result];
  }

  read_s_padded(length: number, encoding: BufferEncoding = 'ascii'): [string] {
    this.checkBounds(length);
    const data = this.buffer.subarray(this.position, this.position + length);
    const nullIndex = data.indexOf(0);
    const result = data.subarray(0, nullIndex >= 0 ? nullIndex : data.length).toString(encoding);
    this.position += length;
    return [result];
  }

  read_s_sized16(encoding: BufferEncoding = 'ascii'): [string] {
    this.checkBounds(2);
    const length = this.buffer.readUInt16LE(this.position);
    this.position += 2;
    this.checkBounds(length);
    const result = this.buffer.subarray(this.position, this.position + length).toString(encoding);
    this.position += length;
    return [result];
  }

  read_s_sized32(encoding: BufferEncoding = 'ascii'): [string] {
    this.checkBounds(4);
    const length = this.buffer.readUInt32LE(this.position);
    this.position += 4;
    this.checkBounds(length);
    const result = this.buffer.subarray(this.position, this.position + length).toString(encoding);
    this.position += length;
    return [result];
  }

  read_c_until0(): [string] {
    let result = '';
    while (this.position < this.buffer.length) {
      const byte = this.buffer.readUInt8(this.position);
      this.position++;
      if (byte === 0) break;
      result += String.fromCharCode(byte);
    }
    return [result];
  }

  read_c_sep_0(length: number): [string] {
    this.checkBounds(length * 2);
    let result = '';
    for (let i = 0; i < length; i++) {
      result += String.fromCharCode(this.buffer.readUInt8(this.position));
      this.position += 1;
      this.position += 1; // Skip separator
    }
    return [result];
  }

  // Write methods - matching Python API exactly
  write_fmt(fmt: string, ...values: number[]): void {
    this.ensureWritable();

    const match = fmt.match(/^<(\d*)([bBhHiIqQfd?])$/);
    if (!match) {
      throw new BinStreamError(`Unsupported format string: ${fmt}`);
    }

    const count = match[1] ? parseInt(match[1]) : 1;
    const type = match[2];

    if (values.length !== count) {
      throw new BinStreamError(`Format expects ${count} values, got ${values.length}`);
    }

    switch (type) {
      case '?': // bool
        this.write_b(...values);
        break;
      case 'b': // signed char
        this.write_i8(...values);
        break;
      case 'B': // unsigned char
        this.write_u8(...values);
        break;
      case 'h': // short
        this.write_i16(...values);
        break;
      case 'H': // unsigned short
        this.write_u16(...values);
        break;
      case 'i': // int
        this.write_i32(...values);
        break;
      case 'I': // unsigned int
        this.write_u32(...values);
        break;
      case 'q': // long long
        this.write_i64(...values.map(n => BigInt(n)));
        break;
      case 'Q': // unsigned long long
        this.write_u64(...values.map(n => BigInt(n)));
        break;
      case 'f': // float
        this.write_f32(...values);
        break;
      case 'd': // double
        this.write_f64(...values);
        break;
      default:
        throw new BinStreamError(`Unsupported format type: ${type}`);
    }
  }

  write(values: Buffer): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length);
    values.copy(this.buffer, this.position);
    this.position += values.length;
  }

  write_b(...values: (boolean | number)[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length);
    for (const value of values) {
      this.buffer.writeUInt8(value ? 1 : 0, this.position);
      this.position += 1;
    }
  }

  write_i8(...values: number[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length);
    for (const value of values) {
      this.buffer.writeInt8(value, this.position);
      this.position += 1;
    }
  }

  write_u8(...values: number[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length);
    for (const value of values) {
      this.buffer.writeUInt8(value, this.position);
      this.position += 1;
    }
  }

  write_i16(...values: number[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 2);
    for (const value of values) {
      this.buffer.writeInt16LE(value, this.position);
      this.position += 2;
    }
  }

  write_u16(...values: number[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 2);
    for (const value of values) {
      this.buffer.writeUInt16LE(value, this.position);
      this.position += 2;
    }
  }

  write_i32(...values: number[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 4);
    for (const value of values) {
      this.buffer.writeInt32LE(value, this.position);
      this.position += 4;
    }
  }

  write_u32(...values: number[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 4);
    for (const value of values) {
      this.buffer.writeUInt32LE(value, this.position);
      this.position += 4;
    }
  }

  write_i64(...values: bigint[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 8);
    for (const value of values) {
      this.buffer.writeBigInt64LE(value, this.position);
      this.position += 8;
    }
  }

  write_u64(...values: bigint[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 8);
    for (const value of values) {
      this.buffer.writeBigUInt64LE(value, this.position);
      this.position += 8;
    }
  }

  write_f32(...values: number[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 4);
    for (const value of values) {
      this.buffer.writeFloatLE(value, this.position);
      this.position += 4;
    }
  }

  write_f64(...values: number[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 8);
    for (const value of values) {
      this.buffer.writeDoubleLE(value, this.position);
      this.position += 8;
    }
  }

  write_ul(...values: number[]): void {
    // For RST - unsigned long (32-bit)
    this.write_u32(...values);
  }

  write_ull(...values: bigint[]): void {
    // For RST - unsigned long long (64-bit)
    this.write_u64(...values);
  }

  write_vec2(...values: Vector[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 8);
    for (const vec of values) {
      this.buffer.writeFloatLE(vec.x, this.position);
      this.buffer.writeFloatLE(vec.y, this.position + 4);
      this.position += 8;
    }
  }

  write_vec3(...values: Vector[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 12);
    for (const vec of values) {
      this.buffer.writeFloatLE(vec.x, this.position);
      this.buffer.writeFloatLE(vec.y, this.position + 4);
      this.buffer.writeFloatLE(vec.z || 0, this.position + 8);
      this.position += 12;
    }
  }

  write_vec4(...values: Vector[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 16);
    for (const vec of values) {
      this.buffer.writeFloatLE(vec.x, this.position);
      this.buffer.writeFloatLE(vec.y, this.position + 4);
      this.buffer.writeFloatLE(vec.z || 0, this.position + 8);
      this.buffer.writeFloatLE(vec.w || 0, this.position + 12);
      this.position += 16;
    }
  }

  write_quat(...values: Quaternion[]): void {
    this.ensureWritable();
    this.expandBuffer(this.position + values.length * 16);
    for (const quat of values) {
      this.buffer.writeFloatLE(quat.x, this.position);
      this.buffer.writeFloatLE(quat.y, this.position + 4);
      this.buffer.writeFloatLE(quat.z, this.position + 8);
      this.buffer.writeFloatLE(quat.w, this.position + 12);
      this.position += 16;
    }
  }

  write_mtx4(mtx4: Matrix4): void {
    this.ensureWritable();
    this.expandBuffer(this.position + 64);
    const values = mtx4.toArray();
    for (let i = 0; i < 16; i++) {
      this.buffer.writeFloatLE(values[i], this.position + i * 4);
    }
    this.position += 64;
  }

  write_s(value: string, encoding: BufferEncoding = 'ascii'): void {
    this.ensureWritable();
    const bytes = Buffer.from(value, encoding);
    this.expandBuffer(this.position + bytes.length);
    bytes.copy(this.buffer, this.position);
    this.position += bytes.length;
  }

  write_s_padded(value: string, length: number, encoding: BufferEncoding = 'ascii'): void {
    this.ensureWritable();
    this.expandBuffer(this.position + length);

    if (value.length > length) {
      value = value.substring(0, length);
    }

    const bytes = Buffer.from(value, encoding);
    bytes.copy(this.buffer, this.position);

    // Fill remaining space with null bytes
    for (let i = bytes.length; i < length; i++) {
      this.buffer.writeUInt8(0, this.position + i);
    }

    this.position += length;
  }

  write_s_sized16(value: string, encoding: BufferEncoding = 'ascii'): void {
    this.ensureWritable();
    const bytes = Buffer.from(value, encoding);
    this.expandBuffer(this.position + 2 + bytes.length);

    this.buffer.writeUInt16LE(bytes.length, this.position);
    this.position += 2;
    bytes.copy(this.buffer, this.position);
    this.position += bytes.length;
  }

  write_s_sized32(value: string, encoding: BufferEncoding = 'ascii'): void {
    this.ensureWritable();
    const bytes = Buffer.from(value, encoding);
    this.expandBuffer(this.position + 4 + bytes.length);

    this.buffer.writeUInt32LE(bytes.length, this.position);
    this.position += 4;
    bytes.copy(this.buffer, this.position);
    this.position += bytes.length;
  }

  write_c_sep_0(value: string): void {
    this.ensureWritable();
    const bytes = Buffer.from(value, 'ascii');
    this.expandBuffer(this.position + bytes.length * 2);

    for (const byte of bytes) {
      this.buffer.writeUInt8(byte, this.position);
      this.position += 1;
      this.buffer.writeUInt8(0, this.position);
      this.position += 1;
    }
  }

  // Compatibility methods for existing code
  getBuffer(): Buffer {
    return this.buffer.subarray(0, this.position);
  }

  // Legacy method names for backward compatibility
  readBool(count: number = 1): boolean[] {
    return this.read_b(count);
  }

  writeBool(value: boolean): void {
    this.write_b(value ? 1 : 0);
  }

  readInt8(count: number = 1): number[] {
    return this.read_i8(count);
  }

  readUInt8(count: number = 1): number[] {
    return this.read_u8(count);
  }

  readInt16(count: number = 1): number[] {
    return this.read_i16(count);
  }

  readUInt16(count: number = 1): number[] {
    return this.read_u16(count);
  }

  readInt32(count: number = 1): number[] {
    return this.read_i32(count);
  }

  readUInt32(count: number = 1): number[] {
    return this.read_u32(count);
  }

  readFloat32(count: number = 1): number[] {
    return this.read_f32(count);
  }

  readFloat64(count: number = 1): number[] {
    return this.read_f64(count);
  }

  readVec2(count: number = 1): Vector[] {
    return this.read_vec2(count);
  }

  readVec3(count: number = 1): Vector[] {
    return this.read_vec3(count);
  }

  readVec4(count: number = 1): Vector[] {
    return this.read_vec4(count);
  }

  readQuat(count: number = 1): Quaternion[] {
    return this.read_quat(count);
  }

  readMatrix4(): Matrix4 {
    return this.read_mtx4()[0];
  }

  readString(length: number, encoding: BufferEncoding = 'ascii'): string {
    return this.read_s(length, encoding)[0];
  }

  readStringPadded(length: number, encoding: BufferEncoding = 'ascii'): string {
    return this.read_s_padded(length, encoding)[0];
  }

  readStringSized16(encoding: BufferEncoding = 'ascii'): string {
    return this.read_s_sized16(encoding)[0];
  }

  readStringSized32(encoding: BufferEncoding = 'ascii'): string {
    return this.read_s_sized32(encoding)[0];
  }

  readCStringUntil0(): string {
    return this.read_c_until0()[0];
  }

  writeUInt8(...values: number[]): void {
    this.write_u8(...values);
  }

  writeUInt16(...values: number[]): void {
    this.write_u16(...values);
  }

  writeUInt32(...values: number[]): void {
    this.write_u32(...values);
  }

  writeFloat32(...values: number[]): void {
    this.write_f32(...values);
  }

  writeString(value: string, encoding: BufferEncoding = 'ascii'): void {
    this.write_s(value, encoding);
  }

  writeBuffer(buffer: Buffer): void {
    this.ensureWritable();
    this.expandBuffer(this.position + buffer.length);
    buffer.copy(this.buffer, this.position);
    this.position += buffer.length;
  }

  // Additional camelCase aliases for SKL support
  writeVec3(...values: Vector[]): void {
    this.write_vec3(...values);
  }

  writeQuat(...values: Quaternion[]): void {
    this.write_quat(...values);
  }

  writeInt16(...values: number[]): void {
    this.write_i16(...values);
  }

  writeInt32(...values: number[]): void {
    this.write_i32(...values);
  }

  // UInt64 convenience methods for WAD format
  readUInt64(): bigint {
    return this.read_u64(1)[0];
  }

  writeUInt64(value: bigint): void {
    this.write_u64(value);
  }

  // UInt32 array methods for WAD format
  readUInt32Array(count: number): number[] {
    return this.read_u32(count);
  }

  // UInt16 array methods for WAD format  
  readUInt16Array(count: number): number[] {
    return this.read_u16(count);
  }

  // UInt8 array methods for WAD format
  readUInt8Array(count: number): number[] {
    return this.read_u8(count);
  }

}