/**
 * Read a .bin (PROP) file and print its entries, then round-trip it to a buffer.
 *
 *   npx ts-node examples/read-bin.ts path/to/file.bin
 */
import { BIN } from "../src";

const path = process.argv[2];
if (!path) {
  console.error("usage: ts-node examples/read-bin.ts <file.bin>");
  process.exit(1);
}

const bin = new BIN();
bin.read(path);

console.log(`signature: ${bin.signature}  version: ${bin.version}`);
console.log(`linked files: ${bin.links?.length ?? 0}`);
console.log(`entries: ${bin.entries.length}`);
for (const entry of bin.entries.slice(0, 10)) {
  console.log(`  ${entry.hash}  type=${entry.type}  fields=${entry.data.length}`);
}

// Re-serialize to a buffer (raw === true) without touching disk.
const buffer = bin.write(undefined, true) as Buffer;
console.log(`re-serialized ${buffer.length} bytes`);
