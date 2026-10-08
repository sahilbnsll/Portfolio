import { describe, expect, it } from "vitest";
import data from "@/data/projects.json";
import { easeOutCubic, formatCount, parseMetric, parseShift, splitParen, type Metric } from "./metrics";

type Value = Extract<Metric, { kind: "value" }>;
type Shifted = Extract<Metric, { kind: "shift" }>;

const value = (s: string) => {
  const m = parseMetric(s);
  expect(m.kind).toBe("value");
  return m as Value;
};
const shift = (s: string) => {
  const m = parseMetric(s);
  expect(m.kind).toBe("shift");
  return m as Shifted;
};
const shown = (m: Value) => `${m.figure.prefix}${m.figure.num}${m.figure.suffix}${m.figure.unit}`;

// Every metric string on the site: the header metrics and the results lists.
const ALL = [
  ...new Set(
    data.projects.flatMap((p) => [
      ...((p as { metrics?: string[] }).metrics ?? []),
      ...((p.detail as { results?: string[] } | undefined)?.results ?? []),
    ]),
  ),
];

describe("parseMetric: values", () => {
  it("keeps the headline number exactly as written, with its prefix and suffix", () => {
    expect(shown(value("99.99% platform availability"))).toBe("99.99%");
    expect(shown(value("$40k/year AWS cost reduction"))).toBe("$40k/year");
    expect(shown(value("500+ merchants served"))).toBe("500+");
    expect(shown(value("1,000+ users migrated"))).toBe("1,000+");
    expect(shown(value("30% faster deployments"))).toBe("30%");
    expect(shown(value("40% lower MTTR"))).toBe("40%");
  });

  it("splits figure, figure-sized suffix and small unit", () => {
    const m = value("$40k/year AWS cost reduction");
    expect(m.figure).toMatchObject({ prefix: "$", num: "40", value: 40, suffix: "k", unit: "/year", countable: true });
    expect(m.label).toBe("AWS cost reduction");
    const k = value("1,000+ users migrated");
    expect(k.figure).toMatchObject({ num: "1,000", value: 1000, grouped: true, suffix: "+", decimals: 0 });
    expect(k.label).toBe("users migrated");
    expect(value("99.99% platform availability").figure).toMatchObject({ value: 99.99, decimals: 2, suffix: "%" });
  });

  it("turns an embedded bound into the figure, drops the dangling preposition, and does not count it", () => {
    const m = value("Automated tenant provisioning in <5 minutes");
    expect(m.figure).toMatchObject({ prefix: "<", num: "5", unit: " minutes", countable: false });
    expect(m.label).toBe("Automated tenant provisioning");
  });

  it("prefers a strong figure (%, $, +, k) over a leading count and keeps the other clauses as extras", () => {
    const m = value("9 skills, -73% always-on context (2,753 -> 742 tokens)");
    expect(shown(m)).toBe("-73%");
    expect(m.label).toBe("always-on context");
    expect(m.extras).toEqual(["9 skills"]);
    expect(m.note).toEqual({ text: "2,753 -> 742 tokens", shift: { from: "2,753", to: "742 tokens" } });
    expect(m.percent).toBe(73);

    const c = value("148/148 structure checks, 100% routing coverage");
    expect(shown(c)).toBe("100%");
    expect(c.extras).toEqual(["148/148 structure checks"]);
  });

  it("falls back to a clause-leading count", () => {
    const m = value("52 Typst templates, 5 export formats");
    expect(shown(m)).toBe("52");
    expect(m.label).toBe("Typst templates");
    expect(m.extras).toEqual(["5 export formats"]);
    expect(m.percent).toBeNull();
  });

  it("reads a ratio as a number with a unit", () => {
    const m = value("148/148 structure checks");
    expect(m.figure).toMatchObject({ num: "148", unit: "/148", countable: true });
    expect(m.label).toBe("structure checks");
  });

  it("treats a leading 'Zero' as a word figure that never counts", () => {
    const m = value("Zero-downtime cutover");
    expect(m.figure).toMatchObject({ num: "Zero", value: null, countable: false });
    expect(m.label).toBe("downtime cutover");
    expect(value("Zero dependencies").label).toBe("dependencies");
  });

  it("keeps a hyphenated unit and a parenthetical note", () => {
    const m = value("5-API orchestration (Discord, Drive, LinkedIn, Supabase, LLM)");
    expect(m.figure).toMatchObject({ num: "5", unit: "-API" });
    expect(m.label).toBe("orchestration");
    expect(m.note).toEqual({ text: "Discord, Drive, LinkedIn, Supabase, LLM", shift: null });
  });

  it("gives a meter only to percentages, capped at 100", () => {
    expect(value("99.99% platform availability").percent).toBe(99.99);
    expect(value("500+ merchants served").percent).toBeNull();
    expect(value("250% more throughput").percent).toBe(100);
  });
});

