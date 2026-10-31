import Groq from "groq-sdk";
import OpenAI from "openai";
import { GoogleGenerativeAI, type GenerationConfig } from "@google/generative-ai";
import { buildSystemPrompt, fallbackReply } from "@/lib/ai-prompt";
import { questionContext } from "@/lib/ai-knowledge";

export const runtime = "nodejs";

// Answers are meant to be short; this is a ceiling, not a target.
const MAX_OUTPUT_TOKENS = 800;
const TEMPERATURE = 0.4;

function formatAIChunk(text: string): string {
  return `0:"${text.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"\n`;
}

// Fallback message generator when services are unavailable
async function* fallbackMessageGenerator(message: string): AsyncGenerator<string> {
  yield message;
}

interface RateLimitRecord {
  count: number;
  resetAt: number;
}
const rateLimitMap = new Map<string, RateLimitRecord>();

function isRateLimited(ip: string, limit = 25, windowMs = 60_000): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    if (rateLimitMap.size > 1000) {
      for (const [key, val] of rateLimitMap.entries()) {
        if (now > val.resetAt) rateLimitMap.delete(key);
      }
    }
    return false;
  }
  if (record.count >= limit) {
    return true;
  }
  record.count += 1;
  return false;
}

/** One turn of conversation as sent to a model. */
type ChatTurn = { role: "user" | "assistant"; content: string };

// Helper: sanitizes message history for clean LLM conversational memory. The request body is
// untrusted, so anything that is not an array of { role, content } objects is ignored.
function sanitizeMessagesForLLM(messages: unknown): ChatTurn[] {
  if (!Array.isArray(messages)) return [];
  // Retain the last 10 messages for focused multi-turn context
  const sliced: unknown[] = messages.slice(-10);
  const cleaned: ChatTurn[] = [];

  for (const item of sliced) {
    const m = item as { role?: unknown; content?: unknown } | null;
    if (!m || typeof m !== "object" || !m.content) continue;
    const role: "user" | "assistant" = m.role === "assistant" ? "assistant" : "user";
    // Strip action tokens so previous internal directives don't clutter the LLM context,
    // and cap content to 3,000 characters to prevent prompt bloat / denial-of-wallet.
    const cleanContent = String(m.content)
      .replace(/<<<ACTION:[\s\S]*?>>>/g, "")
      .trim()
      .slice(0, 3000);

    if (!cleanContent) continue;

    // Merge consecutive messages with the same role
    if (cleaned.length > 0 && cleaned[cleaned.length - 1].role === role) {
      cleaned[cleaned.length - 1].content += `\n${cleanContent}`;
    } else {
      cleaned.push({ role, content: cleanContent });
    }
  }

  // Ensure conversation strictly starts with a user message
  while (cleaned.length > 0 && cleaned[0].role !== "user") {
    cleaned.shift();
  }

  return cleaned;
}

// 1. Groq Stream Generator
async function* streamGroq(model: string, messages: unknown, systemPrompt: string): AsyncGenerator<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("Missing GROQ_API_KEY");
  const groq = new Groq({ apiKey });
  const sanitized = sanitizeMessagesForLLM(messages);
  const response = await groq.chat.completions.create({
    model,
    messages: [
      { role: "system", content: systemPrompt },
      ...sanitized,
    ],
    stream: true,
    temperature: TEMPERATURE,
    max_tokens: MAX_OUTPUT_TOKENS,
  });
  for await (const chunk of response) {
    const text = chunk.choices[0]?.delta?.content || "";
    if (text) yield text;
  }
}

// 2. Google Gemini Stream Generator
async function* streamGemini(modelName: string, messages: unknown, systemPrompt: string): AsyncGenerator<string> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: TEMPERATURE,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      // Gemini 2.5 Flash "thinks" by default, which counts against the output budget and slows
      // the first token. Short factual answers don't need it. Not in the SDK's types yet.
      ...(/2[.]5-flash/.test(modelName) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    } as GenerationConfig,
  });

  const sanitized = sanitizeMessagesForLLM(messages);
  if (sanitized.length === 0) {
    sanitized.push({ role: "user", content: "Hello" });
  }

  // Pop the final user prompt to send via sendMessageStream
  const lastUser = sanitized.pop()!;
  const history = sanitized.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const chat = model.startChat({ history });
  const resultStream = await chat.sendMessageStream(lastUser.content);
  for await (const chunk of resultStream.stream) {
    const text = chunk.text();
    if (text) yield text;
  }
}

