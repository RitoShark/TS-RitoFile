# ts-ritofile Python Prop Format Specification

## Overview

This document specifies the Python prop format (`.py`) that needs to be added to ts-ritofile for compatibility with ritobin's output format. This format is widely used by League of Legends modders.

## Format Description

The Python prop format is a custom DSL (Domain Specific Language) that resembles Python syntax but has special semantics for representing BIN file structures.

## File Structure

### Header
```python
#PROP_text
type: string = "PROP"
version: u32 = 3
linked: list[string] = {}
entries: map[hash,embed] = {
    # entries here
}
```

### Basic Syntax Rules

1. **Comments**: Start with `#`
2. **Type Annotations**: `fieldName: type = value`
3. **Nested Objects**: Use `TypeName { fields }`
4. **Lists**: Use `{ item1, item2, item3 }` (comma-separated, no trailing comma)
5. **Empty Objects**: `TypeName {}`
6. **Indentation**: 4 spaces per level

## Type Mapping

### BINType to Python Prop Type Mapping

| BINType | Python Prop Type | Example |
|---------|------------------|---------|
| Empty (0) | (omitted) | - |
| Bool (1) | `flag` | `isSingleParticle: flag = true` |
| I8 (2) | `i8` | `value: i8 = -5` |
| U8 (3) | `u8` | `blendMode: u8 = 4` |
| I16 (4) | `i16` | `pass: i16 = 5` |
| U16 (5) | `u16` | `value: u16 = 100` |
| I32 (6) | `i32` | `value: i32 = -1000` |
| U32 (7) | `u32` | `version: u32 = 3` |
| I64 (8) | `i64` | `value: i64 = -999999` |
| U64 (9) | `u64` | `value: u64 = 999999` |
| F32 (10) | `f32` | `constantValue: f32 = 1.5` |
| Vec2 (11) | `vec2` | `position: vec2 = { 10, 20 }` |
| Vec3 (12) | `vec3` | `position: vec3 = { 10, 20, 30 }` |
| Vec4 (13) | `vec4` | `color: vec4 = { 1, 1, 1, 0.5 }` |
| Mtx4 (14) | `mtx4` | (matrix values) |
| RGBA (15) | `vec4` | `color: vec4 = { 1, 0, 0, 1 }` |
| String (16) | `string` | `name: string = "value"` |
| Hash (17) | `hash` | `hash: hash = "Characters/Ashe"` or `0x12345678` |
| File (18) | `string` | `file: string = "path/to/file.ext"` |
| List (128) | `list[type]` | `values: list[f32] = { 1, 2, 3 }` |
| List2 (129) | `list[type]` | Same as List |
| Pointer (130) | `pointer` | `data: pointer = TypeName { }` |
| Embed (131) | `embed` | `data: embed = TypeName { }` |
| Link (132) | `link` | (linked reference) |
| Option (133) | `option[type]` | `lifetime: option[f32] = { 0.5 }` |
| Map (134) | `map[keyType,valueType]` | `entries: map[hash,embed] = { }` |
| Flag (135) | `flag` | `enabled: flag = true` |

## Detailed Format Rules

### 1. Primitive Values

```python
# Integers
value: u32 = 42
negative: i32 = -10

# Floats (always with decimal point)
rate: f32 = 1
precise: f32 = 0.150000006

# Booleans (for flag type)
enabled: flag = true
disabled: flag = false

# Strings (double quotes)
name: string = "MyName"
path: string = "ASSETS/path/to/file.ext"

# Hashes (resolved to strings when possible)
hash: hash = "Characters/Ashe/Skins/Skin0"
# Or numeric when not resolved
hash: hash = 0x12345678
```

### 2. Vectors

```python
# Vec2
position: vec2 = { 10, 20 }

# Vec3
position: vec3 = { 10, 20, 30 }
rotation: vec3 = { 90, 0, 0 }

# Vec4 (often used for colors)
color: vec4 = { 1, 1, 1, 0.5 }
rgba: vec4 = { 0.223529413, 0.572549045, 1, 0.180392161 }
```

### 3. Lists