describe("parseMetric: shifts", () => {
  it("parses A -> B and A → B with the label after", () => {
    expect(shift("30 min -> <60 sec tailoring")).toMatchObject({ from: "30 min", to: "<60 sec", label: "tailoring" });
    expect(shift("Minutes → sub-100ms queries")).toMatchObject({ from: "Minutes", to: "sub-100ms", label: "queries" });
    expect(shift("Hours → seconds per content cycle")).toMatchObject({ from: "Hours", to: "seconds", label: "per content cycle" });
  });

  it("takes a 'Label:' prefix as the label", () => {
    expect(shift("Releases: weekly → daily")).toMatchObject({ from: "weekly", to: "daily", label: "Releases" });
  });

  it("reads 'X to Y' only between time words", () => {
    expect(shift("Hours to seconds per content cycle")).toMatchObject({ from: "Hours", to: "seconds", label: "per content cycle" });
    expect(parseMetric("Published to npm with GitHub Actions OIDC provenance").kind).toBe("text");
    expect(parseShift("Migrated to Terraform")).toBeNull();
  });

  it("does not treat an arrow inside a parenthetical as the shift", () => {
    expect(parseMetric("9 skills, -73% always-on context (2,753 -> 742 tokens)").kind).toBe("value");
  });
});

describe("parseMetric: text", () => {
  it("keeps strings without a headline number as text", () => {
    for (const s of ["Prometheus + Grafana", "Unified SLIs", "Installable PWA", "BYOK across 4 providers + 5 system fallbacks"]) {
      expect(parseMetric(s)).toMatchObject({ kind: "text", text: s, note: null });
    }
  });

  it("moves a trailing parenthetical to the note", () => {
    expect(parseMetric("Deterministic ATS scoring (no AI call, <50ms)")).toMatchObject({
      kind: "text",
      text: "Deterministic ATS scoring",
      note: { text: "no AI call, <50ms", shift: null },
    });
  });

  it("only splits a parenthetical at the end", () => {
    expect(splitParen("A (b) c")).toEqual({ main: "A (b) c", paren: null });
    expect(splitParen("(only)")).toEqual({ main: "(only)", paren: null });
  });
});

describe("parseMetric over every real metric string", () => {
  it("has strings to check", () => {
    expect(ALL.length).toBeGreaterThan(30);
  });

  it.each(ALL)("%s: invents nothing (every visible part is in the original)", (s) => {
    const m = parseMetric(s);
    expect(m.source).toBe(s);
    const parts =
      m.kind === "value"
        ? [m.figure.prefix + m.figure.num + m.figure.suffix, m.figure.unit.trim(), m.label, ...m.extras]
        : m.kind === "shift"
          ? [m.from, m.to, m.label]
          : [m.text];
    if (m.note) parts.push(m.note.text, ...(m.note.shift ? [m.note.shift.from, m.note.shift.to] : []));
    const lower = s.toLowerCase();
    for (const part of parts.filter(Boolean)) {
      for (const word of part.toLowerCase().split(/\s+/)) expect(lower).toContain(word);
    }
  });

  it.each(ALL.filter((s) => parseMetric(s).kind === "value"))("%s: the count-up lands on the exact original number", (s) => {
    const { figure } = value(s);
    if (figure.value === null) return;
    expect(formatCount(figure.value, figure)).toBe(figure.num);
    expect(formatCount(0, figure)).toBe(figure.decimals ? `0.${"0".repeat(figure.decimals)}` : "0");
  });
});

describe("formatCount", () => {
  it("keeps decimals and thousands separators", () => {
    expect(formatCount(1000, { decimals: 0, grouped: true })).toBe("1,000");
    expect(formatCount(1234567.5, { decimals: 1, grouped: true })).toBe("1,234,567.5");
    expect(formatCount(99.99, { decimals: 2, grouped: false })).toBe("99.99");
    expect(formatCount(42.4, { decimals: 0, grouped: false })).toBe("42");
    expect(formatCount(-3, { decimals: 0, grouped: false })).toBe("0");
  });

  it("eases out from 0 to 1", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
    expect(easeOutCubic(2)).toBe(1);
  });
});
