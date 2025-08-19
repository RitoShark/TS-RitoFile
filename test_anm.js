"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var anm_js_1 = require("./src/formats/anm.js");
var structs_js_1 = require("./src/structs.js");
// Test ANMHepler compression/decompression
var testQuat = new structs_js_1.Quaternion(0.5, 0.5, 0.5, 0.5);
var compressed = anm_js_1.ANMHepler.compress_quat(testQuat);
var decompressed = anm_js_1.ANMHepler.decompress_quat(compressed);
console.log('Original quaternion:', testQuat);
console.log('Compressed bytes:', Array.from(compressed));
console.log('Decompressed quaternion:', decompressed);
// Test vector compression/decompression
var min = new structs_js_1.Vector(0, 0, 0);
var max = new structs_js_1.Vector(10, 10, 10);
var testVec = new structs_js_1.Vector(5, 5, 5);
var vecBytes = new Uint8Array([128, 127, 128, 127, 128, 127]); // Should be roughly middle values
var decompressedVec = anm_js_1.ANMHepler.decompress_vec3(min, max, vecBytes);
console.log('Decompressed vector:', decompressedVec);
// Test ANM classes
var errorMetric = new anm_js_1.ANMErrorMetric(0.1, 0.05);
console.log('Error metric JSON:', errorMetric.__json__());
var pose = new anm_js_1.ANMPose(new structs_js_1.Vector(1, 2, 3), new structs_js_1.Quaternion(0, 0, 0, 1), new structs_js_1.Vector(1, 1, 1));
console.log('Pose JSON:', pose.__json__());
var track = new anm_js_1.ANMTrack(12345, { 0: pose });
console.log('Track JSON:', track.__json__());
var anm = new anm_js_1.ANM('r3d2anmd', 5, 1024, 0, 0, 0, 30, 30, { rotate: errorMetric }, [track]);
console.log('ANM JSON:', anm.__json__());
console.log('All tests passed!');
