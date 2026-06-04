import { PRFEncoder, RitoFloat, float, formatFloat } from "../json-encoder";

describe("formatFloat", () => {
  it("adds .0 to integral values", () => {
    expect(formatFloat(1)).toBe("1.0");
    expect(formatFloat(0)).toBe("0.0");
    expect(formatFloat(-3)).toBe("-3.0");
    expect(formatFloat(100)).toBe("100.0");
  });

  it("preserves fractional values", () => {
    expect(formatFloat(0.5)).toBe("0.5");
    expect(formatFloat(1.25)).toBe("1.25");
    expect(formatFloat(-2.5)).toBe("-2.5");
  });

  it("returns null for non-finite", () => {
    expect(formatFloat(Infinity)).toBe("null");
    expect(formatFloat(NaN)).toBe("null");
  });
});

describe("PRFEncoder RitoFloat rendering", () => {
  it("emits floats with a decimal point in indented output", () => {
    const obj = { a: 1, b: float(1), c: [float(0), float(2.5)] };
    const json = PRFEncoder.stringify(obj, 4);
    expect(json).toContain('"a": 1');
    expect(json).toContain('"b": 1.0');
    expect(json).toContain("0.0");
    expect(json).toContain("2.5");
    // The plain integer must NOT gain a decimal.
    expect(json).not.toContain('"a": 1.0');
  });

  it("round-trips back to equal numbers via JSON.parse", () => {
    const obj = { v: [float(1), float(2), float(3)] };
    const parsed = JSON.parse(PRFEncoder.stringify(obj, 4));
    expect(parsed.v).toEqual([1, 2, 3]);
  });

  it("RitoFloat instances are recognized", () => {
    expect(new RitoFloat(5).value).toBe(5);
  });
});
