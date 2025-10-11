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

  it('should properly serialize List[Pointer] fields to JSON (Python prop format compatibility)', () => {
    // This test verifies the special case handling for list[pointer] types
    // which is critical for Python prop format conversion
    const { BINField, BINType, BINEntry } = require('../bin');
    
    // Create a List[Pointer] field structure similar to:
    // complexEmitterDefinitionData: list[pointer] = {
    //   VfxEmitterDefinitionData { rate: embed = ValueFloat { constantValue: f32 = 28 } }
    // }
    const listField = new BINField({
      hash: 'complexEmitterDefinitionData',
      type: BINType.List,
      valueType: BINType.Pointer,
      data: [
        new BINField({
          type: BINType.Pointer,
          hashType: 'VfxEmitterDefinitionData',
          data: [
            new BINField({
              hash: 'rate',
              type: BINType.Embed,
              hashType: 'ValueFloat',
              data: [
                new BINField({
                  hash: 'constantValue',
                  type: BINType.F32,
                  data: 28
                })
              ]
            })
          ]
        })
      ]
    });

    // Serialize to JSON string and parse back to get plain objects
    const jsonString = JSON.stringify(listField);
    const json = JSON.parse(jsonString);
    
    // Verify the structure is correct for Python prop format
    expect(json.type).toBe(BINType.List);
    expect(json.value_type).toBe(BINType.Pointer);
    expect(Array.isArray(json.data)).toBe(true);
    expect(json.data.length).toBe(1);
    
    // Verify the nested Pointer field is properly serialized
    const pointerItem = json.data[0];
    expect(pointerItem.type).toBe(BINType.Pointer);
    // Use the correct property name from toJSON output (snake_case)
    expect(pointerItem.hash_type).toBe('VfxEmitterDefinitionData');
    expect(Array.isArray(pointerItem.data)).toBe(true);
    
    // Verify the nested Embed field
    const embedField = pointerItem.data[0];
    expect(embedField.hash).toBe('rate');
    expect(embedField.type).toBe(BINType.Embed);
    expect(embedField.hash_type).toBe('ValueFloat');
    
    // Verify the innermost F32 field
    const f32Field = embedField.data[0];
    expect(f32Field.hash).toBe('constantValue');
    expect(f32Field.type).toBe(BINType.F32);
    expect(f32Field.data).toBe(28);
  });
});
