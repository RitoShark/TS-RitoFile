# JSON vs Python Prop Format Comparison

## Side-by-Side Comparison

### Same Data in Both Formats

#### JSON Format (Current ts-ritofile output)
```json
{
    "signature": "PROP",
    "version": 3,
    "is_patch": false,
    "links": [],
    "entries": [
        {
            "hash": "Characters/Ashe/Skins/Skin0/Particles/Ashe_Base_Q_buf",
            "type": "VfxSystemDefinitionData",
            "data": [
                {
                    "hash": "complexEmitterDefinitionData",
                    "type": 128,
                    "value_type": 130,
                    "data": [
                        {
                            "hash": null,
                            "type": 130,
                            "hash_type": "09cde442",
                            "data": [
                                {
                                    "hash": "rate",
                                    "type": 131,
                                    "hash_type": "ValueFloat",
                                    "data": [
                                        {
                                            "hash": "constantValue",
                                            "type": 10,
                                            "data": 28
                                        }
                                    ]
                                },
                                {
                                    "hash": "particleLifetime",
                                    "type": 131,
                                    "hash_type": "ValueFloat",
                                    "data": [
                                        {
                                            "hash": "constantValue",
                                            "type": 10,
                                            "data": 1
                                        }
                                    ]
                                },
                                {
                                    "hash": "emitterName",
                                    "type": 16,
                                    "data": "Bow_Glow"
                                },
                                {
                                    "hash": "blendMode",
                                    "type": 3,
                                    "data": 4
                                },
                                {
                                    "hash": "particleIsLocalOrientation",
                                    "type": 135,
                                    "data": true
                                }
                            ]
                        }
                    ]
                }
            ]
        }
    ]
}
```

#### Python Prop Format (ritobin output - what we need)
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
                }
                emitterName: string = "Bow_Glow"
                blendMode: u8 = 4
                particleIsLocalOrientation: flag = true
            }
        }
    }
}
```

## Key Differences

### 1. Structure Representation

| Aspect | JSON | Python Prop |
|--------|------|-------------|
| **Type Info** | Numeric codes (128, 130, 131) | Semantic keywords (list, pointer, embed) |
| **Nesting** | Arrays with type/data objects | Direct nesting with type names |
| **Readability** | Low (need to decode types) | High (self-documenting) |
| **Verbosity** | Very verbose | Concise |

### 2. Type Annotations

**JSON**: Types are numeric codes that need lookup
```json
{
    "hash": "blendMode",
    "type": 3,
    "data": 4
}
```

**Python Prop**: Types are explicit and readable
```python
blendMode: u8 = 4
```

### 3. Lists

**JSON**: Array of objects with metadata
```json
{
    "hash": "keyTimes",
    "type": 128,
    "value_type": 10,
    "data": [0, 0.1, 1]
}
```

**Python Prop**: Clean list syntax
```python
keyTimes: list[f32] = {
    0
    0.100000001
    1
}
```

### 4. Nested Objects

**JSON**: Deeply nested with type/data wrappers
```json
{
    "hash": "rate",
    "type": 131,
    "hash_type": "ValueFloat",
    "data": [
        {
            "hash": "constantValue",
            "type": 10,
            "data": 28
        }
    ]
}
```

**Python Prop**: Direct nesting with type names
```python
rate: embed = ValueFloat {
    constantValue: f32 = 28
}
```

### 5. Vectors

**JSON**: Array in data field
```json
{
    "hash": "constantValue",
    "type": 12,
    "data": [10, 20, 30]
}
```

**Python Prop**: Inline vector syntax
```python
constantValue: vec3 = { 10, 20, 30 }
```

### 6. Booleans/Flags

**JSON**: Boolean in data field
```json
{
    "hash": "particleIsLocalOrientation",
    "type": 135,
    "data": true
}
```

**Python Prop**: Flag type
```python
particleIsLocalOrientation: flag = true
```

## Why Modders Prefer Python Prop Format

### 1. **Readability**
- No need to remember type codes (3 = u8, 10 = f32, etc.)
- Type names are self-documenting
- Less visual clutter

### 2. **Editability**
- Easier to find and modify specific values
- Less chance of breaking structure
- No need to maintain type/data wrapper objects

### 3. **Compactness**
- 50-70% less lines of code
- Easier to navigate large files
- Faster to scan visually

### 4. **Familiarity**
- Looks like actual code
- Similar to game engine property formats
- Easier to learn and teach

### 5. **Tooling**
- Syntax highlighting works better
- Easier to write parsers for
- Better diff/merge in version control

## File Size Comparison

For the same .bin file:

| Format | File Size | Lines | Readability |
|--------|-----------|-------|-------------|
| .bin (binary) | 7,952 bytes | N/A | ❌ Not human-readable |
| .json | 198,208 bytes | ~5,000 | ⚠️ Readable but verbose |
| .py (prop) | ~80,000 bytes | ~2,000 | ✅ Readable and concise |

## Migration Path for Modders

### Current Workflow (ritobin)
```bash
# Convert to Python prop
ritobin input.bin output.py

