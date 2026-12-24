/**
 * The Supabase tables behind /wall, the daily counts, the "this helped" totals and the questions
 * passed on from the chat, over Supabase's REST API. Server only: the secret key bypasses row level
 * security, so it must never reach a browser. Without the variables in .env.example the site works
 * as before and the wall says it isn't open yet. The second name of each is the one Vercel's
 * Supabase integration sets.
 */
const base = () => (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
const key = () => (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();

export const dbReady = () => Boolean(base() && key());

export class DbError extends Error {
  constructor(readonly status: number) {
    super(`Supabase answered ${status}`);
  }
  /** What Sahil can do about it, in words. Shown on /desk only. */
  get help(): string {
    if (this.status === 401 || this.status === 403) return "Supabase turned the key down. Check SUPABASE_SECRET_KEY, and run supabase/schema.sql again.";
    if (this.status === 404 || this.status === 400) return "A table or function is missing. Paste supabase/schema.sql into Supabase's SQL editor and run it, then reload.";
    return "Supabase didn't answer. If the project is paused, resume it in the dashboard.";
  }
}

export async function db(path: string, init: { method?: string; body?: unknown; prefer?: string; revalidate?: number } = {}): Promise<unknown> {
  if (!dbReady()) throw new Error("Supabase isn't set up");
  const res = await fetch(`${base()}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: key()!,
      Authorization: `Bearer ${key()}`,
      "Content-Type": "application/json",
      ...(init.prefer && { Prefer: init.prefer }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(8000),
    ...(init.revalidate === undefined ? { cache: "no-store" as const } : { next: { revalidate: init.revalidate } }),
  });
  if (!res.ok) throw new DbError(res.status);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

/** Calls one of the functions in supabase/schema.sql. */
export const rpc = (name: string, args: Record<string, unknown> = {}) => db(`rpc/${name}`, { method: "POST", body: args });

export const logDb = (where: string, e: unknown) => console.error(`[${where}]`, e instanceof Error ? e.message : e);
