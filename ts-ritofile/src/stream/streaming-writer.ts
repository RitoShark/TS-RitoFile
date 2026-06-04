import * as fs from "fs";
import { Vector } from "../structures/vector";
import { Quaternion } from "../structures/quaternion";
import { Matrix4 } from "../structures/matrix4";
import { globalBufferPool } from "../core/buffer-pool";
import { floatToHalf } from "./bin-stream";

export class StreamingWriterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StreamingWriterError";
  }
}

/**
 * Performance statistics for StreamingWriter operations
 */
export interface StreamingWriterStats {
  /** Total bytes written */
  bytesWritten: number;
  /** Number of write operations */
  writeCount: number;
  /** Number of flush operations */
  flushCount: number;
  /** Number of batched writes */
  batchedWrites: number;
  /** Number of direct writes (bypassing buffer) */
  directWrites: number;
}

/**
 * StreamingWriter provides memory-efficient file writing by writing directly to disk
 * with automatic buffering for optimal performance. Writes are batched in an internal
 * buffer and automatically flushed when full, reducing system calls.
 *
 * **Optimizations:**
 * - Write buffer batching (default 64KB) reduces system calls
 * - Automatic flushing when buffer is full
 * - Buffer pooling integration for reduced allocations
 * - Performance statistics tracking (optional)
 *
 * @example
 * ```typescript
 * const writer = new StreamingWriter('output.bin');
 * try {
 *   writer.writeUInt32(12345);
 *   writer.writeVec3(new Vector(1.0, 2.0, 3.0));
 *   writer.flush(); // Ensure all data is written
 * } finally {
 *   writer.close();
 * }
 * ```
 */
export class StreamingWriter {
  private fd: number;
  private position: number = 0;
  private closed: boolean = false;

  // Write buffering for performance
  private writeBuffer: Buffer;
  private writeBufferPos: number = 0;
  private readonly writeBufferSize: number;

  // Performance statistics
  private stats: StreamingWriterStats = {
    bytesWritten: 0,
    writeCount: 0,
    flushCount: 0,
    batchedWrites: 0,
    directWrites: 0,
  };
  private readonly enableStats: boolean;

  /**
   * Creates a new StreamingWriter for the specified file path.
   * The file will be created or truncated if it already exists.
   *
   * @param path - The file path to write to
   * @param options - Optional configuration
   * @param options.bufferSize - Write buffer size in bytes (default: 64KB)
   * @param options.enableStats - Enable performance statistics tracking (default: false)
   * @throws {StreamingWriterError} If the file cannot be opened
   */
  constructor(
    path: string,
    options?: { bufferSize?: number; enableStats?: boolean },
  ) {
    try {
      this.fd = fs.openSync(path, "w");
    } catch (error) {
      throw new StreamingWriterError(
        `Failed to open file for writing: ${path}`,
      );
    }

    // Initialize write buffer with optimal size
    // Default 64KB provides good balance between memory and system calls
    this.writeBufferSize = options?.bufferSize || 64 * 1024;
    this.writeBuffer = globalBufferPool.acquire(this.writeBufferSize);
    this.enableStats = options?.enableStats || false;
  }

  /**
   * Returns the current write position in the file.
   *
   * @returns The current position in bytes
   */
  tell(): number {
    return this.position;
  }

  /**
   * Writes a raw buffer to the file with automatic buffering.
   * Small writes are batched in the internal buffer. Large writes
   * that exceed the buffer size are written directly after flushing.
   *
   * @param buffer - The buffer to write
   * @throws {StreamingWriterError} If the stream is closed or write fails
   */
  write(buffer: Buffer): void {
    this.ensureOpen();

    if (this.enableStats) {
      this.stats.writeCount++;
    }

    // If buffer is larger than our write buffer, flush and write directly
    if (buffer.length >= this.writeBufferSize) {
      this.flush();
      this.writeDirectly(buffer);
      if (this.enableStats) {
        this.stats.directWrites++;
      }
      return;
    }

    // If buffer won't fit in remaining space, flush first
    if (this.writeBufferPos + buffer.length > this.writeBufferSize) {
      this.flush();
    }

    // Copy to write buffer
    buffer.copy(this.writeBuffer, this.writeBufferPos);
    this.writeBufferPos += buffer.length;
    this.position += buffer.length;

    if (this.enableStats) {
      this.stats.batchedWrites++;
      this.stats.bytesWritten += buffer.length;
    }
  }

  /**
   * Flushes the internal write buffer to disk.
   * This ensures all buffered data is written to the file.
   * Automatically called when buffer is full or on close().
   *
   * @throws {StreamingWriterError} If flush fails
   */
  flush(): void {
    if (this.writeBufferPos === 0) {
      return; // Nothing to flush
    }

    this.ensureOpen();

    try {
      // Write only the used portion of the buffer
      const dataToWrite = this.writeBuffer.subarray(0, this.writeBufferPos);
      fs.writeSync(this.fd, dataToWrite);
      this.writeBufferPos = 0;

      if (this.enableStats) {
        this.stats.flushCount++;
      }
    } catch (error) {
      throw new StreamingWriterError(`Failed to flush buffer: ${error}`);
    }
  }

