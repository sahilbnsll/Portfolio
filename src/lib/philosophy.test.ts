import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRINCIPLES } from "@/data/philosophy";
import { VISUALS } from "@/components/philosophy/visuals";

describe("engineering philosophy", () => {
  it("has four principles with unique ids, a title and a sentence each", () => {
    expect(PRINCIPLES).toHaveLength(4);
    expect(new Set(PRINCIPLES.map((p) => p.id)).size).toBe(4);
    for (const p of PRINCIPLES) {
      expect(p.title.length, p.id).toBeGreaterThan(5);
      expect(p.body.length, p.id).toBeGreaterThan(30);
    }
  });

  it("keeps the owner's words", () => {
    expect(PRINCIPLES.map((p) => p.title)).toEqual([
      "Stateless by Default",
      "Design for Failure",
      "Observability > Monitoring",
      "IaC or It Didn't Happen",
    ]);
  });

  it("gives every principle a picture, and no picture without a principle", () => {
    expect(Object.keys(VISUALS).sort()).toEqual(PRINCIPLES.map((p) => p.id).sort());
    for (const id of Object.keys(VISUALS)) expect(typeof VISUALS[id as keyof typeof VISUALS]).toBe("function");
  });

  it("uses the terminal colour token that exists (bg-term), not one that Tailwind does not generate", () => {
    // `term.DEFAULT` is the background, so the class is `bg-term`; `bg-term-bg` compiles to nothing and leaves the block transparent.
    const tsx = readFileSync(join(process.cwd(), "src/components/philosophy/visuals.tsx"), "utf8");
    expect(tsx).toMatch(/\bbg-term\b/);
    expect(tsx).not.toMatch(/\b(bg|text|border)-term-bg\b/);
  });
  it("only animates the classes that the stylesheet defines, and only from compositor properties", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    // The philosophy pictures and the JSM project pictures share one stylesheet block and one set of rules.
    const tsx = ["src/components/philosophy/visuals.tsx", "src/components/projects/jsm-visuals.tsx"]
      .map((f) => readFileSync(join(process.cwd(), f), "utf8"))
      .join(" ");
    const used = new Set([...tsx.matchAll(/\bph-[a-z]+\b/g)].map((m) => m[0]));
    expect(used.size).toBeGreaterThan(5);
    for (const cls of used) expect(css, cls).toContain(`.${cls}`);
    // The keyframes may change transform and opacity only (no filters, no layout properties).
    for (const block of css.matchAll(/@keyframes ph-[a-z]+ \{([\s\S]*?)\n\}/g)) {
      expect(block[1], "keyframes").not.toMatch(/\b(filter|width|height|top|left|margin|box-shadow|background)\b/);
    }
  });
});
