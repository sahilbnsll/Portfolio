import { z } from "zod";
import { EVENTS } from "@/lib/count";
import { db, dbReady } from "@/lib/db";
import { answer, clientIp, limiter, readJson, sameOrigin } from "@/lib/request";

/** Adds one to today's total for something that was used. Stores the name and the day, nothing about who. */
export const dynamic = "force-dynamic";
const Body = z.object({ event: z.enum(EVENTS) }).strict();
const ok = limiter(30, 60_000);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return answer(403);
  const body = Body.safeParse(await readJson(req, 200));
  if (!body.success) return answer(400);
  if (!ok(clientIp(req))) return answer(429);
  if (dbReady()) {
    try {
      await db("rpc/bump", { method: "POST", body: { e: body.data.event } });
    } catch (e) {
      console.error("[count]", e instanceof Error ? e.message : e);
    }
  }
  return answer(202);
}
