/**
 * Counts that something was used ("a bill was imported"), never what was in it. The name goes to
 * /api/count, which adds one to that day's total; no visitor id, no page contents, no amounts.
 * Silent when it fails: a count is never worth an error in front of a visitor.
 */
export const EVENTS = [
  "recruiter-view",
  "job-match",
  "resume-download",
  "booking-open",
  "booking",
  "letter-sent",
  "email-click",
  "savings-import",
  "savings-compare",
  "savings-share",
  "savings-send",
  "plan-check",
  "break-it",
  "oncall-start",
  "oncall-end",
  "oncall-rank-S",
  "oncall-rank-A",
  "oncall-rank-B",
  "oncall-rank-C",
  "oncall-rank-D",
  "chat-ask",
  "chat-good",
  "chat-bad",
  "search-open",
  "terminal-open",
  "share",
  "wall-post",
] as const;
export type CountEvent = (typeof EVENTS)[number];

export function count(event: CountEvent): void {
  if (typeof navigator === "undefined" || process.env.NODE_ENV !== "production") return;
  try {
    const body = JSON.stringify({ event });
    if (navigator.sendBeacon?.("/api/count", new Blob([body], { type: "application/json" }))) return;
    void fetch("/api/count", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  } catch {
    // blocked or offline
  }
}

/** Counts once per page load, for things people open over and over. */
const done = new Set<CountEvent>();
export function countOnce(event: CountEvent): void {
  if (done.has(event)) return;
  done.add(event);
  count(event);
}
