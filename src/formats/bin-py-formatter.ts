/**
 * Python PROP format utilities for BIN
 * Converts between BIN objects and Python prop DSL format (.py files)
 */

import { BINEntry, BINField, BINType } from "./bin";

/**
 * Format BIN data as Python prop DSL format
 * Matches ritobin's .py output format exactly
 */
export class BINPyFormatter {
  private readonly INDENT: string;
  private hashtables?: Record<string, Record<string, string>>;

  constructor(
    hashtables?: Record<string, Record<string, string>>,
    indentSize: number = 2,
  ) {
    this.hashtables = hashtables;
    this.INDENT = " ".repeat(indentSize);
  }

  /**
   * Convert BIN to Python prop format string
   */
  format(
    signature: string,
    version: number,
    links: string[],
    entries: BINEntry[],
  ): string {
    const lines: string[] = [];

    // Header
    lines.push("#PROP_text");
    lines.push(`type: string = "${signature || "PROP"}"`);
    lines.push(`version: u32 = ${version || 3}`);

    // Linked files
    if (links && links.length > 0) {
      lines.push(`linked: list[string] = {`);
      for (const link of links) {
        lines.push(`${this.INDENT}"${link}"`);
      }
      lines.push(`}`);
    } else {
      lines.push(`linked: list[string] = {}`);
    }

    // Entries
    lines.push(`entries: map[hash,embed] = {`);
    if (entries && Array.isArray(entries)) {
      for (const entry of entries) {
        const entryLines = this.formatEntry(entry);
        lines.push(...entryLines);
      }
    }
    lines.push(`}`);

    return lines.join("\n");
  }

  private formatEntry(entry: BINEntry): string[] {
    const lines: string[] = [];

    // Entry hash is always quoted (it's a path/identifier)
    const hash = this.formatEntryHash(entry.hash || "unknown");
    // Entry type: 0x prefix if unresolved, no quotes if resolved
    const type = this.formatTypeOrFieldName(entry.type || "unknown");

    lines.push(`${this.INDENT}${hash} = ${type} {`);

    if (entry.data && Array.isArray(entry.data)) {
      for (const field of entry.data) {
        const fieldLines = this.formatField(field, 2);
        lines.push(...fieldLines);
      }
    }

    lines.push(`${this.INDENT}}`);
    return lines;
  }

  private formatField(field: BINField, indentLevel: number): string[] {
    const lines: string[] = [];
    const indent = this.INDENT.repeat(indentLevel);

    // Field name: 0x prefix if unresolved, no quotes if resolved
    const fieldName = this.formatTypeOrFieldName(field.hash || "unknown");

    // Get field type string
    const typeStr = this.getTypeString(field);

    // Get field value string
    const valueStr = this.formatValue(field, indentLevel);

    lines.push(`${indent}${fieldName}: ${typeStr} = ${valueStr}`);
    return lines;
  }

  private getTypeString(field: BINField): string {
    const type = field.type;

    switch (type) {
      case BINType.Empty:
        return "none";
      case BINType.Bool:
        return "bool";
      case BINType.I8:
        return "i8";
      case BINType.U8:
        return "u8";
      case BINType.I16:
        return "i16";
      case BINType.U16:
        return "u16";
      case BINType.I32:
        return "i32";
      case BINType.U32:
        return "u32";
      case BINType.I64:
        return "i64";
      case BINType.U64:
        return "u64";
      case BINType.F32:
        return "f32";
      case BINType.Vec2:
        return "vec2";
      case BINType.Vec3:
        return "vec3";
      case BINType.Vec4:
        return "vec4";
      case BINType.Mtx4:
        return "mtx44";
      case BINType.RGBA:
        return "rgba";
      case BINType.String:
        return "string";
      case BINType.Hash:
        return "hash";
      case BINType.File:
        return "file";
      case BINType.Flag:
        return "flag";
      case BINType.List:
        if (field.valueType !== undefined) {
          const innerType = this.getValueTypeString(field.valueType);
          return `list[${innerType}]`;
        }
        return "list";
      case BINType.Option:
        if (field.valueType !== undefined) {
          const innerType = this.getValueTypeString(field.valueType);
          return `option[${innerType}]`;
        }
        return "option";
      case BINType.Pointer:
        return "pointer";
      case BINType.Embed:
        return "embed";
      case BINType.Link:
        return "link";
      case BINType.Map:
        return "map";
      default:
        return `type${type}`;
    }
  }

