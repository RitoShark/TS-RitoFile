import { WPK } from '../wpk';
import * as fs from 'fs';
import * as path from 'path';

describe('WPK Format', () => {
  const testFilePath = path.join(__dirname, '../../../../test-files/ashe_base_vo_audio.wpk');
  
  describe('Backward Compatibility', () => {
    it('should read WPK file without errors', () => {
      const wpk = new WPK();
      expect(() => wpk.read(testFilePath)).not.toThrow();
    });

    it('should have valid structure after reading', () => {
      const wpk = new WPK();
      wpk.read(testFilePath);
      
      expect(wpk.signature).toBe('r3d2');
      expect(wpk.version).toBeDefined();
      expect(wpk.wems).toBeDefined();
      expect(Array.isArray(wpk.wems)).toBe(true);
    });
  });

  describe('Streaming Write', () => {
    const outputPath = path.join(__dirname, 'test-output-wpk-streaming.wpk');
    const bufferedPath = path.join(__dirname, 'test-output-wpk-buffered.wpk');
    const mockPath = path.join(__dirname, 'test-output-wpk-mock.wpk');

    afterEach(() => {
      // Clean up test files
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
      }
      if (fs.existsSync(bufferedPath)) {
        fs.unlinkSync(bufferedPath);
      }
      if (fs.existsSync(mockPath)) {
        fs.unlinkSync(mockPath);
      }
    });

    it('should write streaming WPK without errors', () => {
      const wpk = new WPK();
      wpk.read(testFilePath);
      
      // Extract WEM data from original file
      const originalData = fs.readFileSync(testFilePath);
      const wemDatas: Buffer[] = [];
      
      for (const wem of wpk.wems) {
        const start = wem.offset!;
        const end = start + wem.size!;
        wemDatas.push(originalData.slice(start, end));
      }
      
      expect(() => wpk.writeStreaming(outputPath, wemDatas)).not.toThrow();
      expect(fs.existsSync(outputPath)).toBe(true);
    });

    it('should produce byte-identical output between buffered and streaming writes', () => {
      const wpk = new WPK();
      wpk.read(testFilePath);
      
      // Extract WEM data
      const originalData = fs.readFileSync(testFilePath);
      const wemDatas: Buffer[] = [];
      
      for (const wem of wpk.wems) {
        const start = wem.offset!;
        const end = start + wem.size!;
        wemDatas.push(originalData.slice(start, end));
      }
      
      // Write using buffered method
      wpk.write(bufferedPath, wemDatas);
      
      // Write using streaming method
      wpk.writeStreaming(outputPath, wemDatas);
      
      // Compare outputs
      const bufferedOutput = fs.readFileSync(bufferedPath);
      const streamingOutput = fs.readFileSync(outputPath);
      
      // Debug: find first difference
      if (streamingOutput.length !== bufferedOutput.length) {
        console.log(`Size mismatch: streaming=${streamingOutput.length}, buffered=${bufferedOutput.length}, diff=${bufferedOutput.length - streamingOutput.length}`);
        console.log(`Number of WEMs: ${wpk.wems.length}`);
        console.log(`Diff per WEM: ${(bufferedOutput.length - streamingOutput.length) / wpk.wems.length}`);
        
        // Check header
        console.log(`Header - streaming: ${streamingOutput.slice(0, 16).toString('hex')}`);
        console.log(`Header - buffered: ${bufferedOutput.slice(0, 16).toString('hex')}`);
      }
      
      const minLength = Math.min(streamingOutput.length, bufferedOutput.length);
      for (let i = 0; i < minLength; i++) {
        if (streamingOutput[i] !== bufferedOutput[i]) {
          console.log(`First difference at byte ${i}: streaming=0x${streamingOutput[i].toString(16)}, buffered=0x${bufferedOutput[i].toString(16)}`);
          console.log(`Context: streaming[${i-4}:${i+4}] = ${streamingOutput.slice(i-4, i+4).toString('hex')}`);
          console.log(`Context: buffered[${i-4}:${i+4}] = ${bufferedOutput.slice(i-4, i+4).toString('hex')}`);
          break;
        }
      }
      
      expect(streamingOutput.length).toBe(bufferedOutput.length);
      expect(streamingOutput.equals(bufferedOutput)).toBe(true);
    });

    it('should write WPK with mock data using both methods', () => {
      // Create a simple mock WPK structure
      const wpk = new WPK();
      wpk.wems = [
        new (class extends Object {
          id = 12345;
          offset = 0;
          size = 100;
          toJSON() { return { id: this.id, offset: this.offset, size: this.size }; }
        })() as any,
        new (class extends Object {
          id = 67890;
          offset = 100;
          size = 200;
          toJSON() { return { id: this.id, offset: this.offset, size: this.size }; }
        })() as any
      ];
      
      // Create mock WEM data
      const wemDatas = [
        Buffer.alloc(100, 0xAA),
        Buffer.alloc(200, 0xBB)
      ];
      
      // Write using buffered method (raw mode to get buffer)
      const bufferedOutput = wpk.write('', wemDatas, true);
      expect(bufferedOutput).toBeDefined();
      fs.writeFileSync(bufferedPath, bufferedOutput!);
      
      // Write using streaming method
      wpk.writeStreaming(mockPath, wemDatas);
      
      // Compare outputs
      const streamingOutput = fs.readFileSync(mockPath);
      
      if (!streamingOutput.equals(bufferedOutput!)) {
        console.log(`Mock test - Size: streaming=${streamingOutput.length}, buffered=${bufferedOutput!.length}`);
        console.log(`Mock - streaming header: ${streamingOutput.slice(0, 32).toString('hex')}`);
        console.log(`Mock - buffered header: ${bufferedOutput!.slice(0, 32).toString('hex')}`);
      }
      
      expect(streamingOutput.length).toBe(bufferedOutput!.length);
      expect(streamingOutput.equals(bufferedOutput!)).toBe(true);
    });
  });
});
