"use client";

import { useEffect } from "react";
import { setGlide } from "@/lib/smooth-scroll";

/**
 * Inertial page scrolling (Lenis), the eased glide most award-winning sites have: the wheel sets a
 * target and the page catches up to it over a few frames instead of jumping in steps.
 *
 * It still scrolls the window itself, so `position: sticky`, the scroll-driven intro, the story
 * chapters and every scroll listener keep working unchanged. Only on mouse and trackpad devices:
 * touch keeps the phone's own native momentum. Off for reduced motion, and for automated browsers
 * (the end-to-end tests drive the scroll position directly). Lenis loads after first paint, in its
 * own chunk.
 *
 * Scroll areas inside the page (the chat, the terminal, sideways strips) scroll on their own
 * (allowNestedScroll), and while a dialog locks the page (Radix sets data-scroll-locked on <body>)
 * the glide stops.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (navigator.webdriver) return;

    let cancelled = false;
    let cleanup = () => {};

    import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({
        lerp: 0.1,
        wheelMultiplier: 1,
        smoothWheel: true,
        allowNestedScroll: true,
        anchors: true, // in-page links glide too; scroll-padding-top in globals.css keeps them below the header
      });
      setGlide(lenis); // so the intro's hand-over jump can keep the glide in step (src/lib/smooth-scroll.ts)

      let raf = 0;
      const frame = (time: number) => {
        lenis.raf(time);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);

      // A dialog or sheet that locks the page also stops the glide, and lets it go when it closes.
      const sync = () => {
        if (document.body.hasAttribute("data-scroll-locked")) lenis.stop();
        else lenis.start();
      };
      const mo = new MutationObserver(sync);
      mo.observe(document.body, { attributes: true, attributeFilter: ["data-scroll-locked"] });

      cleanup = () => {
        cancelAnimationFrame(raf);
        mo.disconnect();
        setGlide(null);
        lenis.destroy();
      };
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return null;
}