  private getValueTypeString(valueType: BINType): string {
    switch (valueType) {
      case BINType.Bool:
        return "bool";
      case BINType.I8:
        return "i8";
      case BINType.U8:
        return "u8";
      case BINType.I16:
        return "i16";
      case BINType.U16:
        return "u16";
      case BINType.I32:
        return "i32";
      case BINType.U32:
        return "u32";
      case BINType.I64:
        return "i64";
      case BINType.U64:
        return "u64";
      case BINType.F32:
        return "f32";
      case BINType.Vec2:
        return "vec2";
      case BINType.Vec3:
        return "vec3";
      case BINType.Vec4:
        return "vec4";
      case BINType.String:
        return "string";
      case BINType.Hash:
        return "hash";
      case BINType.Pointer:
        return "pointer";
      case BINType.Embed:
        return "embed";
      default:
        return `type${valueType}`;
    }
  }

  private formatValue(field: BINField, indentLevel: number): string {
    const type = field.type;
    const data = field.data;

    switch (type) {
      case BINType.Bool:
      case BINType.Flag:
        return data ? "true" : "false";

      case BINType.String:
      case BINType.File:
        return `"${data || ""}"`;

      case BINType.Hash:
      case BINType.Link:
        // Hash and Link values should have 0x prefix if they're hex strings
        if (typeof data === "string" && /^[0-9a-f]{8}$/i.test(data)) {
          return `0x${data}`;
        }
        return String(data);

      case BINType.I8:
      case BINType.U8:
      case BINType.I16:
      case BINType.U16:
      case BINType.I32:
      case BINType.U32:
      case BINType.F32:
        return String(data);

      case BINType.Vec2:
        if (Array.isArray(data) && data.length >= 2) {
          return `{ ${this.formatNumber(data[0])}, ${this.formatNumber(data[1])} }`;
        }
        return "{ 0, 0 }";

      case BINType.Vec3:
        if (Array.isArray(data) && data.length >= 3) {
          return `{ ${this.formatNumber(data[0])}, ${this.formatNumber(data[1])}, ${this.formatNumber(data[2])} }`;
        }
        if (data && typeof data === "object" && !Array.isArray(data)) {
          // Sometimes vec3 is stored as object with x, y, z properties
          return `{ ${this.formatNumber(data.x || 0)}, ${this.formatNumber(data.y || 0)}, ${this.formatNumber(data.z || 0)} }`;
        }
        return "{ 0, 0, 0 }";

      case BINType.Vec4:
      case BINType.RGBA:
        if (Array.isArray(data) && data.length >= 4) {
          return `{ ${this.formatNumber(data[0])}, ${this.formatNumber(data[1])}, ${this.formatNumber(data[2])}, ${this.formatNumber(data[3])} }`;
        }
        // Handle case where data might be an object with r, g, b, a properties
        if (data && typeof data === "object" && !Array.isArray(data)) {
          const r = (data as any).r ?? (data as any).x ?? 0;
          const g = (data as any).g ?? (data as any).y ?? 0;
          const b = (data as any).b ?? (data as any).z ?? 0;
          const a = (data as any).a ?? (data as any).w ?? 0;
          return `{ ${this.formatNumber(r)}, ${this.formatNumber(g)}, ${this.formatNumber(b)}, ${this.formatNumber(a)} }`;
        }
        return "{ 0, 0, 0, 0 }";

      case BINType.Mtx4:
        if (Array.isArray(data) && data.length >= 16) {
          // Format matrix as 4x4 grid (ritobin style)
          const indent = this.INDENT.repeat(indentLevel + 1);
          const lines: string[] = ["{"];
          for (let row = 0; row < 4; row++) {
            const rowValues = [];
            for (let col = 0; col < 4; col++) {
              rowValues.push(this.formatNumber(data[row * 4 + col]));
            }
            lines.push(`${indent}${rowValues.join(", ")}`);
          }
          lines.push(`${this.INDENT.repeat(indentLevel)}}`);
          return lines.join("\n");
        }
        return "{ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 }";

      case BINType.List:
        return this.formatList(field, indentLevel);

      case BINType.Map:
        return this.formatMap(field, indentLevel);

      case BINType.Option:
        return this.formatOption(field, indentLevel);

      case BINType.Pointer:
      case BINType.Embed:
        return this.formatPointerOrEmbed(field, indentLevel);

      default:
        return String(data);
    }
  }

