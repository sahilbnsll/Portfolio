import { describe, expect, it } from "vitest";
import { limiter, sameSecret } from "./request";
import { BACKDROPS, box, circle, cleanName, EFFECTS, FINISHES, H, INKS, LINES, PAPERS, PLAIN, Post, replayTimes, STAMP_AT, STAMPS, toPanels, toPath, W } from "./wall";
import { toSvg } from "./wall-art";

const dot = { c: 0, w: 0, p: [10, 10] };

describe("the drawing wall", () => {
  it("takes strokes and nothing else", () => {
    const ok = (strokes: unknown, more = {}) => Post.safeParse({ name: "A", strokes, ...more }).success;
    expect(ok([dot])).toBe(true);
    expect(ok([])).toBe(false);
    expect(ok([{ ...dot, p: [1, 2, 3] }])).toBe(false);
    expect(ok([{ ...dot, p: [1, 9999] }])).toBe(false);
    expect(ok([{ ...dot, p: [1.5, 2] }])).toBe(false);
    expect(ok([{ ...dot, c: INKS.length }])).toBe(false);
    expect(ok([{ ...dot, d: "M0 0" }])).toBe(false);
    expect(ok([dot], { approved: true })).toBe(false);
    expect(ok(Array(201).fill(dot))).toBe(false);
    expect(ok(Array(4).fill({ ...dot, p: Array(4000).fill(1) }))).toBe(false);
  });

  it("keeps names plain", () => {
    expect(cleanName("  <b>Zoë  O'Neil</b> ")).toBe("bZoë O'Neilb");
    expect(cleanName("https://spam.example/x")).toBe("httpsspam.examplex");
    expect(cleanName("x".repeat(80))).toHaveLength(24);
  });

  it("skips rows it can't trust", () => {
    expect(toPanels([{ id: "a", name: "<i>", strokes: [dot] }, { id: "b", strokes: "x" }, null, { strokes: [dot] }])).toEqual([{ id: "a", name: "i", strokes: [dot], look: PLAIN, hearts: 0 }]);
    expect(toPanels([{ id: "a", strokes: [dot], hearts: 4 }, { id: "b", strokes: [dot], hearts: "x" }]).map((p) => p.hearts)).toEqual([4, 0]);
    expect(toPanels({ message: "no" })).toEqual([]);
  });

  it("replays short panels at their own pace and long ones in time", () => {
    expect(replayTimes([dot])).toEqual([70]);
    const long = replayTimes(Array(100).fill({ c: 0, w: 0, p: [0, 0, 400, 300] }));
    expect(long.reduce((a, b) => a + b, 0)).toBeCloseTo(4500);
  });

  it("draws dots, lines and curves", () => {
    expect(toPath([1, 2])).toBe("M1 2h.01");
    expect(toPath([1, 2, 3, 4])).toBe("M1 2L3 4");
    expect(toPath([0, 0, 10, 0, 20, 10])).toBe("M0 0Q10 0 15 5L20 10");
  });

  it("takes one stamp, and only places from the lists", () => {
    const ok = (look: unknown, strokes: unknown[] = [dot]) => Post.safeParse({ strokes, look }).success;
    expect(ok({ paper: PAPERS.length - 1, back: BACKDROPS.length - 1, finish: FINISHES.length - 1, stamp: STAMPS.length - 1 })).toBe(true);
    expect(ok({ ...PLAIN, stamp: [1, 2] })).toBe(false);
    expect(ok({ ...PLAIN, stamp: STAMPS.length })).toBe(false);
    expect(ok({ ...PLAIN, paper: "red" })).toBe(false);
    expect(ok({ ...PLAIN, more: 1 })).toBe(false);
    // a stamp alone is a panel; paper alone isn't
    expect(ok({ ...PLAIN, stamp: 1 }, [])).toBe(true);
    expect(ok({ ...PLAIN, paper: 3 }, [])).toBe(false);
  });

  it("keeps every stamp in the top right corner", () => {
    for (const s of STAMPS.slice(1)) {
      const strokes = s.make(...STAMP_AT);
      expect(Post.safeParse({ strokes }).success, s.name).toBe(true);
      for (const k of strokes) k.p.forEach((n, i) => expect(i % 2 ? n >= 4 && n <= H / 2 : n >= W / 2 && n <= W - 4, `${s.name} ${n}`).toBe(true));
    }
  });

  it("draws every combination without a gap in the file", () => {
    expect(circle(10, 10, 10, 10).every(Number.isFinite)).toBe(true);
    const lines = LINES.flatMap((_, s) => EFFECTS.map((__, e) => ({ c: 0, w: 1, s, e, f: 1 as const, p: box(10, 10, 90, 60) })));
    PAPERS.forEach((_, paper) =>
      BACKDROPS.forEach((__, back) => {
        const svg = toSvg({ strokes: lines, look: { paper, back, finish: back % FINISHES.length, stamp: 1 + (back % (STAMPS.length - 1)) } });
        expect(svg).not.toMatch(/NaN|undefined|Infinity| id=/);
        expect(svg.length).toBeLessThan(60_000);
      }),
    );
  });

  it("slows down anyone in a hurry, and compares secrets whole", () => {
    const ok = limiter(2, 1000);
    expect([ok("a", 0), ok("a", 1), ok("a", 2), ok("b", 2), ok("a", 1500)]).toEqual([true, true, false, true, true]);
    expect(sameSecret("abc", "abc")).toBe(true);
    expect(sameSecret("abc", "abcd")).toBe(false);
  });
});
