# API Documentation

## Core Classes

### File Format Classes

All file format classes implement the same interface:

```typescript
interface FileHandler {
  read(path: string, raw?: ArrayBuffer | Uint8Array | Buffer): void;
  write(path: string, raw?: boolean): ArrayBuffer | void;
  toJSON(): Record<string, any>;
}
```

#### SKN - Skin Mesh Files

```typescript
class SKN {
  signature?: string;
  version?: number;
  flags?: number;
  boundingBox?: BoundingBox;
  boundingSphere?: BoundingSphere;
  vertexType?: SKNVertexType;
  vertexSize?: number;
  submeshes: SKNSubmesh[];
  indices: number[];
  vertices: SKNVertex[];
}

enum SKNVertexType {
  BASIC = 0,
  COLOR = 1,
  TANGENT = 2
}
```

#### SKL - Skeleton Files

```typescript
class SKL {
  signature?: string;
  version?: number;
  flags?: number;
  joints: SKLJoint[];
}

class SKLJoint {
  name?: string;
  parent?: number;
  hash?: number;
  radius?: number;
  localTransform?: Matrix4;
  inverseGlobalTransform?: Matrix4;
  globalTransform?: Matrix4;
}
```

#### BIN - Binary Data Files

```typescript
class BIN {
  signature?: string;
  version?: number;
  entries: BINEntry[];
}

class BINEntry {
  path?: string;
  type?: BINType;
  value?: any;
}
```

#### WAD - Archive Files

```typescript
class WAD {
  signature?: string;
  version?: number;
  chunks: WADChunk[];
}

class WADChunk {
  id?: number;
  hash?: string;
  offset?: number;
  compressedSize?: number;
  decompressedSize?: number;
  compressionType?: WADCompressionType;
  data?: Uint8Array;
  extension?: string;
}
```

### Mathematical Structures

#### Vector

```typescript
class Vector {
  x: number;
  y: number;
  z?: number;
  w?: number;
  
  constructor(x: number, y: number, z?: number, w?: number);
  toJSON(): number[];
  static lerp(vec1: Vector, vec2: Vector, weight: number): Vector;
}
```

#### Quaternion

```typescript
class Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
  
  constructor(x: number, y: number, z: number, w: number);
  toJSON(): number[];
  static slerp(quat1: Quaternion, quat2: Quaternion, weight: number): Quaternion;
}
```

#### Matrix4

```typescript
class Matrix4 {
  a: number; b: number; c: number; d: number;
  e: number; f: number; g: number; h: number;
  i: number; j: number; k: number; l: number;
  m: number; n: number; o: number; p: number;
  
  constructor(...values: number[]);
  multiply(other: Matrix4): Matrix4;
  inverse(): Matrix4;
  decompose(): [Vector, Quaternion, Vector];
  toJSON(): number[];
}
```

### Binary Stream Processing

#### BinStream

```typescript
class BinStream {
  constructor(data?: ArrayBuffer | Uint8Array | Buffer);
  
  // Position management
  tell(): number;
  seek(position: number): void;
  
  // Read operations
  readU8(count?: number): number | number[];
  readU16(count?: number): number | number[];
  readU32(count?: number): number | number[];
  readI8(count?: number): number | number[];
  readI16(count?: number): number | number[];
  readI32(count?: number): number | number[];
  readF32(count?: number): number | number[];
  readF64(count?: number): number | number[];
  
  // Write operations
  writeU8(...values: number[]): void;
  writeU16(...values: number[]): void;
  writeU32(...values: number[]): void;
  writeI8(...values: number[]): void;
  writeI16(...values: number[]): void;
  writeI32(...values: number[]): void;
  writeF32(...values: number[]): void;
  writeF64(...values: number[]): void;
  
  // Vector operations
  readVec2(count?: number): Vector | Vector[];
  readVec3(count?: number): Vector | Vector[];
  readVec4(count?: number): Vector | Vector[];
  writeVec2(...vectors: Vector[]): void;
  writeVec3(...vectors: Vector[]): void;
  writeVec4(...vectors: Vector[]): void;
  
  // String operations
  readString(size: number, encoding?: string): string;
  writeString(value: string, size?: number, encoding?: string): void;
}
```

