import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import projectsData from "@/data/projects.json";
import { WEB_VISUALS } from "@/components/projects/web-visuals";

// The "What I built" pictures for the Web Apps projects My Postcards and IAAF 2026. They are
// illustrations, so the rule is the owner's: show only what the project's entry in projects.json
// says. Every number a picture shows must come from its own project's entry; everything else is a
// generic placeholder.

const SLUGS = ["mypostcards", "iaaf-2026"] as const;
// The id prefix each project's pictures carry (iaaf-2026 uses the shorter "iaaf-").
const PREFIX: Record<(typeof SLUGS)[number], string> = { mypostcards: "mypostcards-", "iaaf-2026": "iaaf-" };
const TSX_PATH = join(process.cwd(), "src/components/projects/web-visuals.tsx");
const CSS_PATH = join(process.cwd(), "src/components/projects/web-visuals.css");
const tsx = readFileSync(TSX_PATH, "utf8");
const css = readFileSync(CSS_PATH, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); // without its comments

/** Numbers as they are written: 2,753 and 0.27 are one number each, 20-45 is two. */
const NUMBER = /\d+(?:[.,]\d+)*/g;
const numbersIn = (text: string) => text.match(NUMBER) ?? [];

/** Section markers in the source: `// ── <name> ───…`. Before the first one, and `shared`/`registry`, hold no facts. */
const MARKER = /^\/\/ ── ([a-z0-9-]+) ─+$/gm;
const markers = [...tsx.matchAll(MARKER)].map((m) => ({ name: m[1], pos: m.index ?? 0 }));
const sectionAt = (pos: number) => markers.filter((m) => m.pos <= pos).at(-1)?.name ?? "shared";

// Styling and timing, not facts: class names (`className`, `…Class`, `…_CLASSES`), inline styles,
// and the timing helpers `at()` / `vars()` (delays, durations, distances).
const STYLE_ATTR = /^(className|style|key)$|Class(Name)?$/;
const STYLE_NAME = /^(className|style)$|Class(es)?$|CLASS(ES)?$/;
const TIMING_CALLS = new Set(["at", "vars"]);

function isStyling(node: ts.Node): boolean {
  if (ts.isImportDeclaration(node)) return true;
  if (ts.isJsxAttribute(node)) return STYLE_ATTR.test(node.name.getText());
  if (ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node)) return STYLE_NAME.test(node.name.getText());
  if (ts.isCallExpression(node)) return ts.isIdentifier(node.expression) && TIMING_CALLS.has(node.expression.text);
  return false;
}

type Text = { section: string; text: string; numeric: boolean };

