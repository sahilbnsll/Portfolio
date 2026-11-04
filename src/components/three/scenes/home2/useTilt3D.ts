"use client";

import { useEffect, useRef } from "react";

/**
 * Pointer-driven 3D tilt for a card, in plain CSS 3D (no WebGL, no React re-render).
 *
 * While a mouse or pen is over the element, a rAF loop eases a few CSS variables toward the pointer
 * and writes them on the element. Descendants read them:
 *
 *   --rot    a value for the CSS `rotate` property that tilts the surface toward the pointer
 *            (use `[rotate:var(--rot,none)]`; it never touches `transform`, so existing lift
 *            transforms keep their numbers)
 *   --gx/--gy  pointer position in percent, for a moving highlight
 *   --glare  0..1, how visible the highlight is
 *   --lift   0..1, how far things should rise out of the page (use calc(var(--lift,0) * Npx) in
 *            `translate: 0 0 ...`)
 *
 * Nothing happens on touch, without hover, or under reduced motion; the variables stay unset.
 * The loop sleeps as soon as the values have settled.
 */
export function useTilt3D<T extends HTMLElement>({ max = 8, ease = 0.16 }: { max?: number; ease?: number } = {}) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    // target and current state: x, y in -1..1, lift 0..1
    const t = { x: 0, y: 0, l: 0 };
    const c = { x: 0, y: 0, l: 0 };
    let raf = 0;

    const write = () => {
      const rx = -c.y * max;
      const ry = c.x * max;
      const ang = Math.hypot(rx, ry);
      el.style.setProperty("--rot", ang < 0.01 ? "none" : `${rx.toFixed(3)} ${ry.toFixed(3)} 0 ${ang.toFixed(3)}deg`);
      el.style.setProperty("--gx", `${((c.x + 1) * 50).toFixed(1)}%`);
      el.style.setProperty("--gy", `${((c.y + 1) * 50).toFixed(1)}%`);
      el.style.setProperty("--glare", c.l.toFixed(3));
      el.style.setProperty("--lift", c.l.toFixed(3));
    };

    const tick = () => {
      c.x += (t.x - c.x) * ease;
      c.y += (t.y - c.y) * ease;
      c.l += (t.l - c.l) * ease;
      const settled = Math.abs(t.x - c.x) + Math.abs(t.y - c.y) + Math.abs(t.l - c.l) < 0.002;
      if (settled) {
        c.x = t.x;
        c.y = t.y;
        c.l = t.l;
      }
      write();
      if (settled) {
        raf = 0;
        if (t.l === 0) {
          for (const v of ["--rot", "--gx", "--gy", "--glare", "--lift"]) el.style.removeProperty(v);
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const aim = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      t.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      t.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      t.l = 1;
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      aim(e);
    };
    const onLeave = () => {
      t.x = 0;
      t.y = 0;
      t.l = 0;
      wake();
    };

    el.addEventListener("pointerenter", onMove);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointerenter", onMove);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [max, ease]);

  return ref;
}
