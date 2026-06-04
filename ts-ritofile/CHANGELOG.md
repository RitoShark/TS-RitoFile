# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] — correctness audit

Audited every format against the Python `pyritofile` reference and the Rust
RitoShark / league-toolkit crates, fixing correctness bugs and adding tests
(including round-trip / read-correctness tests against real game files). Full
details are in [BUGS.md](./BUGS.md).

### Fixed

- **Hashing:** `FNV1a`/`FNV1` lost precision via a float multiply and returned
  wrong hashes for almost every `.bin` name (also affecting SKL/SKN name hashes).
  Now uses `Math.imul`. Hash classification (`name_or_hex_to_hash`) tightened to
  treat only exact 8/16-hex-digit tokens as raw hashes.
- **ANM:** rewrote `QuantizedQuaternion` to the correct "smallest three" 48-bit
  scheme (it previously used an incompatible 3×16-bit layout).
- **WAD:** fixed the compression-type / subchunk-count nibble on every read and
  write path, masked `wad_hex_to_hash` to 64 bits, fixed a `decompressedSize`
  computed from compressed data, and switched chunk sorting to raw codepoint
  order. Added `.subchunktoc` parse/decode helpers for multi-frame chunks.
- **BIN:** unified the `Empty` field size between the writer and the size
  calculator; `write_u64`/`write_i64` now coerce number/string input so 64-bit
  values survive a JSON round-trip.
- **MAPGEO:** corrected the vertex-element-format enum, added a Float16 codec for
  packed (`2e`/`4e`) formats, and fixed the batched vertex reader to keep
  components interleaved per vertex.
- **JSON:** F32 / vector / matrix values now serialize with a trailing `.0`
  (ritobin/pyritofile parity).
- **WPK:** `write(path, data, false)` now writes the file instead of returning a
  buffer.
- **RMAN (`.manifest`):** replaced the incorrect legacy "RLSM" parser with a real
  RMAN reader (header + zstd body + FlatBuffer bundle/file/directory/flag
  tables), validated against real manifests.

### Changed

- Documentation rewritten to remove unverifiable performance claims and
  fabricated reference projects, and to describe the project's actual
  (experimental) state. See README.md and BUGS.md.

### Known issues

See [BUGS.md](./BUGS.md) — notably MAPGEO byte-exact write, WAD header
normalization on write, RMAN being read-only, and the unverified legacy formats
(INIBIN/PRELOAD/TROY).
