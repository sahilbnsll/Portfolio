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
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  CornerUpRight,
  Maximize2,
  Minimize2,
  RotateCcw,
  Square,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { parseActions } from "@/lib/chat-actions";
import { cn } from "@/lib/utils";
import ChatActions from "./ChatActions";
import { MAX_INPUT, useChat, type ChatMessage } from "./useChat";
import "./chat.css";

/** Starter questions, grouped by who usually asks them. */
const GROUPS: { who: string; questions: string[] }[] = [
  { who: "Hiring", questions: ["Is he open to new roles?", "Sum up his experience in 30 seconds"] },
  { who: "Engineering", questions: ["How did he cut AWS spend by 40%?", "Walk me through the Terraform migration"] },
  { who: "Freelance", questions: ["Can he audit my AWS bill?", "How does an engagement with him run?"] },
];

/** On pages people get questions about, the first ones are about that page. */
const ON_PAGE: [RegExp, string[]][] = [
  [/^\/projects\/[^/]+/, ["Explain this project in 30 seconds", "What was the hardest part?"]],
  [/^\/blog\/[^/]+/, ["What's the takeaway of this essay?", "Has he done this in production?"]],
  [/^\/(recruiter|resume)/, ["Why should we interview him?", "What are his gaps?"]],
  [/^\/job-match/, ["Which roles fit him best?", "How does this match work?"]],
  [/^\/aws-savings/, ["How do I get my AWS bill into this?", "Where do people usually overspend on AWS?"]],
  [/^\/terraform-plan/, ["What does the plan checker look for?", "How does he review Terraform changes?"]],
  [/^\/(on-call|incidents)/, ["What happened in the real incident?", "How does he handle a P1?"]],
  [/^\/break-it/, ["What should I break first?", "Has he run a multi-zone platform?"]],
  [/^\/wall/, ["How does the wall work?"]],
  [/^\/about/, ["Why did he choose DevOps?", "What is he like to work with?"]],
];

