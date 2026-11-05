"use client";

import { cn } from "@/lib/utils";
import { Message } from "ai";
import { Bot, Check, Copy } from "lucide-react";
import Link from "next/link";
import Markdown from "react-markdown";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import ChatActionCard from "./ChatActionCard";
import { parseActions } from "@/lib/chat-actions";

interface ChatMessageProps {
  message: Message;
  isLatest?: boolean;
  /** The reply is still streaming in. */
  streaming?: boolean;
}

/** Replies already typed out once: reopening the chat shows them whole instead of typing them again. */
const typed = new Set<string>();

/**
 * What the typewriter may show of a half-typed reply: an unfinished link shows as its plain words
 * and an unclosed ** or ` is held back, so raw markdown never flashes and then snaps into place.
 */
function safePrefix(s: string): string {
  s = s.replace(/\[([^\]\n]*)\]?(\([^)\n]*)?$/, "$1");
  if ((s.match(/\*\*/g) ?? []).length % 2) s = s.slice(0, s.lastIndexOf("**")) + s.slice(s.lastIndexOf("**") + 2);
  if ((s.match(/`/g) ?? []).length % 2) s = s.slice(0, s.lastIndexOf("`")) + s.slice(s.lastIndexOf("`") + 1);
  return s.replace(/[*_]+$/, "");
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default memo(function ChatMessage({ message: { role, content, id }, isLatest = false, streaming = false }: ChatMessageProps) {
  const isBot = role === "assistant";
  const { cleanText, actions } = useMemo(() => parseActions(content), [content]);

  // Only the newest reply types itself out; everything else is shown whole.
  const [animate] = useState(() => isBot && isLatest && !typed.has(id) && !reducedMotion());
  const [shown, setShown] = useState(() => (animate ? 0 : Number.POSITIVE_INFINITY));
  const target = useRef(cleanText.length);
  target.current = cleanText.length;
  const live = useRef(streaming);
  live.current = streaming;

  // One frame loop that never restarts while text streams in: it carries on from where it is,
  // at a steady pace, catching up faster when the stream gets ahead of it.
  useEffect(() => {
    if (!animate) return;
    let raf = 0;
    let at = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const goal = target.current;
      if (at < goal) {
        const rate = Math.max(110, (goal - at) / 0.5); // characters per second
        at = Math.min(goal, at + Math.max(1, Math.round((rate * dt) / 1000)));
        setShown(at);
      }
      if (at >= goal && !live.current) {
        typed.add(id);
        setShown(Number.POSITIVE_INFINITY);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [animate, id]);

  const done = shown >= cleanText.length && !(animate && streaming);
  const text = done ? cleanText : safePrefix(cleanText.slice(0, shown));
  const hasActions = actions.length > 0;
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(cleanText).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }).catch(() => {});
  };

  return (
    <div className={cn("mb-3 flex items-start sm:mb-4 animate-fade-in-up", isBot ? "justify-start" : "justify-end", !isBot && "animate-pop-in")}>
      {isBot && <span aria-hidden="true" className="mr-2 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary sm:mr-2.5"><Bot className="size-3.5" /></span>}
      <div
        className={cn(
          "group/msg relative min-w-0 break-words rounded-xl border px-3.5 py-2.5 text-sm shadow-sm sm:px-4 sm:py-3 sm:text-base",
          isBot ? "border-border/60 bg-secondary/90 text-secondary-foreground" : "border-primary bg-primary text-primary-foreground",
          hasActions ? "max-w-[280px] sm:max-w-80" : "max-w-[240px] sm:max-w-72",
        )}
      >
        {/* While typing, a caret sits at the end of the last line (chat-typing in globals.css). */}
        <div className={cn(isBot && !done && "chat-typing")}>
          <Markdown
            components={{
              a: ({ node, href = "", ...props }) => {
                const cls = "break-words font-semibold underline underline-offset-2 hover:text-primary";
                // Site pages navigate in place; other sites open in a new tab, and mail links open the mail app.
                if (/^(https?:)?\/\//.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...props} />;
                if (/^(mailto|tel):/.test(href)) return <a href={href} className={cls} {...props} />;
                return <Link href={href} className={cls} {...props} />;
              },
              p: ({ node, ...props }) => <p className="mt-2.5 leading-relaxed first:mt-0" {...props} />,
              ul: ({ node, ...props }) => <ul className="mt-2.5 list-inside list-disc space-y-1 text-sm first:mt-0" {...props} />,
            }}
          >
            {text || "​"}
          </Markdown>
        </div>

        {isBot && done && cleanText.length > 40 && (
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? "Copied" : "Copy reply"}
            className="absolute -bottom-2.5 right-2 flex items-center gap-1 rounded-full border border-border/70 bg-background px-2 py-0.5 text-micro text-muted-foreground opacity-0 shadow-sm transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover/msg:opacity-100"
          >
            {copied ? <Check className="size-3 text-primary" /> : <Copy className="size-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        )}

        {/* Cards arrive once the sentence above them is complete. */}
        {isBot && hasActions && done && (
          <div className="animate-fade-in-up">
            <ChatActionCard actions={actions} isLatest={isLatest} />
          </div>
        )}
      </div>
    </div>
  );
});
