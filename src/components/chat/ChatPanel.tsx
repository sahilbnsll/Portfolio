"use client";

import { memo, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp, RotateCcw, Square, Trash2, X } from "lucide-react";
import { parseActions } from "@/lib/chat-actions";
import ChatActions from "./ChatActions";
import { MAX_INPUT, useChat, type ChatMessage } from "./useChat";

const SUGGESTIONS = [
  "What does Sahil work on?",
  "Is he open to new roles?",
  "How did he cut AWS spend by 40%?",
  "Show me his best project",
];

/** Links stay on the page for site paths and open a new tab for anything else; images are not rendered. */
const MD: Components = {
  a: ({ href = "", children }) => {
    if (href.startsWith("/"))
      return (
        <Link href={href} className="link-underline font-medium text-ink">
          {children}
        </Link>
      );
    if (/^(https?:|mailto:)/.test(href))
      return (
        <a href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer nofollow" className="link-underline font-medium text-ink">
          {children}
        </a>
      );
    return <>{children}</>;
  },
  img: () => null,
  p: ({ children }) => <p className="[&:not(:first-child)]:mt-2">{children}</p>,
  ul: ({ children }) => <ul className="mt-2 list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="mt-2 list-decimal space-y-1 pl-5">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  code: ({ children }) => <code className="rounded bg-panel px-1 py-0.5 font-mono text-[0.82em]">{children}</code>,
  pre: ({ children }) => <pre className="mt-2 overflow-x-auto rounded-lg bg-term p-3 font-mono text-xs text-term-fg">{children}</pre>,
  table: ({ children }) => (
    <div className="mt-2 overflow-x-auto">
      <table className="text-xs">{children}</table>
    </div>
  ),
};

const Reply = memo(function Reply({ m, live, onLeave }: { m: ChatMessage; live: boolean; onLeave: () => void }) {
  const { cleanText, actions } = parseActions(m.content);
  return (
    <div className={m.failed ? "text-ink-2" : "text-ink"}>
      {cleanText ? (
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD} skipHtml>
          {cleanText}
        </ReactMarkdown>
      ) : null}
      {live && <span aria-hidden className="term-cursor ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 bg-ink-3" />}
      {!live && !m.failed && <ChatActions actions={actions} onLeave={onLeave} />}
      {m.stopped && !m.failed && <p className="mt-2 text-[0.72rem] text-ink-3">Stopped.</p>}
    </div>
  );
});

