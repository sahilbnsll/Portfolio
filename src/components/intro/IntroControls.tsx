"use client";

import { useEffect } from "react";
import { finishIntro, introLength, setIntroGeometry } from "@/lib/intro";
import IntroLamp from "./IntroLamp";

/**
 * The intro's small client side: keeps the laptop sized to the window, ends the intro for the visit
 * once the visitor reaches the page (scrolling back up then scrolls the page, the laptop does not
 * close again; a reload starts it over), offers "Skip intro", and ends it when keyboard focus moves
 * into the page. The motion itself needs no JavaScript (scroll-driven CSS).
 */
export default function IntroControls() {
  useEffect(() => {
    setIntroGeometry(); // the inline script covers the first paint; this covers client navigation
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(setIntroGeometry);
    };
    // Watching <html> also catches the scrollbar appearing, which changes the page's width
    // without a window resize. Only a width change counts: the page growing taller (the GitHub
    // skyline's morph resizes it every frame) must not re-measure, and force a layout, per frame.
    let width = -1;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0]?.contentRect.width ?? 0);
      if (w === width) return;
      width = w;
      onResize();
    });
    ro.observe(document.documentElement);

    // Reaching the page (the end of the scroll room) ends the intro for this visit.
    let scrollFrame = 0;
    const check = () => {
      scrollFrame = 0;
      const length = introLength();
      if (length > 0 && window.scrollY >= length - 1) finishIntro();
    };
    const onScroll = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(check);
    };
    check();

    const onFocus = (e: FocusEvent) => {
      if (introLength() && (e.target as HTMLElement | null)?.closest?.(".mb-page")) finishIntro();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  return (
    <>
      <IntroLamp />
      <div className="mb-ui">
        <p className="mb-hint" aria-hidden="true">
          <span className="mb-hint-mouse">
            <span className="mb-hint-wheel" />
          </span>
          Scroll to open
        </p>
        <button
          type="button"
          className="mb-skip"
          onClick={() => window.scrollTo({ top: introLength(), behavior: "smooth" })}
        >
          Skip intro
        </button>
      </div>
    </>
  );
}
