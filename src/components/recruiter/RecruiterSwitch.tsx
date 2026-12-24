"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, BriefcaseBusiness, X } from "lucide-react";
import { usePagePath } from "@/hooks/usePagePath";
import { count } from "@/lib/count";
import { cn } from "@/lib/utils";

const PATH = "/recruiter";
/** Where switching back goes. Kept in memory: a visit that starts on /recruiter goes home. */
let before = "/";

const HINT = "mode-hint";
const HINT_DONE = "mode-hint-done";
function endHint() {
  try {
    localStorage.setItem(HINT, "1");
  } catch {
    // storage is off: the hint comes back next visit
  }
  window.dispatchEvent(new Event(HINT_DONE));
}

/**
 * The site's two modes as a small two-way toggle: an open book for the portfolio, a briefcase for
 * recruiters, the one you're in filled. Pointing at it says what a click does, and on a first visit a
 * bubble says it unasked. It is a link, so it works before the page's script does, can be shared, and
 * the browser's Back button undoes it.
 *
 * `row` is a line of the phone menu, where the words fit beside it. `side` is the edge the tooltip
 * and the bubble line up with.
 */
export default function RecruiterSwitch({ row, side = "right", className }: { row?: boolean; side?: "left" | "right"; className?: string }) {
  const pathname = usePagePath();
  const on = pathname === PATH;
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (!on && pathname !== "/_not-found") before = pathname;
  }, [on, pathname]);

  useEffect(() => {
    if (row) return;
    const close = () => setHint(false);
    // it belongs to the top of the page: once reading starts it would only cover the headings
    const onScroll = () => window.scrollY > 160 && close();
    window.addEventListener(HINT_DONE, close);
    window.addEventListener("scroll", onScroll, { passive: true });
    let timer = 0;
    if (on) endHint();
    else {
      try {
        if (!localStorage.getItem(HINT)) timer = window.setTimeout(() => setHint(window.scrollY <= 160), 2500);
      } catch {
        // storage is off: no hint
      }
    }
    return () => {
      window.removeEventListener(HINT_DONE, close);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, [on, row]);

  const says = on ? "Back to portfolio mode" : "Switch to recruiter mode";
  const edge = side === "left" ? "left-0" : "right-0";
  return (
    <div className={cn("relative shrink-0", row ? "block" : "inline-flex", className)}>
      <Link
        href={on ? before : PATH}
        aria-label={on ? `Recruiter mode is on. ${says}` : `Portfolio mode is on. ${says}`}
        onClick={() => {
          endHint();
          if (!on) count("recruiter-view");
        }}
        className={cn("group relative inline-flex items-center", row ? "min-h-11 w-full justify-between gap-4 text-base font-semibold" : "h-9 px-1")}
      >
        {row && <span>{on ? says : `Hiring? ${says}`}</span>}
        {/* 48 × 24 inside the outline: two 24px halves, a 20px disc with 2px of paper all round it */}
        <span
          aria-hidden
          className="relative grid h-7 w-[3.25rem] shrink-0 grid-cols-2 place-items-center rounded-full border-2 border-frame bg-paper transition-colors group-hover:bg-panel"
        >
          <span
            className={cn(
              "absolute left-0.5 top-0.5 size-5 rounded-full transition-[transform,background-color] duration-200 motion-reduce:transition-none",
              on ? "translate-x-6 bg-accent" : "bg-ink",
            )}
          />
          <BookOpen className={cn("relative size-3", on ? "text-ink-2 group-hover:text-ink" : "text-paper")} strokeWidth={2.5} />
          <BriefcaseBusiness className={cn("relative size-3", on ? "text-accent-ink" : "text-ink-2 group-hover:text-ink")} strokeWidth={2.5} />
        </span>
        {!row && !hint && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-full z-10 mt-1 whitespace-nowrap border-2 border-frame bg-ink px-2.5 py-1 text-xs font-semibold text-paper opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100",
              edge,
            )}
          >
            {says}
          </span>
        )}
      </Link>
      {hint && (
        <div className={cn("mode-hint max-lg:hidden absolute top-full z-10 mt-2 w-64 border-2 border-frame bg-paper p-3 pr-9 text-sm leading-snug text-ink shadow-[4px_4px_0_rgb(var(--shade))]", edge)}>
          <p>
            <strong>Hiring?</strong> This site has a recruiter mode: the facts, the proof and a check against your role.{" "}
            <Link href={PATH} onClick={endHint} className="font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
              Switch to it
            </Link>
          </p>
          <button type="button" aria-label="Close" onClick={endHint} className="absolute right-0 top-0 grid size-9 place-items-center hover:text-accent">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
