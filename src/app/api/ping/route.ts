import { db, dbReady } from "@/lib/db";
import { answer, sameSecret } from "@/lib/request";

/** Once a day from Vercel (vercel.json). Supabase pauses a free project nobody has used for a week; one tiny read keeps it awake. */
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !sameSecret(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return answer(401);
  if (!dbReady()) return answer(200, { database: "not set up" });
  try {
    await db("counts?select=day&limit=1");
    return answer(200, { database: "awake" });
  } catch (e) {
    console.error("[ping]", e instanceof Error ? e.message : e);
    return answer(502, { database: "no answer" });
  }
}