### Utility Functions

#### Hash Functions

```typescript
function elf(s: string): number;
function fnv1(s: string): number;
function fnv1a(s: string): number;
function nameToHex(name: string): string;
function binHash(name: string): string;
function wadHash(name: string): string;
```

#### File Operations

```typescript
// SKN operations
function readSKN(path: string, raw?: ArrayBuffer): SKN;
function writeSKN(path: string, skn: SKN, raw?: boolean): ArrayBuffer | void;

// SKL operations
function readSKL(path: string, raw?: ArrayBuffer): SKL;
function writeSKL(path: string, skl: SKL, raw?: boolean): ArrayBuffer | void;

// BIN operations
function readBIN(path: string, raw?: ArrayBuffer): BIN;
function writeBIN(path: string, bin: BIN, raw?: boolean): ArrayBuffer | void;

// WAD operations
function readWAD(path: string, raw?: ArrayBuffer): WAD;
function writeWAD(path: string, wad: WAD, raw?: boolean): ArrayBuffer | void;

// Similar functions exist for all other formats...
```

### Error Handling

```typescript
class PyritoFileError extends Error {
  constructor(message: string, code?: string);
}

class WrongFileSignatureError extends PyritoFileError {
  constructor(expected: number, actual: number);
}

class UnsupportedFileVersionError extends PyritoFileError {
  constructor(version: string);
}
```

## Usage Examples

### Basic File Reading

```typescript
import { SKN, SKL, BIN } from 'pyritofile';

// Read a skin mesh
const skn = new SKN();
skn.read('champion.skn');
console.log(`Loaded ${skn.vertices.length} vertices`);

// Read a skeleton
const skl = new SKL();
skl.read('champion.skl');
console.log(`Loaded ${skl.joints.length} joints`);

// Read binary data
const bin = new BIN();
bin.read('data.bin');
console.log(`Loaded ${bin.entries.length} entries`);
```

### Working with ArrayBuffers (Browser)

```typescript
import { SKN } from 'pyritofile';

// From file input
const fileInput = document.getElementById('file') as HTMLInputElement;
fileInput.addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) {
    const arrayBuffer = await file.arrayBuffer();
    const skn = new SKN();
    skn.read('', arrayBuffer);
    console.log(skn.toJSON());
  }
});

// From fetch
const response = await fetch('/assets/champion.skn');
const arrayBuffer = await response.arrayBuffer();
const skn = new SKN();
skn.read('', arrayBuffer);
```

### Mathematical Operations

```typescript
import { Vector, Quaternion, Matrix4 } from 'pyritofile';

// Vector interpolation
const start = new Vector(0, 0, 0);
const end = new Vector(10, 10, 10);
const middle = Vector.lerp(start, end, 0.5); // (5, 5, 5)

// Quaternion rotation
const identity = new Quaternion(0, 0, 0, 1);
const rotation = new Quaternion(0, 0, 0.707, 0.707); // 90° around Z
const halfway = Quaternion.slerp(identity, rotation, 0.5);

// Matrix decomposition
const transform = new Matrix4(/* 16 values */);
const [translation, rotation2, scale] = transform.decompose();
```

### Error Handling

```typescript
import { SKN, WrongFileSignatureError, UnsupportedFileVersionError } from 'pyritofile';

try {
  const skn = new SKN();
  skn.read('file.skn');
} catch (error) {
  if (error instanceof WrongFileSignatureError) {
    console.error('Not a valid SKN file');
  } else if (error instanceof UnsupportedFileVersionError) {
    console.error('Unsupported SKN version');
  } else {
    console.error('Unknown error:', error);
  }
}
```