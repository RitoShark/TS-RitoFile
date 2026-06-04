/**
 * MAPGEO read-correctness against real fixtures. Exercises the vertex element
 * format table — including the packed half-float ('e') formats whose enum
 * values were previously wrong (missing format 9, formats 7/8 mismapped) — and
 * the interleaved vertex-buffer layout (a prior version split float and byte
 * components into separate regions, desynchronizing every mixed-format buffer).
 *
 * NOTE: byte-identical re-write is a separate, still-open writer-fidelity issue
 * (the writer re-emits a slightly larger file); it is tracked in BUGS.md. These
 * tests assert that reading produces structurally correct, well-aligned data.
 */

import { MAPGEO, MAPGEOVertexElementName } from "../mapgeo";
import { Vector } from "../../structures/vector";
import { maybeFixture } from "../../__tests__/fixtures";

describe("MAPGEO read correctness (real fixtures)", () => {
  const file = maybeFixture("bloom.mapgeo");
  const t = file ? it : it.skip;

  t("reads bloom.mapgeo with well-aligned interleaved vertex data", () => {
    const mapgeo = new MAPGEO();
    mapgeo.read(file as string);

    expect((mapgeo as any).version).toBe(17);
    const models = (mapgeo as any).models as any[];
    expect(models.length).toBeGreaterThan(0);

    // Find a model with vertices and verify position/colour alignment: positions
    // are floats (often large world coords), packed colours are bytes in 0..255.
    let checkedPosition = false;
    let checkedColour = false;
    for (const model of models) {
      for (const v of model.vertices ?? []) {
        const pos = v.value[MAPGEOVertexElementName[MAPGEOVertexElementName.Position]];
        if (pos instanceof Vector) {
          expect(Number.isFinite(pos.x)).toBe(true);
          checkedPosition = true;
        }
        const colour =
          v.value[
            MAPGEOVertexElementName[MAPGEOVertexElementName.PrimaryColor]
          ];
        if (Array.isArray(colour)) {
          for (const c of colour) {
            expect(c).toBeGreaterThanOrEqual(0);
            expect(c).toBeLessThanOrEqual(255);
          }
          checkedColour = true;
        }
        if (checkedPosition && checkedColour) break;
      }
      if (checkedPosition && checkedColour) break;
    }
    expect(checkedPosition).toBe(true);
    // Colour channel presence varies by map; only assert when found.
  });
});
