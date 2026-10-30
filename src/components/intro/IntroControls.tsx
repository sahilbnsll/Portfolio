"use client";

import { useEffect } from "react";
import { introLength, setIntroGeometry } from "@/lib/intro";
import IntroLamp from "./IntroLamp";

/**
 * The intro's small client side: keeps the laptop sized to the window, offers "Skip intro", and
 * jumps past the intro when keyboard focus moves into the page while the intro still covers it.
 * The motion itself needs no JavaScript (scroll-driven CSS).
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
    // without a window resize.
    const ro = new ResizeObserver(onResize);
    ro.observe(document.documentElement);
    const onFocus = (e: FocusEvent) => {
      const length = introLength();
      if (!length || window.scrollY >= length) return;
      if ((e.target as HTMLElement | null)?.closest?.(".mb-page")) {
        window.scrollTo({ top: length, behavior: "instant" as ScrollBehavior });
      }
    };
    // Mark the page once the intro is over (see .mb-page[data-intro-done] in macbook-intro.css).
    const page = document.querySelector<HTMLElement>(".mb-page");
    let scrollFrame = 0;
    const markDone = () => {
      scrollFrame = 0;
      const length = introLength();
      page?.toggleAttribute("data-intro-done", length > 0 && window.scrollY >= length - 1);
    };
    const onScroll = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(markDone);
    };
    markDone();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      cancelAnimationFrame(scrollFrame);
      window.removeEventListener("scroll", onScroll);
      page?.removeAttribute("data-intro-done");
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
