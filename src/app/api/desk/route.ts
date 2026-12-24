import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, dbReady } from "@/lib/db";
import { answer, clientIp, limiter, readJson, sameOrigin, sameSecret } from "@/lib/request";
import { toPanels } from "@/lib/wall";

/** Sahil's side of the wall and the counts. Every request carries DESK_KEY; five wrong ones in a quarter of an hour and it stops listening. */
export const dynamic = "force-dynamic";
const Body = z.object({ id: z.string().uuid(), do: z.enum(["approve", "hide", "delete"]) }).strict();
const wrong = limiter(5, 15 * 60_000);
const locked = new Map<string, number>();

function refuse(req: Request): Response | null {
  const key = process.env.DESK_KEY ?? "";
  if (!dbReady() || key.length < 16)
    return answer(503, { message: "Set SUPABASE_URL, SUPABASE_SECRET_KEY and a DESK_KEY of 16 characters or more first." });
  const ip = clientIp(req);
  if ((locked.get(ip) ?? 0) > Date.now()) return answer(429, { message: "Too many wrong keys. Try again in fifteen minutes." });
  if (sameSecret((req.headers.get("authorization") ?? "").replace(/^Bearer /, ""), key)) return null;
  if (!wrong(ip)) locked.set(ip, Date.now() + 15 * 60_000);
  return answer(401, { message: "That isn't the key." });
}

const failed = (e: unknown) => {
  console.error("[desk]", e instanceof Error ? e.message : e);
  return answer(502, { message: "Supabase didn't answer. If the project is paused, resume it in the dashboard." });
};

export async function GET(req: Request) {
  const no = refuse(req);
  if (no) return no;
  try {
    const since = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
    const [waiting, up, counts] = await Promise.all([
      db("wall?select=id,name,strokes&approved=is.false&order=created_at.asc&limit=50"),
      db("wall?select=id,name,strokes&approved=is.true&order=created_at.desc&limit=100"),
      db(`counts?select=event,n&day=gte.${since}`),
    ]);
    const totals: Record<string, number> = {};
    for (const c of counts as { event: string; n: number }[]) totals[c.event] = (totals[c.event] ?? 0) + c.n;
    return answer(200, { waiting: toPanels(waiting), up: toPanels(up), totals });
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
  const row = `wall?id=eq.${body.data.id}`;
  try {
    if (body.data.do === "delete") await db(row, { method: "DELETE" });
    else await db(row, { method: "PATCH", body: { approved: body.data.do === "approve" } });
    revalidatePath("/wall");
    return answer(200);
  } catch (e) {
    return failed(e);
  }
}
