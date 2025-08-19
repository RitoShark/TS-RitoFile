import { BinStream } from '../stream';

class BNKHelper {
  static skip_init_params(bs: BinStream): void {
    bs.pad(bs.read_u8()[0] * 5);
    bs.pad(bs.read_u8()[0] * 9);
  }

  static skip_pos_params(bs: BinStream, bkhd_version: number): void {
    const [pos_bits] = bs.read_u8();
    const has_pos = pos_bits & 1;
    let has_3d = false;
    let has_automation = false;

    if (has_pos) {
      if (bkhd_version <= 89) {
        const [has_2d, has_3d_flag] = bs.read_b(2);
        has_3d = has_3d_flag;
        if (has_2d) bs.pad(1);
      } else {
        has_3d = !!(pos_bits & 2);
      }
    }

    if (has_pos && has_3d) {
      if (bkhd_version <= 89) {
        has_automation = (bs.read_u8()[0] & 3) !== 1;
        bs.pad(8);
      } else {
        has_automation = !!((pos_bits >> 5) & 3);
        bs.pad(1);
      }
    }

    if (has_automation) {
      bs.pad(bkhd_version <= 89 ? 9 : 5);
      bs.pad(16 * bs.read_u32()[0]);
      bs.pad((bkhd_version <= 89 ? 16 : 20) * bs.read_u32()[0]);
    } else if (bkhd_version <= 59) {
      bs.pad(1);
    }
  }

  static skip_aux(bs: BinStream): void {
    const [has_aux_bits] = bs.read_u8();
    const has_aux = (has_aux_bits >> 3) & 1;
    if (has_aux) bs.pad(16);
    bs.pad(6);
    bs.pad(3 * bs.read_u8()[0]);
    const aux_count = bs.read_u8()[0];
    for (let i = 0; i < aux_count; i++) {
      bs.pad(5);
      bs.pad(8 * bs.read_u8()[0]);
    }
  }

  static skip_rtpc(bs: BinStream, bkhd_version: number): void {
    const [rtpc_count] = bs.read_u16();
    for (let i = 0; i < rtpc_count; i++) {
      bs.pad(bkhd_version <= 89 ? 13 : 12);
      bs.pad(12 * bs.read_u16()[0]);
    }
  }

  static skip_base_params(bs: BinStream, bkhd_version: number): number {
    bs.pad(1);
    const [fx_count] = bs.read_u8();
    bs.pad(5 + (fx_count !== 0 ? 1 : 0) - (bkhd_version <= 89 ? 1 : 0) + (fx_count * 7));

    const [parent_id] = bs.read_u32();

    bs.pad(bkhd_version <= 89 ? 2 : 1);
    BNKHelper.skip_init_params(bs);
    BNKHelper.skip_pos_params(bs, bkhd_version);
    BNKHelper.skip_aux(bs);
    BNKHelper.skip_rtpc(bs, bkhd_version);

    return parent_id;
  }

  static skip_clip_automation(bs: BinStream): void {
    const [count] = bs.read_u32();
    for (let i = 0; i < count; i++) {
      bs.pad(8);
      bs.pad(12 * bs.read_u32()[0]);
    }
  }
}

enum BNKObjectType {
  Settings = 1,
  Sound = 2,
  Action = 3,
  Event = 4,
  RandomOrSequenceContainer = 5,
  SwitchContainer = 6,
  ActorMixer = 7,
  AudioBus = 8,
  BlendContainer = 9,
  MusicSegment = 10,
  MusicTrack = 11,
  MusicSwitchContainer = 12,
  MusicPlaylistContainer = 13,
  Attenuation = 14,
  DialogueEvent = 15,
  MotionBus = 16,
  MotionFX = 17,
  Effect = 18,
  AuxiliaryBus = 19
}

// Helper function to get enum name for __json__ method
function getBNKObjectTypeName(value: BNKObjectType): string {
  return BNKObjectType[value] || 'Unknown';
}

class BNKObjectData {
  [key: string]: any;

  constructor() {
    // Dynamic properties will be added based on object type
  }

  __json__(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const key in this) {
      if (Object.prototype.hasOwnProperty.call(this, key)) {
        result[key] = this[key];
      }
    }
    return result;
  }
}

class BNKObject {
  // hirc
  id?: number;
  type?: BNKObjectType;
  size?: number;
  data?: BNKObjectData;

  constructor(id?: number, type?: BNKObjectType, size?: number, data?: BNKObjectData) {
    this.id = id;
    this.type = type;
    this.size = size;
    this.data = data;
  }

  __json__(): Record<string, any> {
    return {
      id: this.id,
      type: this.type,
      size: this.size,
      data: this.data
    };
  }
}

class BNKWem {
  // didx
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

class BNKSectionData {
  [key: string]: any;

  constructor() {
    // Dynamic properties will be added based on section type
  }

  __json__(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const key in this) {
      if (Object.prototype.hasOwnProperty.call(this, key)) {
        result[key] = this[key];
      }
    }
    return result;
  }
}

