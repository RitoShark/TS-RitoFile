// MAPGEO file format handler
import { Vector, Matrix4, BoundingBox } from '../structs';
import { BinStream } from '../stream';
import { WrongFileSignatureError, UnsupportedFileVersionError } from '../errors';

/**
 * Planar reflector for MAPGEO files
 */
export class MAPGEOPlanarReflector {
  transform?: Matrix4;
  plane?: [Vector, Vector];
  normal?: Vector;

  constructor(transform?: Matrix4, plane?: [Vector, Vector], normal?: Vector) {
    this.transform = transform;
    this.plane = plane;
    this.normal = normal;
  }

  toJSON(): Record<string, any> {
    return {
      transform: this.transform,
      plane: this.plane,
      normal: this.normal
    };
  }
}

/**
 * Bucket grid flags for MAPGEO files
 */
export enum MAPGEOBucketGridFlag {
  HasFaceVisibilityFlags = 1 << 0
}

/**
 * Bucket for MAPGEO bucket grid
 */
export class MAPGEOBucket {
  // Python __slots__ equivalent properties
  max_stickout_x?: number;
  max_stickout_z?: number;
  start_index?: number;
  base_vertex?: number;
  inside_face_count?: number;
  sticking_out_face_count?: number;

  constructor(
    max_stickout_x?: number,
    max_stickout_z?: number,
    start_index?: number,
    base_vertex?: number,
    inside_face_count?: number,
    sticking_out_face_count?: number
  ) {
    this.max_stickout_x = max_stickout_x;
    this.max_stickout_z = max_stickout_z;
    this.start_index = start_index;
    this.base_vertex = base_vertex;
    this.inside_face_count = inside_face_count;
    this.sticking_out_face_count = sticking_out_face_count;
  }

  toJSON(): Record<string, any> {
    return {
      max_stickout_x: this.max_stickout_x,
      max_stickout_z: this.max_stickout_z,
      start_index: this.start_index,
      base_vertex: this.base_vertex,
      inside_face_count: this.inside_face_count,
      sticking_out_face_count: this.sticking_out_face_count
    };
  }
}

/**
 * Bucket grid for MAPGEO files
 */
export class MAPGEOBucketGrid {
  hash?: number;
  minX?: number;
  minZ?: number;
  maxX?: number;
  maxZ?: number;
  maxStickoutX?: number;
  maxStickoutZ?: number;
  bucketSizeX?: number;
  bucketSizeZ?: number;
  isDisabled?: boolean;
  bucketGridFlags?: MAPGEOBucketGridFlag;
  buckets?: MAPGEOBucket[][];
  vertices?: Vector[];
  indices?: number[];
  faceLayers?: MAPGEOLayer[];

  constructor(
    hash?: number,
    minX?: number,
    minZ?: number,
    maxX?: number,
    maxZ?: number,
    maxStickoutX?: number,
    maxStickoutZ?: number,
    bucketSizeX?: number,
    bucketSizeZ?: number,
    isDisabled?: boolean,
    bucketGridFlags?: MAPGEOBucketGridFlag,
    buckets?: MAPGEOBucket[][],
    vertices?: Vector[],
    indices?: number[],
    faceLayers?: MAPGEOLayer[]
  ) {
    this.hash = hash;
    this.minX = minX;
    this.minZ = minZ;
    this.maxX = maxX;
    this.maxZ = maxZ;
    this.maxStickoutX = maxStickoutX;
    this.maxStickoutZ = maxStickoutZ;
    this.bucketSizeX = bucketSizeX;
    this.bucketSizeZ = bucketSizeZ;
    this.isDisabled = isDisabled;
    this.bucketGridFlags = bucketGridFlags;
    this.buckets = buckets;
    this.vertices = vertices;
    this.indices = indices;
    this.faceLayers = faceLayers;
  }

  toJSON(): Record<string, any> {
    const result: Record<string, any> = {
      hash: this.hash,
      minX: this.minX,
      minZ: this.minZ,
      maxX: this.maxX,
      maxZ: this.maxZ,
      maxStickoutX: this.maxStickoutX,
      maxStickoutZ: this.maxStickoutZ,
      bucketSizeX: this.bucketSizeX,
      bucketSizeZ: this.bucketSizeZ,
      isDisabled: this.isDisabled,
      bucketGridFlags: this.bucketGridFlags,
      buckets: this.buckets
    };

    // Memory optimization - only write first vertex to save memory
    if (this.vertices && this.vertices.length > 0) {
      result.vertices = ['write only first vertex to save memory', this.vertices[0]];
    }
    
    result.indices = 'not write to save memory';
    result.faceLayers = 'not write to save memory';

    return result;
  }
}

