"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Simple test for BIN format
var bin_js_1 = require("./src/formats/bin.js");
// Test basic BIN creation
var bin = new bin_js_1.BIN();
bin.signature = 'PROP';
bin.version = 3;
bin.is_patch = false;
bin.links = [];
bin.entries = [];
// Test JSON serialization
console.log('BIN JSON:', JSON.stringify(bin.__json__(), null, 2));
// Test BINType enum
console.log('BINType.String:', bin_js_1.BINType.String);
console.log('BINType.Hash:', bin_js_1.BINType.Hash);
// Test BINField creation
var field = new bin_js_1.BINField();
field.hash = '12345678';
field.type = bin_js_1.BINType.String;
field.data = 'test string';
console.log('BINField JSON:', JSON.stringify(field.__json__(), null, 2));
console.log('BIN format implementation completed successfully!');
