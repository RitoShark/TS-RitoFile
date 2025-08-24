/**
 * File utility functions
 */

export function guessFileFormat(buffer: Buffer): string | null {
  // Check file signatures to determine format
  const signatures: { [key: string]: string } = {
    'OggS': 'ogg',
    'DDS ': 'dds',
    'PROP': 'bin',
    'PTCH': 'bin',
    'BKHD': 'bnk',
    'r3d2Mesh': 'scb',
    'r3d2anmd': 'anm',
    'r3d2canm': 'anm',
    'r3d2sklt': 'skl',
    'r3d2': 'wpk',
    'OEGM': 'mapgeo',
    'TEX\0': 'tex',
    'RW': 'wad',
    '[ObjectBegin]': 'sco'
  };

  // Check for SKL new format
  if (buffer.length >= 8) {
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    if (view.getUint32(4, true) === 0x22FD4FC3) {
      return 'skl';
    }
  }

  // Check for SKN format
  if (buffer.length >= 4) {
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    if (view.getUint32(0, true) === 0x00112233) {
      return 'skn';
    }
  }

  // Check text-based signatures
  const text = buffer.toString('ascii', 0, Math.min(buffer.length, 64));
  for (const [signature, format] of Object.entries(signatures)) {
    if (text.startsWith(signature)) {
      return format;
    }
  }

  return null;
}

export function getFileExtension(format: string): string {
  const extensions: { [key: string]: string } = {
    'skl': '.skl',
    'skn': '.skn',
    'anm': '.anm',
    'bin': '.bin',
    'bnk': '.bnk',
    'wpk': '.wpk',
    'tex': '.tex',
    'wad': '.wad.client',
    'sco': '.sco',
    'scb': '.scb',
    'mapgeo': '.mapgeo',
    'rst': '.rst'
  };

  return extensions[format] || `.${format}`;
}

export function isValidPath(path: string): boolean {
  try {
    const fs = require('fs');
    return fs.existsSync(path);
  } catch {
    return false;
  }
}

export function ensureDirectoryExists(path: string): void {
  const fs = require('fs');
  const pathModule = require('path');
  
  const dir = pathModule.dirname(path);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}