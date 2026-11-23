"use client";

import { useEffect } from "react";
import "@/app/motion.css";

/**
 * Site-wide motion, driven by data attributes so server components can opt in without becoming
 * client components (styles in src/app/motion.css):
 *
 * - `data-animate` (optional value: up | fade | scale | left | right | mask | section | words): the
 *   element arrives once as it scrolls into view. Siblings that arrive together cascade 70 ms apart.
 * - `data-spotlight`: a soft light follows the pointer across the element (mouse only).
 * - `data-magnetic`: the element leans a few pixels toward the pointer (mouse only).
 * - `data-tilt` (optional value: max degrees, default 5): the element tilts toward the pointer in 3D
 *   and settles back when it leaves (mouse only). Written as --rot, read by motion.css.
 *
 * Arrivals play through the Web Animations API rather than by writing to the elements, so parts
 * of the page React has not hydrated yet are left exactly as the server sent them; only once an
 * element has landed and the page is loaded is it marked data-revealed and handed back. The CSS
 * holds marked elements in their starting pose only while <html data-motion> is set, which happens
 * after elements already on screen have been shown: nothing flashes, and without JavaScript or with
 * reduced motion everything is simply there.
 */

type Pose = Keyframe;
const RISE = 28;
const FROM: Record<string, Pose> = {
  up: { opacity: 0, translate: `0 ${RISE}px` },
  scale: { opacity: 0, translate: "0 18px" },
  fade: { opacity: 0 },
  left: { opacity: 0, translate: `-${RISE}px 0` },
  right: { opacity: 0, translate: `${RISE}px 0` },
  section: { opacity: 0, translate: "0 18px" },
  mask: { clipPath: "inset(-0.2em -0.1em 100% -0.1em)", translate: "0 0.35em" },
};
const TO: Record<string, Pose> = {
  mask: { clipPath: "inset(-0.2em -0.1em -0.35em -0.1em)", translate: "none" },
};
// The end pose is "none", not "0 0": a held zero offset would still count as a translate.
const SHOWN: Pose = { opacity: 1, translate: "none" };