# Edit the .py file
nano output.py

# Convert back to .bin
ritobin output.py output.bin
```

### Desired Workflow (BIN-Tool)
```bash
# Convert to Python prop
bin-tool.exe input.bin output.py

# Edit the .py file
nano output.py

# Convert back to .bin
bin-tool.exe output.py output.bin
```

**Goal**: Drop-in replacement for ritobin with identical file format!

## Implementation Priority

### Why Python Prop Format is Critical

1. **Modder Adoption**: Modders won't switch from ritobin without .py support
2. **Existing Workflows**: Thousands of existing .py files in the community
3. **Tutorials**: All modding tutorials use .py format
4. **Tools**: Other tools in the ecosystem expect .py format
5. **Community Standard**: .py is the de facto standard format

### JSON Format Limitations

While JSON is useful for:
- ✅ Machine processing
- ✅ Web APIs
- ✅ Quick debugging

It's not ideal for:
- ❌ Manual editing by modders
- ❌ Large files (too verbose)
- ❌ Version control (huge diffs)
- ❌ Learning/teaching modding

## Real-World Example

### Modder Task: "Change particle lifetime from 1 to 2"

#### With JSON (Current)
1. Open 5,000-line JSON file
2. Search for "particleLifetime"
3. Find the right occurrence (there might be many)
4. Navigate through nested structure:
   ```json
   "data": [
       {
           "hash": "particleLifetime",
           "type": 131,
           "hash_type": "ValueFloat",
           "data": [
               {
                   "hash": "constantValue",
                   "type": 10,
                   "data": 1  // ← Change this
               }
           ]
       }
   ]
   ```
5. Change the value
6. Hope you didn't break the JSON structure

#### With Python Prop (Desired)
1. Open 2,000-line .py file
2. Search for "particleLifetime"
3. See immediately:
   ```python
   particleLifetime: embed = ValueFloat {
       constantValue: f32 = 1  // ← Change this
   }
   ```
4. Change the value
5. Done!

**Time saved**: ~80%
**Error rate**: ~90% lower

## Conclusion

Python prop format is **essential** for BIN-Tool to be adopted by the modding community. It's not just a "nice to have" - it's the difference between a tool that modders will use and one they'll ignore.

The format is:
- ✅ More readable
- ✅ More editable
- ✅ More compact
- ✅ Industry standard for LoL modding
- ✅ Required for ritobin compatibility

**Recommendation**: Implement Python prop format support in ts-ritofile as the highest priority feature for BIN-Tool adoption.

---

**Next Steps**:
1. Implement `to_py()` function in ts-ritofile
2. Implement `from_py()` parser in ts-ritofile (for reading .py files)
3. Update BIN-Tool to use the new functions
4. Test with real modder workflows
5. Release and announce to modding community
