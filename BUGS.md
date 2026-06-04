# Known issues and limitations

This file tracks the state of `ts-ritofile` correctness honestly. It is split
into bugs **fixed** during the correctness audit and bugs/limitations that are
**still open**.

## Fixed

These were found by auditing each format against the Python `pyritofile`
reference and the Rust RitoShark / league-toolkit crates, and are now covered by
tests.

- **FNV1a hashing was wrong.** `FNV1a`/`FNV1` used a floating-point multiply that
  lost precision above 2^53, so almost every multi-character `.bin` name hashed
  incorrectly (`"mName"` → `0x08f376b0` instead of `0x19efbfdb`). Now uses
  `Math.imul`. This also corrupted SKL joint and SKN submesh name hashes, which
  route through these functions.
- **QuantizedQuaternion used the wrong scheme.** It stored three 16-bit
  components and reconstructed `w`; the real compressed-ANM quaternion is a
  "smallest three" 48-bit pack (2-bit max-index + three 15-bit fields).
  Reimplemented to match the ANM reader/writer.
- **WAD subchunk count nibble.** The compression-type byte packs
  `(subchunkCount << 4) | compressionType`; the reader masked first and derived
  the count from the masked value (always 0), and the writer dropped the count.
  Both fixed on every read/write path.
- **WAD `wad_hex_to_hash` could overflow.** `BigInt("0x"+hex)` was not masked to
  64 bits, so an over-long token threw in `write_u64`. Now masked.
- **WAD `decompressedSize`** was set from the already-compressed buffer in one
  write path. Now captured before compression.
- **WAD chunk sort** used `localeCompare` (locale-aware) instead of raw codepoint
  ordering, producing a different order than the Python reference.
- **`name_or_hex_to_hash` classification.** `parseInt`/`BigInt` heuristics
  mis-classified names beginning with hex digits as raw hashes. Now a value is
  treated as a hash only when it is exactly 8 (bin) or 16 (wad) hex digits.
- **`write_u64`/`write_i64` rejected non-bigint input.** 64-bit values (U64,
  `File`/`WadChunkLink`) survive a JSON round-trip as numbers/strings; the writer
  now coerces them.
- **BIN `Empty` size mismatch.** The size calculator (2) disagreed with the
  bytes actually written (6) — any entry containing an `Empty` field wrote a
  wrong size header. Unified to 6.
- **JSON float formatting.** F32 values serialized as integers (`1` not `1.0`).
  Added a float marker the encoder honors so output matches ritobin/pyritofile.
- **MAPGEO vertex element formats.** The enum was wrong (missing format 9,
  formats 7/8 mismapped) and packed half-float (`2e`/`4e`) decoding was absent,
  corrupting any map with packed vertex buffers. Enum corrected to match the
  reference and a Float16 codec added.
- **MAPGEO interleaved vertex buffers.** The batched reader split float and byte
  components into separate regions and concatenated them, while the consumer
  expected interleaved per-vertex data — desynchronizing every buffer that mixed
  float and packed-byte elements (i.e. almost all of them). Now interleaved.
- **WPK `write(path, data, false)`** returned a buffer instead of writing the
  file (`raw !== undefined` vs Python's `if raw`). Fixed.
- **release-manifest parsed the wrong format.** It implemented a legacy "RLSM"
  layout and could not read any modern RMAN `.manifest`. Rewritten from scratch
  as a real RMAN reader (header + zstd body + FlatBuffer bundle/file/directory/
  flag tables), validated against real manifests.

## Open

- **MAPGEO byte-exact write.** Reading is correct (vertex data is well-aligned),
  but re-writing a real map does not yet reproduce the original bytes (the writer
  emits a slightly larger file). The writer needs a fidelity pass.
- **MAPGEO v16 / v18.** Only versions 5–17 (matching `pyritofile`) are accepted.
  The Rust reference supports up to v18; adding it needs the version deltas.
- **WAD multi-subchunk extraction.** Round-trip is correct (raw chunk bytes are
  preserved), but extracting a multi-frame ZstdChunked chunk to its decompressed
  bytes requires the archive's `.subchunktoc`. Helpers are provided
  (`WADChunk.parseSubchunkToc`, `WADChunk.decompressZstdMultiWithToc`) but the
  default decode path falls back to decoding the leading frame.
- **WAD header is normalized on write.** Like `pyritofile`, the writer emits a
  version 3.3 header with a zero checksum/ECDSA block, so a v2 source or a v3
  source with a non-zero signature does not round-trip byte-for-byte. Preserving
  the verbatim header (as the Rust reference does) is not yet implemented.
- **RMAN is read-only.** Re-encoding the FlatBuffer body byte-for-byte is not
  implemented.
- **INIBIN / PRELOAD / TROY have no Python reference.** They were written without
  a `pyritofile` counterpart. INIBIN in particular decodes strings as Latin-1
  rather than UTF-8 and its writer is lossy (only a subset of value types). Treat
  these as unverified.
- **RST supports v5 only** (matching `pyritofile`); v2–v4 and font-config /
  pre-v5 encryption are not implemented.
- **xxh3-64 fallback.** The hand-rolled xxh3 long-input path is not a faithful
  XXH3 and is not validated against known vectors; rely on the native
  `zstd`/`xxhash` libraries for correctness-critical xxh3 use.
- **Performance.** Some readers (MAPGEO vertex population, RMAN large manifests)
  are slow on big inputs. Correctness was the priority; profiling is future work.
