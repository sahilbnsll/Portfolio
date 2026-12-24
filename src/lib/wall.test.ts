import { describe, expect, it } from "vitest";
import { limiter, sameSecret } from "./request";
import { cleanName, H, Post, SPOTS, STAMPS, toPanels, toPath, W } from "./wall";

const dot = { c: 0, w: 0, p: [10, 10] };

describe("the drawing wall", () => {
  it("takes strokes and nothing else", () => {
    const ok = (strokes: unknown, more = {}) => Post.safeParse({ name: "A", strokes, ...more }).success;
    expect(ok([dot])).toBe(true);
    expect(ok([])).toBe(false);
    expect(ok([{ ...dot, p: [1, 2, 3] }])).toBe(false);
    expect(ok([{ ...dot, p: [1, 9999] }])).toBe(false);
    expect(ok([{ ...dot, p: [1.5, 2] }])).toBe(false);
    expect(ok([{ ...dot, c: 9 }])).toBe(false);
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
    expect(toPanels([{ id: "a", name: "<i>", strokes: [dot] }, { id: "b", strokes: "x" }, null, { strokes: [dot] }])).toEqual([{ id: "a", name: "i", strokes: [dot] }]);
    expect(toPanels({ message: "no" })).toEqual([]);
  });

  it("draws dots, lines and curves", () => {
    expect(toPath([1, 2])).toBe("M1 2h.01");
    expect(toPath([1, 2, 3, 4])).toBe("M1 2L3 4");
    expect(toPath([0, 0, 10, 0, 20, 10])).toBe("M0 0Q10 0 15 5L20 10");
  });

  it("only offers stamps that can be posted, inside the frame", () => {
    for (const s of STAMPS)
      for (const [x, y] of SPOTS) {
        const strokes = s.make(x, y);
        expect(Post.safeParse({ strokes }).success, s.id).toBe(true);
        for (const k of strokes) k.p.forEach((n, i) => expect(n >= 0 && n <= (i % 2 ? H : W), `${s.id} ${n}`).toBe(true));
      }
  });

  it("slows down anyone in a hurry, and compares secrets whole", () => {
    const ok = limiter(2, 1000);
    expect([ok("a", 0), ok("a", 1), ok("a", 2), ok("b", 2), ok("a", 1500)]).toEqual([true, true, false, true, true]);
    expect(sameSecret("abc", "abc")).toBe(true);
    expect(sameSecret("abc", "abcd")).toBe(false);
  });
});
