"use client";

/**
 * Social hover cards, drawn as manga speech bubbles. Hover (or keyboard-focus) a profile link and a
 * card pops up over it with what you'd find on the other side: who, what, and the latest thing there.
 *
 * The card is a preview only: it is aria-hidden, out of the tab order and ignores the pointer, so it
 * can never sit in the way of another button. It closes the moment the pointer leaves the link, and
 * opens only after a short pause, so sweeping across a row of links doesn't flash cards.
 *
 * It renders in a portal with fixed positioning, so a parent with overflow: hidden (the hero) can't
 * clip it. `side` picks the axis: "block" (above, or below when there's no room) for links in a
 * row, "inline" (to the right, or left) for links stacked in a column, so it never covers the
 * neighbouring links.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Image from "@/components/ui/image";
import { ArrowUpRight } from "lucide-react";
import { POSTS, formatDate, readingLabel } from "@/lib/blog";
import { CONTACT_EMAIL, SOCIAL_LINKS } from "@/lib/seo";
import { cn } from "@/lib/utils";

export type Platform = "LinkedIn" | "GitHub" | "X" | "Medium" | "Email";

const MEDIUM_POSTS = POSTS.filter((p) => p.source === "Medium");
const LATEST_MEDIUM = MEDIUM_POSTS[0];

const CARDS: Record<Platform, { href: string; handle: string; bio: string; cta: string }> = {
  LinkedIn: {
    href: SOCIAL_LINKS.linkedin,
    handle: "in/sahilbansal24",
    bio: "DevOps engineer at BNY Finserv. AWS, Terraform, Kubernetes, FinOps and platform engineering.",
    cta: "Connect",
  },
  GitHub: {
    href: SOCIAL_LINKS.github,
    handle: "@sahilbnsll",
    bio: "DevOps Engineer. Infrastructure as code, CI/CD pipelines and small tools.",
    cta: "Follow",
  },
  X: {
    href: SOCIAL_LINKS.x,
    handle: "@sahilbansalll",
    bio: "Building reliable cloud systems with AWS, Terraform, Kubernetes and automation. Notes as I go.",
    cta: "Follow",
  },
  Medium: {
    href: SOCIAL_LINKS.medium,
    handle: `${MEDIUM_POSTS.length} ${MEDIUM_POSTS.length === 1 ? "story" : "stories"} on Medium`,
    bio: "Infrastructure, automating boring things, and occasionally tech, cloud and life.",
    cta: "Read",
  },
  Email: {
    href: `mailto:${CONTACT_EMAIL}`,
    handle: CONTACT_EMAIL,
    bio: "The fastest way to reach me. I reply within two working days, usually sooner.",
    cta: "Email me",
  },
};

/** Long enough that a pointer passing over a link on its way elsewhere doesn't open the card. */
const SHOW_MS = 280;
const HIDE_MS = 60;
const GAP = 14;

function Card({ platform, githubTotal }: { platform: Platform; githubTotal?: number }) {
  const c = CARDS[platform];
  const reading = LATEST_MEDIUM ? readingLabel(LATEST_MEDIUM) : null;
  return (
    <span className="block w-64 p-3.5 text-left text-ink">
      <span className="flex items-start justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="relative size-9 shrink-0 overflow-hidden rounded-full border-2 border-frame">
            <Image src="/img/avatar.jpg" alt="" fill sizes="36px" className="manga-photo object-cover" />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold leading-tight">Sahil Bansal</span>
            <span className="block truncate font-mono text-[0.7rem] text-ink-2">{c.handle}</span>
          </span>
        </span>
        <span className="comic-caption shrink-0 !px-1.5 !py-0.5 !text-[0.58rem]">{platform}</span>
      </span>
      {platform !== "Medium" && <span className="mt-2.5 block text-[0.8rem] leading-relaxed text-ink-2">{c.bio}</span>}

      {platform === "Medium" && LATEST_MEDIUM && (
        <span className="mt-2.5 block border-t-2 border-frame pt-2">
          <span className="block font-mono text-[0.62rem] uppercase tracking-[0.12em] text-ink-2">Latest story</span>
          <span className="mt-1 line-clamp-2 block text-[0.9rem] font-semibold leading-snug">{LATEST_MEDIUM.title}</span>
          <span className="mt-0.5 block text-xs text-ink-2">
            {reading ? `${reading} · ` : ""}
            {formatDate(LATEST_MEDIUM.date)}
          </span>
        </span>
      )}
      {platform === "GitHub" && typeof githubTotal === "number" && (
        <span className="mt-2.5 flex items-baseline gap-2 border-t-2 border-frame pt-2">
          <span className="sfx text-3xl [-webkit-text-stroke-width:1.5px] [text-shadow:3px_3px_0_rgb(var(--shade))]">{githubTotal}</span>
          <span className="text-xs text-ink-2">contributions in the last year</span>
        </span>
      )}

      {/* a hint, not a button: the card is a preview and the link itself is what you click */}
      <span className="mt-2.5 flex items-center gap-1 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-accent">
        {platform === "Email" ? c.cta : `${c.cta} on ${platform}`} <ArrowUpRight className="size-3" aria-hidden />
      </span>
    </span>
  );
}

/** Wraps a profile link; shows the platform's card while the link is hovered or focused. */
export function SocialPeek({
  platform,
  githubTotal,
  side = "block",
  children,
  className,
}: {
  platform: Platform;
  githubTotal?: number;
  side?: "block" | "inline";
  children: ReactNode;
  className?: string;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; at: "above" | "below" | "right" | "left"; tail: number } | null>(null);

  const show = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(true), SHOW_MS);
  }, []);
  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(false), HIDE_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Place the card beside the link, inside the viewport, on the side that has room.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const a = anchor.current?.getBoundingClientRect();
      const c = card.current?.getBoundingClientRect();
      if (!a || !c) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(lo, v), hi);
      if (side === "inline" && (a.right + GAP + c.width + 12 <= vw || a.left - GAP - c.width >= 12)) {
        const right = a.right + GAP + c.width + 12 <= vw;
        const middle = a.top + a.height / 2;
        const top = clamp(middle - c.height / 2, 12, vh - c.height - 12);
        setPos({ left: right ? a.right + GAP : a.left - GAP - c.width, top, at: right ? "right" : "left", tail: clamp(middle - top, 18, c.height - 18) });
        return;
      }
      const center = a.left + a.width / 2;
      const left = clamp(center - c.width / 2, 12, vw - c.width - 12);
      const below = a.top < c.height + GAP + 12;
      setPos({ left, top: below ? a.bottom + GAP : a.top - c.height - GAP, at: below ? "below" : "above", tail: clamp(center - left, 22, c.width - 22) });
    };
    place();
    // a scroll moves the link out from under the pointer: close rather than chase it
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", place);
    };
  }, [open, side]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <span
      ref={anchor}
      className={cn("inline-flex", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && show()}
      onPointerLeave={hide}
      onFocus={(e) => e.target.matches(":focus-visible") && show()}
      onBlur={hide}
    >
      {children}
      {open &&
        createPortal(
          <div
            ref={card}
            aria-hidden
            className="peek pointer-events-none fixed z-[95] rounded-xl border-2 border-frame bg-paper shadow-[4px_4px_0_rgb(var(--shade))]"
            data-at={pos?.at ?? "above"}
            style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, "--tail": `${pos?.tail ?? 40}px`, visibility: pos ? "visible" : "hidden" } as React.CSSProperties}
          >
            <Card platform={platform} githubTotal={githubTotal} />
          </div>,
          document.body,
        )}
    </span>
  );
}
