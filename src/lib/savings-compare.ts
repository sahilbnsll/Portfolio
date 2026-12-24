import { LINES, type Estimate, type LeverId, type LineId, type Lines } from "./savings";

/*
 * Two bills side by side: what the finished steps were expected to save, what the lines they touch
 * really did, and what crept up meanwhile. A bill can't say why a line moved, so steps that share a
 * line are judged together, never one by one.
 */

/** What is kept of the older bill: small enough for a share link. */
export type Before = {
  lines: Lines;
  source: string;
  /** steps ticked off before the newer bill came in, with the saving they promised */
  done: Partial<Record<LeverId, [low: number, high: number]>>;
};

/** Which lines of the bill a step takes money out of. Commitments also move money into their own line. */
const TOUCHES: Record<LeverId, LineId[]> = {
  cleanup: ["ec2", "ebs", "network"],
  extended: ["db", "other"],
  schedule: ["ec2", "fargate", "db"],
  rightsizing: ["ec2", "fargate", "lambda", "db"],
  graviton: ["ec2", "fargate", "lambda", "db"],
  spot: ["ec2", "fargate"],
  commitments: ["ec2", "fargate", "lambda", "db", "committed"],
  gp3: ["ebs"],
  s3: ["s3"],
  endpoints: ["nat"],
  logs: ["logs"],
};

export const keepBefore = (lines: Lines, source: string, e: Estimate): Before => ({
  lines,
  source,
  done: Object.fromEntries(e.levers.filter((l) => l.status === "done").map((l) => [l.id, [Math.round(l.low), Math.round(l.high)]])),
});

/** A change under 5% or $20 is months being different lengths, not news. */
const isNews = (was: number, diff: number) => Math.abs(diff) >= Math.max(20, was * 0.05);

export function compare(before: Before, now: Lines) {
  const rows = LINES.map((l) => ({ id: l.id, label: l.label, was: before.lines[l.id], now: now[l.id], diff: now[l.id] - before.lines[l.id] })).filter(
    (r) => r.was > 0 || r.now > 0,
  );
  const was = rows.reduce((s, r) => s + r.was, 0);
  const total = rows.reduce((s, r) => s + r.now, 0);
  const steps = Object.keys(before.done) as LeverId[];
  const lines = LINES.filter((l) => steps.some((s) => TOUCHES[s].includes(l.id)));
  const promised = steps.reduce<[number, number]>((s, id) => [s[0] + before.done[id]![0], s[1] + before.done[id]![1]], [0, 0]);
  return {
    rows,
    was,
    now: total,
    diff: total - was,
    done: steps.length
      ? {
          steps,
          low: promised[0],
          high: promised[1],
          /** how much less those lines cost now; negative when they went up */
          saved: lines.reduce((s, l) => s + before.lines[l.id] - now[l.id], 0),
          lines: lines.map((l) => l.label),
        }
      : null,
    crept: rows.filter((r) => r.diff > 0 && isNews(r.was, r.diff)).sort((a, b) => b.diff - a.diff),
  };
}
export type Comparison = ReturnType<typeof compare>;