```python
# Empty list
values: list[f32] = {}

# List with values (no trailing comma)
keyTimes: list[f32] = {
    0
    0.100000001
    1
}

# Single-line for short lists
values: list[f32] = { 1, 2, 3 }

# List of vectors
values: list[vec3] = {
    { 1, 0, 0 }
    { 0, 1, 0 }
    { 0, 0, 1 }
}
```

### 4. Pointers and Embeds

```python
# Pointer with type name
primitive: pointer = VfxPrimitiveArbitraryQuad {}

# Pointer with nested fields
dynamics: pointer = VfxAnimatedFloatVariableData {
    times: list[f32] = { 0 }
    values: list[f32] = { 1 }
}

# Embed (similar syntax)
rate: embed = ValueFloat {
    constantValue: f32 = 1
}

# Pointer with hash type (when type not resolved)
SpawnShape: pointer = 0xee39916f {
    emitOffset: vec3 = { 0, -50, 0 }
}
```

### 5. Options

```python
# Option with value
lifetime: option[f32] = {
    0.5
}

# Empty option (no value)
lifetime: option[f32] = {}
```

### 6. Maps

```python
# Map with entries
entries: map[hash,embed] = {
    "Characters/Ashe/Skins/Skin0/Particles/Ashe_Base_Q_buf" = VfxSystemDefinitionData {
        # fields here
    }
    "Another/Entry" = SomeType {
        # fields here
    }
}

# Empty map
entries: map[hash,embed] = {}
```

### 7. List of Pointers

```python
# List of pointer objects
complexEmitterDefinitionData: list[pointer] = {
    VfxEmitterDefinitionData {
        rate: embed = ValueFloat {
            constantValue: f32 = 28
        }
    }
    VfxEmitterDefinitionData {
        rate: embed = ValueFloat {
            constantValue: f32 = 10
        }
    }
}

# Empty list of pointers
probabilityTables: list[pointer] = {
    VfxProbabilityTableData {}
    VfxProbabilityTableData {}
}
```

## Indentation Rules

- Base level: 0 spaces
- Each nesting level: +4 spaces
- Field declarations: at current indent level
- Opening braces `{`: same line as declaration
- Closing braces `}`: at same indent level as opening declaration
- List items: at current indent level + 4 spaces

Example:
```python
entries: map[hash,embed] = {
    "Entry1" = TypeName {
        field1: f32 = 1
        nested: embed = NestedType {
            innerField: string = "value"
        }
        list: list[f32] = {
            1
            2
            3
        }
    }
}
```

## Special Cases

### 1. Null/None Values
When a hash field is null:
```python
hash: hash = null
```

### 2. Empty Objects
```python
primitive: pointer = VfxPrimitiveArbitraryQuad {}
```

### 3. Unresolved Type Hashes
When type hash cannot be resolved:
```python
field: pointer = 0xee39916f {
    # fields
}
```

### 4. Unresolved Field Hashes
When field hash cannot be resolved:
```python
0x12345678: f32 = 1.5
```

## Implementation Requirements for ts-ritofile

### 1. New Export Function

Add to `src/core/python-encoder.ts`:

```typescript
export function to_py(bin: BIN, hashtables?: BINHashTables): string {
    // Implementation here
}

export function write_py(path: string, bin: BIN, hashtables?: BINHashTables): void {
    const content = to_py(bin, hashtables);
    writeFileSync(path, content, 'utf-8');
}
```

### 2. Type Resolution

Need to resolve type hashes to type names using hash tables:
- `hashes.bintypes.txt` - for type names
- `hashes.binfields.txt` - for field names
- `hashes.binentries.txt` - for entry names
- `hashes.binhashes.txt` - for hash values

### 3. Formatting Logic

```typescript
class PythonPropFormatter {
    private indent: number = 0;
    private indentStr: string = '    '; // 4 spaces
    
    private getIndent(): string {
        return this.indentStr.repeat(this.indent);
    }
    
    private formatValue(value: any, type: BINType): string {
        // Format based on type
    }
    
    private formatField(field: BINField): string {
        // Format a single field
    }
    
    private formatList(items: any[], itemType: BINType): string {
        // Format list with proper indentation
    }
    
    // ... more methods
}
```

### 4. Key Algorithms

