"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { count } from "@/lib/count";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Set when the reply failed or was stopped; the text says what happened. */
  failed?: boolean;
  stopped?: boolean;
  /** What the visitor thought of the answer, and whether they passed their question on to Sahil. */
  rated?: "good" | "bad";
  passed?: boolean;
};

export type ChatStatus = "idle" | "waiting" | "streaming";

export const MAX_INPUT = 2000;
const MAX_ASSISTANT = 4000;
const HISTORY_SENT = 12;
const STORE_KEY = "chat-v2";
const STORE_MAX = 30;

const uid = () => Math.random().toString(36).slice(2, 10);

function load(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is ChatMessage =>
          !!m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && typeof m.content === "string",
      )
      .slice(-STORE_MAX);
  } catch {
    return [];
  }
}

/** What to tell the visitor for a failed request, without leaking anything technical. */
async function failureText(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: unknown };
    if (typeof data.message === "string" && data.message.length < 200) return data.message;
  } catch {
    // Not JSON: fall through.
  }
  return res.status === 429
    ? "You're asking faster than I can answer. Give it a minute and try again."
    : "Something went wrong on my side. Try again in a moment.";
}

/**
 * The conversation: sends the recent turns to /api/chat and streams the plain-text reply in.
 * Kept in session storage so it survives page changes and is gone when the tab closes.
 */
export function useChat(page?: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const abortRef = useRef<AbortController | null>(null);
  const loaded = useRef(false);
  const pageRef = useRef(page);
  pageRef.current = page;

  useEffect(() => {
    setMessages(load());
    loaded.current = true;
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!loaded.current || status !== "idle") return;
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-STORE_MAX)));
    } catch {
      // Storage full or blocked: the chat still works for this page.
    }
  }, [messages, status]);

  const patch = (id: string, change: Partial<ChatMessage> | ((m: ChatMessage) => Partial<ChatMessage>)) =>
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...(typeof change === "function" ? change(m) : change) } : m)));

  const run = useCallback(async (history: ChatMessage[]) => {
    const reply: ChatMessage = { id: uid(), role: "assistant", content: "" };
    setMessages([...history, reply]);
    setStatus("waiting");
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const payload = history
      .filter((m) => !m.failed && m.content.trim())
      .slice(-HISTORY_SENT)
      .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? MAX_INPUT : MAX_ASSISTANT) }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payload, ...(pageRef.current ? { page: pageRef.current } : {}) }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        patch(reply.id, { content: await failureText(res), failed: true });
        return;
      }
      setStatus("streaming");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        const snapshot = text;
        patch(reply.id, { content: snapshot });
      }
      text += decoder.decode();
      if (!text.trim()) patch(reply.id, { content: "I didn't get an answer back. Try asking again.", failed: true });
      else patch(reply.id, { content: text });
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        patch(reply.id, (m) => (m.content.trim() ? { stopped: true } : { content: "Stopped.", stopped: true, failed: true }));
      } else {
        patch(reply.id, (m) =>
          m.content.trim()
            ? { content: `${m.content}\n\n*The connection dropped before the answer finished.*`, stopped: true }
            : { content: "I couldn't reach the assistant. Check your connection and try again.", failed: true },
        );
      }
    } finally {
      if (abortRef.current === ctrl) abortRef.current = null;
      setStatus("idle");
    }
  }, []);

  const send = useCallback(
    (text: string) => {
      const content = text.trim().slice(0, MAX_INPUT);
      if (!content || status !== "idle") return;
      count("chat-ask");
      void run([...messages, { id: uid(), role: "user", content }]);
    },
    [messages, run, status],
  );

  /** Asks the last question again, dropping the failed reply. */
  const retry = useCallback(() => {
    if (status !== "idle") return;
    const lastUser = messages.map((m) => m.role).lastIndexOf("user");
    if (lastUser < 0) return;
    void run(messages.slice(0, lastUser + 1));
  }, [messages, run, status]);

  /** Puts a cleared conversation back. */
  const restore = useCallback((all: ChatMessage[]) => setMessages(all), []);

  const rate = useCallback((id: string, rated: "good" | "bad") => {
    count(rated === "good" ? "chat-good" : "chat-bad");
    patch(id, { rated });
  }, []);

  /** Sends one question to Sahil's desk, because the visitor pressed the button for it. */
  const passOn = useCallback(
    async (id: string): Promise<boolean> => {
      const at = messages.findIndex((m) => m.id === id);
      const asked = messages.slice(0, at).reverse().find((m) => m.role === "user");
      if (!asked) return false;
      try {
        const res = await fetch("/api/question", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: asked.content.slice(0, 500) }) });
        if (res.ok) patch(id, { passed: true });
        return res.ok;
      } catch {
        return false;
      }
    },
    [messages],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    try {
      sessionStorage.removeItem(STORE_KEY);
    } catch {
      // Nothing to clear.
    }
  }, []);

  return { messages, status, send, retry, stop, clear, restore, rate, passOn };
}
