# PyRitoFile TypeScript

TypeScript port of the pyritofile library for reading and writing League of Legends game file formats.

## Supported Formats

- **SKL** - Skeleton files
- **SKN** - Skin mesh files  
- **SO** - Static object files (SCO/SCB)
- **ANM** - Animation files
- **MAPGEO** - Map geometry files
- **BIN** - Binary property files
- **BNK** - Wwise sound bank files
- **WPK** - Wwise package files
- **TEX** - Texture files
- **WAD** - Archive files
- **RST** - String table files

## Project Structure

```
src/
├── core/           # Core utilities and base classes
├── formats/        # File format implementations
├── structures/     # Data structures and math utilities
├── stream/         # Binary stream handling
├── hash/           # Hashing utilities
└── index.ts        # Main exports
```