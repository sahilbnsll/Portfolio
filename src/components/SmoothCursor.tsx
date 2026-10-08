"use client";

import { m, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * The site's mouse cursor: a rounded arrow that glides after the pointer on a spring and turns to
 * face the way it is travelling, squeezing a touch while it moves and pressing in on click.
 * Adapted from a "smooth cursor" reference (same arrow, same spring feel), with these changes for
 * a real site:
 *
 * - Fine pointers only (`hover: hover` and `pointer: fine`). Touch screens and pens never see it.
 * - The native cursor stays wherever it says something the arrow cannot: text fields (I-beam),
 *   the map (grab), embedded frames and anything marked `data-cursor="native"`. There the arrow
 *   fades out. Keep `NATIVE` in step with the selector in `globals.css`.
 * - Over links, buttons and other clickable things it grows and takes the accent colour.
 * - Colours are theme tokens (ink with a paper outline), so it flips with light and dark.
 * - Reduced motion: no lag, no turning, no scaling; the arrow sits exactly on the pointer.
 * - The native cursor is hidden (CSS class `has-smooth-cursor` on `<html>`) only after the first
 *   real mouse move, so there is never a moment with no cursor at all.
 *
 * The arrow is centred on the pointer, as in the reference, so a click lands at its middle.
 */

const NATIVE =
  'input[type="text"], input[type="email"], input[type="search"], input[type="url"], input[type="tel"], input[type="password"], input[type="number"], input:not([type]), textarea, select, iframe, [contenteditable=""], [contenteditable="true"], .maplibregl-map, [data-cursor="native"]';
const CLICKABLE =
  'a[href], button:not(:disabled), [role="button"], [role="link"], [role="tab"], [role="switch"], [role="menuitem"], summary, label[for], input[type="checkbox"], input[type="radio"], input[type="submit"], input[type="button"], input[type="range"], [data-cursor="pointer"], .cursor-pointer, .cursor-grab';

type Mode = "idle" | "link" | "hidden";

// Same spring character as the reference: a soft trail behind the pointer, a slow settling turn.
const POSITION_SPRING = { stiffness: 520, damping: 42, mass: 0.8 } as const;
const TURN_SPRING = { stiffness: 300, damping: 60, mass: 1 } as const;
const SCALE_SPRING = { stiffness: 500, damping: 35, mass: 1 } as const;
const MIN_SPEED = 0.1; // px per ms below which the arrow keeps its heading

const classify = (target: EventTarget | null): Mode => {
  if (!(target instanceof Element)) return "idle";
  if (target.closest(NATIVE)) return "hidden";
  return target.closest(CLICKABLE) ? "link" : "idle";
};

export default function SmoothCursor() {
  // False on the server and before mount, so nothing is rendered or hidden until we know.
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)");
  return fine ? <Cursor /> : null;
}

