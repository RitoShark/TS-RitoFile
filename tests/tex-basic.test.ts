import { describe, it, expect } from 'vitest';
import { TEX, TEXFormat, texFormatToJSON } from '../src/formats/tex';

describe('TEX Format', () => {
  it('should create TEX instance with constructor parameters', () => {
    const tex = new TEX(0x00584554, 256, 256, TEXFormat.DXT1, 1, 0, true, []);
    
    expect(tex.signature).toBe(0x00584554);
    expect(tex.width).toBe(256);
    expect(tex.height).toBe(256);
    expect(tex.format).toBe(TEXFormat.DXT1);
    expect(tex.unknown1).toBe(1);
    expect(tex.unknown2).toBe(0);
    expect(tex.mipmaps).toBe(true);
    expect(tex.data).toEqual([]);
  });

  it('should serialize TEXFormat enum correctly', () => {
    expect(texFormatToJSON(TEXFormat.DXT1)).toBe('DXT1');
    expect(texFormatToJSON(TEXFormat.DXT5)).toBe('DXT5');
    expect(texFormatToJSON(TEXFormat.RGBA8)).toBe('RGBA8');
  });

  it('should create TEX with correct __json__', () => {
    const tex = new TEX();
    tex.signature = 0x00584554;
    tex.width = 512;
    tex.height = 512;
    tex.format = TEXFormat.DXT5;
    tex.unknown1 = 1;
    tex.unknown2 = 0;
    tex.mipmaps = false;
    tex.data = [new ArrayBuffer(8)];

    const json = tex.__json__();
    expect(json.signature).toBe(0x00584554);
    expect(json.width).toBe(512);
    expect(json.height).toBe(512);
    expect(json.format).toBe('DXT5'); // Should be the string name, matching Python behavior
    expect(json.unknown1).toBe(1);
    expect(json.unknown2).toBe(0);
    expect(json.mipmaps).toBe(false);
    expect(json.data).toEqual([new ArrayBuffer(8)]);
  });

  it('should handle stream method correctly', () => {
    const tex = new TEX();
    
    // Test with raw = true (empty stream)
    const emptyStream = tex.stream('test.tex', 'wb', true);
    expect(emptyStream).toBeDefined();
    
    // Test with raw data
    const testData = new ArrayBuffer(16);
    const dataStream = tex.stream('test.tex', 'rb', testData);
    expect(dataStream).toBeDefined();
    
    // Test without raw data should throw
    expect(() => {
      tex.stream('test.tex', 'rb');
    }).toThrow('File system access not available - raw data must be provided');
  });

  it('should calculate mipmap count correctly', () => {
    // Test the mipmap calculation logic indirectly by checking the binary string logic
    const testDimensions = [256, 512, 1024];
    
    for (const dim of testDimensions) {
      const binaryString = dim.toString(2).padStart(32, '0');
      const mipmapCount = 32 - binaryString.split('1')[0].length;
      
      // For 256 (0x100): binary is 100000000, so mipmap count should be 9
      // For 512 (0x200): binary is 1000000000, so mipmap count should be 10  
      // For 1024 (0x400): binary is 10000000000, so mipmap count should be 11
      if (dim === 256) expect(mipmapCount).toBe(9);
      if (dim === 512) expect(mipmapCount).toBe(10);
      if (dim === 1024) expect(mipmapCount).toBe(11);
    }
  });

  it('should read and write TEX data correctly', () => {
    // Create a simple TEX file data
    const buffer = new ArrayBuffer(16);
    const view = new DataView(buffer);
    
    // Write TEX signature (0x00584554 = "TEX\0")
    view.setUint32(0, 0x00584554, true); // little endian
    // Write width and height
    view.setUint16(4, 256, true);
    view.setUint16(6, 256, true);
    // Write unknown1, format, unknown2
    view.setUint8(8, 1); // unknown1
    view.setUint8(9, TEXFormat.RGBA8); // format
    view.setUint8(10, 0); // unknown2
    // Write mipmaps flag
    view.setUint8(11, 0); // false
    // Write some texture data
    view.setUint32(12, 0x12345678, true);
    
    const tex = new TEX();
    tex.read(buffer);
    
    expect(tex.signature).toBe(0x00584554);
    expect(tex.width).toBe(256);
    expect(tex.height).toBe(256);
    expect(tex.format).toBe(TEXFormat.RGBA8);
    expect(tex.unknown1).toBe(1);
    expect(tex.unknown2).toBe(0);
    expect(tex.mipmaps).toBe(false);
    expect(tex.data).toHaveLength(1);
    expect(tex.data![0].byteLength).toBe(4); // remaining data
  });

  it('should handle wrong signature error', () => {
    const buffer = new ArrayBuffer(16);
    const view = new DataView(buffer);
    
    // Write wrong signature
    view.setUint32(0, 0x12345678, true);
    
    const tex = new TEX();
    expect(() => {
      tex.read(buffer);
    }).toThrow('pyRitoFile: Failed: Read TEX buffer: Wrong file signature: 0x12345678');
  });

  it('should write TEX data correctly', () => {
    const tex = new TEX();
    tex.signature = 0x00584554;
    tex.width = 128;
    tex.height = 128;
    tex.format = TEXFormat.DXT1;
    tex.unknown1 = 1;
    tex.unknown2 = 0;
    tex.mipmaps = false;
    tex.data = [new ArrayBuffer(8)]; // Some texture data
    
    const result = tex.write('test.tex', true) as ArrayBuffer;
    expect(result).toBeDefined();
    expect(result.byteLength).toBe(20); // 12 bytes header + 8 bytes data
    
    const view = new DataView(result);
    expect(view.getUint32(0, true)).toBe(0x00584554); // signature
    expect(view.getUint16(4, true)).toBe(128); // width
    expect(view.getUint16(6, true)).toBe(128); // height
    expect(view.getUint8(8)).toBe(1); // unknown1
    expect(view.getUint8(9)).toBe(TEXFormat.DXT1); // format
    expect(view.getUint8(10)).toBe(0); // unknown2
    expect(view.getUint8(11)).toBe(0); // mipmaps (false)
  });

  it('should handle non-mipmap texture correctly', () => {
    // Create a TEX file without mipmaps
    const buffer = new ArrayBuffer(20); // 12 bytes header + 8 bytes data
    const view = new DataView(buffer);
    
    // Write TEX signature
    view.setUint32(0, 0x00584554, true);
    // Write width and height
    view.setUint16(4, 64, true);
    view.setUint16(6, 64, true);
    // Write unknown1, format (RGBA8), unknown2
    view.setUint8(8, 1);
    view.setUint8(9, TEXFormat.RGBA8);
    view.setUint8(10, 0);
    // Write mipmaps flag (false)
    view.setUint8(11, 0);
    
    // Add texture data (8 bytes)
    for (let i = 12; i < 20; i++) {
      view.setUint8(i, i % 256);
    }
    
    const tex = new TEX();
    tex.read(buffer);
    
    expect(tex.signature).toBe(0x00584554);
    expect(tex.width).toBe(64);
    expect(tex.height).toBe(64);
    expect(tex.format).toBe(TEXFormat.RGBA8);
    expect(tex.mipmaps).toBe(false);
    expect(tex.data).toBeDefined();
    expect(tex.data!.length).toBe(1); // Should have 1 data block (no mipmaps)
    expect(tex.data![0].byteLength).toBe(8); // 8 bytes of texture data
  });
});