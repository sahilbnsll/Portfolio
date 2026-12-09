"use client";

import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";

const WORDS = ["Sahil", "Bansal"];

/**
 * The footer's oversized name, lettered like a manga title.
 *
 * - Rises into place as the footer scrolls in, each letter a beat after the last.
 * - Hover a letter: it is cut at the waist like a sliced panel, the halves slide apart, and it inks
 *   in with the accent and a halftone screen. Click it and it flips.
 *
 * Decorative (aria-hidden): the name is already in the footer text. Under reduced motion it is a
 * still wordmark that only changes colour on hover.
 */
export default function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.armed = "true";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.in = "true";
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const flip = (e: MouseEvent<HTMLSpanElement>) => {
    const el = e.currentTarget;
    el.classList.remove("is-flip");
    void el.offsetWidth; // restart if clicked again mid-flip
    el.classList.add("is-flip");
  };

  let i = 0;
  return (
    <div
      ref={ref}
      aria-hidden
      className="fw flex select-none flex-wrap justify-center gap-x-[0.18em] whitespace-nowrap px-[0.12em] font-sans text-[15.5vw] font-black italic uppercase leading-[0.86] tracking-[-0.05em] lg:text-[12.6rem]"
    >
      {WORDS.map((w) => (
        <span key={w} className="inline-flex">
          {Array.from(w).map((ch) => {
            const n = i++;
            return (
              <span
                key={n}
                className="fw-l"
                style={{ "--i": n } as CSSProperties}
                onClick={flip}
                onAnimationEnd={(e) => e.currentTarget.classList.remove("is-flip")}
              >
                <span className="fw-ghost">{ch}</span>
                <span className="fw-half fw-top">{ch}</span>
                <span className="fw-half fw-bot">{ch}</span>
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}
