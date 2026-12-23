import { describe, expect, it } from "vitest";
import { packPanels } from "./panels";

const rows = (spans: number[], columns: number) => {
  let used = 0;
  for (const s of spans) {
    expect(s).toBeGreaterThan(0);
    used += s;
    expect(used).toBeLessThanOrEqual(columns);
    if (used === columns) used = 0;
  }
  return used;
};

describe("packPanels", () => {
  it("fills every row, so no empty panel is left at any count", () => {
    for (let n = 1; n <= 30; n++) {
      expect(rows(packPanels(n, 3, (i) => (i % 7 === 0 || i % 7 === 6 ? 2 : 1)), 3), `${n} in 3`).toBe(0);
      expect(rows(packPanels(n, 2, (i) => (i % 5 === 0 ? 2 : 1)), 2), `${n} in 2`).toBe(0);
    }
  });

  it("keeps the wanted widths when they already fit", () => {
    expect(packPanels(7, 3, (i) => (i % 7 === 0 || i % 7 === 6 ? 2 : 1))).toEqual([2, 1, 1, 1, 1, 1, 2]);
  });
});
