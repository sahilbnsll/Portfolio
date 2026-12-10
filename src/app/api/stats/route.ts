import { NextResponse } from "next/server";

/**
 * Visitor counts for the header's readership meter, from Vercel Web Analytics (the same numbers as
 * the Vercel dashboard). The API token stays on the server; the browser gets daily counts only.
 * Without credentials, or when Vercel errors, it answers `{ available: false }` and the meter hides.
 */

export const revalidate = 600;

type Day = { date: string; visitors: number; pageviews: number };

const DAYS = 30;

function parse(json: unknown): Day[] {
  const j = json as { data?: unknown };
  const rows: Record<string, unknown>[] = Array.isArray(j?.data)
    ? (j.data as Record<string, unknown>[])
    : Array.isArray((j?.data as { groups?: { all?: unknown } })?.groups?.all)
      ? ((j.data as { groups: { all: Record<string, unknown>[] } }).groups.all)
      : [];
  return rows
    .map((r) => {
      const raw = String(r.timestamp ?? r.date ?? r.key ?? "");
      return {
        date: raw.split("T")[0],
        visitors: Number(r.visitors ?? r.devices ?? 0),
        pageviews: Number(r.pageviews ?? r.total ?? 0),
      };
    })
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date))
    .sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchDays(token: string, projectId: string, teamId?: string): Promise<Day[] | null> {
  const now = new Date();
  const since = new Date(now.getTime() - (DAYS - 1) * 86_400_000);
  const headers = { Authorization: `Bearer ${token}` };
  const opts = { headers, next: { revalidate } };

  const aggregate = new URL("https://api.vercel.com/v1/query/web-analytics/visits/aggregate");
  aggregate.searchParams.set("projectId", projectId);
  if (teamId) aggregate.searchParams.set("teamId", teamId);
  aggregate.searchParams.set("since", since.toISOString().split("T")[0]);
  aggregate.searchParams.set("until", now.toISOString().split("T")[0]);
  aggregate.searchParams.set("by", "day");
  let res = await fetch(aggregate, opts);

  if (res.status === 404) {
    const series = new URL("https://api.vercel.com/v1/web-analytics/timeseries");
    series.searchParams.set("projectId", projectId);
    if (teamId) series.searchParams.set("teamId", teamId);
    series.searchParams.set("from", since.toISOString());
    series.searchParams.set("to", now.toISOString());
    series.searchParams.set("environment", "production");
    series.searchParams.set("tz", "Asia/Kolkata");
    res = await fetch(series, opts);
  }
  if (!res.ok) {
    console.error(`[stats] Vercel answered ${res.status}`);
    return null;
  }
  return parse(await res.json());
}

export async function GET() {
  const token = process.env.VERCEL_API_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!token || !projectId) return NextResponse.json({ available: false });

  try {
    const days = await fetchDays(token, projectId, process.env.VERCEL_TEAM_ID || undefined);
    if (!days) return NextResponse.json({ available: false });
    const sum = (list: Day[], k: "visitors" | "pageviews") => list.reduce((n, d) => n + d[k], 0);
    const week = days.slice(-7);
    return NextResponse.json(
      {
        available: true,
        today: days.at(-1)?.visitors ?? 0,
        week: sum(week, "visitors"),
        month: sum(days, "visitors"),
        pageviews: sum(days, "pageviews"),
        days,
      },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200" } },
    );
  } catch (e) {
    console.error("[stats]", e instanceof Error ? e.message : e);
    return NextResponse.json({ available: false });
  }
}
