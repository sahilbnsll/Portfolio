/** What an uptime promise allows, and what breaking it costs. Pure. */

export const TARGETS = [99, 99.5, 99.9, 99.95, 99.99, 99.999] as const;
export const PERIODS = [
  { id: "day", name: "A day", seconds: 86_400 },
  { id: "week", name: "A week", seconds: 604_800 },
  { id: "month", name: "A month", seconds: 2_592_000 },
  { id: "quarter", name: "A quarter", seconds: 7_776_000 },
  { id: "year", name: "A year", seconds: 31_536_000 },
] as const;
export const MONTH_S = PERIODS[2].seconds;

/** Seconds of downtime a target allows in a period. */
export const allowed = (target: number, seconds: number) => ((100 - target) / 100) * seconds;

/** Services that all have to work: their promises multiply. */
export const chain = (target: number, links: number) => (target / 100) ** links * 100;

/** Accepts "99.95", "99,95%" and the like; null when it isn't a target. */
export function readTarget(text: string): number | null {
  const n = Number(text.trim().replace("%", "").replace(",", "."));
  return text.trim() && Number.isFinite(n) && n >= 50 && n < 100 ? n : null;
}

/** "4 min 19 s", "8 h 46 min", "0.9 s": two units at most. */
export function spell(seconds: number): string {
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  if (seconds < 10) return `${Number(seconds.toFixed(1))} s`;
  const s = Math.round(seconds);
  const units: [number, string][] = [
    [86_400, "d"],
    [3600, "h"],
    [60, "min"],
    [1, "s"],
  ];
  const at = units.findIndex(([u]) => s >= u);
  const [u, name] = units[at];
  const next = units[at + 1];
  let big = Math.floor(s / u);
  let small = next ? Math.round((s - big * u) / next[0]) : 0;
  if (next && small * next[0] >= u) {
    big++;
    small = 0;
  }
  return small && next ? `${big} ${name} ${small} ${next[1]}` : `${big} ${name}`;
}

export const showTarget = (t: number) => `${Number(t.toFixed(t > 99.99 ? 4 : 3))}%`;

/** What has to be true to keep the promise. Judged on one month's allowance. */
export function needs(target: number): { title: string; says: string } {
  const month = allowed(target, MONTH_S);
  if (month >= 6 * 3600)
    return { title: "Someone fixes it in office hours", says: "One server and a good backup can keep this promise. Practise the restore." };
  if (month >= 40 * 60)
    return {
      title: "Someone answers the phone",
      says: "One proper outage a month fits, if the pager works and the runbook is right. Run at least two of everything that serves traffic.",
    };
  if (month >= 15 * 60)
    return {
      title: "Someone is already at the keyboard",
      says: "Waking up, logging in and finding the cause uses most of it. Rollbacks have to be one command, and the database needs a standby.",
    };
  if (month >= 2 * 60)
    return {
      title: "The system fixes itself",
      says: "Nobody wakes up fast enough. Failover, rollbacks and scaling must happen without a person, and deploys must not cause downtime.",
    };
  return {
    title: "Nothing is allowed to notice",
    says: "Even one failover is too slow. This means several regions serving at once, and few businesses need to pay for that.",
  };
}