export default function ChatPanel({ onClose }: { onClose: () => void }) {
  const { messages, status, send, retry, stop, clear } = useChat();
  const [input, setInput] = useState("");
  const [announce, setAnnounce] = useState("");
  const titleId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const busy = status !== "idle";
  const last = messages[messages.length - 1];

  useEffect(() => inputRef.current?.focus(), []);

  // Follow the reply as it streams, unless the visitor scrolled up to read.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 120 || status === "waiting") el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  // One announcement per finished reply; streaming tokens would flood a screen reader.
  const prevStatus = useRef(status);
  useEffect(() => {
    if (prevStatus.current !== "idle" && status === "idle" && last?.role === "assistant") {
      setAnnounce(parseActions(last.content).cleanText.slice(0, 400));
    }
    prevStatus.current = status;
  }, [status, last]);

  // Grow the box with the text, up to about six lines.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  const submit = (text = input) => {
    if (!text.trim() || busy) return;
    send(text);
    setInput("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const leaveOnSmall = () => {
    if (window.matchMedia("(max-width: 639px)").matches) onClose();
  };

  const over = input.length > MAX_INPUT;
  const near = input.length > MAX_INPUT * 0.85;

  return (
    <div
      role="dialog"
      aria-labelledby={titleId}
      data-chat
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      className="fixed inset-0 z-[80] flex flex-col bg-paper text-ink sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[min(40rem,calc(100svh-6rem))] sm:w-[25rem] sm:rounded-md sm:border-2 sm:border-frame sm:shadow-[6px_6px_0_rgb(var(--shade))]"
    >
      <header className="flex items-center gap-3 border-b-2 border-frame px-4 py-3">
        <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-md border-2 border-frame bg-accent font-serif text-sm italic text-accent-ink">
          SB
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-sm font-semibold leading-tight">
            Ask about Sahil
          </h2>
          <p className="text-[0.72rem] leading-tight text-ink-3">An AI assistant. It can be wrong; Sahil reads his email.</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={clear} className="grid h-9 w-9 place-items-center rounded-full text-ink-2 hover:bg-panel hover:text-ink" aria-label="Clear the conversation" title="Clear the conversation">
            <Trash2 aria-hidden className="h-4 w-4" />
          </button>
        )}
        <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full text-ink-2 hover:bg-panel hover:text-ink" aria-label="Close the assistant">
          <X aria-hidden className="h-4 w-4" />
        </button>
      </header>

      <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 text-[0.9rem] leading-relaxed">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-end">
            <p className="font-serif text-2xl leading-snug">Hi. I answer questions about Sahil&apos;s work, from his own portfolio.</p>
            <p className="mt-2 text-sm text-ink-2">Try one of these, or ask your own.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => submit(s)}
                    className="rounded-md border-2 border-frame bg-paper px-3.5 py-2 text-left text-[0.8rem] text-ink-2 shadow-[2px_2px_0_rgb(var(--shade))] transition-[transform,box-shadow,color] hover:-translate-x-px hover:-translate-y-px hover:text-ink hover:shadow-[3px_3px_0_rgb(var(--shade))]"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol className="space-y-8 pb-2" aria-label="Conversation">
            {messages.map((m, i) => {
              const live = busy && i === messages.length - 1 && m.role === "assistant";
              return (
                <li key={m.id} className={m.role === "user" ? "flex justify-end" : ""}>
                  {m.role === "user" ? (
                    <p className="speech speech-right max-w-[85%] whitespace-pre-wrap break-words !px-3.5 !py-2 font-medium">
                      <span className="sr-only">You: </span>
                      {m.content}
                    </p>
                  ) : (
                    <div className="speech max-w-[94%] !px-3.5 !py-2.5">
                      <span className="sr-only">Assistant: </span>
                      {status === "waiting" && live && !m.content ? (
                        <p className="flex items-center gap-1.5 text-ink-3" aria-label="Thinking">
                          {[0, 1, 2].map((d) => (
                            <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-3" style={{ animationDelay: `${d * 160}ms` }} />
                          ))}
                        </p>
                      ) : (
                        <Reply m={m} live={live} onLeave={leaveOnSmall} />
                      )}
                      {m.failed && i === messages.length - 1 && !busy && (
                        <button type="button" onClick={retry} className="mt-2 inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-accent hover:underline">
                          <RotateCcw aria-hidden className="h-3.5 w-3.5" /> Try again
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>

      <form
        className="border-t-2 border-frame p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex items-end gap-2 rounded-md border-2 border-frame bg-paper p-1.5 focus-within:shadow-[3px_3px_0_rgb(var(--accent))]">
          <label htmlFor={`${titleId}-q`} className="sr-only">
            Your question
          </label>
          <textarea
            id={`${titleId}-q`}
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask about his work, stack or availability"
            aria-invalid={over || undefined}
            aria-describedby={near ? `${titleId}-count` : undefined}
            className="max-h-36 min-h-9 flex-1 resize-none bg-transparent px-2.5 py-2 text-[0.9rem] text-ink outline-none placeholder:text-ink-3"
          />
          {busy ? (
            <button type="button" onClick={stop} className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-ink text-paper" aria-label="Stop the answer">
              <Square aria-hidden className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || over}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md border-2 border-frame bg-accent text-white transition-opacity disabled:opacity-35"
              aria-label="Send"
            >
              <ArrowUp aria-hidden className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-1.5 flex justify-between px-1 text-[0.68rem] text-ink-3">
          <span>
            Enter to send. Don&apos;t share anything sensitive. <Link href="/privacy" className="underline">Privacy</Link>
          </span>
          {near && (
            <span id={`${titleId}-count`} className={over ? "font-medium text-red-700 dark:text-red-400" : ""}>
              {input.length}/{MAX_INPUT}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
