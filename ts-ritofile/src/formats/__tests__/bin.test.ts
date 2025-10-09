/**
 * BIN format tests - Verify size pre-calculation produces byte-identical output
 */

import { BIN } from '../bin';
import * as fs from 'fs';
import * as path from 'path';

describe('BIN Format', () => {
  const testFilePath = path.join(__dirname, '../../../..', 'test-files', 'SirDexal-Archer-Ashe-Custom-Root.bin');
  
  it('should read and write BIN file with byte-identical output', () => {
    // Skip if test file doesn't exist
    if (!fs.existsSync(testFilePath)) {
      console.log('Skipping test: test file not found');
      return;
    }

    // Read original file
    const originalData = fs.readFileSync(testFilePath);
    
    // Parse BIN
    const bin = new BIN();
    bin.read(undefined, originalData);
    
    // Write back to buffer
    const writtenData = bin.write(undefined, true as any);
    
    // Verify byte-identical output
    expect(writtenData).toEqual(originalData);
  });

  it('should handle empty BIN file', () => {
    const bin = new BIN({
      signature: 'PROP',
      version: 3,
      links: [],
      entries: []
    });
    
    const data = bin.write(undefined, true as any);
    expect(data).toBeTruthy();
    
    // Read it back
    const bin2 = new BIN();
    bin2.read(undefined, data!);
    
    expect(bin2.signature).toBe('PROP');
    expect(bin2.version).toBe(3);
    expect(bin2.entries.length).toBe(0);
  });

  it('should handle BIN with links', () => {
    const bin = new BIN({
      signature: 'PROP',
      version: 3,
      links: ['link1', 'link2'],
      entries: []
    });
    
    const data = bin.write(undefined, true as any);
    expect(data).toBeTruthy();
    
    // Read it back
    const bin2 = new BIN();
    bin2.read(undefined, data!);
    
    expect(bin2.links).toEqual(['link1', 'link2']);
  });
});
