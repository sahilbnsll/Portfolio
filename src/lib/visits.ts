/** Visitor totals from Vercel Web Analytics (the dashboard's own numbers). Server only: it uses the API token. */
export type Visits = { key: string; visitors: number; pageviews: number };
type By = "day" | "requestPath" | "referrerHostname" | "country" | "deviceType";

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const visitsReady = () => Boolean(process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID);

/** Vercel's free plan answers for the last 31 days only; older days come from our own table (api/ping). */
export const MAX_DAYS = 30;

/** The last `days` days, grouped. Null when Vercel has no numbers to give. */
export async function visitsBy(by: By, days = 30, limit?: number): Promise<Visits[] | null> {
  if (!visitsReady()) return null;
  const u = new URL("https://api.vercel.com/v1/query/web-analytics/visits/aggregate");
  const q = u.searchParams;
  q.set("projectId", process.env.VERCEL_PROJECT_ID!);
  if (process.env.VERCEL_TEAM_ID) q.set("teamId", process.env.VERCEL_TEAM_ID);
  q.set("since", iso(Date.now() - (Math.min(days, MAX_DAYS) - 1) * 86_400_000));
  q.set("until", iso(Date.now()));
  q.set("by", by);
  if (limit) q.set("limit", String(limit));
  try {
    const res = await fetch(u, {
      headers: { Authorization: `Bearer ${process.env.VERCEL_API_TOKEN}` },
      signal: AbortSignal.timeout(10_000),
      next: { revalidate: 600 },
    });
    if (!res.ok) throw new Error(`Vercel answered ${res.status}`);
    const rows = ((await res.json()) as { data?: Record<string, unknown>[] }).data;
    return (Array.isArray(rows) ? rows : []).map((r) => ({
      key: String(by === "day" ? r.timestamp ?? "" : r[by] ?? ""),
      visitors: Number(r.visitors) || 0,
      pageviews: Number(r.pageviews) || 0,
    }));
  } catch (e) {
    console.error("[visits]", e instanceof Error ? e.message : e);
    return null;
  }
}