  private formatList(field: BINField, indentLevel: number): string {
    const data = field.data;

    if (!Array.isArray(data) || data.length === 0) {
      return "{}";
    }

    const indent = this.INDENT.repeat(indentLevel);

    // Check if list contains pointers/embeds
    if (
      field.valueType === BINType.Pointer ||
      field.valueType === BINType.Embed
    ) {
      const lines: string[] = ["{"];
      for (const item of data) {
        if (item && typeof item === "object" && item.type !== undefined) {
          const itemLines = this.formatPointerOrEmbedInList(
            item as BINField,
            indentLevel + 1,
          );
          lines.push(itemLines);
        }
      }
      lines.push(`${indent}}`);
      return lines.join("\n");
    }

    // List of primitives
    const values: string[] = [];
    for (const item of data) {
      if (typeof item === "string") {
        values.push(`"${item}"`);
      } else if (typeof item === "number") {
        values.push(this.formatNumber(item));
      } else if (typeof item === "boolean") {
        values.push(item ? "true" : "false");
      } else if (Array.isArray(item)) {
        // Handle vec2/vec3/vec4 in lists (already converted to arrays by ts-ritofile)
        if (item.length === 2) {
          values.push(
            `{ ${this.formatNumber(item[0])}, ${this.formatNumber(item[1])} }`,
          );
        } else if (item.length === 3) {
          values.push(
            `{ ${this.formatNumber(item[0])}, ${this.formatNumber(item[1])}, ${this.formatNumber(item[2])} }`,
          );
        } else if (item.length === 4) {
          values.push(
            `{ ${this.formatNumber(item[0])}, ${this.formatNumber(item[1])}, ${this.formatNumber(item[2])}, ${this.formatNumber(item[3])} }`,
          );
        } else {
          values.push(String(item));
        }
      } else if (
        typeof item === "object" &&
        item !== null &&
        item.type !== undefined
      ) {
        // This is a BINField object (embed/pointer in a list)
        const itemLines = this.formatPointerOrEmbedInList(
          item as any,
          indentLevel + 1,
        );
        values.push(itemLines);
      } else {
        values.push(String(item));
      }
    }

    // Format as multi-line if many items
    if (values.length > 5) {
      const innerIndent = this.INDENT.repeat(indentLevel + 1);
      const lines = ["{"];
      for (const value of values) {
        lines.push(`${innerIndent}${value}`);
      }
      lines.push(`${indent}}`);
      return lines.join("\n");
    }

    return `{\n${this.INDENT.repeat(indentLevel + 1)}${values.join("\n" + this.INDENT.repeat(indentLevel + 1))}\n${indent}}`;
  }

  private formatMap(field: BINField, indentLevel: number): string {
    const data = field.data;

    if (!Array.isArray(data) || data.length === 0) {
      return "{}";
    }

    const indent = this.INDENT.repeat(indentLevel);
    const lines: string[] = ["{"];

    // Map data is an array of [key, value] pairs
    for (const entry of data) {
      if (Array.isArray(entry) && entry.length >= 2) {
        const key = entry[0];
        const value = entry[1];

        // Format the key based on key type
        let keyStr: string;
        if (field.keyType === BINType.String) {
          // String keys are quoted
          keyStr = `"${key}"`;
        } else if (field.keyType === BINType.Hash || field.keyType === BINType.Link) {
          // Hash/Link keys: 0x prefix if unresolved, no quotes if resolved
          if (typeof key === "string" && /^[0-9a-f]{8}$/i.test(key)) {
            keyStr = `0x${key}`;
          } else {
            keyStr = String(key);
          }
        } else if (typeof key === "string") {
          // Fallback: check if it's a hex hash
          if (/^[0-9a-f]{8}$/i.test(key)) {
            keyStr = `0x${key}`;
          } else {
            keyStr = key;
          }
        } else {
          keyStr = String(key);
        }

        // Format the value
        let valueStr: string;
        if (value && typeof value === "object" && value.type !== undefined) {
          // Value is a BINField (pointer/embed)
          const valueLines = this.formatPointerOrEmbed(
            value as BINField,
            indentLevel + 1,
          );
          valueStr = valueLines;
        } else {
          valueStr = String(value);
        }

        lines.push(
          `${this.INDENT.repeat(indentLevel + 1)}${keyStr}: ${valueStr}`,
        );
      }
    }

    lines.push(`${indent}}`);
    return lines.join("\n");
  }

