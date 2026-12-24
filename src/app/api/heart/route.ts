import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbReady, logDb, rpc } from "@/lib/db";
import { answer, clientIp, limiter, readJson, sameOrigin } from "@/lib/request";

/** One more heart on a drawing that is up. Answers with its new total; stores nothing about who. */
export const dynamic = "force-dynamic";
const Body = z.object({ id: z.string().uuid() }).strict();
const ok = limiter(30, 10 * 60_000);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return answer(403);
  const body = Body.safeParse(await readJson(req, 200));
  if (!body.success) return answer(400);
  if (!dbReady()) return answer(503);
  if (!ok(clientIp(req))) return answer(429);
  try {
    const n = await rpc("heart", { p: body.data.id });
    if (typeof n !== "number") return answer(404);
    revalidatePath("/wall");
    revalidatePath(`/wall/${body.data.id}`);
    return answer(200, { n });
  } catch (e) {
    logDb("heart", e);
    return answer(502);
  }
}