/** The page's own heading, for the note that says what the assistant can see. */
const TOLD = /^\/(projects|blog)\/[^/]+$|^\/(aws-savings|terraform-plan|on-call|break-it|downtime|job-match|recruiter|wall|stamps|privacy)$/;
function pageTitle(pathname: string): string {
  if (!TOLD.test(pathname)) return "";
  return document.querySelector("main h1")?.textContent?.trim() ?? "";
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
    <code className="rounded bg-panel px-1 py-0.5 font-mono text-[0.85em]">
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

const tool =
  "grid size-8 place-items-center rounded-md text-ink-3 transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

/** Under a finished answer: copy it, say whether it helped, ask again, or pass the question on to Sahil. */
function ReplyTools({
  m,
  text,
  latest,
  onRate,
  onPass,
  onRetry,
}: {
  m: ChatMessage;
  text: string;
  latest: boolean;
  onRate: (r: "good" | "bad") => void;
  onPass: () => Promise<boolean>;
  onRetry: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [passing, setPassing] = useState<"" | "going" | "failed">("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // the browser said no; the text can still be selected
    }
  };
  return (
    <div className="ml-[2.4rem] mt-3 text-[0.8rem] text-ink-2">
      <div className="flex items-center gap-0.5">
        <button type="button" onClick={copy} className={tool} aria-label={copied ? "Copied" : "Copy the answer"} title="Copy">
          {copied ? <Check aria-hidden className="size-4 text-ok" /> : <Copy aria-hidden className="size-4" />}
        </button>
        {(["good", "bad"] as const).map((r) => {
          const Icon = r === "good" ? ThumbsUp : ThumbsDown;
          const label = r === "good" ? "Good answer" : "Not a good answer";
          return (
            <button
              key={r}
              type="button"
              onClick={() => m.rated !== r && onRate(r)}
              // one opinion per answer, so the day's totals stay honest
              disabled={Boolean(m.rated) && m.rated !== r}
              aria-pressed={m.rated === r}
              aria-label={label}
              title={label}
              className={cn(tool, "disabled:pointer-events-none disabled:opacity-35", m.rated === r && "bg-ink text-paper")}
            >
              <Icon aria-hidden className="size-4" />
            </button>
          );
        })}
        {latest && (
          <button type="button" onClick={onRetry} className={tool} aria-label="Ask that again" title="Ask that again">
            <RotateCcw aria-hidden className="size-4" />
          </button>
        )}
      </div>
      <div role="status">
        {m.rated === "good" && <p className="mt-1">Glad that helped.</p>}
        {m.rated === "bad" && (
          <div className="mt-1.5 space-y-2">
            {m.passed ? (
              <p>
                Sahil will see your question. There&apos;s no name on it, so for a reply,{" "}
                <Link href="/contact" className="font-medium text-ink underline">
                  write to him
                </Link>
                .
              </p>
            ) : passing === "failed" ? (
              <p>
                That didn&apos;t go through. You can{" "}
                <Link href="/contact" className="font-medium text-ink underline">
                  write to Sahil
                </Link>{" "}
                instead.
              </p>
            ) : (
              <>
                <p>Sorry about that. Should Sahil see what you asked? Only that question goes to him, without your name.</p>
                <button
                  type="button"
                  disabled={passing === "going"}
                  onClick={async () => {
                    setPassing("going");
                    setPassing((await onPass()) ? "" : "failed");
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-frame bg-paper px-3 font-medium text-ink transition-colors hover:bg-ink hover:text-paper disabled:opacity-60"
                >
                  <CornerUpRight aria-hidden className="size-3.5" /> {passing === "going" ? "Passing it on…" : "Pass it on"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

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
      {live && <span aria-hidden className="term-cursor ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 bg-ink-3" />}
      {!live && !m.failed && <ChatActions actions={actions} onLeave={onLeave} onAsk={onAsk} />}
      {m.stopped && !m.failed && <p className="mt-2 text-[0.75rem] text-ink-3">Stopped.</p>}
    </div>
  );
});

const headButton = "size-10 place-items-center rounded-md text-ink-2 transition-colors hover:bg-ink hover:text-paper";

export default function ChatPanel({ onClose, draft = "" }: { onClose: () => void; draft?: string }) {
  const pathname = usePagePath();
  const [title, setTitle] = useState("");
  /** The page the visitor asked the assistant to ignore. */
  const [ignored, setIgnored] = useState("");
  useEffect(() => setTitle(pageTitle(pathname)), [pathname]);
  const sees = title && ignored !== pathname ? title : "";
  const { messages, status, send, retry, stop, clear, restore, rate, passOn } = useChat(sees ? pathname : undefined);

  const [input, setInput] = useState(draft);
  const [wide, setWide] = useState(false);
  const [away, setAway] = useState(false);
  const [slow, setSlow] = useState(false);
  const [undo, setUndo] = useState<ChatMessage[] | null>(null);
  const [announce, setAnnounce] = useState("");
  const titleId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const busy = status !== "idle";
  const last = messages[messages.length - 1];
  const onPage = title ? ON_PAGE.find(([at]) => at.test(pathname))?.[1] : undefined;

  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => {
    if (!draft) return;
    setInput(draft);
    inputRef.current?.focus();
  }, [draft]);

  const toLatest = () => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    setAway(false);
  };

  // Follow the conversation as it grows (words streaming in, a card's picture arriving), unless the
  // visitor scrolled up to read. A new question always brings the view back down.
  const pinned = useRef(true);
  const talking = messages.length > 0;
  useEffect(() => {
    const el = listRef.current;
    if (!el || !talking) return;
    const grown = new ResizeObserver(() => {
      if (pinned.current) el.scrollTop = el.scrollHeight;
    });
    grown.observe(el.firstElementChild!);
    return () => grown.disconnect();
  }, [talking]);
  useEffect(() => {
    if (status !== "waiting") return;
    pinned.current = true;
    listRef.current?.scrollTo(0, listRef.current.scrollHeight);
  }, [status]);

  // A provider that is busy can take a while; say so instead of looking stuck.
  useEffect(() => {
    setSlow(false);
    if (status !== "waiting") return;
    const t = window.setTimeout(() => setSlow(true), 6000);
    return () => window.clearTimeout(t);
  }, [status]);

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
    if (!text.trim() || text.length > MAX_INPUT || busy) return;
    setUndo(null);
    send(text);
    setInput("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
    // like a terminal: up brings the last question back to change it
    if (e.key === "ArrowUp" && !input) {
      const asked = messages.filter((m) => m.role === "user").pop();
      if (asked) {
        e.preventDefault();
        setInput(asked.content);
      }
    }
  };

  const startOver = () => {
    setUndo(messages);
    clear();
    inputRef.current?.focus();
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
      // on a phone the panel covers the page, so following a link has to put it away
      onClick={(e) => {
        const a = (e.target as Element).closest("a");
        if (a?.getAttribute("href")?.startsWith("/") && !a.hasAttribute("download")) leaveOnSmall();
      }}
      className={cn(
        "chat-panel fixed inset-0 z-[80] flex flex-col bg-paper text-ink sm:inset-auto sm:bottom-4 sm:right-4 sm:rounded-md sm:border-2 sm:border-frame sm:shadow-[6px_6px_0_rgb(var(--shade))]",
        wide ? "sm:h-[calc(100svh-2rem)] sm:w-[min(46rem,calc(100vw-2rem))]" : "sm:h-[min(42rem,calc(100svh-6rem))] sm:w-[26rem]",
      )}
    >
      <div className="screentone flex items-center gap-3 border-b-2 border-frame bg-panel py-2.5 pl-4 pr-2 sm:rounded-t-[4px]">
        <Face size={40} />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="display text-lg leading-tight">
            Ask about Sahil
          </h2>
          <p className="text-[0.75rem] font-semibold leading-tight text-[#a8380b] dark:text-accent">AI assistant, built from this site</p>
        </div>
        <div className="flex items-center">
          {messages.length > 0 && (
            <button type="button" onClick={startOver} className={cn(headButton, "grid")} aria-label="Start a new conversation" title="New conversation">
              <SquarePen aria-hidden className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setWide((w) => !w)}
            aria-pressed={wide}
            className={cn(headButton, "hidden sm:grid")}
            aria-label="Larger window"
            title={wide ? "Smaller window" : "Larger window"}
          >
            {wide ? <Minimize2 aria-hidden className="size-4" /> : <Maximize2 aria-hidden className="size-4" />}
          </button>
          <button type="button" onClick={onClose} className={cn(headButton, "grid")} aria-label="Close the assistant" title="Close">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={listRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            const below = el.scrollHeight - el.scrollTop - el.clientHeight;
            pinned.current = below < 60;
            setAway(below > 160);
          }}
          className="h-full overflow-y-auto overscroll-contain px-4 py-4 text-[0.9rem] leading-relaxed"
        >
          {messages.length === 0 ? (
            // a first page: Sahil's assistant says hello in a speed-lines panel, then the questions
            // people usually ask, grouped by who asks them
            <div className={cn("flex min-h-full flex-col gap-5", wide && "mx-auto max-w-[38rem]")}>
              {undo && (
                <p role="status" className="flex items-center justify-between gap-3 rounded-md border-2 border-frame bg-panel px-3 py-1.5 text-[0.8rem]">
                  Conversation cleared.
                  <button
                    type="button"
                    className="min-h-8 px-1 font-semibold underline"
                    onClick={() => {
                      restore(undo);
                      setUndo(null);
                      inputRef.current?.focus();
                    }}
                  >
                    Bring it back
                  </button>
                </p>
              )}
              <div className="relative flex items-end gap-3 pt-6">
                {/* speed lines burst from behind the face only, so the bubble stays clean */}
                <span
                  aria-hidden
                  className="speed-lines pointer-events-none absolute -right-6 bottom-[-1.5rem] size-44 rounded-full [mask-image:radial-gradient(circle,#000_30%,transparent_70%)]"
                />
                <p aria-hidden className="sfx absolute left-1 top-0 rotate-[-6deg] text-2xl">
                  Yo!
                </p>
                <div className="speech relative z-10 min-w-0 flex-1 !px-3.5 !py-2.5 leading-snug">
                  Hi! I&apos;ve read every case study, article and line of Sahil&apos;s résumé. Ask me anything about his work.
                </div>
                <span className="relative z-10">
                  <Face size={60} />
                </span>
              </div>

              <div className="space-y-4 pt-2">
                {onPage && <QuestionRow who="About this page" questions={onPage} onAsk={submit} />}
                {(onPage ? GROUPS.slice(0, 2) : GROUPS).map((g) => (
                  <QuestionRow key={g.who} who={g.who} questions={g.questions} onAsk={submit} />
                ))}
              </div>

              <p className="mt-auto text-[0.75rem] leading-snug text-ink-2">
                Answers come from this portfolio and can be wrong. For anything that matters,{" "}
                <Link href="/contact" className="underline">
                  write to Sahil
                </Link>
                .
              </p>
            </div>
          ) : (
            <ol className={cn("space-y-7 pb-2", wide && "mx-auto max-w-[38rem]")} aria-label="Conversation">
              {messages.map((m, i) => {
                const latest = i === messages.length - 1;
                const live = busy && latest && m.role === "assistant";
                if (m.role === "user")
                  return (
                    <li key={m.id} className="chat-turn flex justify-end">
                      <p className="speech speech-right max-w-[85%] whitespace-pre-wrap break-words !bg-panel !px-3.5 !py-2 font-medium">
                        <span className="sr-only">You: </span>
                        {m.content}
                      </p>
                    </li>
                  );
                return (
                  <li key={m.id} className="chat-turn">
                    <div className="flex items-end gap-2">
                      <Face size={30} />
                      <div className="speech min-w-0 max-w-[88%] !px-3.5 !py-2.5">
                        <span className="sr-only">Assistant: </span>
                        {live && !m.content ? (
                          <p className="flex items-baseline gap-2 text-ink-2">
                            <span aria-hidden className="chat-hmm sfx flex text-lg [&>i]:block [&>i]:pl-0.5">
                              Hmm<i>.</i>
                              <i>.</i>
                              <i>.</i>
                            </span>
                            <span className={slow ? "text-[0.8rem]" : "sr-only"}>{slow ? "Taking longer than usual. Still on it." : "Thinking"}</span>
                          </p>
                        ) : (
                          <Reply m={m} live={live} onLeave={leaveOnSmall} onAsk={latest && !busy ? submit : undefined} />
                        )}
                        {m.failed && latest && !busy && (
                          <button
                            type="button"
                            onClick={retry}
                            className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-frame px-3 text-[0.8rem] font-medium text-ink transition-colors hover:bg-ink hover:text-paper"
                          >
                            <RotateCcw aria-hidden className="size-3.5" /> Try again
                          </button>
                        )}
                      </div>
                    </div>
                    {!live && !m.failed && (
                      <ReplyTools
                        m={m}
                        text={parseActions(m.content).cleanText}
                        latest={latest && !busy}
                        onRate={(r) => rate(m.id, r)}
                        onPass={() => passOn(m.id)}
                        onRetry={retry}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        {away && messages.length > 0 && (
          <button
            type="button"
            onClick={toLatest}
            className="absolute bottom-3 left-1/2 inline-flex min-h-9 -translate-x-1/2 items-center gap-1.5 rounded-md border-2 border-frame bg-ink px-3 text-[0.8rem] font-medium text-paper"
          >
            <ArrowDown aria-hidden className="size-3.5" /> Latest
          </button>
        )}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>

      <form
        className="border-t-2 border-frame p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className={cn(wide && "mx-auto max-w-[38rem]")}>
          {title && (
            <p className="mb-2 flex items-center gap-2 text-[0.75rem] text-ink-2">
              <span className="min-w-0 flex-1 truncate">
                {sees ? (
                  <>
                    Can see this page: <span className="font-semibold text-ink">{title}</span>
                  </>
                ) : (
                  "Not looking at this page."
                )}
              </span>
              <button type="button" onClick={() => setIgnored(sees ? pathname : "")} className="min-h-6 shrink-0 underline hover:text-ink">
                {sees ? "Leave it out" : "Include it"}
              </button>
            </p>
          )}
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
              enterKeyHint="send"
              placeholder="Ask about his work or availability…"
              aria-invalid={over || undefined}
              aria-describedby={near ? `${titleId}-count` : undefined}
              // 16px on phones, or iOS zooms the page in when the box is tapped
              className="max-h-36 min-h-9 flex-1 resize-none bg-transparent px-2.5 py-2 text-base leading-snug text-ink outline-none placeholder:text-ink-3 sm:text-[0.9rem]"
            />
            {busy ? (
              <button type="button" onClick={stop} className="grid size-10 shrink-0 place-items-center rounded-md bg-ink text-paper" aria-label="Stop the answer">
                <Square aria-hidden className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() || over}
                className="grid size-10 shrink-0 place-items-center rounded-md border-2 border-frame bg-accent text-accent-ink transition-opacity disabled:opacity-35"
                aria-label="Send"
              >
                <ArrowUp aria-hidden className="size-4" />
              </button>
            )}
          </div>
          <div className="mt-1.5 flex justify-between gap-3 px-1 text-[0.75rem] text-ink-3">
            <span>
              Don&apos;t share anything sensitive.{" "}
              <Link href="/privacy" className="underline">
                Privacy
              </Link>
            </span>
            {near ? (
              <span id={`${titleId}-count`} className={over ? "font-medium text-red-700 dark:text-red-400" : ""}>
                {input.length}/{MAX_INPUT}
              </span>
            ) : (
              <span className="hidden sm:block">Shift+Enter for a new line</span>
            )}
          </div>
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
      <p className="mb-1.5 text-[0.8rem] font-semibold text-ink-2">{who}</p>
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
