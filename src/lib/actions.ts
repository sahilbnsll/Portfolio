"use server";

import { headers } from "next/headers";
import { ContactFormSchema, CONTACT_TOPICS } from "./schemas";
import { CONTACT_EMAIL } from "./seo";

export type ContactState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "message" | "topic", string>>;
  /** What the visitor typed, so a failed send never loses it. */
  values?: { name: string; email: string; message: string; topic: string };
};

/** Faster than a person can read the form and type a message: almost certainly a bot. */
const MIN_FILL_MS = 2500;
const MAX_FILL_MS = 24 * 60 * 60 * 1000;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;

// Best-effort, per server instance: enough to stop one client hammering the form. Formspree adds
// its own spam filtering behind this.
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

const GENERIC = `Your message didn't send. Please try again in a minute, or email me at ${CONTACT_EMAIL}.`;

export async function sendMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  const str = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const values = { name: str("name"), email: str("email"), message: str("message"), topic: str("topic") };

  // Honeypot: a field people never see. Pretend it worked so bots learn nothing.
  if (str("company").trim()) return { status: "success" };

  const started = Number(str("startedAt"));
  const elapsed = Date.now() - started;
  if (!Number.isFinite(started) || elapsed < MIN_FILL_MS || elapsed > MAX_FILL_MS) {
    return { status: "error", message: "That was quicker than expected. Please check your message and send it again.", values };
  }

  const parsed = ContactFormSchema.safeParse({
    ...values,
    topic: (CONTACT_TOPICS as readonly string[]).includes(values.topic) ? values.topic : null,
  });
  if (!parsed.success) {
    const fieldErrors: ContactState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<ContactState["fieldErrors"]>;
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors, values };
  }

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) {
    return { status: "error", message: `That's a lot of messages in a short time. Please wait a while, or email me at ${CONTACT_EMAIL}.`, values };
  }

  // Formspree form ids are public (they sit in any HTML form); the fallback is the site's own form.
  const formId = process.env.FORMSPREE_FORM_ID || "mreegklb";
  if (!/^[a-z0-9]+$/i.test(formId)) {
    console.error("contact: FORMSPREE_FORM_ID is missing or malformed");
    return { status: "error", message: GENERIC, values };
  }

  const { name, email, message, topic } = parsed.data;
  try {
    const res = await fetch(`https://formspree.io/f/${formId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name,
        email,
        message,
        topic: topic ?? "Not specified",
        _replyto: email,
        _subject: `Portfolio: ${topic ?? "New message"} from ${name.slice(0, 60)}`,
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("contact: Formspree responded", res.status);
      return { status: "error", message: GENERIC, values };
    }
    return { status: "success" };
  } catch (err) {
    console.error("contact: send failed", err instanceof Error ? err.name : "unknown");
    return { status: "error", message: GENERIC, values };
  }
}
