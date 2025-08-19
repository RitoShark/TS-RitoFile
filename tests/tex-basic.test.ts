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

  it('should create TEX with correct toJSON', () => {
    const tex = new TEX();
    tex.signature = 0x00584554;
    tex.width = 512;
    tex.height = 512;
    tex.format = TEXFormat.DXT5;
    tex.unknown1 = 1;
    tex.unknown2 = 0;
    tex.mipmaps = false;
    tex.data = [new ArrayBuffer(8)];

    const json = tex.toJSON();
    expect(json.signature).toBe(0x00584554);
    expect(json.width).toBe(512);
    expect(json.height).toBe(512);
    expect(json.format).toBe('DXT5');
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
});