// 3. OpenRouter Stream Generator
async function* streamOpenRouter(model: string, messages: unknown, systemPrompt: string): AsyncGenerator<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("Missing OPENROUTER_API_KEY");
  const openai = new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "https://sahilbansal.net",
      "X-Title": "Sahil Bansal Portfolio",
    },
  });
  const sanitized = sanitizeMessagesForLLM(messages);
  const response = await openai.chat.completions.create({
    model,
    messages: [
      { role: "system", content: systemPrompt },
      ...sanitized,
    ],
    stream: true,
    temperature: TEMPERATURE,
    max_tokens: MAX_OUTPUT_TOKENS,
  });
  for await (const chunk of response) {
    const text = chunk.choices[0]?.delta?.content || "";
    if (text) yield text;
  }
}

// 4. Mistral AI Stream Generator
async function* streamMistral(model: string, messages: unknown, systemPrompt: string): AsyncGenerator<string> {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) throw new Error("Missing MISTRAL_API_KEY");
  const openai = new OpenAI({
    apiKey,
    baseURL: "https://api.mistral.ai/v1",
  });
  const sanitized = sanitizeMessagesForLLM(messages);
  const response = await openai.chat.completions.create({
    model,
    messages: [
      { role: "system", content: systemPrompt },
      ...sanitized,
    ],
    stream: true,
    temperature: TEMPERATURE,
    max_tokens: MAX_OUTPUT_TOKENS,
  });
  for await (const chunk of response) {
    const text = chunk.choices[0]?.delta?.content || "";
    if (text) yield text;
  }
}

// 5. GitHub Models Stream Generator
async function* streamGitHubModels(model: string, messages: unknown, systemPrompt: string): AsyncGenerator<string> {
  const apiKey = process.env.GITHUB_MODELS_TOKEN || process.env.GITHUB_TOKEN;
  if (!apiKey) throw new Error("Missing GITHUB_MODELS_TOKEN");
  const openai = new OpenAI({
    apiKey,
    baseURL: "https://models.github.ai/inference",
  });
  const sanitized = sanitizeMessagesForLLM(messages);
  const response = await openai.chat.completions.create({
    model,
    messages: [
      { role: "system", content: systemPrompt },
      ...sanitized,
    ],
    stream: true,
    temperature: TEMPERATURE,
    max_tokens: MAX_OUTPUT_TOKENS,
  });
  for await (const chunk of response) {
    const text = chunk.choices[0]?.delta?.content || "";
    if (text) yield text;
  }
}

type ProviderCandidate = {
  providerName: string;
  models: string[];
  createStream: (model: string, messages: unknown, systemPrompt: string) => AsyncGenerator<string>;
};

// A model that just answered "429 / quota / overloaded / not found" is skipped for a while, so
// later requests don't wait on a provider that is known to be failing.
const COOLDOWN_MS = 60_000;
const coolingUntil = new Map<string, number>();
const isTransientOrMissing = (msg: string) => /\b(429|503|404)\b|quota|rate.?limit|overloaded|high demand|does not exist/i.test(msg);

