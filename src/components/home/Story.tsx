"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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

/** Beat progress: 0 while the group's top is half a screen below the top, 1 once 0.2 screens above it. */
const lit = (el: HTMLElement, vh: number) => (vh * 0.55 - el.getBoundingClientRect().top) / (vh * 0.5);
/** Cover progress: 0 when the sheet's top is at the bottom of the screen, 1 when it reaches the top. */
const cover = (el: HTMLElement, vh: number) => 1 - el.getBoundingClientRect().top / vh;

/**
 * One chapter: the beat pins to the screen while you scroll, its words lighting up in place, and
 * then the chapter's sections rise over it as a sheet. You stay on one screen and new things arrive.
 * (With reduced motion the beat is a plain block and the sections follow it.)
 */
export function ChapterGroup({ n, children }: { n: number; children: ReactNode }) {
  const group = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  useScrollProgress(group, lit, undefined, "--lit"); // the words
  useScrollProgress(body, cover, pin); // --p on the pin: it fades out as the sheet covers it
  const c = CHAPTERS[n - 1];
  const words = c.line.split(" ");
  return (
    <div ref={group} id={`chapter-${n}`} data-chapter={n} className="story-group relative" style={{ ["--n" as string]: words.length }}>
      <div ref={pin} className="story-pin sticky top-0 z-0 -mb-[100svh] flex h-[100svh] items-center justify-center pb-[8svh]">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 text-center">
          <p className="story-eyebrow font-mono text-micro tracking-widest text-muted-foreground">
            CHAPTER {String(n).padStart(2, "0")} · {c.label.toUpperCase()}
          </p>
          <span aria-hidden="true" className="story-rule h-px w-16 bg-primary/60" />
          <p className="story-line font-serif text-3xl leading-snug text-foreground sm:text-4xl">
            {words.map((w, i) => (
              <span key={i} className="story-word" style={{ ["--i" as string]: i }}>
                {w}{" "}
              </span>
            ))}
          </p>
        </div>
      </div>
      <div className="story-spacer" aria-hidden="true" />
      <div
        ref={body}
        className={`story-body relative z-10 -mx-3 flex flex-col gap-10 rounded-t-[2rem] bg-background px-3 pt-8 shadow-[0_-30px_70px_-35px_rgba(0,0,0,0.35)] sm:-mx-6 sm:gap-12 sm:px-6${n < CHAPTERS.length ? " min-h-[100svh]" : ""}`}
      >
        {children}
      </div>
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
