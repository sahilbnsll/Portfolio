/**
 * The Supabase tables behind /wall and the daily counts, over Supabase's REST API. Server only: the
 * secret key bypasses row level security, so it must never reach a browser. Without the two
 * variables in .env.example the site works as before and the wall says it isn't open yet.
 */
const base = () => process.env.SUPABASE_URL?.replace(/\/+$/, "");
const key = () => process.env.SUPABASE_SECRET_KEY;

export const dbReady = () => Boolean(base() && key());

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
  if (!res.ok) throw new Error(`Supabase answered ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
