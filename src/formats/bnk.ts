// BNK file format handler
import { BinStream } from '../stream';

/**
 * Helper class for BNK file operations
 */
export class BNKHelper {
  /**
   * Skip initialization parameters - matches Python skip_init_params
   */
  static skip_init_params(bs: BinStream): void {
    bs.pad(bs.read_u8()[0] * 5);
    bs.pad(bs.read_u8()[0] * 9);
  }

  /**
   * Skip position parameters - matches Python skip_pos_params
   */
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

  /**
   * Skip auxiliary parameters
   */
  static skipAux(bs: BinStream): void {
    const hasAux = (bs.readU8() as number >> 3) & 1;
    if (hasAux) bs.skip(16);
    bs.skip(6);
    bs.skip(3 * (bs.readU8() as number));

    const auxCount = bs.readU8() as number;
    for (let i = 0; i < auxCount; i++) {
      bs.skip(5);
      bs.skip(8 * (bs.readU8() as number));
    }
  }

  /**
   * Skip RTPC parameters
   */
  static skipRtpc(bs: BinStream, bkhdVersion: number): void {
    const rtpcCount = bs.readU16() as number;
    for (let i = 0; i < rtpcCount; i++) {
      bs.skip(bkhdVersion <= 89 ? 13 : 12);
      bs.skip(12 * (bs.readU16() as number));
    }
  }

  /**
   * Skip base parameters and return parent ID
   */
  static skipBaseParams(bs: BinStream, bkhdVersion: number): number {
    bs.skip(1);
    const fxCount = bs.readU8() as number;
    bs.skip(5 + (fxCount !== 0 ? 1 : 0) - (bkhdVersion <= 89 ? 1 : 0) + (fxCount * 7));

    const parentId = bs.readU32() as number;

    bs.skip(bkhdVersion <= 89 ? 2 : 1);
    BNKHelper.skipInitParams(bs);
    BNKHelper.skipPosParams(bs, bkhdVersion);
    BNKHelper.skipAux(bs);
    BNKHelper.skipRtpc(bs, bkhdVersion);

    return parentId;
  }

  /**
   * Skip clip automation
   */
  static skipClipAutomation(bs: BinStream): void {
    const count = bs.readU32() as number;
    for (let i = 0; i < count; i++) {
      bs.skip(8);
      bs.skip(12 * (bs.readU32() as number));
    }
  }
}

/**
 * BNK object types
 */
export enum BNKObjectType {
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

/**
 * BNK object data
 */
export class BNKObjectData {
  [key: string]: any;

  constructor() {
    // Dynamic properties will be added based on object type
  }

  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const key in this) {
      if (Object.prototype.hasOwnProperty.call(this, key)) {
        result[key] = this[key];
      }
    }
    return result;
  }
}

/**
 * BNK object (HIRC)
 */
export class BNKObject {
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

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      type: this.type,
      size: this.size,
      data: this.data
    };
  }
}

/**
 * BNK WEM file entry (DIDX)
 */
export class BNKWem {
  id?: number;
  offset?: number;
  size?: number;

  constructor(id?: number, offset?: number, size?: number) {
    this.id = id;
    this.offset = offset;
    this.size = size;
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      offset: this.offset,
      size: this.size
    };
  }
}

/**
 * BNK section data
 */
export class BNKSectionData {
  [key: string]: any;

  constructor() {
    // Dynamic properties will be added based on section type
  }

  toJSON(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const key in this) {
      if (Object.prototype.hasOwnProperty.call(this, key)) {
        result[key] = this[key];
      }
    }
    return result;
  }
}

/**
 * BNK section
 */
export class BNKSection {
  signature?: string;
  size?: number;
  data?: BNKSectionData | Uint8Array;

  constructor(signature?: string, size?: number, data?: BNKSectionData | Uint8Array) {
    this.signature = signature;
    this.size = size;
    this.data = data;
  }

  toJSON(): Record<string, any> {
    return {
      signature: this.signature,
      size: this.size,
      data: this.data
    };
  }
}

/**
 * BNK file format handler
 */
export class BNK {
  bkhd?: BNKSectionData;
  didx?: BNKSectionData;
  data?: BNKSectionData;
  hirc?: BNKSectionData;
  unknownSections?: BNKSection[];

  constructor(
    bkhd?: BNKSectionData,
    didx?: BNKSectionData,
    data?: BNKSectionData,
    hirc?: BNKSectionData,
    unknownSections?: BNKSection[]
  ) {
    this.bkhd = bkhd;
    this.didx = didx;
    this.data = data;
    this.hirc = hirc;
    this.unknownSections = unknownSections;
  }

