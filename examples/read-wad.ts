/**
 * Read a .wad.client archive and list its chunk table.
 *
 *   npx ts-node examples/read-wad.ts path/to/archive.wad.client
 */
import { WAD } from "../src";

const path = process.argv[2];
if (!path) {
  console.error("usage: ts-node examples/read-wad.ts <archive.wad.client>");
  process.exit(1);
}

const wad = new WAD();
wad.read(path);

console.log(`signature: ${wad.signature}  version: ${wad.version}`);
console.log(`chunks: ${wad.chunks.length}`);
for (const chunk of wad.chunks.slice(0, 10)) {
  console.log(
    `  ${chunk.hash}  type=${chunk.compressionType}  ` +
      `subchunks=${chunk.subchunkCount}  ` +
      `${chunk.compressedSize} -> ${chunk.decompressedSize} bytes`,
  );
}
