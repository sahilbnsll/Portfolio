import { describe, expect, it } from "vitest";
import { CAP, GLYPHS, REST, SHUTTER, approach, blades, clamp, glyphOf, layout, restPivot, turn } from "./glyphs";

// Every path is a closed run of M/H/V/L/A commands and numbers, nothing else.
const PATH = /^(?:[MHVLAZ]|-?\d+(?:\.\d+)?|[ ,])+$/;

describe("glyph alphabet", () => {
  it("draws every letter A-Z with valid, closed paths", () => {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    expect(Object.keys(GLYPHS).sort()).toEqual(letters);
    for (const ch of letters) {
      const g = GLYPHS[ch];
      expect(g.w, ch).toBeGreaterThan(10);
      expect(g.d.length, ch).toBeGreaterThan(0);
      for (const d of g.d) {
        expect(d, ch).toMatch(PATH);
        expect(d.startsWith("M"), ch).toBe(true);
        expect(d.endsWith("Z"), ch).toBe(true);
        expect(d, ch).not.toContain("NaN");
      }
    }
  });

  it("treats anything else as a gap, case-insensitively", () => {
    expect(glyphOf(" ").d).toEqual([]);
    expect(glyphOf("7").d).toEqual([]);
    expect(glyphOf("a")).toBe(GLYPHS.A);
  });
});

describe("shutter", () => {
  it("is exactly three blades, all inside its square, whatever the pivot or turn", () => {
    for (const turns of [-3, 0, 1, 2, 5]) {
      for (const [x, y] of [[0, 0], [50, 50], [200, -40], restPivot(turns)]) {
        const b = blades(x, y, turns);
        expect(b).toHaveLength(3);
        for (const pts of b) {
          expect(pts.length % 2).toBe(0);
          for (const v of pts) {
            expect(v).toBeGreaterThanOrEqual(-0.0001);
            expect(v).toBeLessThanOrEqual(SHUTTER + 0.0001);
          }
        }
      }
    }
  });

  it("turning four quarter turns is the identity", () => {
    const [x, y] = turn(31, 72, 4);
    expect([x, y]).toEqual([31, 72]);
    expect(turn(10, 20, 1)).toEqual(turn(10, 20, 5));
    expect(turn(10, 20, -1)).toEqual(turn(10, 20, 3));
  });

  it("rests at the same corner of every turn it rotates to", () => {
    expect(restPivot(0)).toEqual([REST, REST]);
    expect(restPivot(2)).toEqual([SHUTTER - REST, SHUTTER - REST]);
  });
});

describe("layout", () => {
  it("places letters left to right with a fixed gap and no overlap", () => {
    const { items, width } = layout("SAHIL", -1);
    expect(items).toHaveLength(5);
    for (let i = 1; i < items.length; i++) expect(items[i].x).toBeCloseTo(items[i - 1].x + items[i - 1].w + 12);
    const last = items[items.length - 1];
    expect(width).toBeCloseTo(last.x + last.w);
  });

  it("swaps exactly one letter for the shutter, which is a full square wide", () => {
    const { items } = layout("BANSAL", 2);
    expect(items.filter((i) => i.shutter)).toHaveLength(1);
    expect(items[2].w).toBe(SHUTTER);
    expect(layout("BANSAL", -1).items.some((i) => i.shutter)).toBe(false);
    expect(layout("A B", 1).items.some((i) => i.shutter)).toBe(false); // a gap cannot be the shutter
  });

  it("stays a positive width for an empty word", () => {
    expect(layout("", 0).width).toBeGreaterThan(0);
  });

  it("keeps the wordmark's two words about the same height at the same scale", () => {
    // Both words are CAP tall; only their widths differ, which the footer uses for flex proportions.
    expect(CAP).toBe(100);
    expect(layout("SAHIL", -1).width).toBeLessThan(layout("BANSAL", 2).width);
  });
});

describe("easing", () => {
  it("closes on the target and never overshoots", () => {
    let v = 0;
    for (let i = 0; i < 120; i++) {
      v = approach(v, 100, 0.12, 1 / 60);
      expect(v).toBeLessThanOrEqual(100);
    }
    expect(v).toBeCloseTo(100, 1);
  });

  it("is frame-rate independent: two half-steps equal one whole step", () => {
    const whole = approach(0, 100, 0.12, 1 / 30);
    const halves = approach(approach(0, 100, 0.12, 1 / 60), 100, 0.12, 1 / 60);
    expect(whole).toBeCloseTo(halves, 6);
  });

  it("clamps", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-5, 0, 3)).toBe(0);
  });
});