/**
 * Texture override for MAPGEO files
 */
export class MAPGEOTextureOverride {
  index?: number;
  path?: string;

  constructor(index?: number, path?: string) {
    this.index = index;
    this.path = path;
  }

  toJSON(): Record<string, any> {
    return {
      index: this.index,
      path: this.path
    };
  }
}

/**
 * Channel for MAPGEO files
 */
export class MAPGEOChannel {
  path?: string;
  scale?: [number, number];
  offset?: [number, number];

  constructor(path?: string, scale?: [number, number], offset?: [number, number]) {
    this.path = path;
    this.scale = scale;
    this.offset = offset;
  }

  toJSON(): Record<string, any> {
    return {
      path: this.path,
      scale: this.scale,
      offset: this.offset
    };
  }
}

/**
 * Render flags for MAPGEO files
 */
export enum MAPGEORender {
  IsDecal = 1 << 0,
  HasEnvironmentDistortion = 1 << 1,
  RenderOnlyIfEyeCandyOn = 1 << 2,
  RenderOnlyIfEyeCandyOff = 1 << 3,
  CreateShadowBuffer = 1 << 4,
  CreateShadowMapMaterial = 1 << 5,
  UnkCreateDepthBuffer2 = 1 << 6,
  CreateDepthBuffer = 1 << 7
}

/**
 * Quality flags for MAPGEO files
 */
export enum MAPGEOQuality {
  VeryLow = 1 << 0,
  Low = 1 << 1,
  Medium = 1 << 2,
  High = 1 << 3,
  VeryHigh = 1 << 4
}

/**
 * Layer flags for MAPGEO files
 */
export enum MAPGEOLayer {
  Layer1 = 1 << 0,
  Layer2 = 1 << 1,
  Layer3 = 1 << 2,
  Layer4 = 1 << 3,
  Layer5 = 1 << 4,
  Layer6 = 1 << 5,
  Layer7 = 1 << 6,
  Layer8 = 1 << 7
}

/**
 * Submesh for MAPGEO files
 */
export class MAPGEOSubmesh {
  name?: string;
  hash?: number;
  indexStart?: number;
  indexCount?: number;
  minVertex?: number;
  maxVertex?: number;

  constructor(
    name?: string,
    hash?: number,
    indexStart?: number,
    indexCount?: number,
    minVertex?: number,
    maxVertex?: number
  ) {
    this.name = name;
    this.hash = hash;
    this.indexStart = indexStart;
    this.indexCount = indexCount;
    this.minVertex = minVertex;
    this.maxVertex = maxVertex;
  }

  toJSON(): Record<string, any> {
    return {
      name: this.name,
      hash: this.hash,
      indexStart: this.indexStart,
      indexCount: this.indexCount,
      minVertex: this.minVertex,
      maxVertex: this.maxVertex
    };
  }
}

/**
 * Vertex for MAPGEO files
 */
export class MAPGEOVertex {
  value?: Record<string, any>;

  constructor(value?: Record<string, any>) {
    this.value = value;
  }

  toJSON(): any {
    return this.value;
  }
}

/**
 * Model for MAPGEO files
 */
export class MAPGEOModel {
  name?: string;
  vertexBufferCount?: number;
  vertexDescriptionId?: number;
  vertexBufferIds?: number[];
  vertexCount?: number;
  vertices?: MAPGEOVertex[];
  indexBufferId?: number;
  indexCount?: number;
  indices?: number[];
  layer?: MAPGEOLayer;
  quality?: MAPGEOQuality;
  disableBackfaceCulling?: boolean;
  isBush?: boolean;
  render?: MAPGEORender;
  pointLight?: Vector;
  lightProbe?: [number[], number[], number[]];
  bucketGridHash?: number;
  submeshes?: MAPGEOSubmesh[];
  boundingBox?: [Vector, Vector];
  matrix?: Matrix4;
  bakedLight?: MAPGEOChannel;
  stationaryLight?: MAPGEOChannel;
  textureOverrides?: MAPGEOTextureOverride[];
  textureOverridesScaleOffset?: [number, number, number, number];