#### Float Formatting
- Always include decimal point
- Preserve precision (e.g., `0.150000006`)
- Use scientific notation for very small/large numbers if needed

#### Hash Resolution
```typescript
function resolveHash(hash: number, hashtables: BINHashTables): string {
    // Try to resolve hash to string
    // If not found, return hex format: 0x12345678
}
```

#### Type Name Resolution
```typescript
function resolveTypeName(typeHash: number, hashtables: BINHashTables): string {
    // Resolve type hash to type name
    // If not found, return hex format: 0x12345678
}
```

## Testing Requirements

### Test Cases Needed

1. **Basic Types**: All primitive types (u8, i32, f32, string, etc.)
2. **Vectors**: vec2, vec3, vec4 with various values
3. **Lists**: Empty lists, single-item lists, multi-item lists
4. **Nested Structures**: Pointers with embeds, multiple nesting levels
5. **Options**: With values, without values
6. **Maps**: Entry maps with multiple entries
7. **Hash Resolution**: Resolved hashes, unresolved hashes
8. **Edge Cases**: null values, empty objects, very long lists

### Validation

Compare output with ritobin's output for the same .bin file:
```bash
# ritobin output
ritobin input.bin output_ritobin.py

# ts-ritofile output
ts-ritofile input.bin output_tsritofile.py

# Should be identical (or functionally equivalent)
diff output_ritobin.py output_tsritofile.py
```

## Example Output

Here's what the complete output should look like:

```python
#PROP_text
type: string = "PROP"
version: u32 = 3
linked: list[string] = {}
entries: map[hash,embed] = {
    "Characters/Ashe/Skins/Skin0/Particles/Ashe_Base_Q_buf" = VfxSystemDefinitionData {
        complexEmitterDefinitionData: list[pointer] = {
            VfxEmitterDefinitionData {
                rate: embed = ValueFloat {
                    constantValue: f32 = 28
                }
                particleLifetime: embed = ValueFloat {
                    constantValue: f32 = 1
                    dynamics: pointer = VfxAnimatedFloatVariableData {
                        probabilityTables: list[pointer] = {
                            VfxProbabilityTableData {
                                keyTimes: list[f32] = {
                                    0
                                    1
                                }
                                keyValues: list[f32] = {
                                    1
                                    1.29999995
                                }
                            }
                        }
                        times: list[f32] = {
                            0
                        }
                        values: list[f32] = {
                            1
                        }
                    }
                }
                emitterName: string = "Bow_Glow"
                blendMode: u8 = 4
                birthColor: embed = ValueColor {
                    constantValue: vec4 = { 1, 1, 1, 0.160006106 }
                }
                particleIsLocalOrientation: flag = true
                texture: string = "ASSETS/Characters/Ashe/Skins/Base/Particles/Ashe_Base_Q_ready_brightSparks.tex"
            }
        }
    }
}
```

## Integration with BIN-Tool

Once implemented in ts-ritofile, BIN-Tool will use it like this:

```typescript
import { to_py, write_py } from 'ts-ritofile';

// In ConversionService.ts
case BinFormat.PYTHON:
    content = to_py(bin);
    break;
```

## Priority Features

### Must Have (P0)
1. Basic type formatting (primitives, strings, vectors)
2. List formatting
3. Pointer/Embed formatting
4. Proper indentation
5. Hash resolution for field names and type names

### Should Have (P1)
1. Option type formatting
2. Map type formatting
3. Unresolved hash handling (0x format)
4. Empty object handling

### Nice to Have (P2)
1. Comment preservation
2. Custom formatting options
3. Validation against schema

## References

- **ritobin**: Original Python implementation
- **Sample Files**: `League-Bins/*.py` files in this repository
- **BIN Format**: ts-ritofile's existing BIN implementation

## Questions to Consider

1. Should we preserve field order from the BIN file?
2. How to handle unknown/custom types?
3. Should we support reading .py files back to BIN? (parser needed)
4. Float precision - how many decimal places to preserve?
5. Should we sort map entries alphabetically or preserve order?

---

This spec should give you everything needed to implement Python prop format support in ts-ritofile! Let me know if you need clarification on any part.
