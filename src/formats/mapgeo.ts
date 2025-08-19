import { BinStream } from '../stream';
import { Vector, Matrix4 } from '../structs';
import { WrongSignatureFileError, UnsupportedFileVersionError } from '../errors';

// MAPGEO Enums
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

export enum MAPGEOVertexUsage {
  Static = 0,
  Dynamic = 1,
  Stream = 2
}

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

export enum MAPGEOQuality {
  VeryLow = 1 << 0,
  Low = 1 << 1,
  Medium = 1 << 2,
  High = 1 << 3,
  VeryHigh = 1 << 4
}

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

export enum MAPGEOBucketGridFlag {
  HasFaceVisibilityFlags = 1 << 0
}

// MAPGEO Classes
export class MAPGEOPlanarReflector {
  transform?: Matrix4;
  plane?: Vector[];
  normal?: Vector;

  constructor(transform?: Matrix4, plane?: Vector[], normal?: Vector) {
    this.transform = transform;
    this.plane = plane;
    this.normal = normal;
  }

  __json__(): Record<string, any> {
    return {
      transform: this.transform,
      plane: this.plane,
      normal: this.normal
    };
  }
}

export class MAPGEOBucket {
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

  __json__(): Record<string, any> {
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

export class MAPGEOBucketGrid {
  hash?: number;
  min_x?: number;
  min_z?: number;
  max_x?: number;
  max_z?: number;
  max_stickout_x?: number;
  max_stickout_z?: number;
  bucket_size_x?: number;
  bucket_size_z?: number;
  is_disabled?: boolean;
  bucket_grid_flags?: MAPGEOBucketGridFlag;
  buckets?: MAPGEOBucket[][];
  vertices?: Vector[];
  indices?: number[];
  face_layers?: MAPGEOLayer[];

  constructor(
    hash?: number,
    min_x?: number,
    min_z?: number,
    max_x?: number,
    max_z?: number,
    max_stickout_x?: number,
    max_stickout_z?: number,
    bucket_size_x?: number,
    bucket_size_z?: number,
    is_disabled?: boolean,
    bucket_grid_flags?: MAPGEOBucketGridFlag,
    buckets?: MAPGEOBucket[][],
    vertices?: Vector[],
    indices?: number[],
    face_layers?: MAPGEOLayer[]
  ) {
    this.hash = hash;
    this.min_x = min_x;
    this.min_z = min_z;
    this.max_x = max_x;
    this.max_z = max_z;
    this.max_stickout_x = max_stickout_x;
    this.max_stickout_z = max_stickout_z;
    this.bucket_size_x = bucket_size_x;
    this.bucket_size_z = bucket_size_z;
    this.is_disabled = is_disabled;
    this.bucket_grid_flags = bucket_grid_flags;
    this.buckets = buckets;
    this.vertices = vertices;
    this.indices = indices;
    this.face_layers = face_layers;
  }

  __json__(): Record<string, any> {
    return {
      hash: this.hash,
      min_x: this.min_x,
      min_z: this.min_z,
      max_x: this.max_x,
      max_z: this.max_z,
      max_stickout_x: this.max_stickout_x,
      max_stickout_z: this.max_stickout_z,
      bucket_size_x: this.bucket_size_x,
      bucket_size_z: this.bucket_size_z,
      is_disabled: this.is_disabled,
      bucket_grid_flags: this.bucket_grid_flags,
      buckets: this.buckets,
      vertices: this.vertices ? ['write only first vertex to save memory', this.vertices[0]] : undefined,
      indices: 'not write to save memory',
      face_layers: 'not write to save memory'
    };
  }
}

export class MAPGEOTextureOverride {
  index?: number;
  path?: string;

  constructor(index?: number, path?: string) {
    this.index = index;
    this.path = path;
  }

  __json__(): Record<string, any> {
    return {
      index: this.index,
      path: this.path
    };
  }
}

export class MAPGEOChannel {
  path?: string;
  scale?: number[];
  offset?: number[];

  constructor(path?: string, scale?: number[], offset?: number[]) {
    this.path = path;
    this.scale = scale;
    this.offset = offset;
  }

  __json__(): Record<string, any> {
    return {
      path: this.path,
      scale: this.scale,
      offset: this.offset
    };
  }
}

export class MAPGEOSubmesh {
  name?: string;
  hash?: number;
  index_start?: number;
  index_count?: number;
  min_vertex?: number;
  max_vertex?: number;

  constructor(
    name?: string,
    hash?: number,
    index_start?: number,
    index_count?: number,
    min_vertex?: number,
    max_vertex?: number
  ) {
    this.name = name;
    this.hash = hash;
    this.index_start = index_start;
    this.index_count = index_count;
    this.min_vertex = min_vertex;
    this.max_vertex = max_vertex;
  }

  __json__(): Record<string, any> {
    return {
      name: this.name,
      hash: this.hash,
      index_start: this.index_start,
      index_count: this.index_count,
      min_vertex: this.min_vertex,
      max_vertex: this.max_vertex
    };
  }
}

export class MAPGEOVertex {
  value?: Record<string, any>;

  constructor(value?: Record<string, any>) {
    this.value = value;
  }

  __json__(): any {
    return this.value;
  }
}

export class MAPGEOVertexElement {
  name?: MAPGEOVertexElementName;
  format?: MAPGEOVertexElementFormat;

  constructor(name?: MAPGEOVertexElementName, format?: MAPGEOVertexElementFormat) {
    this.name = name;
    this.format = format;
  }

  __json__(): Record<string, any> {
    return {
      name: this.name,
      format: this.format
    };
  }
}

export class MAPGEOVertexDescription {
  usage?: MAPGEOVertexUsage;
  elements?: MAPGEOVertexElement[];

  constructor(usage?: MAPGEOVertexUsage, elements?: MAPGEOVertexElement[]) {
    this.usage = usage;
    this.elements = elements;
  }

  __json__(): Record<string, any> {
    return {
      usage: this.usage,
      elements: this.elements
    };
  }
}
export
 class MAPGEOModel {
  name?: string;
  vertex_buffer_count?: number;
  vertex_description_id?: number;
  vertex_buffer_ids?: number[];
  vertex_count?: number;
  vertices?: MAPGEOVertex[];
  index_buffer_id?: number;
  index_count?: number;
  indices?: number[];
  layer?: MAPGEOLayer;
  quality?: MAPGEOQuality;
  disable_backface_culling?: boolean;
  is_bush?: boolean;
  render?: MAPGEORender;
  point_light?: Vector;
  light_probe?: [number[], number[], number[]];
  bucket_grid_hash?: number;
  submeshes?: MAPGEOSubmesh[];
  bounding_box?: [Vector, Vector];
  matrix?: Matrix4;
  baked_light?: MAPGEOChannel;
  stationary_light?: MAPGEOChannel;
  texture_overrides?: MAPGEOTextureOverride[];
  texture_overrides_scale_offset?: number[];

  constructor(
    name?: string,
    vertex_buffer_count?: number,
    vertex_description_id?: number,
    vertex_buffer_ids?: number[],
    vertex_count?: number,
    vertices?: MAPGEOVertex[],
    index_buffer_id?: number,
    index_count?: number,
    indices?: number[],
    layer?: MAPGEOLayer,
    quality?: MAPGEOQuality,
    disable_backface_culling?: boolean,
    is_bush?: boolean,
    render?: MAPGEORender,
    point_light?: Vector,
    light_probe?: [number[], number[], number[]],
    bucket_grid_hash?: number,
    submeshes?: MAPGEOSubmesh[],
    bounding_box?: [Vector, Vector],
    matrix?: Matrix4,
    baked_light?: MAPGEOChannel,
    stationary_light?: MAPGEOChannel,
    texture_overrides?: MAPGEOTextureOverride[],
    texture_overrides_scale_offset?: number[]
  ) {
    this.name = name;
    this.vertex_buffer_count = vertex_buffer_count;
    this.vertex_description_id = vertex_description_id;
    this.vertex_buffer_ids = vertex_buffer_ids;
    this.vertex_count = vertex_count;
    this.vertices = vertices;
    this.index_buffer_id = index_buffer_id;
    this.index_count = index_count;
    this.indices = indices;
    this.layer = layer;
    this.quality = quality;
    this.disable_backface_culling = disable_backface_culling;
    this.is_bush = is_bush;
    this.render = render;
    this.point_light = point_light;
    this.light_probe = light_probe;
    this.bucket_grid_hash = bucket_grid_hash;
    this.submeshes = submeshes;
    this.bounding_box = bounding_box;
    this.matrix = matrix;
    this.baked_light = baked_light;
    this.stationary_light = stationary_light;
    this.texture_overrides = texture_overrides;
    this.texture_overrides_scale_offset = texture_overrides_scale_offset;
  }

  __json__(): Record<string, any> {
    return {
      name: this.name,
      vertex_buffer_count: this.vertex_buffer_count,
      vertex_description_id: this.vertex_description_id,
      vertex_buffer_ids: this.vertex_buffer_ids,
      vertex_count: this.vertex_count,
      vertices: this.vertices ? ['write only first vertex to save memory', this.vertices[0]] : undefined,
      index_buffer_id: this.index_buffer_id,
      index_count: this.index_count,
      indices: 'not write to save memory',
      layer: this.layer,
      quality: this.quality,
      disable_backface_culling: this.disable_backface_culling,
      is_bush: this.is_bush,
      render: this.render,
      point_light: this.point_light,
      light_probe: this.light_probe,
      bucket_grid_hash: this.bucket_grid_hash,
      submeshes: this.submeshes,
      bounding_box: this.bounding_box,
      matrix: this.matrix,
      baked_light: this.baked_light,
      stationary_light: this.stationary_light,
      texture_overrides: this.texture_overrides,
      texture_overrides_scale_offset: this.texture_overrides_scale_offset
    };
  }
}

export class MAPGEOHelper {
  static readonly MGVertexFormatToPyValues: Record<MAPGEOVertexElementFormat, [string, number, number, any]> = {
    [MAPGEOVertexElementFormat.X_Float32]: ['f', 4, 1, Number],
    [MAPGEOVertexElementFormat.XY_Float32]: ['2f', 8, 2, Vector],
    [MAPGEOVertexElementFormat.XYZ_Float32]: ['3f', 12, 3, Vector],
    [MAPGEOVertexElementFormat.XYZW_Float32]: ['4f', 16, 4, Vector],
    [MAPGEOVertexElementFormat.BGRA_Packed8888]: ['4B', 4, 4, Array],
    [MAPGEOVertexElementFormat.ZYXW_Packed8888]: ['4B', 4, 4, Array],
    [MAPGEOVertexElementFormat.RGBA_Packed8888]: ['4B', 4, 4, Array],
    [MAPGEOVertexElementFormat.XYZW_Packed8888]: ['4B', 4, 4, Array],
    [MAPGEOVertexElementFormat.XY_Float32_2]: ['2f', 8, 2, Vector]
  };
}

export class MAPGEO {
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

  __json__(): Record<string, any> {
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

  stream(path: string, mode: string, raw?: ArrayBuffer | boolean): BinStream {
    if (raw !== undefined) {
      if (raw === true) {
        return new BinStream(undefined, mode === 'wb');
      } else if (raw instanceof ArrayBuffer) {
        return new BinStream(raw, mode === 'wb');
      }
    }
    return new BinStream(undefined, mode === 'wb');
  }

  read(path: string | ArrayBuffer, raw?: ArrayBuffer): void {
    let bs: BinStream;
    if (typeof path === 'string') {
      bs = this.stream(path, 'rb', raw);
    } else {
      bs = new BinStream(path);
    }
    
    try {
      // Read signature
      this.signature = bs.read_s(4)[0];
      if (this.signature !== 'OEGM') {
        throw new WrongSignatureFileError('MAPGEO', typeof path === 'string' ? path : 'buffer', this.signature);
      }

      // Read version
      this.version = bs.read_u32()[0];
      if (![5, 6, 7, 9, 11, 12, 13, 14, 15, 17].includes(this.version)) {
        throw new UnsupportedFileVersionError('MAPGEO', typeof path === 'string' ? path : 'buffer', this.version);
      }

      // Point light
      let use_seperate_point_lights = false;
      if (this.version < 7) {
        use_seperate_point_lights = bs.read_b()[0];
      }

      // Texture overrides
      if (this.version >= 17) {
        const texture_override_count = bs.read_u32()[0];
        this.texture_overrides = [];
        for (let i = 0; i < texture_override_count; i++) {
          const texture_override = new MAPGEOTextureOverride();
          texture_override.index = bs.read_u32()[0];
          texture_override.path = bs.read_s_sized32()[0];
          this.texture_overrides.push(texture_override);
        }
      } else {
        this.texture_overrides = [];
        if (this.version >= 9) {
          const texture_override = new MAPGEOTextureOverride();
          texture_override.index = 0;
          texture_override.path = bs.read_s_sized32()[0];
          this.texture_overrides.push(texture_override);
          
          if (this.version >= 11) {
            const texture_override2 = new MAPGEOTextureOverride();
            texture_override2.index = 1;
            texture_override2.path = bs.read_s_sized32()[0];
            this.texture_overrides.push(texture_override2);
          }
        }
      }

      // Vertex descriptions
      const vertex_description_count = bs.read_u32()[0];
      this.vertex_descriptions = [];
      for (let i = 0; i < vertex_description_count; i++) {
        const vertex_description = new MAPGEOVertexDescription();
        vertex_description.usage = bs.read_u32()[0] as MAPGEOVertexUsage;
        const element_count = bs.read_u32()[0];
        const unpacked_u32s = bs.read_u32(element_count * 2);
        
        vertex_description.elements = [];
        for (let element_id = 0; element_id < element_count; element_id++) {
          const element = new MAPGEOVertexElement();
          element.name = unpacked_u32s[element_id * 2] as MAPGEOVertexElementName;
          element.format = unpacked_u32s[element_id * 2 + 1] as MAPGEOVertexElementFormat;
          vertex_description.elements.push(element);
        }
        
        bs.pad(8 * (15 - element_count)); // pad empty vertex descriptions
        this.vertex_descriptions.push(vertex_description);
      }

      // Vertex buffers - read offsets for later processing
      const vertex_buffer_count = bs.read_u32()[0];
      const vertex_buffer_offsets: number[] = [];
      for (let i = 0; i < vertex_buffer_count; i++) {
        if (this.version >= 13) {
          bs.pad(1); // layer
        }
        const vertex_buffer_size = bs.read_u32()[0]; // size = byte count
        vertex_buffer_offsets.push(bs.tell());
        bs.pad(vertex_buffer_size);
      }

      // Index buffers - read directly
      const index_buffer_count = bs.read_u32()[0];
      const index_buffers: number[][] = [];
      for (let i = 0; i < index_buffer_count; i++) {
        if (this.version >= 13) {
          bs.pad(1); // layer
        }
        const index_buffer_size = bs.read_u32()[0]; // size = byte count
        index_buffers.push(bs.read_u16(index_buffer_size / 2));
      }

      // Read models
      const unpacked_vertex_buffers: (any[] | null)[] = new Array(vertex_buffer_count).fill(null);
      const model_count = bs.read_u32()[0];
      this.models = [];
      
      for (let model_id = 0; model_id < model_count; model_id++) {
        console.log(`read ${model_id}`);
        const model = new MAPGEOModel();

        // Model name
        if (this.version < 12) {
          model.name = bs.read_s_sized32()[0];
        } else {
          model.name = `MapGeo_Instance_${model_id}`;
        }

        // Model vertices
        const vertex_info = bs.read_u32(3);
        model.vertex_count = vertex_info[0];
        model.vertex_buffer_count = vertex_info[1];
        model.vertex_description_id = vertex_info[2];

        // Read vertex buffer into unpacked vbs
        model.vertex_buffer_ids = bs.read_i32(model.vertex_buffer_count);
        
        for (let i = 0; i < model.vertex_buffer_ids.length; i++) {
          const vertex_buffer_id = model.vertex_buffer_ids[i];
          const vertex_description = this.vertex_descriptions[model.vertex_description_id + i];
          
          // Skip unpacked vertex buffers
          if (unpacked_vertex_buffers[vertex_buffer_id] !== null) {
            continue;
          }
          
          unpacked_vertex_buffers[vertex_buffer_id] = [];
          
          // Vertex python format & size through vertex descriptions of single vertex
          let vertex_python_format = '';
          let vertex_byte_size = 0;
          for (const element of vertex_description.elements!) {
            const [python_format, byte_size] = MAPGEOHelper.MGVertexFormatToPyValues[element.format!];
            vertex_python_format += python_format;
            vertex_byte_size += byte_size;
          }
          
          // Save current offset and jump to vertex buffer
          const return_offset = bs.tell();
          bs.seek(vertex_buffer_offsets[vertex_buffer_id]);
          
          // Read whole vertex buffer with vertex format & size
          unpacked_vertex_buffers[vertex_buffer_id] = bs.read_fmt(
            vertex_python_format.repeat(model.vertex_count),
            vertex_byte_size * model.vertex_count
          );
          
          // Return to model reading
          bs.seek(return_offset);
        }

        // Set vertex values
        model.vertices = [];
        for (let i = 0; i < model.vertex_count; i++) {
          model.vertices.push(new MAPGEOVertex());
        }

        for (let i = 0; i < model.vertex_buffer_ids.length; i++) {
          const vertex_buffer_id = model.vertex_buffer_ids[i];
          const vertex_description: MAPGEOVertexDescription = this.vertex_descriptions[model.vertex_description_id + i];
          const unpacked_vb = unpacked_vertex_buffers[vertex_buffer_id]!;
          let current_index = 0;
          
          for (const vertex of model.vertices) {
            if (!vertex.value) vertex.value = {};
            
            for (const element of vertex_description.elements!) {
              const [, , unpacked_item_size, unpacked_type] = MAPGEOHelper.MGVertexFormatToPyValues[element.format!];
              const unpacked_item_value = unpacked_vb.slice(current_index, current_index + unpacked_item_size);
              
              const element_name = MAPGEOVertexElementName[element.name!];
              if (unpacked_type === Vector) {
                vertex.value[element_name] = new Vector(unpacked_item_value[0], unpacked_item_value[1], unpacked_item_value[2], unpacked_item_value[3]);
              } else if (unpacked_type === Array) {
                vertex.value[element_name] = unpacked_item_value;
              } else {
                vertex.value[element_name] = unpacked_item_value[0];
              }
              
              current_index += unpacked_item_size;
            }
          }
        }

        // Model indices
        const index_info = bs.read_u32(2);
        model.index_count = index_info[0];
        model.index_buffer_id = index_info[1];
        model.indices = index_buffers[model.index_buffer_id];

        // Layer - above or version 13
        if (this.version >= 13) {
          model.layer = bs.read_u8()[0] as MAPGEOLayer;
        }

        // Bucket grid hash
        if (this.version >= 15) {
          model.bucket_grid_hash = bs.read_u32()[0];
        }

        // Submeshes
        const submesh_count = bs.read_u32()[0];
        model.submeshes = [];
        for (let i = 0; i < submesh_count; i++) {
          const submesh = new MAPGEOSubmesh();
          submesh.hash = bs.read_u32()[0];
          submesh.name = bs.read_s_sized32()[0];
          const submesh_info = bs.read_u32(4);
          submesh.index_start = submesh_info[0];
          submesh.index_count = submesh_info[1];
          submesh.min_vertex = submesh_info[2];
          submesh.max_vertex = submesh_info[3];
          model.submeshes.push(submesh);
        }

        if (this.version !== 5) {
          model.disable_backface_culling = bs.read_b()[0];
        }

        // Bounding box
        model.bounding_box = [bs.read_vec3()[0], bs.read_vec3()[0]];

        // Transform matrix
        model.matrix = bs.read_mtx4()[0];

        // Quality
        model.quality = bs.read_u8()[0] as MAPGEOQuality;

        // Layer - below version 13
        if (this.version >= 7 && this.version <= 12) {
          model.layer = bs.read_u8()[0] as MAPGEOLayer;
        }

        if (this.version >= 11) {
          if (this.version < 14) {
            model.render = bs.read_u8()[0] as MAPGEORender;
          } else {
            model.is_bush = bs.read_b()[0];
            if (this.version < 16) {
              model.render = bs.read_u8()[0] as MAPGEORender;
            } else {
              model.render = bs.read_u16()[0] as MAPGEORender;
            }
          }
        }

        // Point light
        if (this.version < 7 && use_seperate_point_lights) {
          model.point_light = bs.read_vec3()[0];
        }

        if (this.version < 9) {
          // Light probes - 27 floats, 9 for each RGB channel
          model.light_probe = [bs.read_f32(9), bs.read_f32(9), bs.read_f32(9)];
        }

        // Channels
        model.baked_light = new MAPGEOChannel();
        model.baked_light.path = bs.read_s_sized32()[0];
        model.baked_light.scale = bs.read_f32(2);
        model.baked_light.offset = bs.read_f32(2);

        if (this.version >= 9) {
          model.stationary_light = new MAPGEOChannel();
          model.stationary_light.path = bs.read_s_sized32()[0];
          model.stationary_light.scale = bs.read_f32(2);
          model.stationary_light.offset = bs.read_f32(2);

          // Texture override
          if (this.version >= 12) {
            if (this.version < 17) {
              model.texture_overrides = [new MAPGEOTextureOverride()];
              model.texture_overrides[0].index = 0;
              model.texture_overrides[0].path = bs.read_s_sized32()[0];
              model.texture_overrides_scale_offset = bs.read_f32(4);
            } else {
              const texture_override_count = bs.read_u32()[0];
              model.texture_overrides = [];
              for (let i = 0; i < texture_override_count; i++) {
                const texture_override = new MAPGEOTextureOverride();
                texture_override.index = bs.read_u32()[0];
                texture_override.path = bs.read_s_sized32()[0];
                model.texture_overrides.push(texture_override);
              }
              model.texture_overrides_scale_offset = bs.read_f32(4);
            }
          }
        }

        this.models.push(model);
      }

      // Check if we're at end of file (for modded files with no bucket grid, planar reflector)
      const current = bs.tell();
      const end = bs.end();
      if (current === end) {
        return;
      }

      // Bucket grids
      const bucket_grid_count = this.version >= 15 ? bs.read_u32()[0] : 1;
      this.bucket_grids = [];
      
      for (let i = 0; i < bucket_grid_count; i++) {
        const bucket_grid = new MAPGEOBucketGrid();
        
        // Hash - version 15
        if (this.version >= 15) {
          bucket_grid.hash = bs.read_u32()[0];
        }
        
        const grid_info = bs.read_f32(8);
        bucket_grid.min_x = grid_info[0];
        bucket_grid.min_z = grid_info[1];
        bucket_grid.max_x = grid_info[2];
        bucket_grid.max_z = grid_info[3];
        bucket_grid.max_stickout_x = grid_info[4];
        bucket_grid.max_stickout_z = grid_info[5];
        bucket_grid.bucket_size_x = grid_info[6];
        bucket_grid.bucket_size_z = grid_info[7];
        
        const bucket_count = bs.read_u16()[0];
        bucket_grid.is_disabled = bs.read_b()[0];
        bucket_grid.bucket_grid_flags = bs.read_u8()[0] as MAPGEOBucketGridFlag;
        
        const counts = bs.read_u32(2);
        const vertex_count = counts[0];
        const index_count = counts[1];
        
        if (!bucket_grid.is_disabled) {
          bucket_grid.vertices = bs.read_vec3(vertex_count);
          bucket_grid.indices = bs.read_u16(index_count);
          
          bucket_grid.buckets = [];
          for (let j = 0; j < bucket_count; j++) {
            const bucket_row: MAPGEOBucket[] = [];
            for (let k = 0; k < bucket_count; k++) {
              const bucket = new MAPGEOBucket();
              const bucket_info = bs.read_f32(2);
              bucket.max_stickout_x = bucket_info[0];
              bucket.max_stickout_z = bucket_info[1];
              
              const bucket_indices = bs.read_u32(2);
              bucket.start_index = bucket_indices[0];
              bucket.base_vertex = bucket_indices[1];
              
              const bucket_counts = bs.read_u16(2);
              bucket.inside_face_count = bucket_counts[0];
              bucket.sticking_out_face_count = bucket_counts[1];
              
              bucket_row.push(bucket);
            }
            bucket_grid.buckets.push(bucket_row);
          }
          
          if ((bucket_grid.bucket_grid_flags & MAPGEOBucketGridFlag.HasFaceVisibilityFlags) !== 0) {
            const unpacked_u8s = bs.read_u8(Math.floor(index_count / 3));
            bucket_grid.face_layers = unpacked_u8s.map(u8 => u8 as MAPGEOLayer);
          }
        }
        
        this.bucket_grids.push(bucket_grid);
      }

      if (this.version >= 13) {
        const pr_count = bs.read_u32()[0];
        this.planar_reflectors = [];
        for (let i = 0; i < pr_count; i++) {
          const planar_reflector = new MAPGEOPlanarReflector();
          planar_reflector.transform = bs.read_mtx4()[0];
          planar_reflector.plane = bs.read_vec3(2);
          planar_reflector.normal = bs.read_vec3()[0];
          this.planar_reflectors.push(planar_reflector);
        }
      }
    } finally {
      bs.close();
    }
  }

  write(path: string, version: number, raw?: ArrayBuffer): ArrayBuffer | void {
    if (![13, 17].includes(version)) {
      throw new UnsupportedFileVersionError('MAPGEO', path, version);
    }
    this.version = version;

    const bs = this.stream(path, 'wb', raw);
    
    try {
      // Prepare vertex descriptions, vertex buffers, and index buffers
      this.vertex_descriptions = [];
      const vertex_buffers: [MAPGEOLayer, number, string, number[]][] = [];
      const index_buffers: [MAPGEOLayer, number[]][] = [];
      
      for (const model of this.models!) {
        // Vertex descriptions
        let vertex_formats = '';
        let vertex_size = 0;
        const vertex_description = new MAPGEOVertexDescription();
        vertex_description.usage = MAPGEOVertexUsage.Static;
        vertex_description.elements = [];
        
        const vertex = model.vertices![0];
        
        if ('Position' in vertex.value!) {
          const element = new MAPGEOVertexElement();
          element.name = MAPGEOVertexElementName.Position;
          element.format = MAPGEOVertexElementFormat.XYZ_Float32;
          vertex_description.elements.push(element);
          vertex_formats += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XYZ_Float32][0];
          vertex_size += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XYZ_Float32][1];
        }
        
        if ('Normal' in vertex.value!) {
          const element = new MAPGEOVertexElement();
          element.name = MAPGEOVertexElementName.Normal;
          element.format = MAPGEOVertexElementFormat.XYZ_Float32;
          vertex_description.elements.push(element);
          vertex_formats += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XYZ_Float32][0];
          vertex_size += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XYZ_Float32][1];
        }
        
        if ('PrimaryColor' in vertex.value!) {
          const element = new MAPGEOVertexElement();
          element.name = MAPGEOVertexElementName.PrimaryColor;
          element.format = MAPGEOVertexElementFormat.BGRA_Packed8888;
          vertex_description.elements.push(element);
          vertex_formats += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.BGRA_Packed8888][0];
          vertex_size += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.BGRA_Packed8888][1];
        }
        
