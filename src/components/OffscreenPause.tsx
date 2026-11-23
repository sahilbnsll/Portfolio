"use client";

import { useEffect } from "react";

/**
 * Pauses every endless CSS animation (pulses, pings, blinking cursors, the footer's flowing lines)
 * while its element is off screen, and resumes it when it comes back. Off screen they show nothing,
 * but some of them (stroke dashes, colours) would still cost the main thread a little every frame,
 * which is felt as scroll that is not quite smooth.
 *
 * Finds them through document.getAnimations() (no style scanning), once the page is idle and again
 * after the DOM changes (debounced), so content mounted later is covered too.
 */
export default function OffscreenPause() {
  useEffect(() => {
    if (typeof document.getAnimations !== "function") return;
    const watched = new WeakSet<Element>();
    const endless = (el: Element) =>
      el
        .getAnimations()
        .filter((a) => a instanceof CSSAnimation && a.effect?.getComputedTiming().iterations === Infinity);

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) for (const a of endless(e.target)) (e.isIntersecting ? a.play() : a.pause());
      },
      { rootMargin: "120px 0px" },
    );

    const scan = () => {
      for (const a of document.getAnimations()) {
        if (!(a instanceof CSSAnimation) || a.effect?.getComputedTiming().iterations !== Infinity) continue;
        const el = (a.effect as KeyframeEffect | null)?.target;
        if (!el || watched.has(el)) continue;
        watched.add(el);
        io.observe(el);
      }
    };

    let timer = 0;
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(scan, 500);
    };
    const idle = (fn: () => void) =>
      typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 3000 }) : window.setTimeout(fn, 1500);
    if (document.readyState === "complete") idle(scan);
    else window.addEventListener("load", () => idle(scan), { once: true });

    const mo = new MutationObserver(later);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(timer);
      mo.disconnect();
      io.disconnect();
    };
  }, []);
  return null;
}