function Cursor() {
  const reduce = usePrefersReducedMotion();
  const [mode, setMode] = useState<Mode>("idle");
  const [shown, setShown] = useState(false); // false until the first mouse move
  const x = useSpring(0, POSITION_SPRING);
  const y = useSpring(0, POSITION_SPRING);
  const turn = useSpring(0, TURN_SPRING);
  const size = useSpring(1, SCALE_SPRING);
  const opacity = useMotionValue(0);

  // What the effect needs to read without re-subscribing.
  const live = useRef({ reduce, mode: "idle" as Mode, moving: false, pressed: false });
  live.current.reduce = reduce;

  useEffect(() => {
    const root = document.documentElement;
    const state = live.current;
    let raf = 0;
    let rest = 0;
    let last: PointerEvent | null = null;
    let seen = false;
    let lastTarget: EventTarget | null = null;
    let px = 0;
    let py = 0;
    let pt = 0;
    let heading = 0; // last heading, degrees, as the browser reports it
    let turned = 0; // the same heading unwrapped, so the arrow takes the short way round

    const apply = () => {
      const base = state.mode === "link" ? 1.18 : 1;
      const moving = state.moving && state.mode !== "link" ? 0.95 : 1;
      size.set(state.reduce ? 1 : base * moving * (state.pressed ? 0.86 : 1));
    };
    const setModeBoth = (next: Mode) => {
      if (state.mode === next) return;
      state.mode = next;
      setMode(next);
      apply();
    };

    const frame = () => {
      raf = 0;
      const e = last;
      if (!e) return;
      const nx = e.clientX;
      const ny = e.clientY;
      const now = performance.now();

      if (!seen) {
        // First move: appear exactly under the pointer, then hide the native one.
        seen = true;
        x.jump(nx);
        y.jump(ny);
        root.classList.add("has-smooth-cursor");
        setShown(true);
      } else if (state.reduce) {
        x.jump(nx);
        y.jump(ny);
      } else {
        x.set(nx);
        y.set(ny);
      }

      if (!state.reduce && pt) {
        const dt = Math.max(1, now - pt);
        const vx = (nx - px) / dt;
        const vy = (ny - py) / dt;
        if (Math.hypot(vx, vy) > MIN_SPEED) {
          // The arrow points up at rest, so +90 turns "travelling right" into "pointing right".
          const next = (Math.atan2(vy, vx) * 180) / Math.PI + 90;
          let diff = next - heading;
          if (diff > 180) diff -= 360;
          if (diff < -180) diff += 360;
          turned += diff;
          heading = next;
          turn.set(turned);
          state.moving = true;
          apply();
          window.clearTimeout(rest);
          rest = window.setTimeout(() => {
            state.moving = false;
            apply();
          }, 150);
        }
      }
      px = nx;
      py = ny;
      pt = now;

      if (e.target !== lastTarget) {
        lastTarget = e.target;
        setModeBoth(classify(e.target));
      }
      // Every move on the page shows the arrow again (it was hidden on leaving), except over
      // elements that keep the native cursor. This also covers the very first move, when the
      // mode is already "idle" and nothing else would have made it visible.
      opacity.set(state.mode === "hidden" ? 0 : 1);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      last = e;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      state.pressed = true;
      apply();
    };
    const onUp = () => {
      state.pressed = false;
      apply();
    };
    // Leaving the page (or entering a frame, which reports as leaving) hides the arrow.
    const onLeave = () => opacity.set(0);
    const onEnter = () => {
      if (seen && state.mode !== "hidden") opacity.set(1);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    root.addEventListener("mouseleave", onLeave);
    root.addEventListener("mouseenter", onEnter);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      root.removeEventListener("mouseleave", onLeave);
      root.removeEventListener("mouseenter", onEnter);
      root.classList.remove("has-smooth-cursor");
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(rest);
    };
  }, [x, y, turn, size, opacity]);

  if (!shown) return null;

  return (
    <m.div
      aria-hidden="true"
      data-smooth-cursor=""
      data-mode={mode}
      className="smooth-cursor pointer-events-none fixed left-0 top-0 z-[3000] size-0"
      style={{ x, y, rotate: turn, scale: size, opacity }}
    >
      {/* The element's origin is the pointer; the arrow is centred on it and turns about its middle. */}
      <svg className="absolute -left-[12.5px] -top-[13px] overflow-visible" width="25" height="27" viewBox="0 0 50 54" fill="none">
        <path className="smooth-cursor-shadow" transform="translate(0 2.6)" d={BODY} />
        <path className="smooth-cursor-arrow" d={BODY} />
        <path className="smooth-cursor-edge" d={EDGE} />
      </svg>
    </m.div>
  );
}

// The reference's rounded arrow: the filled body, and the outline drawn just outside it.
const BODY =
  "M42.6817 41.1495L27.5103 6.79925C26.7269 5.02557 24.2082 5.02558 23.3927 6.79925L7.59814 41.1495C6.75833 42.9759 8.52712 44.8902 10.4125 44.1954L24.3757 39.0496C24.8829 38.8627 25.4385 38.8627 25.9422 39.0496L39.8121 44.1954C41.6849 44.8902 43.4884 42.9759 42.6817 41.1495Z";
const EDGE =
  "M43.7146 40.6933L28.5431 6.34306C27.3556 3.65428 23.5772 3.69516 22.3668 6.32755L6.57226 40.6778C5.3134 43.4156 7.97238 46.298 10.803 45.2549L24.7662 40.109C25.0221 40.0147 25.2999 40.0156 25.5494 40.1082L39.4193 45.254C42.2261 46.2953 44.9254 43.4347 43.7146 40.6933Z";