  constructor(
    name?: string,
    vertexBufferCount?: number,
    vertexDescriptionId?: number,
    vertexBufferIds?: number[],
    vertexCount?: number,
    vertices?: MAPGEOVertex[],
    indexBufferId?: number,
    indexCount?: number,
    indices?: number[],
    layer?: MAPGEOLayer,
    quality?: MAPGEOQuality,
    disableBackfaceCulling?: boolean,
    isBush?: boolean,
    render?: MAPGEORender,
    pointLight?: Vector,
    lightProbe?: [number[], number[], number[]],
    bucketGridHash?: number,
    submeshes?: MAPGEOSubmesh[],
    boundingBox?: [Vector, Vector],
    matrix?: Matrix4,
    bakedLight?: MAPGEOChannel,
    stationaryLight?: MAPGEOChannel,
    textureOverrides?: MAPGEOTextureOverride[],
    textureOverridesScaleOffset?: [number, number, number, number]
  ) {
    this.name = name;
    this.vertexBufferCount = vertexBufferCount;
    this.vertexDescriptionId = vertexDescriptionId;
    this.vertexBufferIds = vertexBufferIds;
    this.vertexCount = vertexCount;
    this.vertices = vertices;
    this.indexBufferId = indexBufferId;
    this.indexCount = indexCount;
    this.indices = indices;
    this.layer = layer;
    this.quality = quality;
    this.disableBackfaceCulling = disableBackfaceCulling;
    this.isBush = isBush;
    this.render = render;
    this.pointLight = pointLight;
    this.lightProbe = lightProbe;
    this.bucketGridHash = bucketGridHash;
    this.submeshes = submeshes;
    this.boundingBox = boundingBox;
    this.matrix = matrix;
    this.bakedLight = bakedLight;
    this.stationaryLight = stationaryLight;
    this.textureOverrides = textureOverrides;
    this.textureOverridesScaleOffset = textureOverridesScaleOffset;
  }

  toJSON(): Record<string, any> {
    const result: Record<string, any> = {
      name: this.name,
      vertexBufferCount: this.vertexBufferCount,
      vertexDescriptionId: this.vertexDescriptionId,
      vertexBufferIds: this.vertexBufferIds,
      vertexCount: this.vertexCount,
      indexBufferId: this.indexBufferId,
      indexCount: this.indexCount,
      layer: this.layer,
      quality: this.quality,
      disableBackfaceCulling: this.disableBackfaceCulling,
      isBush: this.isBush,
      render: this.render,
      pointLight: this.pointLight,
      lightProbe: this.lightProbe,
      bucketGridHash: this.bucketGridHash,
      submeshes: this.submeshes,
      boundingBox: this.boundingBox,
      matrix: this.matrix,
      bakedLight: this.bakedLight,
      stationaryLight: this.stationaryLight,
      textureOverrides: this.textureOverrides,
      textureOverridesScaleOffset: this.textureOverridesScaleOffset
    };

    // Memory optimization - only write first vertex to save memory
    if (this.vertices && this.vertices.length > 0) {
      result.vertices = ['write only first vertex to save memory', this.vertices[0]];
    }
    
    result.indices = 'not write to save memory';

    return result;
  }
}

/**
 * Vertex element names for MAPGEO files
 */
export enum MAPGEOVertexElementName {
  Position = 0,
  BlendWeight = 1,
  Normal = 2,
  FogCoordinate = 3,
  PrimaryColor = 4,
  SecondaryColor = 5,
  BlendIndex = 6,
  Texcoord0 = 7,
  Texcoord1 = 8,
  Texcoord2 = 9,
  Texcoord3 = 10,
  Texcoord4 = 11,
  Texcoord5 = 12,
  Texcoord6 = 13,
  Texcoord7 = 14,
  Tangent = 15
}

/**
 * Vertex element formats for MAPGEO files
 */
export enum MAPGEOVertexElementFormat {
  X_Float32 = 0,
  XY_Float32 = 1,
  XYZ_Float32 = 2,
  XYZW_Float32 = 3,
  BGRA_Packed8888 = 4,
  ZYXW_Packed8888 = 5,
  RGBA_Packed8888 = 6,
  XYZW_Packed8888 = 7,
  XY_Float32_2 = 8
}

/**
 * Vertex element for MAPGEO files
 */
export class MAPGEOVertexElement {
  name?: MAPGEOVertexElementName;
  format?: MAPGEOVertexElementFormat;

