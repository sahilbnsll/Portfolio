import { describe, expect, it } from "vitest";
import skills from "@/data/skills.json";
import { getToolIcon } from "@/lib/tool-icons";
import { fillerCount, hasJunction, initials, totalCells } from "./logo-grid";

describe("logo grid", () => {
  it("rounds up to whole rows and says how many cells are missing", () => {
    expect(totalCells(10, 3)).toBe(12);
    expect(fillerCount(10, 3)).toBe(2);
    expect(fillerCount(9, 3)).toBe(0);
    expect(fillerCount(5, 2)).toBe(1);
    expect(fillerCount(1, 3)).toBe(2);
    expect(totalCells(0, 3)).toBe(0);
    expect(fillerCount(0, 3)).toBe(0);
  });

  it("puts a junction on every inner corner and none on the outer edge", () => {
    // 3 columns x 2 rows (n = 6): inner corners are bottom-right of the two top-row cells on columns 0 and 1.
    const marks = Array.from({ length: 6 }, (_, i) => hasJunction(i, 6, 3));
    expect(marks).toEqual([true, true, false, false, false, false]);
    // 2 columns x 3 rows (n = 5, one filler): junctions at the left cells of rows 0 and 1.
    expect(Array.from({ length: 6 }, (_, i) => hasJunction(i, 5, 2))).toEqual([true, false, true, false, false, false]);
  });

  it("counts (cols - 1) x (rows - 1) junctions in any grid, fillers included", () => {
    for (const cols of [2, 3, 4]) {
      for (let n = 1; n <= 12; n++) {
        const rows = totalCells(n, cols) / cols;
        const count = Array.from({ length: totalCells(n, cols) }, (_, i) => hasJunction(i, n, cols)).filter(Boolean).length;
        expect(count, `${n} in ${cols} columns`).toBe((cols - 1) * (rows - 1));
      }
    }
  });

  it("has no junction outside the grid", () => {
    expect(hasJunction(-1, 6, 3)).toBe(false);
    expect(hasJunction(6, 6, 3)).toBe(false);
  });

  it("makes short, readable initials for every skill in the data", () => {
    expect(initials("AWS")).toBe("AW");
    expect(initials("Jira Service Management")).toBe("JS");
    expect(initials("n8n")).toBe("N8");
    expect(initials("  ")).toBe("?");
    expect(initials("Amazon EKS")).toBe("EK");
    expect(initials("Amazon ECS")).toBe("EC");
    expect(initials("AWS CloudWatch")).toBe("CL");
    expect(initials("Amazon")).toBe("AM"); // a lone vendor word stays
    for (const c of skills.categories) for (const s of c.skills) expect(initials(s.name), s.name).toMatch(/^.{1,2}$/);
  });

  it("tells apart the tiles of one area that have no logo", () => {
    for (const c of skills.categories) {
      const shown = [...c.skills]
        .sort((a, b) => ((b as { level?: number }).level ?? -1) - ((a as { level?: number }).level ?? -1))
        .slice(0, 4);
      const marks = shown.filter((s) => !getToolIcon(s.name)).map((s) => initials(s.name));
      expect(new Set(marks).size, `${c.name}: ${marks.join(",")}`).toBe(marks.length);
    }
  });
});
