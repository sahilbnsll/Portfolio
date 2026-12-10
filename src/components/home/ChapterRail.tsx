"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** The home page's chapters, in order. Each id is a section on the page. */
const CHAPTERS = [
  { id: "how-i-work", n: "I", label: "How I work" },
  { id: "work", n: "II", label: "Selected work" },
  { id: "experience", n: "III", label: "Experience" },
  { id: "skills", n: "IV", label: "Toolbox" },
  { id: "activity", n: "V", label: "Activity" },
  { id: "terminal", n: "VI", label: "Terminal" },
  { id: "recommendations", n: "VII", label: "Recommendations" },
  { id: "writing", n: "VIII", label: "Writing" },
  { id: "services", n: "IX", label: "Services" },
  { id: "contact", n: "X", label: "Contact" },
] as const;

/**
 * A chapter index for the long home page, on wide screens only: a rail of numerals on the right
 * edge that appears once the hero has scrolled away and marks the chapter in the middle of the
 * screen. Labels show on hover and focus. Driven by IntersectionObserver, never a scroll listener.
 */
export default function ChapterRail() {
  const [shown, setShown] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const hero = document.getElementById("top");
    const heroIo = hero
      ? new IntersectionObserver(([e]) => setShown(!e.isIntersecting), { threshold: 0.05 })
      : null;
    if (hero) heroIo?.observe(hero);
    else setShown(true);

    // A chapter is active while it crosses the line through the middle of the screen.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const c of CHAPTERS) {
      const el = document.getElementById(c.id);
      if (el) io.observe(el);
    }
    return () => {
      heroIo?.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <nav
      aria-label="Chapters"
      className={cn(
        "fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-300 xl:block",
        shown ? "opacity-100" : "pointer-events-none opacity-0",
      )}
      {...({ inert: shown ? undefined : "" } as object)}
    >
      <ol className="flex flex-col items-end gap-1">
        {CHAPTERS.map((c) => {
          const on = active === c.id;
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                aria-current={on ? "location" : undefined}
                className="group flex items-center justify-end gap-2 py-0.5"
              >
                <span
                  className={cn(
                    "pointer-events-none border-2 border-frame bg-paper px-1.5 py-0.5 font-mono text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-ink opacity-0 shadow-[2px_2px_0_rgb(var(--shade))] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                  )}
                >
                  {c.label}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "grid h-6 min-w-8 place-items-center border-2 border-frame px-1 font-mono text-[0.6rem] font-bold transition-colors",
                    // an accent edge, so the marker still shows over the dark terminal chapter and the orange one
                    on
                      ? "border-accent bg-ink text-paper shadow-[2px_2px_0_rgb(var(--accent))] dark:bg-accent dark:text-accent-ink dark:shadow-[2px_2px_0_rgb(var(--frame))]"
                      : "bg-paper text-ink-2 group-hover:text-ink",
                  )}
                >
                  {c.n}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