  constructor(name?: MAPGEOVertexElementName, format?: MAPGEOVertexElementFormat) {
    this.name = name;
    this.format = format;
  }

  toJSON(): Record<string, any> {
    return {
      name: this.name,
      format: this.format
    };
  }
}

/**
 * Vertex usage for MAPGEO files
 */
export enum MAPGEOVertexUsage {
  Static = 0,
  Dynamic = 1,
  Stream = 2
}

/**
 * Vertex description for MAPGEO files
 */
export class MAPGEOVertexDescription {
  usage?: MAPGEOVertexUsage;
  elements?: MAPGEOVertexElement[];

  constructor(usage?: MAPGEOVertexUsage, elements?: MAPGEOVertexElement[]) {
    this.usage = usage;
    this.elements = elements;
  }

  toJSON(): Record<string, any> {
    return {
      usage: this.usage,
      elements: this.elements
    };
  }
}

/**
 * Helper class for MAPGEO vertex format conversions
 */
export class MAPGEOHelper {
  static readonly MGVertexFormatToPyValues: Record<MAPGEOVertexElementFormat, {
    format: string;
    byteSize: number;
    unpackedItemSize: number;
    unpackedType: any;
  }> = {
    [MAPGEOVertexElementFormat.X_Float32]: { format: 'f', byteSize: 4, unpackedItemSize: 1, unpackedType: Number },
    [MAPGEOVertexElementFormat.XY_Float32]: { format: '2f', byteSize: 8, unpackedItemSize: 2, unpackedType: Vector },
    [MAPGEOVertexElementFormat.XYZ_Float32]: { format: '3f', byteSize: 12, unpackedItemSize: 3, unpackedType: Vector },
    [MAPGEOVertexElementFormat.XYZW_Float32]: { format: '4f', byteSize: 16, unpackedItemSize: 4, unpackedType: Vector },
    [MAPGEOVertexElementFormat.BGRA_Packed8888]: { format: '4B', byteSize: 4, unpackedItemSize: 4, unpackedType: Array },
    [MAPGEOVertexElementFormat.ZYXW_Packed8888]: { format: '4B', byteSize: 4, unpackedItemSize: 4, unpackedType: Array },
    [MAPGEOVertexElementFormat.RGBA_Packed8888]: { format: '4B', byteSize: 4, unpackedItemSize: 4, unpackedType: Array },
    [MAPGEOVertexElementFormat.XYZW_Packed8888]: { format: '4B', byteSize: 4, unpackedItemSize: 4, unpackedType: Array },
    [MAPGEOVertexElementFormat.XY_Float32_2]: { format: '2f', byteSize: 8, unpackedItemSize: 2, unpackedType: Vector }
  };
}

/**
 * MAPGEO file format handler
 */
export class MAPGEO {
  // Python __slots__ equivalent properties
  signature?: string;
  version?: number;
  texture_overrides?: MAPGEOTextureOverride[];
  vertex_descriptions?: MAPGEOVertexDescription[];
  models?: MAPGEOModel[];
  bucket_grids?: MAPGEOBucketGrid[];
  planar_reflectors?: MAPGEOPlanarReflector[];

  constructor(
    signature?: string,
    version?: number,
    texture_overrides?: MAPGEOTextureOverride[],
    vertex_descriptions?: MAPGEOVertexDescription[],
    models?: MAPGEOModel[],
    bucket_grids?: MAPGEOBucketGrid[],
    planar_reflectors?: MAPGEOPlanarReflector[]
  ) {
    this.signature = signature;
    this.version = version;
    this.texture_overrides = texture_overrides;
    this.vertex_descriptions = vertex_descriptions;
    this.models = models;
    this.bucket_grids = bucket_grids;
    this.planar_reflectors = planar_reflectors;
  }

  /**
   * Converts the MAPGEO to a JSON representation - matches Python __json__
   */
  toJSON(): Record<string, any> {
    return {
      signature: this.signature,
      version: this.version,
      texture_overrides: this.texture_overrides,
      vertex_descriptions: this.vertex_descriptions,
      models: this.models,
      bucket_grids: this.bucket_grids,
      planar_reflectors: this.planar_reflectors
    };
  }

