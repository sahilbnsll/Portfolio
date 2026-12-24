import {
  clamp,
  DEFAULT_SETUP,
  emptyLines,
  EXAMPLES,
  isRegion,
  LINES,
  MAX_USD,
  mid,
  money,
  range,
  year,
  type Counts,
  type Estimate,
  type Facts,
  type LeverId,
  type Lines,
  type Phase,
  type RegionId,
  type Setup,
  type Status,
} from "./savings";
import type { Before } from "./savings-compare";
import { PLAYBOOK } from "./savings-playbook";

/** Everything the estimator remembers: what goes into the browser's storage and into a share link. */
export type Plan = {
  lines: Lines;
  setup: Setup;
  counts: Counts;
  facts: Facts;
  status: Partial<Record<LeverId, Status>>;
  /** where the numbers came from, e.g. "Example: SaaS on containers" or "November 2026" */
  source: string;
  region?: RegionId;
  /** the bill before this one, to compare with */
  before?: Before;
};

export const examplePlan = (id: string): Plan => {
  const e = EXAMPLES.find((x) => x.id === id) ?? EXAMPLES[0];
  return { lines: e.lines, setup: e.setup, counts: e.counts, facts: {}, status: {}, source: `Example: ${e.label}` };
};

const num = (v: unknown, hi: number) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, 0, hi) : undefined);
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** A plan from untrusted JSON (a share link, or storage from an older version): only known keys, only sane numbers. */
export function readPlan(raw: unknown): Plan | null {
  const o = obj(raw);
  const l = obj(o.lines);
  const lines = emptyLines();
  for (const { id } of LINES) lines[id] = num(l[id], MAX_USD) ?? 0;
  if (!LINES.some(({ id }) => lines[id] > 0)) return null;
  const s = obj(o.setup);
  const flex = num(s.flex, 100) ?? DEFAULT_SETUP.flex;
  const c = obj(o.counts);
  const f = obj(o.facts);
  const a = obj(f.arm);
  const st = obj(o.status);
  const b = obj(o.before);
  const bl = obj(b.lines);
  const bd = obj(b.done);
  const was = emptyLines();
  for (const { id } of LINES) was[id] = num(bl[id], MAX_USD) ?? 0;
  const name = (v: unknown) => (typeof v === "string" ? v.replace(/[^\p{L}\p{N} :,.'&()-]/gu, "").slice(0, 60) : "");
  const pair = (v: unknown): [number, number] | null => (Array.isArray(v) && num(v[0], MAX_USD) !== undefined && num(v[1], MAX_USD) !== undefined ? [num(v[0], MAX_USD)!, num(v[1], MAX_USD)!] : null);
  const drop = <T extends object>(x: T) =>
    Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined)) as T;
  const arm = drop({ ec2: num(a.ec2, 1), fargate: num(a.fargate, 1), db: num(a.db, 1) });
  return {
    lines,
    setup: {
      nonProd: num(s.nonProd, 100) ?? DEFAULT_SETUP.nonProd,
      flex,
      steady: Math.min(num(s.steady, 100) ?? DEFAULT_SETUP.steady, 100 - flex),
    },
    counts: drop({
      gp2Gb: num(c.gp2Gb, 1e9),
      unattachedGb: num(c.unattachedGb, 1e9),
      idleIps: num(c.idleIps, 1e6),
      natS3Gb: num(c.natS3Gb, 1e9),
      eksExtended: num(c.eksExtended, 1e4),
    }),
    facts: drop({
      rdsExtendedUsd: num(f.rdsExtendedUsd, MAX_USD),
      spot: num(f.spot, 1),
      arm: Object.keys(arm).length ? arm : undefined,
    }),
    status: Object.fromEntries(
      (Object.keys(PLAYBOOK) as LeverId[])
        .filter((id) => st[id] === "skip" || st[id] === "done")
        .map((id) => [id, st[id]]),
    ),
    source: name(o.source),
    ...(isRegion(o.region) && { region: o.region }),
    ...(LINES.some(({ id }) => was[id] > 0) && {
      before: {
        lines: was,
        source: name(b.source),
        done: Object.fromEntries((Object.keys(PLAYBOOK) as LeverId[]).flatMap((id) => (pair(bd[id]) ? [[id, pair(bd[id])!]] : []))),
      },
    }),
  };
}

/** The plan packed for a URL fragment. A fragment never leaves the browser: servers don't see it. */
export function encodePlan(p: Plan): string {
  const lines = Object.fromEntries(Object.entries(p.lines).filter(([, v]) => v > 0));
  const bytes = new TextEncoder().encode(JSON.stringify({ ...p, lines }));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodePlan(s: string): Plan | null {
  try {
    if (s.length > 6000) return null;
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return readPlan(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))));
  } catch {
    return null;
  }
}