class BNKSection {
  signature?: string;
  size?: number;
  data?: BNKSectionData | ArrayBuffer;

  constructor(signature?: string, size?: number, data?: BNKSectionData | ArrayBuffer) {
    this.signature = signature;
    this.size = size;
    this.data = data;
  }

  __json__(): Record<string, any> {
    return {
      signature: this.signature,
      size: this.size,
      data: this.data
    };
  }
}

class BNK {
  bkhd?: BNKSectionData;
  didx?: BNKSectionData;
  data?: BNKSectionData;
  hirc?: BNKSectionData;
  unknown_sections?: BNKSection[];

  constructor(
    bkhd?: BNKSectionData,
    didx?: BNKSectionData,
    data?: BNKSectionData,
    hirc?: BNKSectionData,
    unknown_sections?: BNKSection[]
  ) {
    this.bkhd = bkhd;
    this.didx = didx;
    this.data = data;
    this.hirc = hirc;
    this.unknown_sections = unknown_sections;
  }

  __json__(): Record<string, any> {
    return {
      bkhd: this.bkhd,
      didx: this.didx,
      data: this.data,
      hirc: this.hirc,
      unknown_sections: this.unknown_sections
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
    // In a real implementation, this would open a file
    // For now, we'll create an empty stream for write mode
    return new BinStream(undefined, mode === 'wb');
  }

  read(path: string | ArrayBuffer, raw?: ArrayBuffer): void {
    let bs: BinStream;
    if (typeof path === 'string') {
      bs = this.stream(path, 'rb', raw);
    } else {
      bs = new BinStream(path);
    }

    this.unknown_sections = [];
    while (bs.tell() < bs.end()) {
      const section = new BNKSection();
      const [signature] = bs.read_s(4);
      section.signature = signature;
      const [size] = bs.read_u32();
      section.size = size;
      section.data = new BNKSectionData();

      if (section.signature === 'BKHD') {
        // bank header: data is depend of version
        this.bkhd = section.data as BNKSectionData;
        const bkhd = this.bkhd;
        const [version, id] = bs.read_u32(2);
        bkhd.version = version;
        bkhd.id = id;
        bkhd.unk = bs.read(section.size - 8);
      } else if (section.signature === 'DIDX') {
        // data index: contains list of wems(id, offset, size)
        this.didx = section.data as BNKSectionData;
        const didx = this.didx;
        const wem_count = Math.floor(section.size / 12);
        didx.wems = [];
        for (let i = 0; i < wem_count; i++) {
          const wem = new BNKWem();
          const [id, offset, size] = bs.read_u32(3);
          wem.id = id;
          wem.offset = offset;
          wem.size = size;
          didx.wems.push(wem);
        }
      } else if (section.signature === 'DATA') {
        // data: all wems data, should just save start offset
        this.data = section.data as BNKSectionData;
        const data = this.data;
        data.start_offset = bs.tell();
        bs.pad(section.size);
      } else if (section.signature === 'HIRC') {
        // hierarchy: contains list of wwise objects
        this.hirc = section.data as BNKSectionData;
        const hirc = this.hirc;
        const [object_count] = bs.read_u32();
        hirc.objects = [];
        for (let i = 0; i < object_count; i++) {
          const obj = new BNKObject();
          obj.type = bs.read_u8()[0] as BNKObjectType;
          const [size, id] = bs.read_u32(2);
          obj.size = size;
          obj.id = id;
          obj.data = new BNKObjectData();
          const obj_offset = bs.tell();

          if (obj.type === BNKObjectType.Sound) {
            const sound = obj.data;
            bs.pad(4);
            if (this.bkhd!.version === 88) {
              const [stream_type] = bs.read_u32();
              sound.stream_type = stream_type;
            } else {
              const [stream_type] = bs.read_u8();
              sound.stream_type = stream_type;
            }
            const [wem_id, source_id] = bs.read_u32(2);
            sound.wem_id = wem_id;
            sound.source_id = source_id;
            if (this.bkhd!.version === 88) {
              bs.pad(7);
            } else {
              bs.pad(8);
            }
            const [object_id] = bs.read_u32();
            sound.object_id = object_id;
          } else if (obj.type === BNKObjectType.Action) {
            const action = obj.data;
            const [scope] = bs.read_u8();
            action.scope = scope;
            const [type] = bs.read_u8();
            action.type = type;
            if (action.type === 25) {
              bs.pad(5);
              BNKHelper.skip_init_params(bs);
              const [switch_group_id, switch_id] = bs.read_u32(2);
              action.switch_group_id = switch_group_id;
              action.switch_id = switch_id;
            } else {
              const [object_id] = bs.read_u32();
              action.object_id = object_id;
            }
          } else if (obj.type === BNKObjectType.Event) {
            const event = obj.data;
            let action_id_count: number;
            if (this.bkhd!.version === 58) {
              const [count] = bs.read_u32();
              action_id_count = count;
            } else {
              const [count] = bs.read_u8();
              action_id_count = count;
            }
            event.action_ids = bs.read_u32(action_id_count);
          } else if (obj.type === BNKObjectType.RandomOrSequenceContainer) {
            const container = obj.data;
            container.switch_container_id = BNKHelper.skip_base_params(bs, this.bkhd!.version);
            bs.pad(24);
            const [sound_id_count] = bs.read_u32();
            container.sound_ids = bs.read_u32(sound_id_count);
          } else if (obj.type === BNKObjectType.MusicSegment || obj.type === BNKObjectType.MusicPlaylistContainer) {
            const segment = obj.data;
            bs.pad(4);
            const [music_switch_id, sound_id] = bs.read_u32(2);
            segment.music_switch_id = music_switch_id;
            segment.sound_id = sound_id;
            bs.pad(1);
            BNKHelper.skip_init_params(bs);
            BNKHelper.skip_pos_params(bs, this.bkhd!.version);
            BNKHelper.skip_aux(bs);
            BNKHelper.skip_rtpc(bs, this.bkhd!.version);
            const [track_id_count] = bs.read_u32();
            segment.music_track_ids = bs.read_u32(track_id_count);
          } else if (obj.type === BNKObjectType.MusicTrack) {
            const track = obj.data;
            bs.pad(1);
            const [track_data_count] = bs.read_u32();
            bs.pad(14 * track_data_count);
            const [playlist_count] = bs.read_u32();
            bs.pad(playlist_count * 44);
            const [track_count] = bs.read_u32();
            track.track_count = track_count;
            bs.pad(0 - 4 - playlist_count * 44);

            track.wem_ids = new Array(track.track_count).fill(0);
            for (let j = 0; j < playlist_count; j++) {
              const [track_index, wem_id, event_id] = bs.read_u32(3);
              const [play_at, begin_trim_offset, end_trim_offset, source_duration] = bs.read_f64(4);
              track.wem_ids[track_index] = wem_id;
            }
            bs.pad(4);
            BNKHelper.skip_clip_automation(bs);
            track.parent_id = BNKHelper.skip_base_params(bs, this.bkhd!.version);
            if (bs.read_u8()[0] === 3) {
              track.has_switch_ids = true;
              bs.pad(1);
              const [switch_group_id] = bs.read_u32();
              track.switch_group_id = switch_group_id;
              bs.pad(4 + 4);
              track.switch_ids = bs.read_u32(track.track_count);
            }
          }

          const obj_size = bs.tell() - obj_offset + 4;
          if (obj_size < obj.size) {
            bs.pad(obj.size - obj_size);
          }
          hirc.objects.push(obj);
        }
      } else {
        // unknown sections to read
        section.data = bs.read(section.size);
        this.unknown_sections.push(section);
      }
    }
  }

  write(path: string, wem_datas: ArrayBuffer[] | Uint8Array[], raw?: ArrayBuffer | boolean): ArrayBuffer | void {
    const bs = this.stream(path, 'wb', raw);
    
    // write bkhd
    // signature, size, version, id, unknown 24 bytes
    bs.write_s('BKHD');
    bs.write_u32(32, 134, 0);
    const bkhd_data = new Uint8Array([
      0x3E, 0x5D, 0x70, 0x17, 0x00, 0x00, 0x00, 0x00,
      0xFA, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
    ]);
    bs.write(bkhd_data.buffer);

    // write didx
    // signature, size
    const wem_data_offsets: number[] = [];
    bs.write_s('DIDX');
    bs.write_u32(this.didx!.wems.length * 12);
    // write wem infos
    for (let i = 0; i < this.didx!.wems.length; i++) {
      const wem = this.didx!.wems[i];
      wem_data_offsets.push(bs.tell() + 4);
      wem.size = wem_datas[i] instanceof ArrayBuffer ? 
        (wem_datas[i] as ArrayBuffer).byteLength : 
        (wem_datas[i] as Uint8Array).length;
      bs.write_u32(wem.id!, 0, wem.size);
    }

    // write data
    // signature, size
    bs.write_s('DATA');
    const total_size = this.didx!.wems.reduce((sum: number, wem: BNKWem) => sum + wem.size!, 0);
    bs.write_u32(total_size);
    // wem data - need to minus start offset
    const start_offset = bs.tell();
    for (let i = 0; i < wem_datas.length; i++) {
      const data_offset = bs.tell();
      bs.seek(wem_data_offsets[i]);
      bs.write_u32(data_offset - start_offset);
      bs.seek(data_offset);
      if (wem_datas[i] instanceof ArrayBuffer) {
        bs.write(wem_datas[i] as ArrayBuffer);
      } else {
        const wem_data = wem_datas[i] as Uint8Array;
        bs.write(wem_data);
      }
    }

    return raw ? bs.raw() : undefined;
  }
}

export { BNKHelper, BNKObjectType, BNKObjectData, BNKObject, BNKWem, BNKSectionData, BNKSection, BNK };