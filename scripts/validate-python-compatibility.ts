#!/usr/bin/env node

/**
 * Python Compatibility Validation Script
 * 
 * This script performs comprehensive validation of TypeScript implementation
 * against Python pyritofile to ensure 1:1 compatibility.
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import * as pyritofile from '../src/index';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ValidationResult {
  category: string;
  test: string;
  status: 'PASS' | 'FAIL' | 'WARNING';
  message: string;
  details?: any;
}

class PythonCompatibilityValidator {
  private results: ValidationResult[] = [];

  private addResult(category: string, test: string, status: 'PASS' | 'FAIL' | 'WARNING', message: string, details?: any) {
    this.results.push({ category, test, status, message, details });
  }

  /**
   * Validate that all expected snake_case properties exist on classes
   */
  validateClassProperties() {
    const category = 'Class Properties';

    // SKL class properties (from Python __slots__)
    const skl = new pyritofile.SKL();
    const expectedSklProps = ['file_size', 'signature', 'version', 'flags', 'joints', 'influences'];
    
    expectedSklProps.forEach(prop => {
      if (skl.hasOwnProperty(prop) || prop in skl) {
        this.addResult(category, `SKL.${prop}`, 'PASS', `Property ${prop} exists`);
      } else {
        this.addResult(category, `SKL.${prop}`, 'FAIL', `Property ${prop} missing`);
      }
    });

    // SKN class properties
    const skn = new pyritofile.SKN();
    const expectedSknProps = [
      'signature', 'version', 'flags', 'vertex_type', 'vertex_size', 
      'bounding_box', 'bounding_sphere', 'submeshes', 'indices', 'vertices'
    ];
    
    expectedSknProps.forEach(prop => {
      if (skn.hasOwnProperty(prop) || prop in skn) {
        this.addResult(category, `SKN.${prop}`, 'PASS', `Property ${prop} exists`);
      } else {
        this.addResult(category, `SKN.${prop}`, 'FAIL', `Property ${prop} missing`);
      }
    });

    // BIN class properties
    const bin = new pyritofile.BIN();
    const expectedBinProps = ['signature', 'version', 'is_patch', 'links', 'entries', 'patches'];
    
    expectedBinProps.forEach(prop => {
      if (bin.hasOwnProperty(prop) || prop in bin) {
        this.addResult(category, `BIN.${prop}`, 'PASS', `Property ${prop} exists`);
      } else {
        this.addResult(category, `BIN.${prop}`, 'FAIL', `Property ${prop} missing`);
      }
    });

    // WAD class properties
    const wad = new pyritofile.WAD();
    const expectedWadProps = ['signature', 'version', 'chunks'];
    
    expectedWadProps.forEach(prop => {
      if (wad.hasOwnProperty(prop) || prop in wad) {
        this.addResult(category, `WAD.${prop}`, 'PASS', `Property ${prop} exists`);
      } else {
        this.addResult(category, `WAD.${prop}`, 'FAIL', `Property ${prop} missing`);
      }
    });

    // WADChunk properties
    const chunk = new pyritofile.WADChunk();
    const expectedChunkProps = [
      'hash', 'compressed_size', 'decompressed_size', 'compression_type'
    ];
    
    expectedChunkProps.forEach(prop => {
      if (chunk.hasOwnProperty(prop) || prop in chunk) {
        this.addResult(category, `WADChunk.${prop}`, 'PASS', `Property ${prop} exists`);
      } else {
        this.addResult(category, `WADChunk.${prop}`, 'FAIL', `Property ${prop} missing`);
      }
    });
  }

  /**
   * Validate that all expected snake_case methods exist
   */
  validateMethodNames() {
    const category = 'Method Names';

    // BinStream methods
    const stream = new pyritofile.stream.BinStream();
    const expectedStreamMethods = [
      'read_u8', 'read_i8', 'read_u16', 'read_i16', 'read_u32', 'read_i32',
      'read_f32', 'read_f64', 'read_vec2', 'read_vec3', 'read_vec4', 
      'read_quat', 'read_mtx4', 'read_s', 'read_s_padded', 'read_s_sized16', 'read_s_sized32',
      'write_u8', 'write_i8', 'write_u16', 'write_i16', 'write_u32', 'write_i32',
      'write_f32', 'write_f64', 'write_vec2', 'write_vec3', 'write_vec4',
      'write_quat', 'write_mtx4', 'write_s', 'write_s_padded', 'write_s_sized16', 'write_s_sized32',
      '__enter__', '__exit__'
    ];

    expectedStreamMethods.forEach(method => {
      if (typeof (stream as any)[method] === 'function') {
        this.addResult(category, `BinStream.${method}`, 'PASS', `Method ${method} exists`);
      } else {
        this.addResult(category, `BinStream.${method}`, 'FAIL', `Method ${method} missing`);
      }
    });

    // SO class methods
    const so = new pyritofile.SO();
    const expectedSoMethods = ['read_sco', 'write_sco', 'read_scb', 'write_scb'];
    
    expectedSoMethods.forEach(method => {
      if (typeof (so as any)[method] === 'function') {
        this.addResult(category, `SO.${method}`, 'PASS', `Method ${method} exists`);
      } else {
        this.addResult(category, `SO.${method}`, 'FAIL', `Method ${method} missing`);
      }
    });

    // RST class methods
    const rst = new pyritofile.RST();
    const expectedRstMethods = ['read_json', 'write_json', 'un_hash'];
    
    expectedRstMethods.forEach(method => {
      if (typeof (rst as any)[method] === 'function') {
        this.addResult(category, `RST.${method}`, 'PASS', `Method ${method} exists`);
      } else {
        this.addResult(category, `RST.${method}`, 'FAIL', `Method ${method} missing`);
      }
    });
  }

  /**
   * Validate module-level function names
   */
  validateModuleFunctions() {
    const category = 'Module Functions';

    const expectedFunctions = [
      'read_skl', 'write_skl', 'read_skn', 'write_skn',
      'read_sco', 'write_sco', 'read_scb', 'write_scb',
      'read_anm', 'write_anm', 'read_mapgeo', 'write_mapgeo',
      'read_bin', 'write_bin', 'read_bnk', 'write_bnk',
      'read_wpk', 'write_wpk', 'read_tex', 'read_wad', 'write_wad',
      'read_rst', 'write_rst', 'write_json', 'to_json'
    ];

    expectedFunctions.forEach(func => {
      if (typeof (pyritofile as any)[func] === 'function') {
        this.addResult(category, func, 'PASS', `Function ${func} exists`);
      } else {
        this.addResult(category, func, 'FAIL', `Function ${func} missing`);
      }
    });

    // Check backward compatibility aliases
    const backwardCompatFunctions = [
      'readSkl', 'writeSkl', 'readSkn', 'writeSkn',
      'writeJson', 'toJson'
    ];

    backwardCompatFunctions.forEach(func => {
      if (typeof (pyritofile as any)[func] === 'function') {
        this.addResult(category, `${func} (compat)`, 'PASS', `Backward compatibility alias ${func} exists`);
      } else {
        this.addResult(category, `${func} (compat)`, 'WARNING', `Backward compatibility alias ${func} missing`);
      }
    });
  }

  /**
   * Validate enum values match Python exactly
   */
  validateEnumValues() {
    const category = 'Enum Values';

    // BINType enum
    const expectedBinTypes = {
      Empty: 0, Bool: 1, I8: 2, U8: 3, I16: 4, U16: 5,
      I32: 6, U32: 7, I64: 8, U64: 9, F32: 10,
      Vec2: 11, Vec3: 12, Vec4: 13, Mtx4: 14, RGBA: 15,
      String: 16, Hash: 17, File: 18,
      List: 128, List2: 129, Pointer: 130, Embed: 131,
      Link: 132, Option: 133, Map: 134, Flag: 135
    };

    Object.entries(expectedBinTypes).forEach(([name, value]) => {
      if ((pyritofile.BINType as any)[name] === value) {
        this.addResult(category, `BINType.${name}`, 'PASS', `Value ${value} correct`);
      } else {
        this.addResult(category, `BINType.${name}`, 'FAIL', 
          `Expected ${value}, got ${(pyritofile.BINType as any)[name]}`);
      }
    });

    // BNKObjectType enum
    const expectedBnkTypes = {
      Settings: 1, Sound: 2, Action: 3, Event: 4,
      RandomOrSequenceContainer: 5, SwitchContainer: 6, ActorMixer: 7,
      AudioBus: 8, BlendContainer: 9, MusicSegment: 10, MusicTrack: 11,
      MusicSwitchContainer: 12, MusicPlaylistContainer: 13, Attenuation: 14,
      DialogueEvent: 15, MotionBus: 16, MotionFX: 17, Effect: 18, AuxiliaryBus: 19
    };

    Object.entries(expectedBnkTypes).forEach(([name, value]) => {
      if ((pyritofile.BNKObjectType as any)[name] === value) {
        this.addResult(category, `BNKObjectType.${name}`, 'PASS', `Value ${value} correct`);
      } else {
        this.addResult(category, `BNKObjectType.${name}`, 'FAIL', 
          `Expected ${value}, got ${(pyritofile.BNKObjectType as any)[name]}`);
      }
    });

    // TEXFormat enum
    const expectedTexFormats = {
      ETC1: 1, ETC2: 2, ETC2_EAC: 3,
      DXT1: 10, DXT1_: 11, DXT5: 12, RGBA8: 20
    };

    Object.entries(expectedTexFormats).forEach(([name, value]) => {
      if ((pyritofile.TEXFormat as any)[name] === value) {
        this.addResult(category, `TEXFormat.${name}`, 'PASS', `Value ${value} correct`);
      } else {
        this.addResult(category, `TEXFormat.${name}`, 'FAIL', 
          `Expected ${value}, got ${(pyritofile.TEXFormat as any)[name]}`);
      }
    });

    // WADCompressionType enum
    const expectedWadTypes = {
      Raw: 0, Gzip: 1, Satellite: 2, Zstd: 3, ZstdChunked: 4
    };

    Object.entries(expectedWadTypes).forEach(([name, value]) => {
      if ((pyritofile.WADCompressionType as any)[name] === value) {
        this.addResult(category, `WADCompressionType.${name}`, 'PASS', `Value ${value} correct`);
      } else {
        this.addResult(category, `WADCompressionType.${name}`, 'FAIL', 
          `Expected ${value}, got ${(pyritofile.WADCompressionType as any)[name]}`);
      }
    });
  }

  /**
   * Validate hash function outputs
   */
  validateHashFunctions() {
    const category = 'Hash Functions';

    // Test cases with expected outputs (these would need to be verified against Python)
    const testCases = [
      { input: 'test', name: 'test string' },
      { input: 'hello', name: 'hello string' },
      { input: 'world', name: 'world string' },
      { input: '', name: 'empty string' },
      { input: 'a', name: 'single char' }
    ];

    testCases.forEach(({ input, name }) => {
      try {
        const fnv1Result = pyritofile.FNV1(input);
        const fnv1aResult = pyritofile.FNV1a(input);
        const elfResult = pyritofile.Elf(input);

        // Check that functions return numbers
        if (typeof fnv1Result === 'number') {
          this.addResult(category, `FNV1(${name})`, 'PASS', `Returns number: ${fnv1Result}`);
        } else {
          this.addResult(category, `FNV1(${name})`, 'FAIL', `Expected number, got ${typeof fnv1Result}`);
        }

        if (typeof fnv1aResult === 'number') {
          this.addResult(category, `FNV1a(${name})`, 'PASS', `Returns number: ${fnv1aResult}`);
        } else {
          this.addResult(category, `FNV1a(${name})`, 'FAIL', `Expected number, got ${typeof fnv1aResult}`);
        }

        if (typeof elfResult === 'number') {
          this.addResult(category, `Elf(${name})`, 'PASS', `Returns number: ${elfResult}`);
        } else {
          this.addResult(category, `Elf(${name})`, 'FAIL', `Expected number, got ${typeof elfResult}`);
        }

      } catch (error) {
        this.addResult(category, `Hash functions(${name})`, 'FAIL', `Error: ${error}`);
      }
    });

    // Test CACHED_BIN_HASHES
    try {
      const cache = new pyritofile.CACHED_BIN_HASHES();
      const testKey = 'test_key';
      const hash1 = cache.get(testKey);
      const hash2 = cache.get(testKey);

      if (hash1 === hash2) {
        this.addResult(category, 'CACHED_BIN_HASHES caching', 'PASS', 'Caching works correctly');
      } else {
        this.addResult(category, 'CACHED_BIN_HASHES caching', 'FAIL', 'Caching not working');
      }

      if (typeof hash1 === 'string' && /^[0-9a-f]+$/.test(hash1)) {
        this.addResult(category, 'CACHED_BIN_HASHES format', 'PASS', 'Returns valid hex string');
      } else {
        this.addResult(category, 'CACHED_BIN_HASHES format', 'FAIL', `Invalid format: ${hash1}`);
      }

    } catch (error) {
      this.addResult(category, 'CACHED_BIN_HASHES', 'FAIL', `Error: ${error}`);
    }
  }

  /**
   * Validate JSON serialization
   */
  validateJsonSerialization() {
    const category = 'JSON Serialization';

    // Test PRFEncoder with binary data
    try {
      const testData = new Uint8Array([0x01, 0x23, 0x45, 0x67, 0x89, 0xAB, 0xCD, 0xEF]);
      const result = pyritofile.PRFEncoder.default(testData);
      
      if (result === '01 23 45 67 89 AB CD EF') {
        this.addResult(category, 'PRFEncoder binary format', 'PASS', 'Correct hex format with spaces');
      } else {
        this.addResult(category, 'PRFEncoder binary format', 'FAIL', `Expected "01 23 45 67 89 AB CD EF", got "${result}"`);
      }
    } catch (error) {
      this.addResult(category, 'PRFEncoder binary format', 'FAIL', `Error: ${error}`);
    }

    // Test with ArrayBuffer
    try {
      const buffer = new ArrayBuffer(4);
      const view = new Uint8Array(buffer);
      view[0] = 0xFF;
      view[1] = 0x00;
      view[2] = 0xAA;
      view[3] = 0x55;
      
      const result = pyritofile.PRFEncoder.default(buffer);
      if (result === 'FF 00 AA 55') {
        this.addResult(category, 'PRFEncoder ArrayBuffer', 'PASS', 'Correct ArrayBuffer serialization');
      } else {
        this.addResult(category, 'PRFEncoder ArrayBuffer', 'FAIL', `Expected "FF 00 AA 55", got "${result}"`);
      }
    } catch (error) {
      this.addResult(category, 'PRFEncoder ArrayBuffer', 'FAIL', `Error: ${error}`);
    }

    // Test __json__ method handling
    try {
      const mockObject = {
        __json__: () => ({ test: 'value', number: 42 })
      };
      
      const result = pyritofile.PRFEncoder.default(mockObject);
      if (result && result.test === 'value' && result.number === 42) {
        this.addResult(category, 'PRFEncoder __json__ method', 'PASS', '__json__ method called correctly');
      } else {
        this.addResult(category, 'PRFEncoder __json__ method', 'FAIL', `Unexpected result: ${JSON.stringify(result)}`);
      }
    } catch (error) {
      this.addResult(category, 'PRFEncoder __json__ method', 'FAIL', `Error: ${error}`);
    }

    // Test file format JSON serialization
    try {
      const skl = new pyritofile.SKL();
      skl.signature = 'r3d2sklt';
      skl.version = 0;
      skl.joints = [];
      
      const jsonOutput = pyritofile.to_json(skl);
      if (jsonOutput) {
        const parsed = JSON.parse(jsonOutput);
        if (parsed.signature === 'r3d2sklt' && parsed.version === 0 && Array.isArray(parsed.joints)) {
          this.addResult(category, 'File format JSON', 'PASS', 'SKL serialization works');
        } else {
          this.addResult(category, 'File format JSON', 'FAIL', 'SKL serialization incorrect');
        }
      } else {
        this.addResult(category, 'File format JSON', 'FAIL', 'to_json returned undefined');
      }
    } catch (error) {
      this.addResult(category, 'File format JSON', 'FAIL', `Error: ${error}`);
    }
  }

  /**
   * Validate version and constants
   */
  validateVersionAndConstants() {
    const category = 'Version & Constants';

    if (pyritofile.__version__ === '0.2.4') {
      this.addResult(category, '__version__', 'PASS', 'Version matches Python');
    } else {
      this.addResult(category, '__version__', 'FAIL', `Expected "0.2.4", got "${pyritofile.__version__}"`);
    }

    // Check that all main classes are exported
    const expectedClasses = [
      'SKL', 'SKN', 'SO', 'ANM', 'MAPGEO', 'BIN', 'BNK', 'WPK', 'TEX', 'WAD', 'RST'
    ];

    expectedClasses.forEach(className => {
      if ((pyritofile as any)[className]) {
        this.addResult(category, `Export ${className}`, 'PASS', `${className} class exported`);
      } else {
        this.addResult(category, `Export ${className}`, 'FAIL', `${className} class not exported`);
      }
    });

    // Check utility classes
    const utilityClasses = ['CACHED_BIN_HASHES', 'PRFEncoder'];
    utilityClasses.forEach(className => {
      if ((pyritofile as any)[className]) {
        this.addResult(category, `Export ${className}`, 'PASS', `${className} class exported`);
      } else {
        this.addResult(category, `Export ${className}`, 'FAIL', `${className} class not exported`);
      }
    });

    // Check hash functions
    const hashFunctions = ['FNV1', 'FNV1a', 'Elf'];
    hashFunctions.forEach(funcName => {
      if (typeof (pyritofile as any)[funcName] === 'function') {
        this.addResult(category, `Export ${funcName}`, 'PASS', `${funcName} function exported`);
      } else {
        this.addResult(category, `Export ${funcName}`, 'FAIL', `${funcName} function not exported`);
      }
    });
  }

  /**
   * Run all validation tests
   */
  runAllValidations() {
    console.log('🔍 Starting Python Compatibility Validation...\n');

    this.validateClassProperties();
    this.validateMethodNames();
    this.validateModuleFunctions();
    this.validateEnumValues();
    this.validateHashFunctions();
    this.validateJsonSerialization();
    this.validateVersionAndConstants();

    this.generateReport();
  }

  /**
   * Generate and display validation report
   */
  generateReport() {
    const categories = [...new Set(this.results.map(r => r.category))];
    
    console.log('📊 PYTHON COMPATIBILITY VALIDATION REPORT');
    console.log('=' .repeat(50));

    let totalTests = 0;
    let passedTests = 0;
    let failedTests = 0;
    let warningTests = 0;

    categories.forEach(category => {
      const categoryResults = this.results.filter(r => r.category === category);
      const passed = categoryResults.filter(r => r.status === 'PASS').length;
      const failed = categoryResults.filter(r => r.status === 'FAIL').length;
      const warnings = categoryResults.filter(r => r.status === 'WARNING').length;

      console.log(`\n📁 ${category}`);
      console.log(`   ✅ Passed: ${passed}`);
      console.log(`   ❌ Failed: ${failed}`);
      console.log(`   ⚠️  Warnings: ${warnings}`);

      totalTests += categoryResults.length;
      passedTests += passed;
      failedTests += failed;
      warningTests += warnings;

      // Show failed tests
      const failedInCategory = categoryResults.filter(r => r.status === 'FAIL');
      if (failedInCategory.length > 0) {
        console.log('   Failed tests:');
        failedInCategory.forEach(result => {
          console.log(`     - ${result.test}: ${result.message}`);
        });
      }

      // Show warnings
      const warningsInCategory = categoryResults.filter(r => r.status === 'WARNING');
      if (warningsInCategory.length > 0) {
        console.log('   Warnings:');
        warningsInCategory.forEach(result => {
          console.log(`     - ${result.test}: ${result.message}`);
        });
      }
    });

    console.log('\n' + '=' .repeat(50));
    console.log('📈 SUMMARY');
    console.log(`Total Tests: ${totalTests}`);
    console.log(`✅ Passed: ${passedTests} (${((passedTests / totalTests) * 100).toFixed(1)}%)`);
    console.log(`❌ Failed: ${failedTests} (${((failedTests / totalTests) * 100).toFixed(1)}%)`);
    console.log(`⚠️  Warnings: ${warningTests} (${((warningTests / totalTests) * 100).toFixed(1)}%)`);

    const successRate = (passedTests / totalTests) * 100;
    if (successRate >= 95) {
      console.log('\n🎉 EXCELLENT! Python compatibility is very high.');
    } else if (successRate >= 85) {
      console.log('\n👍 GOOD! Python compatibility is acceptable with minor issues.');
    } else if (successRate >= 70) {
      console.log('\n⚠️  MODERATE! Python compatibility needs improvement.');
    } else {
      console.log('\n❌ POOR! Python compatibility has significant issues.');
    }

    // Save detailed report to file
    this.saveDetailedReport();
  }

  /**
   * Save detailed report to file
   */
  saveDetailedReport() {
    const reportData = {
      timestamp: new Date().toISOString(),
      summary: {
        total: this.results.length,
        passed: this.results.filter(r => r.status === 'PASS').length,
        failed: this.results.filter(r => r.status === 'FAIL').length,
        warnings: this.results.filter(r => r.status === 'WARNING').length
      },
      results: this.results
    };

    const reportPath = path.join(__dirname, '..', 'python-compatibility-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(reportData, null, 2));
    console.log(`\n📄 Detailed report saved to: ${reportPath}`);
  }
}

// Run validation
const validator = new PythonCompatibilityValidator();
validator.runAllValidations();

export { PythonCompatibilityValidator };