  /**
   * Writes a buffer directly to disk without buffering.
   * Used internally for large writes that exceed buffer size.
   *
   * @param buffer - The buffer to write directly
   * @throws {StreamingWriterError} If write fails
   */
  private writeDirectly(buffer: Buffer): void {
    try {
      fs.writeSync(this.fd, buffer);
      this.position += buffer.length;

      if (this.enableStats) {
        this.stats.bytesWritten += buffer.length;
      }
    } catch (error) {
      throw new StreamingWriterError(`Failed to write buffer: ${error}`);
    }
  }

  // ============================================================================
  // Primitive Type Write Methods
  // ============================================================================
  // All primitive write methods follow the same pattern:
  // 1. Ensure stream is open
  // 2. Allocate temporary buffer for the data
  // 3. Write values to buffer
  // 4. Pass buffer to write() which handles buffering/flushing automatically

  /**
   * Writes one or more boolean values (as uint8: 0 or 1).
   *
   * @param values - Boolean values to write
   */
  writeBool(...values: (boolean | number)[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length);
    for (let i = 0; i < values.length; i++) {
      buffer.writeUInt8(values[i] ? 1 : 0, i);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more signed 8-bit integers.
   *
   * @param values - Int8 values to write
   */
  writeInt8(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length);
    for (let i = 0; i < values.length; i++) {
      buffer.writeInt8(values[i], i);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more unsigned 8-bit integers.
   *
   * @param values - UInt8 values to write
   */
  writeUInt8(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length);
    for (let i = 0; i < values.length; i++) {
      buffer.writeUInt8(values[i], i);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more signed 16-bit integers (little-endian).
   *
   * @param values - Int16 values to write
   */
  writeInt16(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 2);
    for (let i = 0; i < values.length; i++) {
      buffer.writeInt16LE(values[i], i * 2);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more unsigned 16-bit integers (little-endian).
   *
   * @param values - UInt16 values to write
   */
  writeUInt16(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 2);
    for (let i = 0; i < values.length; i++) {
      buffer.writeUInt16LE(values[i], i * 2);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more signed 32-bit integers (little-endian).
   *
   * @param values - Int32 values to write
   */
  writeInt32(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 4);
    for (let i = 0; i < values.length; i++) {
      buffer.writeInt32LE(values[i], i * 4);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more unsigned 32-bit integers (little-endian).
   *
   * @param values - UInt32 values to write
   */
  writeUInt32(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 4);
    for (let i = 0; i < values.length; i++) {
      buffer.writeUInt32LE(values[i], i * 4);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more signed 64-bit integers (little-endian).
   *
   * @param values - Int64 values to write
   */
  writeInt64(...values: bigint[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 8);
    for (let i = 0; i < values.length; i++) {
      buffer.writeBigInt64LE(values[i], i * 8);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more unsigned 64-bit integers (little-endian).
   *
   * @param values - UInt64 values to write
   */
  writeUInt64(...values: bigint[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 8);
    for (let i = 0; i < values.length; i++) {
      buffer.writeBigUInt64LE(values[i], i * 8);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more 32-bit floating point numbers (little-endian).
   *
   * @param values - Float32 values to write
   */
  writeFloat32(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 4);
    for (let i = 0; i < values.length; i++) {
      buffer.writeFloatLE(values[i], i * 4);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more IEEE-754 half-precision (float16) numbers (little-endian).
   * Used by packed MAPGEO vertex formats ('e').
   */
  writeFloat16(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 2);
    for (let i = 0; i < values.length; i++) {
      buffer.writeUInt16LE(floatToHalf(values[i]), i * 2);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more 64-bit floating point numbers (little-endian).
   *
   * @param values - Float64 values to write
   */
  writeFloat64(...values: number[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 8);
    for (let i = 0; i < values.length; i++) {
      buffer.writeDoubleLE(values[i], i * 8);
    }
    this.write(buffer);
  }

  // ============================================================================
  // Complex Type Write Methods
  // ============================================================================
  // Methods for writing vectors, quaternions, and matrices

  /**
   * Writes one or more 2D vectors (8 bytes each: x, y as float32).
   *
   * @param values - Vector objects to write (only x, y components used)
   */
  writeVec2(...values: Vector[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 8);
    for (let i = 0; i < values.length; i++) {
      buffer.writeFloatLE(values[i].x, i * 8);
      buffer.writeFloatLE(values[i].y, i * 8 + 4);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more 3D vectors (12 bytes each: x, y, z as float32).
   *
   * @param values - Vector objects to write (x, y, z components)
   */
  writeVec3(...values: Vector[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 12);
    for (let i = 0; i < values.length; i++) {
      buffer.writeFloatLE(values[i].x, i * 12);
      buffer.writeFloatLE(values[i].y, i * 12 + 4);
      buffer.writeFloatLE(values[i].z || 0, i * 12 + 8);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more 4D vectors (16 bytes each: x, y, z, w as float32).
   *
   * @param values - Vector objects to write (x, y, z, w components)
   */
  writeVec4(...values: Vector[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 16);
    for (let i = 0; i < values.length; i++) {
      buffer.writeFloatLE(values[i].x, i * 16);
      buffer.writeFloatLE(values[i].y, i * 16 + 4);
      buffer.writeFloatLE(values[i].z || 0, i * 16 + 8);
      buffer.writeFloatLE(values[i].w || 0, i * 16 + 12);
    }
    this.write(buffer);
  }

  /**
   * Writes one or more quaternions (16 bytes each: x, y, z, w as float32).
   *
   * @param values - Quaternion objects to write
   */
  writeQuat(...values: Quaternion[]): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(values.length * 16);
    for (let i = 0; i < values.length; i++) {
      buffer.writeFloatLE(values[i].x, i * 16);
      buffer.writeFloatLE(values[i].y, i * 16 + 4);
      buffer.writeFloatLE(values[i].z, i * 16 + 8);
      buffer.writeFloatLE(values[i].w, i * 16 + 12);
    }
    this.write(buffer);
  }

  /**
   * Writes a 4x4 matrix (64 bytes: 16 float32 values).
   *
   * @param matrix - Matrix4 object to write
   */
  writeMatrix4(matrix: Matrix4): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(64);
    const values = matrix.toArray();
    for (let i = 0; i < 16; i++) {
      buffer.writeFloatLE(values[i], i * 4);
    }
    this.write(buffer);
  }

  // ============================================================================
  // String Write Methods
  // ============================================================================
  // Methods for writing strings with various formats and encodings

  /**
   * Writes a string with the specified encoding.
   *
   * @param value - The string to write
   * @param encoding - The character encoding (default: 'ascii')
   */
  writeString(value: string, encoding: BufferEncoding = "ascii"): void {
    this.ensureOpen();
    const buffer = Buffer.from(value, encoding);
    this.write(buffer);
  }

  /**
   * Writes a fixed-length string, padding with null bytes if necessary.
   *
   * @param value - The string to write
   * @param length - The total length in bytes (will be padded or truncated)
   * @param encoding - The character encoding (default: 'ascii')
   */
  writeStringPadded(
    value: string,
    length: number,
    encoding: BufferEncoding = "ascii",
  ): void {
    this.ensureOpen();
    const buffer = Buffer.alloc(length);

    if (value.length > length) {
      value = value.substring(0, length);
    }

    const bytes = Buffer.from(value, encoding);
    bytes.copy(buffer, 0);

    this.write(buffer);
  }

  /**
   * Writes a string prefixed with its length as a 16-bit unsigned integer.
   *
   * @param value - The string to write
   * @param encoding - The character encoding (default: 'ascii')
   */
  writeStringSized16(value: string, encoding: BufferEncoding = "ascii"): void {
    this.ensureOpen();
    const bytes = Buffer.from(value, encoding);
    this.writeUInt16(bytes.length);
    this.write(bytes);
  }

  /**
   * Writes a string prefixed with its length as a 32-bit unsigned integer.
   *
   * @param value - The string to write
   * @param encoding - The character encoding (default: 'ascii')
   */
  writeStringSized32(value: string, encoding: BufferEncoding = "ascii"): void {
    this.ensureOpen();
    const bytes = Buffer.from(value, encoding);
    this.writeUInt32(bytes.length);
    this.write(bytes);
  }

  /**
   * Gets performance statistics for this writer.
   * Only available if enableStats was set to true in constructor.
   *
   * @returns Performance statistics object
   */
  getStats(): StreamingWriterStats {
    return { ...this.stats };
  }

  /**
   * Closes the file and releases resources.
   * Automatically flushes any buffered data before closing.
   * Returns the write buffer to the pool for reuse.
   * This method should always be called when done writing.
   * It's safe to call multiple times.
   *
   * @throws {StreamingWriterError} If closing the file fails
   */
  close(): void {
    if (this.closed) {
      return;
    }

    try {
      // Flush any remaining buffered data
      this.flush();

      // Close file descriptor
      fs.closeSync(this.fd);

      // Return buffer to pool for reuse
      globalBufferPool.release(this.writeBuffer);

      this.closed = true;
    } catch (error) {
      throw new StreamingWriterError(`Failed to close file: ${error}`);
    }
  }

  /**
   * Ensures the stream is still open, throwing an error if it's closed.
   *
   * @throws {StreamingWriterError} If the stream is closed
   */
  private ensureOpen(): void {
    if (this.closed) {
      throw new StreamingWriterError("Cannot write to closed stream");
    }
  }
}
