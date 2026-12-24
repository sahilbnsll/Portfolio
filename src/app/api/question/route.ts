import { z } from "zod";
import { db, dbReady, logDb } from "@/lib/db";
import { answer, clientIp, limiter, readJson, sameOrigin } from "@/lib/request";

/**
 * A question the assistant answered badly, passed on to Sahil because the visitor pressed the button
 * that says so. The words only; it shows on /desk and is deleted after 90 days (tidy() in schema.sql).
 */
export const dynamic = "force-dynamic";
const Body = z.object({ question: z.string().trim().min(2).max(500) }).strict();
const ok = limiter(5, 10 * 60_000);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return answer(403);
  const body = Body.safeParse(await readJson(req, 3000));
  if (!body.success) return answer(400);
  if (!dbReady()) return answer(503);
  if (!ok(clientIp(req))) return answer(429);
  try {
    await db("questions", { method: "POST", prefer: "return=minimal", body: { body: body.data.question } });
    return answer(201);
  } catch (e) {
    logDb("question", e);
    return answer(502);
  }
}
