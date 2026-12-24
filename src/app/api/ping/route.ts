import { db, dbReady, logDb, rpc } from "@/lib/db";
import { answer, sameSecret } from "@/lib/request";
import { SITE_URL } from "@/lib/seo";
import { isoDay } from "@/lib/usage";
import { visitsBy } from "@/lib/visits";

/**
 * Once a day from Vercel (vercel.json). Supabase pauses a free project nobody has used for a week, so
 * one small job keeps it awake: forget old questions, write down how many readers each finished day
 * had (Vercel's free plan forgets after a month), and, when a drawing came in since yesterday,
 * tell Sahil through the contact form's inbox that something is waiting.
 */
export const dynamic = "force-dynamic";

async function tell(waiting: number) {
  const form = process.env.FORMSPREE_FORM_ID;
  if (!form || !/^[a-z0-9]+$/i.test(form)) return;
  const what = `${waiting} ${waiting === 1 ? "drawing is" : "drawings are"} waiting for the wall`;
  const res = await fetch(`https://formspree.io/f/${form}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ message: `${what}. Look at them on ${SITE_URL}/desk`, _subject: `Portfolio: ${what}` }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) console.error("[ping] Formspree answered", res.status);
}

/** Each finished day's readers into the daily totals, so /desk can look back further than Vercel does. */
async function keepReaders() {
  const today = isoDay(Date.now());
  const rows = ((await visitsBy("day")) ?? []).map((d) => ({ day: d.key.slice(0, 10), event: "readers", n: d.visitors })).filter((r) => r.day && r.day < today);
  if (rows.length) await db("counts?on_conflict=day,event", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: rows });
  return rows.length;
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !sameSecret(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return answer(401);
  if (!dbReady()) return answer(200, { database: "not set up" });
  try {
    await rpc("tidy");
    const days = await keepReaders().catch((e) => (logDb("ping", e), 0));
    const waiting = (await db("wall?select=created_at&approved=is.false&order=created_at.desc&limit=50")) as { created_at: string }[];
    if (waiting[0] && Date.now() - Date.parse(waiting[0].created_at) < 25 * 3_600_000) await tell(waiting.length).catch((e) => logDb("ping", e));
    return answer(200, { database: "awake", waiting: waiting.length, days });
  } catch (e) {
    logDb("ping", e);
    return answer(502, { database: "no answer" });
  }
}
