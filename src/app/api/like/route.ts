import { z } from "zod";
import { db, dbReady, logDb, rpc } from "@/lib/db";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl } from "@/lib/project-utils";
import { POSTS, hrefOf } from "@/lib/blog";
import { answer, clientIp, limiter, readJson, sameOrigin } from "@/lib/request";

/** "This helped" on case studies and essays: one number per page, nothing about who pressed it. */
export const dynamic = "force-dynamic";
const PAGES = new Set([...PROJECTS.map((p) => getProjectDetailUrl(p)), ...POSTS.map((p) => hrefOf(p))]);
const Body = z.object({ path: z.string().max(160).refine((p) => PAGES.has(p)) }).strict();
const ok = limiter(20, 10 * 60_000);

export async function GET(req: Request) {
  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (!PAGES.has(path)) return answer(400);
  if (!dbReady()) return answer(200, { open: false });
  try {
    const rows = (await db(`likes?select=n&path=eq.${encodeURIComponent(path)}`)) as { n: number }[];
    return answer(200, { open: true, n: rows[0]?.n ?? 0 });
  } catch (e) {
    logDb("like", e);
    return answer(200, { open: false });
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return answer(403);
  const body = Body.safeParse(await readJson(req, 300));
  if (!body.success) return answer(400);
  if (!dbReady()) return answer(503);
  if (!ok(clientIp(req))) return answer(429);
  try {
    return answer(200, { n: Number(await rpc("like_page", { p: body.data.path })) || 1 });
  } catch (e) {
    logDb("like", e);
    return answer(502);
  }
}
