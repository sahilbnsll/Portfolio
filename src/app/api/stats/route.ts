import { NextResponse } from "next/server";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl } from "@/lib/project-utils";
import { POSTS, hrefOf, isExternal } from "@/lib/blog";
import { visitsBy } from "@/lib/visits";

/**
 * Visitor counts for the header's readership meter, from Vercel Web Analytics (the same numbers as
 * the Vercel dashboard). The API token stays on the server; the browser gets daily counts and the
 * three case studies or essays read most. Without credentials, or when Vercel errors, it answers
 * `{ available: false }` and the meter says so.
 */
export const revalidate = 600;

const TITLES = new Map<string, string>([
  ...PROJECTS.flatMap((p): [string, string][] => {
    const href = getProjectDetailUrl(p);
    return href ? [[href, p.name]] : [];
  }),
  ...POSTS.filter((p) => !p.comingSoon && !isExternal(p)).map((p): [string, string] => [hrefOf(p), p.title]),
]);

export async function GET() {
  const [byDay, byPage] = await Promise.all([visitsBy("day", 30), visitsBy("requestPath", 30, 60)]);
  const days = (byDay ?? [])
    .map((d) => ({ date: d.key.slice(0, 10), visitors: d.visitors, pageviews: d.pageviews }))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!days.length) return NextResponse.json({ available: false });
  const sum = (list: typeof days, k: "visitors" | "pageviews") => list.reduce((n, d) => n + d[k], 0);
  return NextResponse.json(
    {
      available: true,
      today: days.at(-1)?.visitors ?? 0,
      week: sum(days.slice(-7), "visitors"),
      month: sum(days, "visitors"),
      pageviews: sum(days, "pageviews"),
      days,
      top: (byPage ?? [])
        .flatMap((p) => (TITLES.has(p.key) ? [{ path: p.key, title: TITLES.get(p.key)!, visitors: p.visitors }] : []))
        .sort((a, b) => b.visitors - a.visitors)
        .slice(0, 3),
    },
    { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200" } },
  );
}