/** Every piece of text the source could show (string literals, JSX text, numeric literals), by section. */
function sourceTexts(): Text[] {
  const file = ts.createSourceFile("web-visuals.tsx", tsx, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out: Text[] = [];
  const visit = (node: ts.Node) => {
    if (isStyling(node)) return;
    const section = sectionAt(node.getStart(file));
    if (ts.isJsxText(node) || ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      out.push({ section, text: node.text, numeric: false });
    } else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      out.push({ section, text: node.text, numeric: false });
    } else if (ts.isNumericLiteral(node)) {
      out.push({ section, text: node.text, numeric: true });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return out;
}

const entryOf = (slug: string) => projectsData.projects.find((p) => p.slug === slug);

describe("web app project pictures", () => {
  it("names every picture after its project", () => {
    const ids = Object.keys(WEB_VISUALS);
    expect(ids.length).toBeGreaterThanOrEqual(SLUGS.length * 2);
    for (const id of ids) {
      expect(id, id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(SLUGS.filter((s) => id.startsWith(PREFIX[s])).length === 1, id).toBe(true);
      expect(typeof WEB_VISUALS[id], id).toBe("function");
    }
    for (const slug of SLUGS) {
      expect(entryOf(slug), slug).toBeDefined();
      const count = ids.filter((id) => id.startsWith(PREFIX[slug])).length;
      expect(count, slug).toBeGreaterThanOrEqual(2);
      expect(count, slug).toBeLessThanOrEqual(3);
    }
  });

  it("labels every picture as an illustration", () => {
    const pictures = Object.values(WEB_VISUALS).length;
    expect(tsx.match(/<Illustration \/>/g)).toHaveLength(pictures);
  });

  it("has one source section per project", () => {
    expect(markers.map((m) => m.name)).toEqual(["shared", ...SLUGS, "registry"]);
  });

  it("shows only numbers that are in that project's entry", () => {
    const texts = sourceTexts();
    expect(texts.length).toBeGreaterThan(50);
    const offenders: string[] = [];
    for (const { section, text, numeric } of texts) {
      const found = numbersIn(text);
      if (found.length === 0) continue;
      if (section === "shared" || section === "registry") {
        // Shared helpers hold no facts. Code numbers there (an index, a length) are not shown.
        if (!numeric) offenders.push(`${section}: "${text}"`);
        continue;
      }
      const known = new Set(numbersIn(JSON.stringify(entryOf(section))));
      for (const n of found) if (!known.has(n)) offenders.push(`${section}: ${n} in "${text}"`);
    }
    expect(offenders).toEqual([]);
  });

  it("shows only names from that project's entry for the tools it draws", () => {
    // The tool logos each section draws must be tools its project uses.
    const tools: Record<string, string[]> = {};
    for (const m of tsx.matchAll(/<Logo tool="([^"]+)"/g)) {
      const section = sectionAt(m.index ?? 0);
      (tools[section] ??= []).push(m[1]);
    }
    for (const [section, names] of Object.entries(tools)) {
      const entry = JSON.stringify(entryOf(section)).toLowerCase();
      for (const name of names) expect(entry, `${section}: ${name}`).toContain(name.split(" ")[0].toLowerCase());
    }
  });

  it("animates only classes the stylesheet defines, one animation per element", () => {
    const used = new Set(tsx.match(/\bpvw-[a-z]+(?:-[a-z]+)*\b/g) ?? []);
    expect(used.size).toBeGreaterThan(5);
    for (const cls of used) expect(css, cls).toMatch(new RegExp(`\\.${cls}(?![\\w-])`));
    // Every class and keyframe in the stylesheet carries the pvw- prefix.
    for (const m of css.matchAll(/\.([a-z][\w-]*)/g)) expect(m[1], m[1]).toMatch(/^(pvw-|ph$)/);
    for (const m of css.matchAll(/@keyframes ([\w-]+)/g)) expect(m[1]).toMatch(/^pvw-/);
    // An element carries one pvw- class (a second would replace the first's animation), and no
    // Tailwind transform class, which an animated transform would override.
    for (const m of tsx.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
      const cls = m[1] ?? m[2];
      const pvw = cls.match(/\bpvw-[a-z-]+/g) ?? [];
      expect(pvw.length, cls).toBeLessThanOrEqual(1);
      if (pvw.length) expect(cls, cls).not.toMatch(/(?:^|\s)-?(?:translate|scale|rotate|skew)-/);
    }
  });

  it("plays once, from transform and opacity only, and never under reduced motion", () => {
    const keyframes = [...css.matchAll(/@keyframes (pvw-[\w-]+) \{([\s\S]*?)\n\}/g)];
    expect(keyframes.length).toBeGreaterThan(5);
    for (const [, name, body] of keyframes) {
      const props = [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
      expect(props.length, name).toBeGreaterThan(0);
      for (const p of props) expect(["transform", "opacity"], `${name}: ${p}`).toContain(p);
    }
    // Animations run only while the picture plays, and end.
    for (const m of css.matchAll(/([^{}]+)\{[^{}]*\banimation:([^;]+);/g)) {
      if (m[2].trim() === "none !important") continue; // the reduced-motion switch, checked below
      expect(m[1].trim()).toMatch(/^\.ph\[data-play="true"\] \.pvw-[a-z-]+$/);
      expect(m[2], m[1]).toMatch(/^ pvw-[a-z-]+ var\(--t, [\d.]+s\) var\(--d, 0s\) .+ both$/);
    }
    expect(css).not.toMatch(/\binfinite\b/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.ph \[class\*="pvw-"\] \{\s*animation: none !important;/);
  });
});
