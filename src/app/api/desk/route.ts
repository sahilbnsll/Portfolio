import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, DbError, dbReady, logDb, rpc } from "@/lib/db";
import { answer, clientIp, limiter, readJson, sameOrigin, sameSecret } from "@/lib/request";
import { isoDay, trends, type Tally } from "@/lib/usage";
import { MAX_DAYS, visitsBy } from "@/lib/visits";
import { toPanels } from "@/lib/wall";

/** Sahil's side of the wall and the numbers. Every request carries DESK_KEY; five wrong ones in a quarter of an hour and it stops listening. */
export const dynamic = "force-dynamic";
const Body = z.object({ id: z.string().uuid(), do: z.enum(["approve", "hide", "delete", "forget"]) }).strict();
const wrong = limiter(5, 15 * 60_000);
const locked = new Map<string, number>();
const SPANS = [7, 30, 90];

function refuse(req: Request): Response | null {
  const key = process.env.DESK_KEY ?? "";
  if (!dbReady() || key.length < 10)
    return answer(503, { message: "Set SUPABASE_URL, SUPABASE_SECRET_KEY and a DESK_KEY of 10 characters or more first." });
  const ip = clientIp(req);
  if ((locked.get(ip) ?? 0) > Date.now()) return answer(429, { message: "Too many wrong keys. Try again in fifteen minutes." });
  if (sameSecret((req.headers.get("authorization") ?? "").replace(/^Bearer /, ""), key)) return null;
  if (!wrong(ip)) locked.set(ip, Date.now() + 15 * 60_000);
  return answer(401, { message: "That isn't the key." });
}

const failed = (e: unknown) => {
  logDb("desk", e);
  return answer(502, { message: e instanceof DbError ? e.help : "Supabase didn't answer. If the project is paused, resume it in the dashboard." });
};

export async function GET(req: Request) {
  const no = refuse(req);
  if (no) return no;
  const asked = Number(new URL(req.url).searchParams.get("days"));
  const span = SPANS.includes(asked) ? asked : 30;
  try {
    const [waiting, up, usage, likes, questions, days, pages, from, countries, devices] = await Promise.all([
      db("wall?select=id,name,strokes,look,hearts&approved=is.false&order=created_at.asc&limit=50"),
      db("wall?select=id,name,strokes,look,hearts&approved=is.true&order=created_at.desc&limit=100"),
      rpc("usage_since", { since: isoDay(Date.now() - (span * 2 - 1) * 86_400_000) }),
      db("likes?select=path,n&order=n.desc&limit=8"),
      db("questions?select=id,body,created_at&order=created_at.desc&limit=50"),
      visitsBy("day"),
      visitsBy("requestPath", span, 9),
      visitsBy("referrerHostname", span, 9),
      visitsBy("country", span, 8),
      visitsBy("deviceType", span, 5),
    ]);
    // Vercel's own numbers for the last month, and the ones written down each night before that
    const perDay = new Map((usage as Tally[]).filter((r) => r.event === "readers").map((r) => [r.day, r.n]));
    for (const d of days ?? []) perDay.set(d.key.slice(0, 10), d.visitors);
    const readers = trends(Array.from(perDay, ([day, n]) => ({ day, event: "readers", n })), span).readers;
    return answer(200, {
      span,
      waiting: toPanels(waiting),
      up: toPanels(up),
      used: trends(usage as Tally[], span),
      likes,
      questions,
      visits: days && { days: Math.min(span, MAX_DAYS), readers: readers ?? { now: 0, before: 0, days: [] }, pages, from, countries, devices },
    });
  } catch (e) {
    return failed(e);
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return answer(403, { message: "This only answers the site itself." });
  const no = refuse(req);
  if (no) return no;
  const body = Body.safeParse(await readJson(req, 300));
  if (!body.success) return answer(400, { message: "Unknown request." });
  const { id, do: what } = body.data;
  try {
    if (what === "forget") await db(`questions?id=eq.${id}`, { method: "DELETE" });
    else {
      const row = `wall?id=eq.${id}`;
      if (what === "delete") await db(row, { method: "DELETE" });
      else await db(row, { method: "PATCH", body: { approved: what === "approve" } });
      revalidatePath("/");
      revalidatePath("/wall");
      revalidatePath(`/wall/${id}`);
      revalidatePath(`/wall/${id}/art.svg`);
    }
    return answer(200);
  } catch (e) {
    return failed(e);
  }
}
