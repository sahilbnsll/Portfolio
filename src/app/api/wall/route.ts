import { db, dbReady } from "@/lib/db";
import { answer, clientIp, limiter, readJson, sameOrigin } from "@/lib/request";
import { cleanName, Post } from "@/lib/wall";

/** Takes a drawing for the wall. It waits, unseen, until Sahil approves it on /desk. */
export const dynamic = "force-dynamic";
const ok = limiter(3, 10 * 60_000);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return answer(403, { message: "This only answers the site itself." });
  if (!dbReady()) return answer(503, { message: "The wall isn't open yet. You can still save your drawing." });
  const body = Post.safeParse(await readJson(req, 90_000));
  if (!body.success) return answer(400, { message: "That drawing is empty, or too big to keep. Undo a few lines and try again." });
  // a field people can't see: only a bot fills it in, and it is told all went well
  if (body.data.website) return answer(201);
  if (!ok(clientIp(req))) return answer(429, { message: "Three drawings in ten minutes is the limit. Save this one and come back." });
  try {
    await db("wall", { method: "POST", prefer: "return=minimal", body: { name: cleanName(body.data.name), strokes: body.data.strokes } });
    return answer(201);
  } catch (e) {
    console.error("[wall]", e instanceof Error ? e.message : e);
    return answer(502, { message: "It couldn't be saved just now. Your drawing is still here: try again in a minute." });
  }
}
