"use client";

/**
 * A chapter of the home page as a manga page that draws itself as you scroll, the way Chapter I
 * (the Inkwell comic) does.
 *
 * The chapter's panels (<Panel>, see ./Panel) sit on one inked sheet. Each panel has a progress,
 * --r, from 0 to 1, and CSS does the rest (globals.css, "manga chapters"): the panel is inked in
 * from its left edge, its narration and text settle, its speech bubbles pop and its sound effects
 * stamp down. Script only writes numbers.
 *
 *  - Wide screens, when the page fits the screen: the page is pinned while you scroll through the
 *    section, panels are drawn one after another, and a camera moves in on the panel being drawn,
 *    then pulls back to show the finished page before the section lets go.
 *  - Phones, tall pages: no pinning; each panel draws itself as it comes up the screen.
 *  - Reduced motion, or before the script runs: every panel is simply there.
 *
 * Work is done in one rAF loop that runs only while the section is on screen.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const damp = (dt: number, k: number) => 1 - Math.exp(-dt / (k * 1000));

/** Scroll, in svh, given to each panel while the page is pinned (plus one screen to start and finish). */
const PER_PANEL = 34;
/** Vertical room the header and margins take while pinned. */
const ROOM = 110;
/** The smallest the page may be shrunk to fit the screen while pinned. */
const MIN_FIT = 0.42;
/** The share of the pinned scroll spent drawing; the rest shows the finished page. */
const DRAW = 0.8;

export default function MangaChapter({
  id,
  labelledBy,
  tone = "paper",
  grid,
  className,
  after,
  children,
}: {
  id: string;
  labelledBy: string;
  tone?: "paper" | "panel" | "flood" | "night";
  /** Grid columns for the sheet at md and up, e.g. "md:grid-cols-6". */
  grid: string;
  className?: string;
  /** Content that follows the page (the chapter's back matter: a full list, a chart). */
  after?: ReactNode;
  children: ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"still" | "flow" | "pin">("still");
  const [count, setCount] = useState(0);

  // choose how to play: pinned when the screen is wide and the page fits on it
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () => {
      setCount(page.querySelectorAll(":scope > .cp").length);
      if (reduce.matches) return setMode("still");
      // pinned when the whole page, shrunk to fit the screen, stays big enough to see as a page
      const fits = page.offsetHeight * MIN_FIT <= window.innerHeight - ROOM;
      setMode(window.innerWidth >= 1024 && fits ? "pin" : "flow");
    };
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(page);
    window.addEventListener("resize", decide);
    reduce.addEventListener("change", decide);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", decide);
      reduce.removeEventListener("change", decide);
    };
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const page = pageRef.current;
    if (!track || !page || mode === "still") return;
    const panels = Array.from(page.querySelectorAll<HTMLElement>(":scope > .cp"));
    const n = panels.length;
    if (!n) return;

    let raf = 0;
    let last = 0;
    let on = false;
    // camera, smoothed
    const cam = { s: Math.min(1, (window.innerHeight - ROOM) / Math.max(1, page.offsetHeight)), x: 0, y: 0 };

    const frame = (now: number) => {
      raf = on ? requestAnimationFrame(frame) : 0;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      const vh = window.innerHeight;

      if (mode === "flow") {
        for (const p of panels) {
          const top = p.getBoundingClientRect().top;
          p.style.setProperty("--r", clamp((vh * 0.92 - top) / (vh * 0.42)).toFixed(3));
        }
        return;
      }

      // pinned: the track's own progress through its scroll
      const r = track.getBoundingClientRect();
      const t = clamp(-r.top / Math.max(1, r.height - vh));
      const d = clamp(t / DRAW) * n; // panels drawn so far, fractional
      panels.forEach((p, i) => p.style.setProperty("--r", clamp(d - i).toFixed(3)));

      // the whole page is shrunk to fit the screen (fit); the camera moves in on the panel being
      // drawn until it reads at full size, then pulls back to show the finished page
      const W = page.offsetWidth;
      const H = page.offsetHeight;
      const room = vh - ROOM;
      const fit = Math.min(1, room / H);
      let ts = fit;
      let tx = 0;
      let ty = 0;
      const active = Math.min(n - 1, Math.floor(d));
      if (t < DRAW && t > 0) {
        const p = panels[active];
        const pw = p.offsetWidth;
        const ph = p.offsetHeight;
        // close enough to read the panel, never so close that the panels around it leave the frame
        const near = clamp(Math.min(1.05, (window.innerWidth * 0.62) / pw, (room * 0.82) / ph, fit * 1.9), fit, 1.3);
        // ease in for the first panel and out after the last, so the camera never jumps
        const ramp = Math.min(clamp(t / 0.06), clamp((DRAW - t) / 0.08));
        ts = fit + (near - fit) * ramp;
        tx = (W / 2 - (p.offsetLeft + pw / 2)) * ts * ramp;
        ty = (H / 2 - (p.offsetTop + ph / 2)) * ts * ramp;
      }
      const k = damp(dt, 0.09);
      cam.s += (ts - cam.s) * k;
      cam.x += (tx - cam.x) * k;
      cam.y += (ty - cam.y) * k;
      page.style.transform = `translate3d(${cam.x.toFixed(1)}px, ${cam.y.toFixed(1)}px, 0) scale(${cam.s.toFixed(4)})`;
    };

    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(track);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      raf = 0;
      page.style.transform = "";
      for (const p of panels) p.style.removeProperty("--r");
    };
  }, [mode]);

  const pin = mode === "pin";
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-mode={mode}
      className={cn("manga-chapter relative", `mc-${tone}`, className)}
    >
      {/* only the stage's track is pinned, so what comes after the page (a launcher, a strip, a
          chart) follows the pinned stretch instead of scrolling underneath it */}
      <div ref={trackRef} style={pin ? { height: `calc(100svh + ${count * PER_PANEL}svh)` } : undefined}>
        {/* the stage spans the screen, so a page the camera has moved in on is cropped by the
            screen's edges, not by the page margins */}
        <div
          ref={stageRef}
          className={cn(pin ? "sticky top-0 flex h-svh items-center overflow-hidden pb-6 pt-[84px]" : "py-20 sm:py-24")}
        >
          <div className="container-page w-full">
            <div ref={pageRef} className={cn("manga-sheet relative w-full origin-center will-change-transform", grid)}>
              {children}
            </div>
          </div>
        </div>
      </div>
      {after}
    </section>
  );
}
