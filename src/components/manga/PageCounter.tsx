"use client";

/**
 * Reading progress for a long page, drawn like the corner of a printed manga page: a thin ink rule
 * across the top that fills as you read, and a page number in the bottom corner ("p. 3 / 12"), where
 * one page is one screen of the article. Decorative: the scroll position is already available to
 * assistive technology, so this stays out of the accessibility tree.
 */

import { useEffect, useRef } from "react";

export default function PageCounter({ target }: { target: string }) {
  const barRef = useRef<HTMLSpanElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const boxRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = document.querySelector<HTMLElement>(target);
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const span = Math.max(1, r.height - vh * 0.6);
      const p = Math.min(1, Math.max(0, (vh * 0.4 - r.top) / span));
      const pages = Math.max(1, Math.round(r.height / vh));
      const page = Math.min(pages, Math.max(1, Math.ceil(p * pages) || 1));
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (numRef.current) numRef.current.textContent = `p. ${page} / ${pages}`;
      // only while the article is on screen
      if (boxRef.current) boxRef.current.style.opacity = r.top < vh * 0.5 && r.bottom > vh * 0.5 ? "1" : "0";
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [target]);

  return (
    <div aria-hidden>
      <span className="pointer-events-none fixed inset-x-0 top-16 z-40 h-[3px] bg-frame/10">
        <span ref={barRef} className="block h-full origin-left scale-x-0 bg-accent" />
      </span>
      <p
        ref={boxRef}
        className="pointer-events-none fixed bottom-4 left-4 z-40 border-2 border-frame bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink opacity-0 shadow-[2px_2px_0_rgb(var(--shade))] transition-opacity duration-300 sm:left-6"
      >
        <span ref={numRef}>p. 1 / 1</span>
      </p>
    </div>
  );
}
