import * as fs from 'fs';
import * as path from 'path';
import { StreamingWriter, StreamingWriterError } from '../streaming-writer';
import { Vector } from '../../structures/vector';
import { Quaternion } from '../../structures/quaternion';
import { Matrix4 } from '../../structures/matrix4';

describe('StreamingWriter', () => {
  const testDir = path.join(__dirname, 'test-output');
  const testFile = path.join(testDir, 'streaming-test.bin');

  beforeAll(() => {
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }
  });

  afterEach(() => {
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  afterAll(() => {
    if (fs.existsSync(testDir)) {
      fs.rmdirSync(testDir);
    }
  });

  describe('Basic Operations', () => {
    it('should create a file and track position', () => {
      const writer = new StreamingWriter(testFile);
      expect(writer.tell()).toBe(0);
      writer.close();
      expect(fs.existsSync(testFile)).toBe(true);
    });

    it('should write raw buffer', () => {
      const writer = new StreamingWriter(testFile);
      const buffer = Buffer.from([1, 2, 3, 4]);
      writer.write(buffer);
      expect(writer.tell()).toBe(4);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result).toEqual(buffer);
    });

    it('should throw error when writing to closed stream', () => {
      const writer = new StreamingWriter(testFile);
      writer.close();
      expect(() => writer.writeUInt32(123)).toThrow(StreamingWriterError);
    });

    it('should allow multiple close calls', () => {
      const writer = new StreamingWriter(testFile);
      writer.close();
      expect(() => writer.close()).not.toThrow();
    });
  });

  describe('Primitive Types', () => {
    it('should write boolean values', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeBool(true, false, true);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result).toEqual(Buffer.from([1, 0, 1]));
    });

    it('should write uint8 values', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeUInt8(10, 20, 30);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result).toEqual(Buffer.from([10, 20, 30]));
    });

    it('should write int8 values', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeInt8(-10, 20, -30);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readInt8(0)).toBe(-10);
      expect(result.readInt8(1)).toBe(20);
      expect(result.readInt8(2)).toBe(-30);
    });

    it('should write uint16 values', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeUInt16(1000, 2000);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readUInt16LE(0)).toBe(1000);
      expect(result.readUInt16LE(2)).toBe(2000);
    });

    it('should write uint32 values', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeUInt32(100000, 200000);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readUInt32LE(0)).toBe(100000);
      expect(result.readUInt32LE(4)).toBe(200000);
    });

    it('should write uint64 values', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeUInt64(BigInt(1000000000), BigInt(2000000000));
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readBigUInt64LE(0)).toBe(BigInt(1000000000));
      expect(result.readBigUInt64LE(8)).toBe(BigInt(2000000000));
    });

    it('should write float32 values', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeFloat32(1.5, 2.5);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readFloatLE(0)).toBeCloseTo(1.5);
      expect(result.readFloatLE(4)).toBeCloseTo(2.5);
    });

    it('should write float64 values', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeFloat64(1.123456789, 2.987654321);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readDoubleLE(0)).toBeCloseTo(1.123456789);
      expect(result.readDoubleLE(8)).toBeCloseTo(2.987654321);
    });
  });

  describe('Complex Types', () => {
    it('should write Vec2', () => {
      const writer = new StreamingWriter(testFile);
      const vec = new Vector(1.0, 2.0);
      writer.writeVec2(vec);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readFloatLE(0)).toBeCloseTo(1.0);
      expect(result.readFloatLE(4)).toBeCloseTo(2.0);
    });

    it('should write Vec3', () => {
      const writer = new StreamingWriter(testFile);
      const vec = new Vector(1.0, 2.0, 3.0);
      writer.writeVec3(vec);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readFloatLE(0)).toBeCloseTo(1.0);
      expect(result.readFloatLE(4)).toBeCloseTo(2.0);
      expect(result.readFloatLE(8)).toBeCloseTo(3.0);
    });

    it('should write Vec4', () => {
      const writer = new StreamingWriter(testFile);
      const vec = new Vector(1.0, 2.0, 3.0, 4.0);
      writer.writeVec4(vec);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readFloatLE(0)).toBeCloseTo(1.0);
      expect(result.readFloatLE(4)).toBeCloseTo(2.0);
      expect(result.readFloatLE(8)).toBeCloseTo(3.0);
      expect(result.readFloatLE(12)).toBeCloseTo(4.0);
    });

    it('should write Quaternion', () => {
      const writer = new StreamingWriter(testFile);
      const quat = new Quaternion(0.1, 0.2, 0.3, 0.4);
      writer.writeQuat(quat);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readFloatLE(0)).toBeCloseTo(0.1);
      expect(result.readFloatLE(4)).toBeCloseTo(0.2);
      expect(result.readFloatLE(8)).toBeCloseTo(0.3);
      expect(result.readFloatLE(12)).toBeCloseTo(0.4);
    });

    it('should write Matrix4', () => {
      const writer = new StreamingWriter(testFile);
      const matrix = new Matrix4(
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
      );
      writer.writeMatrix4(matrix);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.length).toBe(64);
      expect(result.readFloatLE(0)).toBeCloseTo(1.0);
      expect(result.readFloatLE(20)).toBeCloseTo(1.0);
      expect(result.readFloatLE(40)).toBeCloseTo(1.0);
      expect(result.readFloatLE(60)).toBeCloseTo(1.0);
    });
  });

  describe('String Operations', () => {
    it('should write string', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeString('Hello');
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.toString('ascii')).toBe('Hello');
    });

    it('should write padded string', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeStringPadded('Hi', 10);
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.length).toBe(10);
      expect(result.toString('ascii', 0, 2)).toBe('Hi');
      expect(result[2]).toBe(0);
    });

    it('should write sized16 string', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeStringSized16('Test');
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readUInt16LE(0)).toBe(4);
      expect(result.toString('ascii', 2, 6)).toBe('Test');
    });

    it('should write sized32 string', () => {
      const writer = new StreamingWriter(testFile);
      writer.writeStringSized32('Test');
      writer.close();

      const result = fs.readFileSync(testFile);
      expect(result.readUInt32LE(0)).toBe(4);
      expect(result.toString('ascii', 4, 8)).toBe('Test');
    });
  });

  describe('Position Tracking', () => {
    it('should track position correctly across multiple writes', () => {
      const writer = new StreamingWriter(testFile);
      
      expect(writer.tell()).toBe(0);
      writer.writeUInt8(1);
      expect(writer.tell()).toBe(1);
      
      writer.writeUInt16(2);
      expect(writer.tell()).toBe(3);
      
      writer.writeUInt32(3);
      expect(writer.tell()).toBe(7);
      
      writer.writeFloat32(4.0);
      expect(writer.tell()).toBe(11);
      
      writer.close();
    });
  });
});
