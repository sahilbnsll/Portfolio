import OpenAI from "openai";
import { z } from "zod";
import { buildSystemPrompt, fallbackReply } from "@/lib/ai-prompt";
import { questionContext } from "@/lib/ai-knowledge";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/seo";

/**
 * The assistant's API. One POST with the recent conversation in, the reply streamed out as plain
 * text. Every provider speaks the OpenAI chat API, so one client covers all of them; they are
 * tried in order and the first one that starts answering wins.
 *
 * Defences, in order: same-origin only, JSON only, a size cap, a strict schema, per-IP burst and
 * hourly limits, per-attempt timeouts, an output cap. Errors never echo internals: the visitor
 * gets a short message and the main ways to reach Sahil instead.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 32 * 1024;
const MAX_TURNS = 20;
const MAX_USER_CHARS = 2000;
const MAX_ASSISTANT_CHARS = 4000;
/** Answers are meant to be short; this is a ceiling, not a target. */
const MAX_OUTPUT_TOKENS = 800;
const MAX_OUTPUT_CHARS = 6000;
const TEMPERATURE = 0.4;
/** How long one model may take to send its first token before the next one is tried. */
const FIRST_TOKEN_MS = 12_000;
/** The whole reply, all attempts included. */
const TOTAL_MS = 45_000;

/* ------------------------------------------------------------------ input */

const Turn = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

const Body = z
  .object({ messages: z.array(Turn).min(1).max(MAX_TURNS) })
  .strict()
  .superRefine(({ messages }, ctx) => {
    messages.forEach((m, i) => {
      const max = m.role === "user" ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS;
      if (m.content.length > max) ctx.addIssue({ code: "custom", path: ["messages", i, "content"], message: "too long" });
    });
    const last = messages[messages.length - 1];
    if (last.role !== "user" || !last.content.trim()) ctx.addIssue({ code: "custom", path: ["messages"], message: "must end with a question" });
  });

type ChatTurn = z.infer<typeof Turn>;

/** Drops action directives and empty turns, merges same-role runs, and starts on a user turn. */
function cleanHistory(messages: ChatTurn[]): ChatTurn[] {
  const out: ChatTurn[] = [];
  for (const m of messages.slice(-12)) {
    const content = m.content.replace(/<<<ACTION:[\s\S]*?>>>/g, "").trim();
    if (!content) continue;
    const prev = out[out.length - 1];
    if (prev?.role === m.role) prev.content += `\n${content}`;
    else out.push({ role: m.role, content });
  }
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

/* ------------------------------------------------------------- responses */

const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

function json(status: number, error: string, message: string, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify({ error, message }), {
    status,
    headers: { ...SECURITY_HEADERS, "Content-Type": "application/json", ...extra },
  });
}

/* ------------------------------------------------------------ rate limits */

// Best effort and per server instance: enough to stop one client draining the provider quotas.
const WINDOWS = [
  { ms: 60_000, max: 8 },
  { ms: 60 * 60_000, max: 60 },
] as const;
const hits = new Map<string, number[]>();

/** Seconds until the visitor may ask again, or 0 when the request is allowed (and counted). */
function retryAfter(ip: string): number {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOWS[WINDOWS.length - 1].ms);
  for (const w of WINDOWS) {
    const inWindow = recent.filter((t) => now - t < w.ms);
    if (inWindow.length >= w.max) {
      hits.set(ip, recent);
      return Math.max(1, Math.ceil((inWindow[0] + w.ms - now) / 1000));
    }
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOWS[WINDOWS.length - 1].ms)) hits.delete(k);
  }
  return 0;
}

