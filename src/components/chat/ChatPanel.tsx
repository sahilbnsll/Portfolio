"use client";

import {
  memo,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { usePagePath } from "@/hooks/usePagePath";
import Image from "@/components/ui/image";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp, RotateCcw, Square, Trash2, X } from "lucide-react";
import { parseActions } from "@/lib/chat-actions";
import ChatActions from "./ChatActions";
import { MAX_INPUT, useChat, type ChatMessage } from "./useChat";

/** Starter questions, grouped by who usually asks them. */
const GROUPS: { who: string; questions: string[] }[] = [
  {
    who: "Hiring",
    questions: [
      "Is he open to new roles?",
      "Sum up his experience in 30 seconds",
    ],
  },
  {
    who: "Engineering",
    questions: [
      "How did he cut AWS spend by 40%?",
      "Walk me through the Terraform migration",
    ],
  },
  {
    who: "Freelance",
    questions: [
      "Can he audit my AWS bill?",
      "How does an engagement with him run?",
    ],
  },
];

/** On a case study or an article, the first question is about the page being read. */
function pageQuestion(pathname: string): string | null {
  if (typeof document === "undefined") return null;
  const title = document.querySelector("main h1")?.textContent?.trim();
  if (!title) return null;
  if (/^\/projects\/[^/]+/.test(pathname))
    return `Explain "${title}" in 30 seconds`;
  if (/^\/blog\/[^/]+/.test(pathname))
    return `What's the takeaway of "${title}"?`;
  return null;
}

/** Sahil's face, inked round, for the header and beside each answer. */
function Face({ size }: { size: number }) {
  return (
    <span
      aria-hidden
      className="relative block shrink-0 overflow-hidden rounded-full border-2 border-frame bg-panel"
      style={{ width: size, height: size }}
    >
      <Image
        src="/img/avatar.jpg"
        alt=""
        fill
        sizes={`${size}px`}
        className="manga-photo object-cover"
      />
    </span>
  );
}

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
        <a
          href={href}
          target={href.startsWith("mailto:") ? undefined : "_blank"}
          rel="noopener noreferrer nofollow"
          className="link-underline font-medium text-ink"
        >
          {children}
        </a>
      );
    return <>{children}</>;
  },
  img: () => null,
  p: ({ children }) => <p className="[&:not(:first-child)]:mt-2">{children}</p>,
  ul: ({ children }) => (
    <ul className="mt-2 list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-2 list-decimal space-y-1 pl-5">{children}</ol>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-ink">{children}</strong>
  ),
  code: ({ children }) => (
    <code className="rounded bg-panel px-1 py-0.5 font-mono text-[0.82em]">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="mt-2 overflow-x-auto rounded-lg bg-term p-3 font-mono text-xs text-term-fg">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="mt-2 overflow-x-auto">
      <table className="text-xs">{children}</table>
    </div>
  ),
};

const Reply = memo(function Reply({
  m,
  live,
  onLeave,
  onAsk,
}: {
  m: ChatMessage;
  live: boolean;
  onLeave: () => void;
  /** Only on the latest reply: follow-up questions are sent through it. */
  onAsk?: (q: string) => void;
}) {
  const { cleanText, actions } = parseActions(m.content);
  return (
    <div className={m.failed ? "text-ink-2" : "text-ink"}>
      {cleanText ? (
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD} skipHtml>
          {cleanText}
        </ReactMarkdown>
      ) : null}
      {live && (
        <span
          aria-hidden
          className="term-cursor ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 bg-ink-3"
        />
      )}
      {!live && !m.failed && (
        <ChatActions actions={actions} onLeave={onLeave} onAsk={onAsk} />
      )}
      {m.stopped && !m.failed && (
        <p className="mt-2 text-[0.72rem] text-ink-3">Stopped.</p>
      )}
    </div>
  );
});

