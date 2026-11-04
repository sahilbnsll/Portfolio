"use client";

import { useEffect, useRef, useState } from "react";
import { useScrollProgress } from "@/lib/scroll-progress";

/**
 * The home page's story beats. Between groups of sections sits a short chapter break: a line
 * whose words light up as you scroll through it (progress is written to `--p`, the CSS in
 * globals.css does the rest), so the page reads as one story told in order, not a stack of
 * sections. `StoryRail` shows where you are in it.
 */

export const CHAPTERS = [
  { label: "The person", line: "I build the platforms other people's code runs on, quietly, so they never become the story." },
  { label: "The road", line: "None of it came from a course. It was learned on the job, with real traffic, real pagers and real deadlines." },
  { label: "The work", line: "Here is what that looked like once it shipped." },
  { label: "The craft", line: "Behind every project is a toolbox, and a few defaults I keep until the problem says otherwise." },
  { label: "The proof", line: "Don't take my word for it. Here is what the people I worked with say, and what is on record." },
  { label: "In the open", line: "The rest happens in public: commits, posts, and a terminal you can poke at." },
  { label: "Your turn", line: "That is the story so far. Ask the terminal anything, or just say hello." },
] as const;

/** 0 as the break enters the lower part of the screen, 1 once it sits just above the middle. */
const through = (el: HTMLElement, vh: number) => (vh * 0.92 - el.getBoundingClientRect().top) / (vh * 0.5);

export function Chapter({ n }: { n: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, through);
  const c = CHAPTERS[n - 1];
  const words = c.line.split(" ");
  return (
    <div
      ref={ref}
      id={`chapter-${n}`}
      data-chapter={n}
      className="story-chapter mx-auto flex min-h-[46svh] max-w-2xl flex-col items-center justify-center gap-5 py-10 text-center sm:min-h-[56svh]"
      style={{ ["--n" as string]: words.length }}
    >
      <p className="story-eyebrow font-mono text-micro tracking-widest text-muted-foreground">
        CHAPTER {String(n).padStart(2, "0")} · {c.label.toUpperCase()}
      </p>
      <span aria-hidden="true" className="story-rule h-px w-16 bg-primary/60" />
      <p className="story-line font-serif text-2xl leading-snug text-foreground sm:text-3xl">
        {words.map((w, i) => (
          <span key={i} className="story-word" style={{ ["--i" as string]: i }}>
            {w}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}

/** A slim guide on wide screens: one dot per chapter, the current one named. */
export function StoryRail() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const vh = window.innerHeight;
      let a = 0;
      CHAPTERS.forEach((_, i) => {
        const el = document.getElementById(`chapter-${i + 1}`);
        if (el && el.getBoundingClientRect().top < vh * 0.5) a = i + 1;
      });
      // Past the last section the story is over; the footer has its own ending.
      setActive((prev) => (prev === a ? prev : a));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <nav
      aria-label="Story chapters"
      data-visible={active > 0}
      className="story-rail fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {CHAPTERS.map((c, i) => (
        <a
          key={c.label}
          href={`#chapter-${i + 1}`}
          aria-current={active === i + 1 ? "true" : undefined}
          className="group flex items-center gap-2 font-mono text-micro text-muted-foreground transition-colors hover:text-foreground aria-[current=true]:text-foreground"
        >
          <span className="translate-x-1 opacity-0 transition-[opacity,transform] duration-standard ease-enter group-hover:translate-x-0 group-hover:opacity-100 group-aria-[current=true]:translate-x-0 group-aria-[current=true]:opacity-100">
            {c.label}
          </span>
          <span className="block h-1.5 w-1.5 rounded-full bg-border transition-[background-color,transform] duration-standard group-hover:bg-foreground group-aria-[current=true]:scale-150 group-aria-[current=true]:bg-primary" />
        </a>
      ))}
    </nav>
  );
}