function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Browsers send Origin on POST; it must be this site (or the dev/preview host serving it). */
function sameOrigin(req: Request): boolean {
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

/* -------------------------------------------------------------- providers */

type Provider = { name: string; baseURL: string; key?: string; models: string[]; headers?: Record<string, string> };

const withOverride = (env: string | undefined, models: string[]) => Array.from(new Set([...(env ? [env] : []), ...models]));

function providers(): Provider[] {
  const e = process.env;
  const list: Provider[] = [
    {
      name: "gemini",
      baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
      key: e.GEMINI_API_KEY || e.GOOGLE_GENERATIVE_AI_API_KEY,
      models: withOverride(e.GEMINI_MODEL, ["gemini-2.5-flash", "gemini-flash-latest"]),
    },
    {
      name: "mistral",
      baseURL: "https://api.mistral.ai/v1",
      key: e.MISTRAL_API_KEY,
      models: withOverride(e.MISTRAL_MODEL, ["mistral-small-latest", "ministral-8b-latest", "open-mistral-nemo"]),
    },
    {
      name: "openrouter",
      baseURL: "https://openrouter.ai/api/v1",
      key: e.OPENROUTER_API_KEY,
      models: withOverride(e.OPENROUTER_MODEL, ["nvidia/nemotron-3.5-lightning:free", "nvidia/nemotron-3-super-120b-a12b:free"]),
      headers: { "HTTP-Referer": SITE_URL, "X-Title": "Sahil Bansal Portfolio" },
    },
    {
      name: "groq",
      baseURL: "https://api.groq.com/openai/v1",
      key: e.GROQ_API_KEY,
      models: withOverride(e.GROQ_MODEL, ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "groq/compound-mini"]),
    },
    {
      name: "github",
      baseURL: "https://models.github.ai/inference",
      key: e.GITHUB_MODELS_TOKEN,
      models: withOverride(e.GITHUB_MODEL, ["openai/gpt-4o-mini"]),
    },
  ];
  return list.filter((p) => p.key);
}

// A model that just failed with a quota, overload or missing-model error is skipped for a while,
// so later requests don't wait on it.
const COOLDOWN_MS = 60_000;
const coolingUntil = new Map<string, number>();
const isTransient = (status?: number) => status === 429 || status === 404 || (status !== undefined && status >= 500);

type Started = { first: string; rest: AsyncIterator<string>; abort: () => void; label: string; end: { reason?: string } };

/** The text of a stream; `end.reason` gets the finish reason the provider sent (stop, length, …). */
async function* deltas(stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>, end: { reason?: string }): AsyncGenerator<string> {
  for await (const chunk of stream) {
    const choice = chunk.choices[0];
    if (choice?.finish_reason) end.reason = choice.finish_reason;
    const text = choice?.delta?.content;
    if (text) yield text;
  }
}

/** Tries each model in turn; returns the first stream that produced text. */
async function start(history: ChatTurn[], system: string, deadline: number, signal: AbortSignal, reqId: string): Promise<Started | null> {
  for (const p of providers()) {
    const client = new OpenAI({ apiKey: p.key, baseURL: p.baseURL, defaultHeaders: p.headers, maxRetries: 0 });
    for (const model of p.models) {
      const label = `${p.name}:${model}`;
      if ((coolingUntil.get(label) ?? 0) > Date.now()) continue;
      const left = deadline - Date.now();
      if (left < 2000 || signal.aborted) return null;

      const ctrl = new AbortController();
      const onAbort = () => ctrl.abort();
      signal.addEventListener("abort", onAbort, { once: true });
      const timer = setTimeout(() => ctrl.abort(), Math.min(FIRST_TOKEN_MS, left));
      try {
        const stream = await client.chat.completions.create(
          {
            model,
            messages: [{ role: "system", content: system }, ...history],
            stream: true,
            temperature: TEMPERATURE,
            max_tokens: MAX_OUTPUT_TOKENS,
          },
          { signal: ctrl.signal },
        );
        const end: { reason?: string } = {};
        const it = deltas(stream, end)[Symbol.asyncIterator]();
        const first = await it.next();
        clearTimeout(timer);
        if (first.done || !first.value) {
          ctrl.abort();
          continue;
        }
        console.info(`[chat ${reqId}] ${label} answering`);
        return {
          first: first.value,
          rest: it,
          label,
          end,
          abort: () => {
            ctrl.abort();
            signal.removeEventListener("abort", onAbort);
          },
        };
      } catch (err) {
        clearTimeout(timer);
        signal.removeEventListener("abort", onAbort);
        const status = err instanceof OpenAI.APIError ? err.status : undefined;
        if (isTransient(status)) coolingUntil.set(label, Date.now() + COOLDOWN_MS);
        // Status and class only: provider errors can quote the request.
        console.warn(`[chat ${reqId}] ${label} failed: ${status ?? (ctrl.signal.aborted ? "timeout" : (err as Error)?.name ?? "error")}`);
      }
    }
  }
  return null;
}

