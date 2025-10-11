# BIN List[Pointer/Embed] Special Case Implementation

## Summary

Added special case handling in `BINField.toJSON()` for Python prop format compatibility when serializing List types that contain Pointer or Embed values.

## Problem

When converting BIN files to JSON (and eventually to Python prop format), List types containing Pointer/Embed values need special handling to properly serialize the nested BINField structures.

### Example Structure

```typescript
// List of Pointer fields
complexEmitterDefinitionData: list[pointer] = {
    VfxEmitterDefinitionData {
        rate: embed = ValueFloat {
            constantValue: f32 = 28
        }
    }
}
```

## Solution

Modified `BINField.toJSON()` in `src/formats/bin.ts` to detect when:
1. The field type is `List` or `List2`
2. The value type is `Pointer` or `Embed`

When both conditions are met, each item in the list is explicitly serialized through its `toJSON()` method to ensure proper conversion of nested BINField structures.

### Code Changes

```typescript
// Special case for Python prop format compatibility:
// List of Pointer/Embed types (e.g., list[pointer]) need each item to be
// serialized as a full BINField with hash_type and nested data structure.
if ((this.type === BINType.List || this.type === BINType.List2) && 
    (this.valueType === BINType.Pointer || this.valueType === BINType.Embed)) {
  // Each item in the list is a BINField with Pointer/Embed structure
  // Explicitly serialize each BINField item through its toJSON method
  result.data = Array.isArray(this.data) 
    ? this.data.map((item: any) => item instanceof BINField ? item.toJSON() : item)
    : this.data;
} else {
  result.data = this.data;
}
```

## Testing

Added comprehensive test in `src/formats/__tests__/bin.test.ts`:

```typescript
it('should properly serialize List[Pointer] fields to JSON (Python prop format compatibility)', () => {
  // Creates a List[Pointer] structure and verifies:
  // 1. List type and value_type are correct
  // 2. Nested Pointer fields have hash_type
  // 3. Deeply nested Embed and primitive fields are properly serialized
});
```

## Impact

This change ensures that when BIN files are converted to JSON (via `JSON.stringify()`), the output matches the structure expected by:
- Python prop format converters
- ritobin compatibility layer
- Future Python prop format implementation

## Related Documents

- `JSON-VS-PYTHON-PROP-COMPARISON.md` - Explains why this format is needed
- `TS-RITOFILE-PYTHON-PROP-SPEC.md` - Full specification for Python prop format

## Next Steps

This special case handling is a prerequisite for implementing the full Python prop format converter (`to_py()` function) which will use this JSON structure as an intermediate representation.
