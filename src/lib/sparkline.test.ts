import { describe, expect, it } from "vitest";
import { areaPath, linePath, points, series } from "./sparkline";

describe("sparkline", () => {
  it("is deterministic and stays inside 0..1", () => {
    const a = series(40, 7, 0.2, 0.9, 0.3);
    expect(a).toEqual(series(40, 7, 0.2, 0.9, 0.3));
    expect(a).not.toEqual(series(40, 8, 0.2, 0.9, 0.3));
    for (const v of a) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it("follows its trend: a rising series ends above where it starts, a falling one below", () => {
    const up = series(30, 3, 0.15, 0.9, 0.05);
    expect(up[up.length - 1]).toBeGreaterThan(up[0] + 0.5);
    const down = series(30, 3, 0.9, 0.15, 0.05);
    expect(down[down.length - 1]).toBeLessThan(down[0] - 0.5);
  });

  it("with no jitter is a straight line", () => {
    expect(series(5, 1, 0, 1, 0)).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it("always has at least two points", () => {
    expect(series(0, 1, 0, 1).length).toBe(2);
  });

  it("maps 1 to the top and 0 to the bottom of the box, inside the padding", () => {
    const [[, top], [, bottom]] = points([1, 0], 100, 50, 2);
    expect(top).toBe(2);
    expect(bottom).toBe(48);
    const xs = points([0, 0.5, 1], 100, 50, 2).map(([x]) => x);
    expect(xs[0]).toBe(2);
    expect(xs[2]).toBe(98);
  });

  it("draws a line with one command per value and an area closed along the baseline", () => {
    const v = series(12, 5, 0.2, 0.8);
    const line = linePath(v, 120, 60);
    expect(line.startsWith("M")).toBe(true);
    expect(line.match(/[ML]/g)).toHaveLength(12);
    expect(line).not.toContain("NaN");
    const area = areaPath(v, 120, 60);
    expect(area.startsWith(line)).toBe(true);
    expect(area.endsWith("Z")).toBe(true);
    expect(area).toMatch(/L[\d.]+ 60L[\d.]+ 60Z$/);
  });
});