export default function MotionEngine() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof Element.prototype.animate !== "function") return;
    const root = document.documentElement;
    const seen = new WeakSet<Element>();
    const spring = getComputedStyle(root).getPropertyValue("--ease-spring").trim() || "cubic-bezier(0.22, 1, 0.36, 1)";
    let armed = false;

    const play = (el: Element, from: Pose, to: Pose, delay: number, duration: number): Animation => {
      const timing: KeyframeAnimationOptions = { duration, delay, fill: "both", easing: spring };
      try {
        return el.animate([from, to], timing);
      } catch {
        return el.animate([from, to], { ...timing, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
    };

    // Once an element has landed it is handed back to its own styles: marked data-revealed (the
    // CSS starting pose stops applying) and its arrival animation dropped. Done after the page has
    // loaded and the browser is idle, so React has long finished hydrating the element.
    const loaded = new Promise<void>((resolve) =>
      document.readyState === "complete" ? resolve() : window.addEventListener("load", () => resolve(), { once: true }),
    );
    const idle = (fn: () => void) =>
      typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200);
    const settle = (el: Element, anims: Animation[]) => {
      Promise.all(anims.map((a) => a.finished))
        .then(() => loaded)
        .then(() =>
          idle(() => {
            if (!el.isConnected) return;
            el.setAttribute("data-revealed", "");
            anims.forEach((a) => a.cancel());
          }),
        )
        .catch(() => {}); // cancelled (element removed): nothing to hand back
    };

    // Show an element: at once (on screen at start) or with its arrival.
    const arrive = (el: Element, delay: number, instant = false) => {
      const kind = el.getAttribute("data-animate") || "up";
      const ms = instant ? 0 : 640;
      if (kind === "words") {
        const words = [...el.querySelectorAll(".pull-word > span")].map((w, i) =>
          play(w, { opacity: 0, translate: "0 105%" }, SHOWN, instant ? 0 : delay + i * 45, ms),
        );
        settle(el, words);
        return;
      }
      settle(el, [play(el, FROM[kind] ?? FROM.up, TO[kind] ?? SHOWN, instant ? 0 : delay, ms)]);
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target)
          .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        // Cascade siblings that come in together; unrelated elements start at once.
        const perParent = new Map<Element | null, number>();
        for (const el of entering) {
          const i = perParent.get(el.parentElement) ?? 0;
          perParent.set(el.parentElement, i + 1);
          arrive(el, Math.min(i, 8) * 55);
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
    );

    const track = (el: Element) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (!armed) {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          arrive(el, 0, true); // already on screen at start: shown as it is
          return;
        }
      }
      io.observe(el);
    };
    const scan = (node: ParentNode) => {
      if (node instanceof Element && node.hasAttribute("data-animate")) track(node);
      node.querySelectorAll("[data-animate]").forEach(track);
    };

    scan(document);
    armed = true;
    root.setAttribute("data-motion", "");

    // Pages navigated to later, and anything mounted after the first paint.
    const mo = new MutationObserver((records) => {
      for (const r of records) r.addedNodes.forEach((n) => n instanceof Element && scan(n));
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // Pointer effects: mouse and pen only, one listener, at most one update per frame.
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;
    let last: PointerEvent | null = null;
    let magnet: HTMLElement | null = null;

    // data-tilt: eased toward the pointer, one frame loop for every tilting element, asleep when settled
    type Tilt = { tx: number; ty: number; cx: number; cy: number; max: number };
    const tilts = new Map<HTMLElement, Tilt>();
    let tiltEl: HTMLElement | null = null;
    let tiltFrame = 0;
    const tiltTick = () => {
      tiltFrame = 0;
      let busy = false;
      for (const [el, s] of tilts) {
        s.cx += (s.tx - s.cx) * 0.14;
        s.cy += (s.ty - s.cy) * 0.14;
        const settled = Math.abs(s.tx - s.cx) + Math.abs(s.ty - s.cy) < 0.002;
        if (settled) {
          s.cx = s.tx;
          s.cy = s.ty;
        }
        const rx = -s.cy * s.max;
        const ry = s.cx * s.max;
        const ang = Math.hypot(rx, ry);
        if (settled && s.tx === 0 && s.ty === 0) {
          el.style.removeProperty("--rot");
          tilts.delete(el);
          continue;
        }
        el.style.setProperty("--rot", ang < 0.01 ? "none" : `${rx.toFixed(3)} ${ry.toFixed(3)} 0 ${ang.toFixed(3)}deg`);
        busy = true;
      }
      if (busy) tiltFrame = requestAnimationFrame(tiltTick);
    };
    const aimTilt = (el: HTMLElement, x: number, y: number) => {
      const s = tilts.get(el) ?? { tx: 0, ty: 0, cx: 0, cy: 0, max: parseFloat(el.getAttribute("data-tilt") || "") || 5 };
      s.tx = x;
      s.ty = y;
      tilts.set(el, s);
      if (!tiltFrame) tiltFrame = requestAnimationFrame(tiltTick);
    };

    const update = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      const target = e.target instanceof Element ? e.target : null;
      const spot = target?.closest<HTMLElement>("[data-spotlight]");
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
        spot.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
      const tl = target?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (tiltEl && tiltEl !== tl) aimTilt(tiltEl, 0, 0);
      tiltEl = tl;
      if (tl) {
        const r = tl.getBoundingClientRect();
        aimTilt(
          tl,
          Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)),
          Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)),
        );
      }
      const mag = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (magnet && magnet !== mag) {
        magnet.style.removeProperty("--mag-x");
        magnet.style.removeProperty("--mag-y");
      }
      magnet = mag;
      if (mag) {
        const r = mag.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        mag.style.setProperty("--mag-x", `${(dx * 4).toFixed(2)}px`);
        mag.style.setProperty("--mag-y", `${(dy * 3).toFixed(2)}px`);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!fine.matches || e.pointerType === "touch") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onLeave = () => {
      if (tiltEl) {
        aimTilt(tiltEl, 0, 0);
        tiltEl = null;
      }
      if (magnet) {
        magnet.style.removeProperty("--mag-x");
        magnet.style.removeProperty("--mag-y");
        magnet = null;
      }
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
      if (tiltFrame) cancelAnimationFrame(tiltFrame);
      root.removeAttribute("data-motion");
    };
  }, []);

  return (
    // Reading progress for the whole page (CSS scroll-driven; hidden where unsupported, during the
    // home page's MacBook intro, and on blog posts, which have their own).
    <div className="site-progress" aria-hidden="true" />
  );
}