/* ------------------------------------------------------------------ route */

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json(403, "forbidden", "This endpoint only answers the site itself.");
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
    return json(415, "unsupported_media_type", "Send JSON.");
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return json(413, "too_large", "That conversation is too long. Start a new one.");

  const wait = retryAfter(clientIp(req));
  if (wait) {
    return json(429, "rate_limited", "You're asking faster than I can answer. Give it a minute and try again.", { "Retry-After": String(wait) });
  }

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return json(400, "bad_request", "That request didn't come through. Try again.");
  }
  if (raw.length > MAX_BODY_BYTES) return json(413, "too_large", "That conversation is too long. Start a new one.");

  let parsed: z.infer<typeof Body>;
  try {
    const result = Body.safeParse(JSON.parse(raw));
    if (!result.success) {
      const tooLong = result.error.issues.some((i) => i.message === "too long");
      return json(400, "invalid", tooLong ? `Keep questions under ${MAX_USER_CHARS} characters.` : "That request wasn't in the expected shape.");
    }
    parsed = result.data;
  } catch {
    return json(400, "invalid", "That request wasn't valid JSON.");
  }

  const history = cleanHistory(parsed.messages);
  if (!history.length) return json(400, "invalid", "Ask a question first.");

  const reqId = Math.random().toString(36).slice(2, 8);
  const system = buildSystemPrompt(questionContext(history));
  const configured = providers().length > 0;
  const deadline = Date.now() + TOTAL_MS;
  const started = configured ? await start(history, system, deadline, req.signal, reqId) : null;

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (!started) {
        console.warn(`[chat ${reqId}] no provider answered (configured: ${configured})`);
        controller.enqueue(encoder.encode(fallbackReply(configured)));
        controller.close();
        return;
      }
      let sent = 0;
      const send = (text: string) => {
        sent += text.length;
        controller.enqueue(encoder.encode(text));
      };
      const stop = setTimeout(started.abort, Math.max(1000, deadline - Date.now()));
      try {
        send(started.first);
        for (let r = await started.rest.next(); !r.done; r = await started.rest.next()) {
          if (sent > MAX_OUTPUT_CHARS) break;
          send(r.value);
        }
        // A stream that ends on anything but "stop" (the token cap, a safety filter, or no reason
        // at all) was cut short by the provider: say so instead of leaving half a sentence.
        const reason = started.end.reason;
        if (reason !== "stop" && sent <= MAX_OUTPUT_CHARS) {
          console.warn(`[chat ${reqId}] ${started.label} ended early: ${reason ?? "no finish reason"} after ${sent} chars`);
          send(`\n\n*The answer got cut off. Ask again, or email ${new URL(SITE_URL).host.replace(/^www\./, "connect@")}.*`);
        }
      } catch {
        if (!req.signal.aborted) {
          console.warn(`[chat ${reqId}] ${started.label} stream cut off`);
          send(`\n\n*The answer got cut off. Ask again, or email ${new URL(SITE_URL).host.replace(/^www\./, "connect@")}.*`);
        }
      } finally {
        clearTimeout(stop);
        started.abort();
        try {
          controller.close();
        } catch {
          // Already closed by a disconnect.
        }
      }
    },
    cancel() {
      started?.abort();
    },
  });

  return new Response(body, {
    headers: { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8", "X-Accel-Buffering": "no" },
  });
}