async function getWorkingStream(
  providers: ProviderCandidate[],
  messages: unknown,
  systemPrompt: string,
  reqId: string
): Promise<{
  stream: AsyncGenerator<string>;
  initialChunk: string;
  provider: string;
  model: string;
} | null> {
  for (const provider of providers) {
    for (const model of provider.models) {
      const key = `${provider.providerName}:${model}`;
      if ((coolingUntil.get(key) ?? 0) > Date.now()) continue;
      try {
        console.log(`[REQ-${reqId}] Trying ${provider.providerName} (${model})...`);
        const gen = provider.createStream(model, messages, systemPrompt);
        const first = await gen.next();
        if (!first.done) {
          console.log(`[REQ-${reqId}] SUCCESS with ${provider.providerName} (${model})!`);
          return {
            stream: gen,
            initialChunk: typeof first.value === "string" ? first.value : "",
            provider: provider.providerName,
            model,
          };
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (isTransientOrMissing(msg)) coolingUntil.set(key, Date.now() + COOLDOWN_MS);
        console.warn(`[REQ-${reqId}] Failover: ${provider.providerName} (${model}) failed: ${msg}. Trying next...`);
      }
    }
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "127.0.0.1";

    if (isRateLimited(ip)) {
      return new Response(
        JSON.stringify({
          error: "Too Many Requests",
          detail: "Rate limit exceeded. Please wait a minute before sending more messages.",
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": "60",
          },
        }
      );
    }

    const body: unknown = await req.json();
    const messages = (body && typeof body === "object" && "messages" in body ? body.messages : []) ?? [];

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Bad Request", detail: "A non-empty messages array is required." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Only the details relevant to this question go into the prompt, which keeps requests small.
    const systemPrompt = buildSystemPrompt(questionContext(messages));

    const providers: ProviderCandidate[] = [];

    // Prioritized failover order: Gemini -> Mistral -> OpenRouter -> Groq -> GitHub Models
    if (process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      const geminiModels = [
        "gemini-2.5-flash",
        "gemini-flash-latest",
      ];
      if (process.env.GEMINI_MODEL) {
        geminiModels.unshift(process.env.GEMINI_MODEL);
      }
      providers.push({
        providerName: "Google Gemini",
        models: Array.from(new Set(geminiModels)),
        createStream: streamGemini,
      });
    }

    if (process.env.MISTRAL_API_KEY) {
      const mistralModels = [
        "codestral-latest",
        "ministral-8b-latest",
        "ministral-14b-latest",
        "ministral-3b-latest",
        "open-mistral-nemo",
      ];
      if (process.env.MISTRAL_MODEL) {
        mistralModels.unshift(process.env.MISTRAL_MODEL);
      }
      providers.push({
        providerName: "Mistral",
        models: Array.from(new Set(mistralModels)),
        createStream: streamMistral,
      });
    }

    if (process.env.OPENROUTER_API_KEY) {
      const openRouterModels = [
        "nvidia/nemotron-3.5-lightning:free",
        "nvidia/nemotron-3-super-120b-a12b:free",
        "poolside/laguna-s-2.1:free",
      ];
      if (process.env.OPENROUTER_MODEL) {
        openRouterModels.unshift(process.env.OPENROUTER_MODEL);
      }
      providers.push({
        providerName: "OpenRouter",
        models: Array.from(new Set(openRouterModels)),
        createStream: streamOpenRouter,
      });
    }

    if (process.env.GROQ_API_KEY) {
      const groqModels = [
        "openai/gpt-oss-120b",
        "groq/compound-mini",
        "groq/compound",
        "qwen/qwen3.8-27b",
        "qwen/qwen3.6-27b",
        "allam-2-7b",
        "openai/gpt-oss-20b",
      ];
      if (process.env.GROQ_MODEL) {
        groqModels.unshift(process.env.GROQ_MODEL);
      }
      providers.push({
        providerName: "Groq",
        models: Array.from(new Set(groqModels)),
        createStream: streamGroq,
      });
    }

    if (process.env.GITHUB_MODELS_TOKEN || process.env.GITHUB_TOKEN) {
      const githubModels = [
        "gpt-4o-mini",
        "Meta-Llama-3.1-8B-Instruct",
        "Phi-3.5-mini-instruct",
      ];
      if (process.env.GITHUB_MODEL) {
        githubModels.unshift(process.env.GITHUB_MODEL);
      }
      providers.push({
        providerName: "GitHub Models",
        models: Array.from(new Set(githubModels)),
        createStream: streamGitHubModels,
      });
    }

    const reqId = Math.random().toString(36).substring(2, 7);
    const working = await getWorkingStream(providers, messages, systemPrompt, reqId);

    let activeStream: AsyncGenerator<string>;
    let initialChunk: string | null = null;

    if (working) {
      activeStream = working.stream;
      initialChunk = working.initialChunk;
      console.log(`[REQ-${reqId}] Ready to stream via ${working.provider} (${working.model})`);
    } else {
      console.log(`[REQ-${reqId}] No provider succeeded. Using fallback message.`);
      initialChunk = fallbackReply(providers.length > 0);
      activeStream = fallbackMessageGenerator("");
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          if (initialChunk) {
            controller.enqueue(encoder.encode(formatAIChunk(initialChunk)));
          }
          for await (const chunk of activeStream!) {
            if (chunk) {
              controller.enqueue(encoder.encode(formatAIChunk(chunk)));
            }
          }
          controller.close();
        } catch (error) {
          console.error("[Stream Controller Error]:", error);
          try {
            controller.enqueue(
              encoder.encode(
                formatAIChunk(
                  "\n\n*My reply got cut off by a provider limit. Ask again, or email me at connect@sahilbansal.net.*"
                )
              )
            );
            controller.close();
          } catch (_) {}
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("[API Chat Route Global Error]:", error);
    const errorMessage =
      error instanceof Error ? error.message : "An unexpected error occurred";
    return new Response(
      JSON.stringify({ error: "Internal Server Error", detail: errorMessage }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
