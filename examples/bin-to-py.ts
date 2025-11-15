/**
 * Example: Convert BIN to Python prop format
 * 
 * This example shows how to read a BIN file and convert it to
 * Python prop DSL format (.py files) that matches ritobin's output.
 */

import { BIN } from "ts-ritofile";
import * as fs from "fs";

// Read BIN file
const bin = new BIN();
bin.read("path/to/file.bin");

// Convert to Python prop format
const pyContent = bin.toPy();

// Write to .py file
fs.writeFileSync("output.py", pyContent);

console.log("Converted BIN to Python prop format!");

// With hash tables for resolving hashes to names
const hashtables = {
  "hashes.binentries.txt": {
    "12345678": "Characters/Ashe/Skins/Base",
    // ... more hashes
  },
  "hashes.bintypes.txt": {
    "abcdef12": "CharacterRecord",
    // ... more hashes
  },
  "hashes.binfields.txt": {
    "fedcba98": "mName",
    // ... more hashes
  },
};

const pyContentWithNames = bin.toPy(hashtables);
fs.writeFileSync("output-with-names.py", pyContentWithNames);
