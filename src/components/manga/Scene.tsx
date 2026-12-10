"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * The scroll engine behind the home chapters. It does no animation itself: it hands CSS two
 * things, and each chapter's stylesheet decides what they mean.
 *
 * - `--p`: progress from 0 to 1, measured one of three ways (`mode`):
 *   "cross" (default): the element crossing the screen, from entering at the bottom to leaving at the top.
 *   "track": through the element's own scroll, from its top reaching the top of the screen to its
 *     bottom reaching the bottom; for a sticky stage inside a tall element.
 *   "follow": how much of the element is above a line 60% down the screen; for something drawn
 *     along with the reader, like a route.
 * - `data-seen`: set once, the first time the element is a fifth on screen, for one-shot entrances.
 *
 * One rAF loop per scene, running only while the scene is on screen. Under reduced motion, `--p`
 * stays 1 and everything is marked seen at once, so every scene shows its finished state.
 */
export default function Scene({
  as: Tag = "div",
  mode = "cross",
  progress = true,
  className,
  style,
  children,
  ...rest
}: {
  as?: ElementType;
  mode?: "cross" | "track" | "follow";
  /** Set false for scenes that only need `data-seen`. */
  progress?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
  "aria-labelledby"?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.seen = "";
      el.style.setProperty("--p", "1");
      return;
    }

    const seen = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.seen = "";
          seen.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    seen.observe(el);
    if (!progress) return () => seen.disconnect();

    let raf = 0;
    let on = false;
    const frame = () => {
      raf = on ? requestAnimationFrame(frame) : 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p =
        mode === "track"
          ? -r.top / Math.max(1, r.height - vh)
          : mode === "follow"
            ? (vh * 0.6 - r.top) / Math.max(1, r.height)
            : (vh - r.top) / (vh + r.height);
      el.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(4));
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(el);
    frame();
    return () => {
      seen.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [mode, progress]);

  return (
    <Tag ref={ref} className={className} style={style} {...rest}>
      {children}
    </Tag>
  );
}
