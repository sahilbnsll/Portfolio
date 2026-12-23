"use client";

/**
 * The folio of a printed page, on every page but the home page (its comic numbers its own pages):
 * a thin ink rule across the top that fills as you read, and "Vol. II · p. 3 / 12" in the bottom
 * corner, one page per screen. The chapter comes from the page's header (PageHeader's
 * data-chapter). On an article or a case study the count covers the body text only.
 *
 * Decorative: the scroll position is already available to assistive technology.
 */

import { useEffect, useRef } from "react";
import { usePagePath } from "@/hooks/usePagePath";

export default function PageFolio() {
  const pathname = usePagePath();
  const barRef = useRef<HTMLSpanElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const boxRef = useRef<HTMLParagraphElement>(null);
  const home = pathname === "/";

  useEffect(() => {
    if (home) return;
    const el = document.querySelector<HTMLElement>("#article-body, #case-body") ?? document.querySelector<HTMLElement>("main");
    if (!el) return;
    const chapter = document.querySelector<HTMLElement>("[data-chapter]")?.dataset.chapter;
    const prefix = chapter ? `Vol. ${chapter} · ` : "";
    const body = el.tagName !== "MAIN";
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const span = Math.max(1, r.height - vh * (body ? 0.6 : 1));
      const p = Math.min(1, Math.max(0, ((body ? vh * 0.4 : 0) - r.top) / span));
      const pages = Math.max(1, Math.round(r.height / vh));
      const page = Math.min(pages, Math.max(1, Math.ceil(p * pages) || 1));
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (numRef.current) numRef.current.textContent = `${prefix}p. ${page} / ${pages}`;
      // an article's folio shows only while the article is on screen; a page's, once it has scrolled
      if (boxRef.current) {
        const show = body ? r.top < vh * 0.5 && r.bottom > vh * 0.5 : window.scrollY > vh * 0.35 && pages > 1;
        boxRef.current.style.opacity = show ? "1" : "0";
      }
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
  }, [pathname, home]);

  if (home) return null;
  return (
    <div aria-hidden className="page-folio print:hidden">
      <span className="pointer-events-none fixed inset-x-0 top-16 z-40 h-[3px] bg-frame/10">
        <span ref={barRef} className="block h-full origin-left scale-x-0 bg-accent" />
      </span>
      <p
        ref={boxRef}
        className="pointer-events-none fixed bottom-4 left-4 z-40 border-2 border-frame glass px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink opacity-0 shadow-[2px_2px_0_rgb(var(--shade))] transition-opacity duration-300 sm:left-6"
      >
        <span ref={numRef} />
      </p>
    </div>
  );
}