  /**
   * Reads BNK data from a file or raw buffer
   * @param path - File path (ignored if raw is provided)
   * @param raw - Raw buffer data to read from
   */
  read(path: string, raw?: ArrayBuffer): void {
    const bs = new BinStream(raw);
    this.unknownSections = [];

    while (bs.tell() < bs.size()) {
      const section = new BNKSection();
      section.signature = bs.readString(4);
      section.size = bs.readU32() as number;
      section.data = new BNKSectionData();

      if (section.signature === 'BKHD') {
        // Bank header: data depends on version
        this.bkhd = section.data as BNKSectionData;
        const bkhd = this.bkhd;
        const versionAndId = bs.readU32(2) as number[];
        bkhd.version = versionAndId[0];
        bkhd.id = versionAndId[1];
        bkhd.unk = bs.read(section.size - 8);
      } else if (section.signature === 'DIDX') {
        // Data index: contains list of WEMs (id, offset, size)
        this.didx = section.data as BNKSectionData;
        const didx = this.didx;
        const wemCount = Math.floor(section.size / 12);
        didx.wems = [];

        for (let i = 0; i < wemCount; i++) {
          const wem = new BNKWem();
          const wemData = bs.readU32(3) as number[];
          wem.id = wemData[0];
          wem.offset = wemData[1];
          wem.size = wemData[2];
          didx.wems.push(wem);
        }
      } else if (section.signature === 'DATA') {
        // Data: all WEMs data, should just save start offset
        this.data = section.data as BNKSectionData;
        const data = this.data;
        data.startOffset = bs.tell();
        bs.skip(section.size);
      } else if (section.signature === 'HIRC') {
        // Hierarchy: contains list of Wwise objects
        this.hirc = section.data as BNKSectionData;
        const hirc = this.hirc;
        const objectCount = bs.readU32() as number;
        hirc.objects = [];

        for (let i = 0; i < objectCount; i++) {
          const obj = new BNKObject();
          obj.type = bs.readU8() as BNKObjectType;
          const objSizeAndId = bs.readU32(2) as number[];
          obj.size = objSizeAndId[0];
          obj.id = objSizeAndId[1];
          obj.data = new BNKObjectData();

          const objOffset = bs.tell();

          if (obj.type === BNKObjectType.Sound) {
            const sound = obj.data;
            bs.skip(4);

            if (this.bkhd!.version === 88) {
              sound.streamType = bs.readU32() as number;
            } else {
              sound.streamType = bs.readU8() as number;
            }

            const soundData = bs.readU32(2) as number[];
            sound.wemId = soundData[0];
            sound.sourceId = soundData[1];

            if (this.bkhd!.version === 88) {
              bs.skip(7);
            } else {
              bs.skip(8);
            }

            sound.objectId = bs.readU32() as number;
          } else if (obj.type === BNKObjectType.Action) {
            const action = obj.data;
            action.scope = bs.readU8() as number;
            action.type = bs.readU8() as number;

            if (action.type === 25) {
              bs.skip(5);
              BNKHelper.skipInitParams(bs);
              const switchData = bs.readU32(2) as number[];
              action.switchGroupId = switchData[0];
              action.switchId = switchData[1];
            } else {
              action.objectId = bs.readU32() as number;
            }
          } else if (obj.type === BNKObjectType.Event) {
            const event = obj.data;
            let actionIdCount: number;

            if (this.bkhd!.version === 58) {
              actionIdCount = bs.readU32() as number;
            } else {
              actionIdCount = bs.readU8() as number;
            }

            event.actionIds = bs.readU32(actionIdCount) as number[];
          } else if (obj.type === BNKObjectType.RandomOrSequenceContainer) {
            const container = obj.data;
            container.switchContainerId = BNKHelper.skipBaseParams(bs, this.bkhd!.version);
            bs.skip(24);
            const soundIdCount = bs.readU32() as number;
            container.soundIds = bs.readU32(soundIdCount) as number[];
          } else if (obj.type === BNKObjectType.MusicSegment || obj.type === BNKObjectType.MusicPlaylistContainer) {
            const segment = obj.data;
            bs.skip(4);
            const segmentData = bs.readU32(2) as number[];
            segment.musicSwitchId = segmentData[0];
            segment.soundId = segmentData[1];
            bs.skip(1);
            BNKHelper.skipInitParams(bs);
            BNKHelper.skipPosParams(bs, this.bkhd!.version);
            BNKHelper.skipAux(bs);
            BNKHelper.skipRtpc(bs, this.bkhd!.version);
            const trackIdCount = bs.readU32() as number;
            segment.musicTrackIds = bs.readU32(trackIdCount) as number[];
          } else if (obj.type === BNKObjectType.MusicTrack) {
            const track = obj.data;
            bs.skip(1);
            const trackDataCount = bs.readU32() as number;
            bs.skip(14 * trackDataCount);
            const playlistCount = bs.readU32() as number;
            bs.skip(playlistCount * 44);
            track.trackCount = bs.readU32() as number;
            bs.skip(0 - 4 - playlistCount * 44);

            track.wemIds = new Array(track.trackCount).fill(0);
            for (let j = 0; j < playlistCount; j++) {
              const playlistData = bs.readU32(3) as number[];
              const trackIndex = playlistData[0];
              const wemId = playlistData[1];
              // const eventId = playlistData[2];

              // Skip timing data
              bs.readF64(4);
              track.wemIds[trackIndex] = wemId;
            }

            bs.skip(4);
            BNKHelper.skipClipAutomation(bs);
            track.parentId = BNKHelper.skipBaseParams(bs, this.bkhd!.version);

            if (bs.readU8() as number === 3) {
              track.hasSwitchIds = true;
              bs.skip(1);
              track.switchGroupId = bs.readU32() as number;
              bs.skip(8);
              track.switchIds = bs.readU32(track.trackCount) as number[];
            }
          }

          const objSize = bs.tell() - objOffset + 4;
          if (objSize < obj.size) {
            bs.skip(obj.size - objSize);
          }

          hirc.objects.push(obj);
        }
      } else {
        // Unknown sections to read
        const unknownData = new Uint8Array(section.size);
        for (let i = 0; i < section.size; i++) {
          unknownData[i] = bs.readU8() as number;
        }
        section.data = unknownData;
        this.unknownSections.push(section);
      }
    }
  }