export default function ChatPanel({ onClose }: { onClose: () => void }) {
  const { messages, status, send, retry, stop, clear } = useChat();
  const pathname = usePagePath();
  const [onPage, setOnPage] = useState<string | null>(null);
  useEffect(() => setOnPage(pageQuestion(pathname)), [pathname]);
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
    if (
      el.scrollHeight - el.scrollTop - el.clientHeight < 120 ||
      status === "waiting"
    )
      el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  // One announcement per finished reply; streaming tokens would flood a screen reader.
  const prevStatus = useRef(status);
  useEffect(() => {
    if (
      prevStatus.current !== "idle" &&
      status === "idle" &&
      last?.role === "assistant"
    ) {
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
      className="glass-strong fixed inset-0 z-[80] flex flex-col text-ink sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[min(40rem,calc(100svh-6rem))] sm:w-[25rem] sm:rounded-md sm:border-2 sm:border-frame sm:shadow-[6px_6px_0_rgb(var(--shade))]"
    >
      <header className="screentone flex items-center gap-3 border-b-2 border-frame bg-panel px-4 py-3 sm:rounded-t-[4px]">
        <span className="relative">
          <Face size={40} />
          <span
            aria-hidden
            className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-paper bg-ok"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#a8380b] dark:text-accent">
            AI assistant
          </p>
          <h2 id={titleId} className="display text-lg leading-tight">
            Ask about Sahil
          </h2>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="grid h-9 w-9 place-items-center rounded-full text-ink-2 hover:bg-panel hover:text-ink"
            aria-label="Clear the conversation"
            title="Clear the conversation"
          >
            <Trash2 aria-hidden className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-full text-ink-2 hover:bg-panel hover:text-ink"
          aria-label="Close the assistant"
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      </header>

      <div
        ref={listRef}
        className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 text-[0.9rem] leading-relaxed"
      >
        {messages.length === 0 ? (
          // a first page: Sahil's assistant says hello in a speed-lines panel, then the questions
          // people usually ask, grouped by who asks them
          <div className="flex min-h-full flex-col gap-5">
            <div className="relative flex items-end gap-3 pt-6">
              {/* speed lines burst from behind the face only, so the bubble stays clean */}
              <span
                aria-hidden
                className="speed-lines absolute -right-6 bottom-[-1.5rem] size-44 rounded-full [mask-image:radial-gradient(circle,#000_30%,transparent_70%)]"
              />
              <p
                aria-hidden
                className="sfx absolute left-1 top-0 rotate-[-6deg] text-2xl"
              >
                Yo!
              </p>
              <div className="speech relative z-10 min-w-0 flex-1 !px-3.5 !py-2.5 text-[0.9rem] leading-snug">
                Hi! I&apos;ve read every case study, article and line of
                Sahil&apos;s résumé. Ask me anything about his work.
              </div>
              <span className="relative z-10">
                <Face size={60} />
              </span>
            </div>

            <p className="font-mono text-[0.7rem] text-ink-2">
              Pick a question, or write your own below.
            </p>

            <div className="space-y-4">
              {onPage && (
                <QuestionRow
                  who="This page"
                  questions={[onPage]}
                  onAsk={submit}
                />
              )}
              {GROUPS.map((g) => (
                <QuestionRow
                  key={g.who}
                  who={g.who}
                  questions={g.questions}
                  onAsk={submit}
                />
              ))}
            </div>

            <p className="mt-auto text-[0.72rem] leading-snug text-ink-3">
              Answers come from this portfolio and can be wrong. For anything
              that matters,{" "}
              <Link href="/contact" className="underline">
                write to Sahil
              </Link>
              .
            </p>
          </div>
        ) : (
          <ol className="space-y-7 pb-2" aria-label="Conversation">
            {messages.map((m, i) => {
              const live =
                busy && i === messages.length - 1 && m.role === "assistant";
              return (
                <li
                  key={m.id}
                  className={
                    m.role === "user"
                      ? "flex justify-end"
                      : "flex items-end gap-2"
                  }
                >
                  {m.role === "user" ? (
                    <p className="speech speech-right max-w-[85%] whitespace-pre-wrap break-words !bg-panel !px-3.5 !py-2 font-medium">
                      <span className="sr-only">You: </span>
                      {m.content}
                    </p>
                  ) : (
                    <>
                      <Face size={30} />
                      <div className="speech min-w-0 max-w-[88%] !px-3.5 !py-2.5">
                        <span className="sr-only">Assistant: </span>
                        {status === "waiting" && live && !m.content ? (
                          <p
                            className="flex items-center gap-2 text-ink-3"
                            aria-label="Thinking"
                          >
                            <span
                              aria-hidden
                              className="sfx text-lg motion-safe:animate-pulse"
                            >
                              Hmm…
                            </span>
                          </p>
                        ) : (
                          <Reply m={m} live={live} onLeave={leaveOnSmall} onAsk={i === messages.length - 1 && !busy ? submit : undefined} />
                        )}
                        {m.failed && i === messages.length - 1 && !busy && (
                          <button
                            type="button"
                            onClick={retry}
                            className="mt-2 inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-accent hover:underline"
                          >
                            <RotateCcw aria-hidden className="h-3.5 w-3.5" />{" "}
                            Try again
                          </button>
                        )}
                      </div>
                    </>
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
            placeholder="Ask about his work, stack or availability…"
            aria-invalid={over || undefined}
            aria-describedby={near ? `${titleId}-count` : undefined}
            className="max-h-36 min-h-9 flex-1 resize-none bg-transparent px-2.5 py-2 text-[0.9rem] text-ink outline-none placeholder:text-ink-3"
          />
          {busy ? (
            <button
              type="button"
              onClick={stop}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-ink text-paper"
              aria-label="Stop the answer"
            >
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
        <div className="mt-1.5 flex justify-between px-1 text-[0.7rem] text-ink-3">
          <span>
            Enter to send, Shift+Enter for a new line. Don&apos;t share anything
            sensitive.{" "}
            <Link href="/privacy" className="underline">
              Privacy
            </Link>
          </span>
          {near && (
            <span
              id={`${titleId}-count`}
              className={
                over ? "font-medium text-red-700 dark:text-red-400" : ""
              }
            >
              {input.length}/{MAX_INPUT}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

/** A row of questions under a small label, each a reply the visitor can send with one tap. */
function QuestionRow({
  who,
  questions,
  onAsk,
}: {
  who: string;
  questions: string[];
  onAsk: (q: string) => void;
}) {
  return (
    <div>
      <p className="eyebrow mb-1.5 text-[0.7rem]">{who}</p>
      <ul className="flex flex-wrap gap-2">
        {questions.map((q) => (
          <li key={q} className="min-w-0">
            <button
              type="button"
              onClick={() => onAsk(q)}
              className="group flex min-h-9 items-center gap-1.5 rounded-[1.25rem] border-[1.5px] border-frame bg-paper px-3.5 py-1.5 text-left text-[0.8rem] leading-snug text-ink transition-[transform,background-color,color] hover:-translate-y-px hover:bg-ink hover:text-paper"
            >
              <span className="min-w-0">{q}</span>
              <ArrowUp
                aria-hidden
                className="size-3.5 shrink-0 rotate-45 text-accent transition-transform group-hover:rotate-90"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