  /**
   * Stream method for consistent file I/O - matches Python stream method
   * @param path - File path
   * @param mode - File mode ('rb', 'wb')
   * @param raw - Raw data or true for in-memory stream
   */
  stream(path: string, mode: string, raw?: ArrayBuffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return new BinStream(undefined, true);
      } else {
        return new BinStream(raw as ArrayBuffer);
      }
    }
    // In a real implementation, you would handle file system operations
    throw new Error('File system operations not implemented - use raw parameter');
  }

  /**
   * Reads MAPGEO data from a file or raw buffer
   * @param path - File path (ignored if raw is provided)
   * @param raw - Raw buffer data to read from
   */
  read(path: string, raw?: ArrayBuffer): void {
    const bs = new BinStream(raw);

    // Read signature
    this.signature = bs.readString(4);
    if (this.signature !== 'OEGM') {
      // Convert signature to number for error
      const actualBytes = new TextEncoder().encode(this.signature);
      const actualNum = (actualBytes[3] << 24) | (actualBytes[2] << 16) | (actualBytes[1] << 8) | actualBytes[0];
      throw new WrongFileSignatureError('MAPGEO', path, this.signature);
    }

    // Read version
    this.version = bs.readU32() as number;
    if (![5, 6, 7, 9, 11, 12, 13, 14, 15, 17].includes(this.version)) {
      throw new UnsupportedFileVersionError('MAPGEO', path, this.version);
    }

    // Point light
    let useSeparatePointLights = false;
    if (this.version < 7) {
      useSeparatePointLights = bs.readBool() as boolean;
    }

    // Texture overrides
    if (this.version >= 17) {
      const textureOverrideCount = bs.readU32() as number;
      this.textureOverrides = [];
      for (let i = 0; i < textureOverrideCount; i++) {
        const textureOverride = new MAPGEOTextureOverride();
        textureOverride.index = bs.readU32() as number;
        textureOverride.path = bs.readLengthPrefixedString();
        this.textureOverrides.push(textureOverride);
      }
    } else {
      this.textureOverrides = [];
      if (this.version >= 9) {
        const textureOverride = new MAPGEOTextureOverride();
        textureOverride.index = 0;
        textureOverride.path = bs.readLengthPrefixedString();
        this.textureOverrides.push(textureOverride);
        
        if (this.version >= 11) {
          const textureOverride2 = new MAPGEOTextureOverride();
          textureOverride2.index = 1;
          textureOverride2.path = bs.readLengthPrefixedString();
          this.textureOverrides.push(textureOverride2);
        }
      }
    }

    // Vertex descriptions
    const vertexDescriptionCount = bs.readU32() as number;
    this.vertexDescriptions = [];
    for (let i = 0; i < vertexDescriptionCount; i++) {
      const vertexDescription = new MAPGEOVertexDescription();
      vertexDescription.usage = bs.readU32() as MAPGEOVertexUsage;
      
      const elementCount = bs.readU32() as number;
      const unpackedU32s = bs.readU32(elementCount * 2) as number[];
      vertexDescription.elements = [];
      
      for (let j = 0; j < elementCount; j++) {
        const element = new MAPGEOVertexElement();
        element.name = unpackedU32s[j * 2] as MAPGEOVertexElementName;
        element.format = unpackedU32s[j * 2 + 1] as MAPGEOVertexElementFormat;
        vertexDescription.elements.push(element);
      }
      
      bs.pad(8 * (15 - elementCount)); // pad empty vertex descriptions
      this.vertexDescriptions.push(vertexDescription);
    }

    // Vertex buffers - read offsets for later processing
    const vertexBufferCount = bs.readU32() as number;
    const vertexBufferOffsets: number[] = [];
    for (let i = 0; i < vertexBufferCount; i++) {
      if (this.version >= 13) {
        bs.pad(1); // layer
      }
      const vertexBufferSize = bs.readU32() as number;
      vertexBufferOffsets.push(bs.tell());
      bs.pad(vertexBufferSize);
    }

    // Index buffers
    const indexBufferCount = bs.readU32() as number;
    const indexBuffers: number[][] = [];
    for (let i = 0; i < indexBufferCount; i++) {
      if (this.version >= 13) {
        bs.pad(1); // layer
      }
      const indexBufferSize = bs.readU32() as number;
      indexBuffers.push(bs.readU16(indexBufferSize / 2) as number[]);
    }

    // Read models
    const unpackedVertexBuffers: any[] = new Array(vertexBufferCount).fill(null);
    const modelCount = bs.readU32() as number;
    this.models = [];
    
    for (let modelId = 0; modelId < modelCount; modelId++) {
      const model = new MAPGEOModel();
      
      // Model name
      if (this.version < 12) {
        model.name = bs.readLengthPrefixedString();
      } else {
        model.name = `MapGeo_Instance_${modelId}`;
      }

      // Model vertices
      const modelData = bs.readU32(3) as number[];
      const vertexCount = modelData[0];
      const vertexBufferCount = modelData[1];
      const vertexDescriptionId = modelData[2];
      model.vertexCount = vertexCount;
      model.vertexBufferCount = vertexBufferCount;
      model.vertexDescriptionId = vertexDescriptionId;
      
      model.vertexBufferIds = bs.readI32(vertexBufferCount) as number[];
      
      // Read vertex buffers into unpacked vertex buffers
      for (let i = 0; i < model.vertexBufferIds.length; i++) {
        const vertexBufferId = model.vertexBufferIds[i];
        const vertexDescription = this.vertexDescriptions[vertexDescriptionId + i];
        
        // Skip already unpacked vertex buffers
        if (unpackedVertexBuffers[vertexBufferId] !== null) {
          continue;
        }
        
        unpackedVertexBuffers[vertexBufferId] = [];
        
        // Calculate vertex format and size
        let vertexByteSize = 0;
        for (const element of vertexDescription.elements!) {
          const formatInfo = MAPGEOHelper.MGVertexFormatToPyValues[element.format!];
          vertexByteSize += formatInfo.byteSize;
        }
        
        // Save current position and jump to vertex buffer
        const returnOffset = bs.tell();
        bs.seek(vertexBufferOffsets[vertexBufferId]);
        
        // Read vertex data based on format
        const vertexData: number[] = [];
        for (let v = 0; v < vertexCount; v++) {
          for (const element of vertexDescription.elements!) {
            const formatInfo = MAPGEOHelper.MGVertexFormatToPyValues[element.format!];
            switch (element.format) {
              case MAPGEOVertexElementFormat.X_Float32:
                vertexData.push(bs.readF32() as number);
                break;
              case MAPGEOVertexElementFormat.XY_Float32:
              case MAPGEOVertexElementFormat.XY_Float32_2:
                vertexData.push(...(bs.readF32(2) as number[]));
                break;
              case MAPGEOVertexElementFormat.XYZ_Float32:
                vertexData.push(...(bs.readF32(3) as number[]));
                break;
              case MAPGEOVertexElementFormat.XYZW_Float32:
                vertexData.push(...(bs.readF32(4) as number[]));
                break;
              case MAPGEOVertexElementFormat.BGRA_Packed8888:
              case MAPGEOVertexElementFormat.ZYXW_Packed8888:
              case MAPGEOVertexElementFormat.RGBA_Packed8888:
              case MAPGEOVertexElementFormat.XYZW_Packed8888:
                vertexData.push(...(bs.readU8(4) as number[]));
                break;
            }
          }
        }
        
        unpackedVertexBuffers[vertexBufferId] = vertexData;
        bs.seek(returnOffset);
      }
      
      // Set vertex values
      model.vertices = [];
      for (let v = 0; v < vertexCount; v++) {
        const vertex = new MAPGEOVertex();
        vertex.value = {};
        model.vertices.push(vertex);
      }
      
      // Process vertex data
      for (let i = 0; i < model.vertexBufferIds.length; i++) {
        const vertexBufferId = model.vertexBufferIds[i];
        const vertexDescription: MAPGEOVertexDescription = this.vertexDescriptions[vertexDescriptionId + i];
        const unpackedVb = unpackedVertexBuffers[vertexBufferId];
        
        let currentIndex = 0;
        for (let v = 0; v < vertexCount; v++) {
          const vertex = model.vertices[v];
          for (const element of vertexDescription.elements!) {
            const typedElement = element as MAPGEOVertexElement;
            const formatInfo = MAPGEOHelper.MGVertexFormatToPyValues[typedElement.format!];
            const elementName = MAPGEOVertexElementName[typedElement.name!];
            
            switch (formatInfo.unpackedItemSize) {
              case 1:
                vertex.value![elementName] = unpackedVb[currentIndex];
                currentIndex += 1;
                break;
              case 2:
                vertex.value![elementName] = new Vector(unpackedVb[currentIndex], unpackedVb[currentIndex + 1]);
                currentIndex += 2;
                break;
              case 3:
                vertex.value![elementName] = new Vector(unpackedVb[currentIndex], unpackedVb[currentIndex + 1], unpackedVb[currentIndex + 2]);
                currentIndex += 3;
                break;
              case 4:
                if (formatInfo.unpackedType === Vector) {
                  vertex.value![elementName] = new Vector(unpackedVb[currentIndex], unpackedVb[currentIndex + 1], unpackedVb[currentIndex + 2], unpackedVb[currentIndex + 3]);
                } else {
                  vertex.value![elementName] = [unpackedVb[currentIndex], unpackedVb[currentIndex + 1], unpackedVb[currentIndex + 2], unpackedVb[currentIndex + 3]];
                }
                currentIndex += 4;
                break;
            }
          }
        }
      }

      // Model indices
      const indexData = bs.readU32(2) as number[];
      const indexCount = indexData[0];
      const indexBufferId = indexData[1];
      model.indexCount = indexCount;
      model.indexBufferId = indexBufferId;
      model.indices = indexBuffers[indexBufferId];

      // Layer - version 13 and above
      if (this.version >= 13) {
        model.layer = bs.readU8() as MAPGEOLayer;
      }

      // Bucket grid hash
      if (this.version >= 15) {
        model.bucketGridHash = bs.readU32() as number;
      }

      // Submeshes
      const submeshCount = bs.readU32() as number;
      model.submeshes = [];
      for (let i = 0; i < submeshCount; i++) {
        const submesh = new MAPGEOSubmesh();
        submesh.hash = bs.readU32() as number;
        submesh.name = bs.readLengthPrefixedString();
        const submeshData = bs.readU32(4) as number[];
        submesh.indexStart = submeshData[0];
        submesh.indexCount = submeshData[1];
        submesh.minVertex = submeshData[2];
        submesh.maxVertex = submeshData[3];
        model.submeshes.push(submesh);
      }

      if (this.version !== 5) {
        model.disableBackfaceCulling = bs.readBool() as boolean;
      }

      // Bounding box
      const min = bs.readVec3() as Vector;
      const max = bs.readVec3() as Vector;
      model.boundingBox = [min, max];

      // Transform matrix
      model.matrix = bs.readMtx4() as Matrix4;

      // Quality
      model.quality = bs.readU8() as MAPGEOQuality;

      // Layer - below version 13
      if (this.version >= 7 && this.version <= 12) {
        model.layer = bs.readU8() as MAPGEOLayer;
      }

      if (this.version >= 11) {
        if (this.version < 14) {
          model.render = bs.readU8() as MAPGEORender;
        } else {
          model.isBush = bs.readBool() as boolean;
          if (this.version < 16) {
            model.render = bs.readU8() as MAPGEORender;
          } else {
            model.render = bs.readU16() as MAPGEORender;
          }
        }
      }

      // Point light
      if (this.version < 7 && useSeparatePointLights) {
        model.pointLight = bs.readVec3() as Vector;
      }

      if (this.version < 9) {
        // Light probes - 27 floats, 9 for each RGB channel
        model.lightProbe = [bs.readF32(9) as number[], bs.readF32(9) as number[], bs.readF32(9) as number[]];
      }

      // Channels
      model.bakedLight = new MAPGEOChannel();
      model.bakedLight.path = bs.readLengthPrefixedString();
      model.bakedLight.scale = bs.readF32(2) as [number, number];
      model.bakedLight.offset = bs.readF32(2) as [number, number];

      if (this.version >= 9) {
        model.stationaryLight = new MAPGEOChannel();
        model.stationaryLight.path = bs.readLengthPrefixedString();
        model.stationaryLight.scale = bs.readF32(2) as [number, number];
        model.stationaryLight.offset = bs.readF32(2) as [number, number];

        // Texture override
        if (this.version >= 12) {
          if (this.version < 17) {
            model.textureOverrides = [new MAPGEOTextureOverride()];
            model.textureOverrides[0].index = 0;
            model.textureOverrides[0].path = bs.readLengthPrefixedString();
            model.textureOverridesScaleOffset = bs.readF32(4) as [number, number, number, number];
          } else {
            const textureOverrideCount = bs.readU32() as number;
            model.textureOverrides = [];
            for (let i = 0; i < textureOverrideCount; i++) {
              const textureOverride = new MAPGEOTextureOverride();
              textureOverride.index = bs.readU32() as number;
              textureOverride.path = bs.readLengthPrefixedString();
              model.textureOverrides.push(textureOverride);
            }
            model.textureOverridesScaleOffset = bs.readF32(4) as [number, number, number, number];
          }
        }
      }

      this.models.push(model);
    }

    // Check if we've reached the end (for modded files with no bucket grid, planar reflector)
    if (bs.tell() === bs.end()) {
      return;
    }

    // Bucket grids
    const bucketGridCount = this.version >= 15 ? bs.readU32() as number : 1;
    this.bucketGrids = [];
    
    for (let i = 0; i < bucketGridCount; i++) {
      const bucketGrid = new MAPGEOBucketGrid();
      
      // Hash - version 15
      if (this.version >= 15) {
        bucketGrid.hash = bs.readU32() as number;
      }
      
      const bucketGridData = bs.readF32(8) as number[];
      bucketGrid.minX = bucketGridData[0];
      bucketGrid.minZ = bucketGridData[1];
      bucketGrid.maxX = bucketGridData[2];
      bucketGrid.maxZ = bucketGridData[3];
      bucketGrid.maxStickoutX = bucketGridData[4];
      bucketGrid.maxStickoutZ = bucketGridData[5];
      bucketGrid.bucketSizeX = bucketGridData[6];
      bucketGrid.bucketSizeZ = bucketGridData[7];
      
      const bucketCount = bs.readU16() as number;
      bucketGrid.isDisabled = bs.readBool() as boolean;
      bucketGrid.bucketGridFlags = bs.readU8() as MAPGEOBucketGridFlag;
      
      const bucketGridCounts = bs.readU32(2) as number[];
      const vertexCount = bucketGridCounts[0];
      const indexCount = bucketGridCounts[1];
      
      if (!bucketGrid.isDisabled) {
        bucketGrid.vertices = bs.readVec3(vertexCount) as Vector[];
        bucketGrid.indices = bs.readU16(indexCount) as number[];
        
        bucketGrid.buckets = [];
        for (let row = 0; row < bucketCount; row++) {
          const bucketRow: MAPGEOBucket[] = [];
          for (let col = 0; col < bucketCount; col++) {
            const bucket = new MAPGEOBucket();
            const bucketStickout = bs.readF32(2) as number[];
            bucket.maxStickoutX = bucketStickout[0];
            bucket.maxStickoutZ = bucketStickout[1];
            
            const bucketIndices = bs.readU32(2) as number[];
            bucket.startIndex = bucketIndices[0];
            bucket.baseVertex = bucketIndices[1];
            
            const bucketCounts = bs.readU16(2) as number[];
            bucket.insideFaceCount = bucketCounts[0];
            bucket.stickingOutFaceCount = bucketCounts[1];
            
            bucketRow.push(bucket);
          }
          bucketGrid.buckets.push(bucketRow);
        }
        
        if ((bucketGrid.bucketGridFlags & MAPGEOBucketGridFlag.HasFaceVisibilityFlags) !== 0) {
          const unpackedU8s = bs.readU8(Math.floor(indexCount / 3)) as number[];
          bucketGrid.faceLayers = unpackedU8s.map(u8 => u8 as MAPGEOLayer);
        }
      }
      
      this.bucketGrids.push(bucketGrid);
    }

    if (this.version >= 13) {
      const prCount = bs.readU32() as number;
      this.planarReflectors = [];
      
      for (let i = 0; i < prCount; i++) {
        const planarReflector = new MAPGEOPlanarReflector();
        planarReflector.transform = bs.readMtx4() as Matrix4;
        planarReflector.plane = [bs.readVec3() as Vector, bs.readVec3() as Vector];
        planarReflector.normal = bs.readVec3() as Vector;
        this.planarReflectors.push(planarReflector);
      }
    }
  }

  /**
   * Writes MAPGEO data to a file or returns raw buffer
   * @param path - File path (ignored if raw is true)
   * @param version - Version to write
   * @param raw - Whether to return raw buffer instead of writing to file
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, version: number, raw?: boolean): ArrayBuffer | void {
    // Implementation would be complex and is not shown in the Python truncated version
    // This would require implementing the full write logic based on the read logic
    throw new Error('MAPGEO write functionality not yet implemented');
  }

  /**
   * Converts the MAPGEO to a JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      signature: this.signature,
      version: this.version,
      textureOverrides: this.textureOverrides,
      vertexDescriptions: this.vertexDescriptions,
      models: this.models,
      bucketGrids: this.bucketGrids,
      planarReflectors: this.planarReflectors
    };
  }
}