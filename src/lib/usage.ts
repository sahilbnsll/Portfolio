import type { CountEvent } from "@/lib/count";

/** One day's total of one event, as the database keeps it. */
export type Tally = { day: string; event: string; n: number };
export type Trend = { now: number; before: number; days: number[] };

/** What each event is called on /desk, in the order a visitor would do them. */
export const USAGE: { title: string; events: [CountEvent, string][] }[] = [
  {
    title: "Hiring and hello",
    events: [
      ["recruiter-view", "Switched to recruiter mode"],
      ["job-match", "Compared a job description"],
      ["resume-download", "Downloaded the résumé"],
      ["booking-open", "Opened the booking calendar"],
      ["booking", "Booked a call"],
      ["letter-sent", "Sent a letter"],
      ["email-click", "Clicked your email address"],
    ],
  },
  {
    title: "Tools",
    events: [
      ["savings-import", "Imported an AWS bill"],
      ["savings-compare", "Compared two bills"],
      ["savings-share", "Shared a savings plan"],
      ["savings-send", "Sent you a savings plan"],
      ["plan-check", "Checked a Terraform plan"],
      ["break-it", "Broke the system"],
      ["oncall-start", "Answered the page"],
      ["oncall-end", "Finished the incident"],
    ],
  },
  {
    title: "Around the site",
    events: [
      ["chat-ask", "Asked the assistant"],
      ["chat-good", "Marked an answer helpful"],
      ["chat-bad", "Marked an answer unhelpful"],
      ["search-open", "Opened search"],
      ["terminal-open", "Opened the terminal"],
      ["share", "Shared a page"],
      ["wall-post", "Sent a drawing"],
    ],
  },
];

const DAY = 86_400_000;
export const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Each event over the last `span` days, day by day, with the total of the `span` days before. */
export function trends(rows: Tally[], span: number, today = Date.now()): Record<string, Trend> {
  const out: Record<string, Trend> = {};
  const end = Date.parse(isoDay(today));
  for (const r of rows) {
    const ago = Math.round((end - Date.parse(r.day)) / DAY);
    // the database's day can be a few hours ahead of the server's
    if (!Number.isFinite(ago) || ago < -1 || ago >= span * 2) continue;
    const t = (out[r.event] ??= { now: 0, before: 0, days: Array(span).fill(0) });
    if (ago >= span) t.before += r.n;
    else {
      t.now += r.n;
      t.days[span - 1 - Math.max(0, ago)] += r.n;
    }
  }
  return out;
}

/** "+20%", "−5%", "new", or nothing when there is nothing to compare. */
export function change(now: number, before: number): string {
  if (!before) return now ? "new" : "";
  const pct = Math.round(((now - before) / before) * 100);
  return pct === 0 ? "same" : `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`;
}

const RANKS = ["D", "C", "B", "A", "S"] as const;
/** What share of on-call players finished below this rank; null until ten have played. */
export function beaten(totals: Record<string, number>, grade: string): { pct: number; players: number } | null {
  const at = RANKS.indexOf(grade as (typeof RANKS)[number]);
  const of = RANKS.map((r) => Number(totals[`oncall-rank-${r}`]) || 0);
  const players = of.reduce((a, b) => a + b, 0);
  if (at < 0 || players < 10) return null;
  return { pct: Math.round((of.slice(0, at).reduce((a, b) => a + b, 0) / players) * 100), players };
}