  private formatOption(field: BINField, indentLevel: number): string {
    const data = field.data;

    if (data === null || data === undefined) {
      return "{}";
    }

    const indent = this.INDENT.repeat(indentLevel);

    // Option with value
    if (
      typeof data === "object" &&
      !Array.isArray(data) &&
      data.type !== undefined
    ) {
      return this.formatPointerOrEmbed(data as BINField, indentLevel);
    }

    // Option with array value (vec2/vec3/vec4)
    if (Array.isArray(data)) {
      if (data.length === 2) {
        return `{\n${this.INDENT.repeat(indentLevel + 1)}${this.formatNumber(data[0])}, ${this.formatNumber(data[1])}\n${indent}}`;
      } else if (data.length === 3) {
        return `{\n${this.INDENT.repeat(indentLevel + 1)}${this.formatNumber(data[0])}, ${this.formatNumber(data[1])}, ${this.formatNumber(data[2])}\n${indent}}`;
      } else if (data.length === 4) {
        return `{\n${this.INDENT.repeat(indentLevel + 1)}${this.formatNumber(data[0])}, ${this.formatNumber(data[1])}, ${this.formatNumber(data[2])}, ${this.formatNumber(data[3])}\n${indent}}`;
      }
    }

    // Option with primitive value
    return `{\n${this.INDENT.repeat(indentLevel + 1)}${data}\n${indent}}`;
  }

  private formatPointerOrEmbed(
    field: BINField,
    indentLevel: number,
  ): string {
    // Type name: 0x prefix if unresolved, no quotes if resolved
    const typeName = this.formatTypeOrFieldName(field.hashType || "unknown");
    const data = field.data;

    // Handle null pointers (ritobin compatibility)
    if (
      field.type === BINType.Pointer &&
      (!field.hashType || field.hashType === "00000000")
    ) {
      return "null";
    }

    if (!Array.isArray(data) || data.length === 0) {
      return `${typeName} {}`;
    }

    const indent = this.INDENT.repeat(indentLevel);
    const lines: string[] = [`${typeName} {`];

    for (const subField of data) {
      if (subField && typeof subField === "object") {
        const subFieldLines = this.formatField(
          subField as BINField,
          indentLevel + 1,
        );
        lines.push(...subFieldLines);
      }
    }

    lines.push(`${indent}}`);
    return lines.join("\n");
  }

  private formatPointerOrEmbedInList(
    field: BINField,
    indentLevel: number,
  ): string {
    // Type name: 0x prefix if unresolved, no quotes if resolved
    const typeName = this.formatTypeOrFieldName(field.hashType || "unknown");
    const data = field.data;
    const indent = this.INDENT.repeat(indentLevel);

    if (!Array.isArray(data) || data.length === 0) {
      return `${indent}${typeName} {}`;
    }

    const lines: string[] = [`${indent}${typeName} {`];

    for (const subField of data) {
      if (subField && typeof subField === "object") {
        const subFieldLines = this.formatField(
          subField as BINField,
          indentLevel + 1,
        );
        lines.push(...subFieldLines);
      }
    }

    lines.push(`${indent}}`);
    return lines.join("\n");
  }

  /**
   * Format an entry hash (always quoted, whether resolved or not)
   */
  private formatEntryHash(value: string): string {
    // Entry hashes are always quoted (they're paths/identifiers)
    // If unresolved, format as "0x12345678", if resolved as "path/to/entry"
    if (/^[0-9a-f]{8}$/i.test(value)) {
      return `"0x${value}"`;
    }
    return `"${value}"`;
  }

  /**
   * Format a type name or field name
   * - If unresolved (hex hash): add 0x prefix, no quotes
   * - If resolved (string): no quotes, no prefix
   */
  private formatTypeOrFieldName(value: string): string {
    // Check if it's a hex hash (8 hex digits)
    if (/^[0-9a-f]{8}$/i.test(value)) {
      return `0x${value}`;
    }
    // Otherwise it's a resolved string, return as-is (no quotes)
    return value;
  }

  /**
   * Format a number for output
   */
  private formatNumber(value: number): string {
    // Handle special cases
    if (!isFinite(value)) {
      return "0";
    }

    const num = Number(value);

    // For very small numbers, use scientific notation
    if (Math.abs(num) < 0.0001 && num !== 0) {
      return num.toExponential();
    }

    return String(num);
  }
}
