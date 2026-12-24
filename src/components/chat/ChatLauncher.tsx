"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePagePath } from "@/hooks/usePagePath";
import Image from "@/components/ui/image";
import { Sparkles } from "lucide-react";

// The panel (markdown, actions, form) loads on the first open, not with every page.
const ChatPanel = dynamic(() => import("./ChatPanel"), {
  ssr: false,
  loading: () => (
    <div
      data-chat
      role="status"
      className="fixed inset-0 z-[80] grid place-items-center bg-paper text-sm text-ink-3 sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[min(40rem,calc(100svh-6rem))] sm:w-[25rem] sm:rounded-md sm:border-2 sm:border-frame sm:shadow-[6px_6px_0_rgb(var(--shade))]"
    >
      Opening the assistant…
    </div>
  ),
});

/** What the launcher's bubble says: about the page being read where there is one. */
function prompt(pathname: string): string {
  if (/^\/projects\/[^/]+/.test(pathname)) return "Questions about this project?";
  if (/^\/blog\/[^/]+/.test(pathname)) return "Ask me about this article";
  if (/^\/(recruiter|job-match)/.test(pathname)) return "Hiring? Ask me anything";
  if (/^\/(aws-savings|terraform-plan|downtime|break-it|on-call)/.test(pathname)) return "Stuck? Ask me";
  if (pathname.startsWith("/resume")) return "Ask about his experience";
  if (pathname.startsWith("/contact")) return "Ask before you write";
  return "Got a question? Ask me";
}

/** The floating "Ask about Sahil" button and its panel. Other parts of the site can open it with `chat:open`, and hand it a question as the event's `detail`. */
export default function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const pathname = usePagePath();
  // On the home page the hero has its own calls to action (and its letter sits bottom right),
  // so the button waits until the hero has scrolled away, like the header.
  const [pastHero, setPastHero] = useState(false);
  const hidden = pathname === "/" && !pastHero && !open;

  useEffect(() => {
    if (pathname !== "/") return;
    const check = () => setPastHero(window.scrollY > window.innerHeight * 0.85);
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [pathname]);

  // On phones the bubble sits over the page (on /resume, over the PDF button), so it greets for a
  // moment and then folds away on the first scroll, leaving the avatar.
  const [teaser, setTeaser] = useState(true);
  useEffect(() => {
    setTeaser(true);
    const fold = () => setTeaser(false);
    const timer = window.setTimeout(fold, 4000);
    window.addEventListener("scroll", fold, { passive: true, once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", fold);
    };
  }, [pathname]);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus());
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const q: unknown = (e as CustomEvent).detail;
      setAsked(typeof q === "string" ? q : "");
      setOpen(true);
    };
    window.addEventListener("chat:open", onOpen);
    return () => window.removeEventListener("chat:open", onOpen);
  }, []);

  // The panel covers the page on phones: keep the page behind it from scrolling.
  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 639px)").matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      {open ? (
        <ChatPanel onClose={close} draft={asked} />
      ) : (
        <button
          ref={button}
          type="button"
          data-chat
          onClick={() => {
            setAsked("");
            setOpen(true);
          }}
          aria-haspopup="dialog"
          aria-label="Ask the AI assistant about Sahil"
          aria-hidden={hidden || undefined}
          tabIndex={hidden ? -1 : undefined}
          className={`chat-launch group fixed bottom-4 right-4 z-[70] flex items-end gap-2.5 transition-[transform,opacity] duration-300 sm:bottom-5 sm:right-5 ${hidden ? "pointer-events-none translate-y-4 opacity-0" : ""} focus-visible:outline-none motion-reduce:transition-none`}
        >
          {/* a speech bubble from the assistant, tail pointing at its face */}
          <span className={`chat-bubble mb-3 hidden rounded-2xl border-2 border-frame bg-paper px-3.5 py-2 text-left shadow-[3px_3px_0_rgb(var(--shade))] transition-transform duration-300 group-hover:-translate-x-1 group-hover:-rotate-2 group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent min-[380px]:block ${teaser ? "" : "max-sm:!hidden"}`}>
            <span className="block font-mono text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#a8380b] dark:text-accent">AI assistant</span>
            <span className="block text-sm font-semibold leading-tight text-ink">{prompt(pathname)}</span>
          </span>
          <span className="relative block">
            <span className="relative block size-14 overflow-hidden rounded-full border-2 border-frame bg-panel shadow-[3px_3px_0_rgb(var(--accent))] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105 group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent">
              <Image src="/img/avatar.jpg" alt="" fill sizes="56px" className="manga-photo object-cover" />
            </span>
            <span aria-hidden className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full border-2 border-frame bg-accent text-accent-ink">
              <Sparkles className="size-3.5" strokeWidth={2.5} />
            </span>
            <span aria-hidden className="absolute bottom-0.5 right-0.5 size-3 rounded-full border-2 border-paper bg-ok" />
          </span>
        </button>
      )}
    </>
  );
}
