/**
 * Counts that something was used ("a bill was imported"), never what was in it. The name goes to
 * /api/count, which adds one to that day's total; no visitor id, no page contents, no amounts.
 * Silent when it fails: a count is never worth an error in front of a visitor.
 */
export const EVENTS = [
  "savings-import",
  "savings-compare",
  "savings-share",
  "savings-send",
  "oncall-start",
  "oncall-end",
  "plan-check",
  "job-match",
  "recruiter-view",
  "wall-post",
  "booking",
  "letter-sent",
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
