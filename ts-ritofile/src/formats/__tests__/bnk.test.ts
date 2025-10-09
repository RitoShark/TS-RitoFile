import { BNK } from '../bnk';
import * as fs from 'fs';
import * as path from 'path';

describe('BNK Format', () => {
  const testFilePath = path.join(__dirname, '../../../../test-files/ashe_base_vo_audio.bnk');

  describe('Backward Compatibility', () => {
    it('should read BNK file without errors', () => {
      const bnk = new BNK();
      expect(() => bnk.read(testFilePath)).not.toThrow();
    });

    it('should have valid structure after reading', () => {
      const bnk = new BNK();
      bnk.read(testFilePath);

      expect(bnk.bkhd).toBeDefined();
      // DIDX section is optional - only present if file contains embedded WEM data
      if (bnk.didx) {
        expect(bnk.didx.wems).toBeDefined();
        expect(Array.isArray(bnk.didx.wems)).toBe(true);
      }
    });
  });

  describe('Streaming Write', () => {
    const outputPath = path.join(__dirname, 'test-output-bnk-streaming.bnk');
    const bufferedPath = path.join(__dirname, 'test-output-bnk-buffered.bnk');
    const mockPath = path.join(__dirname, 'test-output-bnk-mock.bnk');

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

    it('should write streaming BNK without errors', () => {
      const bnk = new BNK();
      bnk.read(testFilePath);

      // Skip test if file doesn't have DIDX section (no embedded WEM data)
      if (!bnk.didx || !bnk.didx.wems || bnk.didx.wems.length === 0) {
        console.log('Skipping test - BNK file has no embedded WEM data');
        return;
      }

      // Extract WEM data from original file
      const originalData = fs.readFileSync(testFilePath);
      const wemDatas: Buffer[] = [];

      if (bnk.data && bnk.data.startOffset) {
        for (const wem of bnk.didx.wems) {
          const start = bnk.data.startOffset + wem.offset!;
          const end = start + wem.size!;
          wemDatas.push(originalData.slice(start, end));
        }
      }

      expect(() => bnk.writeStreaming(outputPath, wemDatas)).not.toThrow();
      expect(fs.existsSync(outputPath)).toBe(true);
    });

    it('should produce byte-identical output between buffered and streaming writes', () => {
      const bnk = new BNK();
      bnk.read(testFilePath);

      // Skip test if file doesn't have DIDX section (no embedded WEM data)
      if (!bnk.didx || !bnk.didx.wems || bnk.didx.wems.length === 0) {
        console.log('Skipping test - BNK file has no embedded WEM data');
        return;
      }

      // Extract WEM data
      const originalData = fs.readFileSync(testFilePath);
      const wemDatas: Buffer[] = [];

      if (bnk.data && bnk.data.startOffset) {
        for (const wem of bnk.didx.wems) {
          const start = bnk.data.startOffset + wem.offset!;
          const end = start + wem.size!;
          wemDatas.push(originalData.slice(start, end));
        }
      }

      // Write using buffered method
      bnk.write(bufferedPath, wemDatas);

      // Write using streaming method
      bnk.writeStreaming(outputPath, wemDatas);

      // Compare outputs
      const bufferedOutput = fs.readFileSync(bufferedPath);
      const streamingOutput = fs.readFileSync(outputPath);

      expect(streamingOutput.length).toBe(bufferedOutput.length);
      expect(streamingOutput.equals(bufferedOutput)).toBe(true);
    });

    it('should write BNK with mock data using both methods', () => {
      // Create a mock BNK structure
      const bnk = new BNK();
      const didxData = new (class extends Object {
        wems = [
          { id: 12345, offset: 0, size: 100 },
          { id: 67890, offset: 100, size: 200 },
        ];
        toJSON() {
          return { wems: this.wems };
        }
      })();
      bnk.didx = didxData as any;

      // Create mock WEM data
      const wemDatas = [Buffer.alloc(100, 0xaa), Buffer.alloc(200, 0xbb)];

      // Write using buffered method (raw mode to get buffer)
      const bufferedOutput = bnk.write('', wemDatas, true);
      expect(bufferedOutput).toBeDefined();
      fs.writeFileSync(bufferedPath, bufferedOutput!);

      // Write using streaming method
      bnk.writeStreaming(mockPath, wemDatas);

      // Compare outputs
      const streamingOutput = fs.readFileSync(mockPath);

      expect(streamingOutput.length).toBe(bufferedOutput!.length);
      expect(streamingOutput.equals(bufferedOutput!)).toBe(true);
    });
  });
});