        if ('Texcoord0' in vertex.value!) {
          const element = new MAPGEOVertexElement();
          element.name = MAPGEOVertexElementName.Texcoord0;
          element.format = MAPGEOVertexElementFormat.XY_Float32;
          vertex_description.elements.push(element);
          vertex_formats += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XY_Float32][0];
          vertex_size += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XY_Float32][1];
        }
        
        if (this.version > 13 && model.is_bush) {
          const element = new MAPGEOVertexElement();
          element.name = MAPGEOVertexElementName.Texcoord5;
          element.format = MAPGEOVertexElementFormat.XYZ_Float32;
          vertex_description.elements.push(element);
          vertex_formats += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XYZ_Float32][0];
          vertex_size += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XYZ_Float32][1];
        }
        
        if ('Texcoord7' in vertex.value!) {
          const element = new MAPGEOVertexElement();
          element.name = MAPGEOVertexElementName.Texcoord7;
          element.format = MAPGEOVertexElementFormat.XY_Float32;
          vertex_description.elements.push(element);
          vertex_formats += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XY_Float32][0];
          vertex_size += MAPGEOHelper.MGVertexFormatToPyValues[MAPGEOVertexElementFormat.XY_Float32][1];
        }
        
        this.vertex_descriptions.push(vertex_description);
        vertex_formats = vertex_formats.repeat(model.vertices!.length);
        vertex_size = vertex_size * model.vertices!.length;
        
        // Vertex values
        const vertex_values: number[] = [];
        let bounding_box_min = new Vector(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
        let bounding_box_max = new Vector(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);
        
        for (const vertex of model.vertices!) {
          for (const element of vertex_description.elements) {
            const element_name = MAPGEOVertexElementName[element.name!];
            const vertex_value = vertex.value![element_name];
            
            if (vertex_value instanceof Vector) {
              vertex_values.push(...vertex_value.__json__());
            } else if (Array.isArray(vertex_value)) {
              vertex_values.push(...vertex_value);
            } else {
              vertex_values.push(vertex_value);
            }
            
            if (element.name === MAPGEOVertexElementName.Position) {
              const position = vertex_value as Vector;
              if (bounding_box_min.x > position.x) bounding_box_min.x = position.x;
              if (bounding_box_min.y > position.y) bounding_box_min.y = position.y;
              if (position.z !== undefined && bounding_box_min.z !== undefined && bounding_box_min.z > position.z) bounding_box_min.z = position.z;
              if (bounding_box_max.x < position.x) bounding_box_max.x = position.x;
              if (bounding_box_max.y < position.y) bounding_box_max.y = position.y;
              if (position.z !== undefined && bounding_box_max.z !== undefined && bounding_box_max.z < position.z) bounding_box_max.z = position.z;
            }
          }
        }
        
        // Vertex buffers
        vertex_buffers.push([model.layer!, vertex_size, vertex_formats, vertex_values]);
        
        // Index buffers
        index_buffers.push([model.layer!, model.indices!]);
        
        // Bounding box
        model.bounding_box = [bounding_box_min, bounding_box_min];
      }

      // Start writing MAPGEO
      // Signature, version
      bs.write_s('OEGM');
      bs.write_u32(this.version);
      
      // Texture overrides
      if (this.version > 13) {
        bs.write_u32(0); // texture override count
      } else {
        bs.write_u32(0, 0); // length of texture override path 1 & 2
      }
      
      // Vertex descriptions
      bs.write_u32(this.vertex_descriptions.length);
      for (const vertex_description of this.vertex_descriptions) {
        bs.write_u32(vertex_description.usage!);
        const element_count = vertex_description.elements!.length;
        bs.write_u32(element_count);
        
        for (const element of vertex_description.elements!) {
          bs.write_u32(element.name!, element.format!);
        }
        
        // Fill remaining empty vertex descriptions
        const fill_values: number[] = [];
        for (let i = 0; i < (15 - element_count); i++) {
          fill_values.push(MAPGEOVertexElementName.Position, MAPGEOVertexElementFormat.XYZ_Float32);
        }
        bs.write_u32(...fill_values);
      }

      // Vertex buffers
      bs.write_u32(vertex_buffers.length);
      for (const [layer, vertex_size, vertex_formats, vertex_values] of vertex_buffers) {
        bs.write_u8(layer);
        bs.write_u32(vertex_size);
        bs.write_fmt(vertex_formats, ...vertex_values);
      }

      // Index buffers
      bs.write_u32(index_buffers.length);
      for (const [layer, indices] of index_buffers) {
        bs.write_u8(layer);
        bs.write_u32(indices.length * 2);
        bs.write_u16(...indices);
      }

      // Models
      bs.write_u32(this.models!.length);
      for (let model_id = 0; model_id < this.models!.length; model_id++) {
        const model = this.models![model_id];
        console.log(`write ${model_id}`);
        
        bs.write_u32(
          model.vertices!.length,  // vertex count
          1,                       // vertex buffer count
          model_id,               // vertex description id
          model_id,               // vertex buffer id
          model.indices!.length,  // index count
          model_id                // index buffer id
        );

        // Layer
        bs.write_u8(model.layer!);

        // Bucket grid hash
        if (this.version > 13) {
          bs.write_u32(model.bucket_grid_hash || 0);
        }
        
        // Submeshes
        bs.write_u32(model.submeshes!.length);
        for (const submesh of model.submeshes!) {
          bs.write_u32(0); // hash, always 0?
          bs.write_s_sized32(submesh.name!);
          bs.write_u32(submesh.index_start!, submesh.index_count!, submesh.min_vertex!, submesh.max_vertex!);
        }

        // Flip normals
        bs.write_u8(0);

        // Bounding box
        bs.write_vec3(model.bounding_box![0], model.bounding_box![1]);

        // Transform
        bs.write_f32(...model.matrix!.__json__());

        // Quality, 31 = all quality
        bs.write_u8(31);

        // Bush, render flag
        if (this.version > 13) {
          bs.write_u8(model.is_bush ? 1 : 0); // bush
          bs.write_u16(0); // render flag
        } else {
          bs.write_u8(0); // render flag
        }

        // Baked light
        if (model.baked_light && model.baked_light.path) {
          bs.write_s_sized32(model.baked_light.path);
          bs.write_f32(1.0, 1.0, 0.0, 0.0);
        } else {
          bs.write_u32(0);
          bs.write_f32(0.0, 0.0, 0.0, 0.0);
        }
        
        // Stationary light
        bs.write_u32(0);
        bs.write_f32(0.0, 0.0, 0.0, 0.0);
        
        // Texture override
        if (this.version > 13) {
          bs.write_u32(model.texture_overrides?.length || 0);
          for (const texture_override of model.texture_overrides || []) {
            bs.write_u32(texture_override.index!);
            bs.write_s_sized32(texture_override.path!);
          }
          bs.write_f32(...(model.texture_overrides_scale_offset || [0.0, 0.0, 0.0, 0.0]));
        } else {
          bs.write_u32(0);
          bs.write_f32(0.0, 0.0, 0.0, 0.0);
        }
      }

      // Bucket grid
      const bucket_grid_count = this.bucket_grids?.length || 0;
      if (bucket_grid_count > 0) {
        if (this.version > 13) {
          bs.write_u32(bucket_grid_count);
        }
        
        for (const bucket_grid of this.bucket_grids!) {
          if (this.version > 13) {
            bs.write_u32(bucket_grid.hash!);
          }
          
          bs.write_f32(
            bucket_grid.min_x!,
            bucket_grid.min_z!,
            bucket_grid.max_x!,
            bucket_grid.max_z!,
            bucket_grid.max_stickout_x!,
            bucket_grid.max_stickout_z!,
            bucket_grid.bucket_size_x!,
            bucket_grid.bucket_size_z!
          );
          
          bs.write_u16(Math.floor(Math.sqrt(bucket_grid.buckets!.length / 20))); // bucket size
          bs.write_b(bucket_grid.is_disabled!);
          bs.write_u8(bucket_grid.bucket_grid_flags!);
          bs.write_u32(Math.floor(bucket_grid.vertices!.length / 12));
          bs.write_u32(Math.floor(bucket_grid.indices!.length / 2));
          
          if (!bucket_grid.is_disabled) {
            bs.write_vec3(...bucket_grid.vertices!);
            bs.write_u16(...bucket_grid.indices!);
            
            for (const bucket_row of bucket_grid.buckets!) {
              for (const bucket of bucket_row) {
                bs.write_f32(bucket.max_stickout_x!, bucket.max_stickout_z!);
                bs.write_u32(bucket.start_index!, bucket.base_vertex!);
                bs.write_u16(bucket.inside_face_count!, bucket.sticking_out_face_count!);
              }
            }
            
            if ((bucket_grid.bucket_grid_flags! & MAPGEOBucketGridFlag.HasFaceVisibilityFlags) !== 0) {
              bs.write_u8(...bucket_grid.face_layers!.map(layer => layer as number));
            }
          }
        }
      }

      if (this.planar_reflectors) {
        bs.write_u32(this.planar_reflectors.length);
        for (const planar_reflector of this.planar_reflectors) {
          bs.write_mtx4(planar_reflector.transform!);
          bs.write_vec3(...planar_reflector.plane!);
          bs.write_vec3(planar_reflector.normal!);
        }
      }

      return raw ? bs.raw() : undefined;
    } finally {
      bs.close();
    }
  }
}