  /**
   * Writes BNK data to a file or returns raw buffer
   * @param path - File path (ignored if raw is true)
   * @param wemDatas - Array of WEM data buffers
   * @param raw - Whether to return raw buffer instead of writing to file
   * @returns ArrayBuffer if raw is true, void otherwise
   */
  write(path: string, wemDatas: ArrayBuffer[] | Uint8Array[], raw?: boolean): ArrayBuffer | void {
    const bs = new BinStream(undefined, true);

    // Write BKHD
    bs.writeCString('BKHD');
    bs.writeU32(32, 134, 0);
    const bkhdData = new Uint8Array([
      0x3E, 0x5D, 0x70, 0x17, 0x00, 0x00, 0x00, 0x00,
      0xFA, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
    ]);
    bs.writeU8(...Array.from(bkhdData));

    // Write DIDX
    const wemDataOffsets: number[] = [];
    bs.writeCString('DIDX');
    bs.writeU32(this.didx!.wems.length * 12);

    // Write WEM infos
    for (let i = 0; i < this.didx!.wems.length; i++) {
      const wem = this.didx!.wems[i];
      wemDataOffsets.push(bs.tell() + 4);
      wem.size = wemDatas[i] instanceof ArrayBuffer ? (wemDatas[i] as ArrayBuffer).byteLength : (wemDatas[i] as Uint8Array).length;
      bs.writeU32(wem.id!, 0, wem.size);
    }

    // Write DATA
    bs.writeCString('DATA');
    const totalSize = this.didx!.wems.reduce((sum: number, wem: BNKWem) => sum + wem.size!, 0);
    bs.writeU32(totalSize);

    // WEM data - need to update offsets
    const startOffset = bs.tell();
    for (let i = 0; i < wemDatas.length; i++) {
      const dataOffset = bs.tell();
      const currentPos = bs.tell();
      bs.seek(wemDataOffsets[i]);
      bs.writeU32(dataOffset - startOffset);
      bs.seek(currentPos);
      const wemData = wemDatas[i] instanceof ArrayBuffer ? new Uint8Array(wemDatas[i] as ArrayBuffer) : wemDatas[i] as Uint8Array;
      bs.writeU8(...Array.from(wemData));
    }

    if (raw) {
      return bs.getBuffer();
    }
    // File writing would be handled by the caller
  }

  /**
   * Converts the BNK to a JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      bkhd: this.bkhd,
      didx: this.didx,
      data: this.data,
      hirc: this.hirc,
      unknownSections: this.unknownSections
    };
  }
}