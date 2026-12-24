import { createHash, timingSafeEqual } from "node:crypto";
import { SITE_URL } from "@/lib/seo";

/** What the site's API routes share: who is asking, how often, and answers that are never cached. */

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Browsers send Origin on POST; it must be this site (or the dev/preview host serving it). */
export function sameOrigin(req: Request): boolean {
  if (req.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = req.headers.get("origin");
  if (!origin) return process.env.NODE_ENV !== "production";
  try {
    const host = new URL(origin).host;
    const allowed = new Set([new URL(SITE_URL).host, req.headers.get("host") ?? "", process.env.VERCEL_URL ?? ""]);
    allowed.add(new URL(SITE_URL).host.replace(/^www\./, ""));
    return allowed.has(host);
  } catch {
    return false;
  }
}

/** True while someone is under `max` in `ms`. In memory and per server instance: a brake, not a wall. */
export function limiter(max: number, ms: number) {
  const hits = new Map<string, number[]>();
  return (who: string, now = Date.now()) => {
    const recent = (hits.get(who) ?? []).filter((t) => now - t < ms);
    const ok = recent.length < max;
    if (ok) recent.push(now);
    hits.set(who, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] >= ms) hits.delete(k);
    return ok;
  };
}

export const answer = (status: number, body: unknown = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

/** The body as JSON, or null when it is missing, broken or over `max` bytes. */
export async function readJson(req: Request, max: number): Promise<unknown> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return null;
  try {
    const text = await req.text();
    return text.length > max ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

/** Compares secrets without giving away, by how long it takes, how much of a guess was right. */
export function sameSecret(a: string, b: string): boolean {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}