/** Steps worth doing, biggest first, with what is already in place left out. */
export const ranked = (e: Estimate) =>
  e.levers.filter((l) => l.status !== "skip" && l.high >= 0.5).sort((a, b) => mid(b) - mid(a));

/** The same steps in the order to do them: by when, biggest first, with commitments always last. */
export const inPhase = (e: Estimate, phase: Phase) => {
  const own = ranked(e).filter((l) => l.phase === phase);
  return [...own.filter((l) => l.id !== "commitments"), ...own.filter((l) => l.id === "commitments")];
};

export const WHEN = { week: "This week", month: "This month", quarter: "This quarter" } as const;

/** The first twelve months together, as steps land one after another. */
export function firstYear(e: Estimate) {
  const y = year(e);
  return { low: y.reduce((s, m) => s + m.low, 0), high: y.reduce((s, m) => s + m.high, 0) };
}

/** The plan as Markdown, for a ticket, a pull request or a chat message. */
export function toMarkdown(e: Estimate, source: string, url: string): string {
  const y = firstYear(e);
  return [
    "# AWS savings plan",
    "",
    `**Bill:** ${money(e.bill)} a month${source ? ` (${source})` : ""}`,
    `**Could save:** ${range(e.low, e.high)} a month (${Math.round(e.lowPct)}–${Math.round(e.highPct)}%), ${range(y.low, y.high)} in the first year`,
    ...(e.doneHigh > 0 ? [`**Done so far:** ${range(e.doneLow, e.doneHigh)} a month`] : []),
    "",
    ...(["week", "month", "quarter"] as const).flatMap((ph) => {
      const own = inPhase(e, ph);
      if (!own.length) return [];
      return [
        `## ${WHEN[ph]}`,
        "",
        ...own.flatMap((l) => [
          `- [${l.status === "done" ? "x" : " "}] **${l.label}**: ${range(l.low, l.high)} a month. ${l.effort}. ${l.risk}.`,
          `  - ${l.basis === "measured" ? "Counted" : l.basis === "part" ? "Partly counted" : "Assumed"}: ${l.assumption}`,
          `  - Watch out: ${PLAYBOOK[l.id].watch}`,
        ]),
        "",
      ];
    }),
    `An estimate from list prices and typical ranges, not a quote. Made with ${url}`,
  ].join("\n");
}

/** The plan as CSV, for a spreadsheet. */
export function toCsv(e: Estimate): string {
  const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  return [
    ["Step", "When", "Low (USD a month)", "High (USD a month)", "Effort", "Risk", "Basis", "Assumption", "Status"],
    ...e.levers.map((l) => [
      l.label,
      WHEN[l.phase],
      Math.round(l.low),
      Math.round(l.high),
      l.effort,
      l.risk,
      l.high < 0.5 ? "" : l.basis === "measured" ? "Counted" : l.basis === "part" ? "Partly counted" : "Assumed",
      l.assumption,
      l.status === "skip" ? "Already in place" : l.status === "done" ? "Done" : "To do",
    ]),
  ]
    .map((r) => r.map(q).join(","))
    .join("\r\n");
}

/** The opening of a letter about this plan. */
export function toNote(e: Estimate): string {
  const top = ranked(e)
    .filter((l) => l.status !== "done")
    .slice(0, 4);
  return [
    `Our AWS bill is about ${money(e.bill)} a month. Your estimator says ${range(e.low, e.high)} of it could go, mostly from:`,
    ...top.map((l) => `- ${l.label} (${range(l.low, l.high)} a month)`),
    "",
    "Could you take a look?",
  ].join("\n");
}
