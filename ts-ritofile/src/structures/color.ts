import { JsonSerializable } from '../core/json-encoder';

/**
 * Represents an RGBA color with 8-bit channels (0-255)
 */
export class Color implements JsonSerializable {
  public r: number; // 0-255
  public g: number; // 0-255
  public b: number; // 0-255
  public a: number; // 0-255

  /**
   * Creates a new Color instance
   * @param r Red channel (0-255)
   * @param g Green channel (0-255)
   * @param b Blue channel (0-255)
   * @param a Alpha channel (0-255), defaults to 255 (fully opaque)
   */
  constructor(r: number, g: number, b: number, a: number = 255) {
    this.r = Math.max(0, Math.min(255, Math.round(r)));
    this.g = Math.max(0, Math.min(255, Math.round(g)));
    this.b = Math.max(0, Math.min(255, Math.round(b)));
    this.a = Math.max(0, Math.min(255, Math.round(a)));
  }

  /**
   * Converts the color to linear SRGB color space
   * @returns Object with r, g, b, a in linear SRGB space (0-1 range)
   */
  toLinearSRGB(): { r: number; g: number; b: number; a: number } {
    const srgbToLinear = (channel: number): number => {
      const normalized = channel / 255.0;
      if (normalized <= 0.04045) {
        return normalized / 12.92;
      } else {
        return Math.pow((normalized + 0.055) / 1.055, 2.4);
      }
    };

    return {
      r: srgbToLinear(this.r),
      g: srgbToLinear(this.g),
      b: srgbToLinear(this.b),
      a: this.a / 255.0, // Alpha is linear
    };
  }

  /**
   * Creates a Color from linear SRGB color space
   * @param linear Object with r, g, b, a in linear SRGB space (0-1 range)
   * @returns New Color instance
   */
  static fromLinearSRGB(linear: { r: number; g: number; b: number; a: number }): Color {
    const linearToSrgb = (channel: number): number => {
      if (channel <= 0.0031308) {
        return channel * 12.92;
      } else {
        return 1.055 * Math.pow(channel, 1.0 / 2.4) - 0.055;
      }
    };

    return new Color(
      Math.round(linearToSrgb(linear.r) * 255),
      Math.round(linearToSrgb(linear.g) * 255),
      Math.round(linearToSrgb(linear.b) * 255),
      Math.round(linear.a * 255)
    );
  }

  /**
   * Converts the color to a hexadecimal string
   * @param includeAlpha Whether to include alpha channel in the output
   * @returns Hex string in format "#RRGGBB" or "#RRGGBBAA"
   */
  toHex(includeAlpha: boolean = false): string {
    const toHexByte = (value: number): string => {
      return value.toString(16).padStart(2, '0').toUpperCase();
    };

    const hex = `#${toHexByte(this.r)}${toHexByte(this.g)}${toHexByte(this.b)}`;
    return includeAlpha ? `${hex}${toHexByte(this.a)}` : hex;
  }

  /**
   * Creates a Color from a hexadecimal string
   * @param hex Hex string in format "#RGB", "#RRGGBB", "#RGBA", or "#RRGGBBAA"
   * @returns New Color instance
   */
  static fromHex(hex: string): Color {
    // Remove # if present
    hex = hex.replace(/^#/, '');

    // Expand shorthand notation
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .split('')
        .map((char) => char + char)
        .join('');
    }

    // Parse hex values
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const a = hex.length === 8 ? parseInt(hex.substring(6, 8), 16) : 255;

    return new Color(r, g, b, a);
  }

  /**
   * Converts the color to floating point representation (0-1 range)
   * @returns Object with r, g, b, a in 0-1 range
   */
  toFloat(): { r: number; g: number; b: number; a: number } {
    return {
      r: this.r / 255.0,
      g: this.g / 255.0,
      b: this.b / 255.0,
      a: this.a / 255.0,
    };
  }

  /**
   * Creates a Color from floating point values (0-1 range)
   * @param r Red channel (0-1)
   * @param g Green channel (0-1)
   * @param b Blue channel (0-1)
   * @param a Alpha channel (0-1), defaults to 1.0
   * @returns New Color instance
   */
  static fromFloat(r: number, g: number, b: number, a: number = 1.0): Color {
    return new Color(
      Math.round(r * 255),
      Math.round(g * 255),
      Math.round(b * 255),
      Math.round(a * 255)
    );
  }

  /**
   * Returns a string representation of the color
   */
  toString(): string {
    return `Color(${this.r}, ${this.g}, ${this.b}, ${this.a})`;
  }

  /**
   * Converts the color to an array [r, g, b, a]
   */
  toArray(): number[] {
    return [this.r, this.g, this.b, this.a];
  }

  /**
   * JSON serialization for custom encoder
   */
  __json__(): number[] {
    return this.toArray();
  }

  /**
   * Standard JSON serialization
   */
  toJSON(): number[] {
    return this.__json__();
  }
}
