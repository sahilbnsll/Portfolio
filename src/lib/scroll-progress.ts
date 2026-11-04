"use client";

import { useEffect, type RefObject } from "react";

/**
 * Scroll-linked progress, Reactive Resume style: ONE passive scroll/resize listener for the
 * whole page, throttled to one update per animation frame, writes each subscriber's
 * progress (0…1) to a CSS custom property (`--p`) on its element. CSS derives the motion
 * from `--p`; React never re-renders on scroll.
 */

type Measure = (el: HTMLElement, viewportHeight: number) => number;
type Entry = { el: HTMLElement; measure: Measure; last: number; prop: string };

const entries = new Set<Entry>();
let frame = 0;

function update() {
  frame = 0;
  const vh = window.innerHeight;
  for (const entry of entries) {
    const p = Math.min(1, Math.max(0, entry.measure(entry.el, vh)));
    // Two decimals is smooth enough and skips most redundant style writes.
    const rounded = Math.round(p * 100) / 100;
    if (rounded !== entry.last) {
      entry.last = rounded;
      entry.el.style.setProperty(entry.prop, String(rounded));
    }
  }
}

const schedule = () => {
  if (!frame) frame = requestAnimationFrame(update);
};

function subscribe(entry: Entry) {
  if (entries.size === 0) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
  }
  entries.add(entry);
  schedule();
  return () => {
    entries.delete(entry);
    if (entries.size === 0) {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}

/** 0 when the element's top reaches the bottom of the viewport, 1 when it is fully in view. */
export const enteringProgress: Measure = (el, vh) => {
  const r = el.getBoundingClientRect();
  return (vh - r.top) / Math.max(1, Math.min(r.height, vh));
};

/**
 * Share of the element that has scrolled past the bottom of the viewport: 1 once its last
 * line is on screen (read to the end). Works for texts shorter than the viewport, and is
 * above 0 at load when the opening is already visible.
 */
export const readingProgress: Measure = (el, vh) => {
  const r = el.getBoundingClientRect();
  return (vh - r.top) / Math.max(1, r.height);
};

/** Writes `--p` on `target` (defaults to `ref`) from the progress of `ref`. */
export function useScrollProgress(ref: RefObject<HTMLElement>, measure: Measure, target?: RefObject<HTMLElement>, prop = "--p") {
  useEffect(() => {
    const el = ref.current;
    const out = target?.current ?? el;
    if (!el || !out) return;
    // `--p` is written to `out`; progress is measured on `el`.
    return subscribe({ el: out, measure: (_, vh) => measure(el, vh), last: -1, prop });
  }, [ref, measure, target, prop]);
}
