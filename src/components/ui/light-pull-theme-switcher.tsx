"use client";

import { memo, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { animate, m, useMotionValue, useSpring, useTransform } from "framer-motion";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";

/** How far (px) the chip must be pulled before letting go switches the theme. */
const PULL_THRESHOLD = 26;
/** Pointer travel (px) below which a press counts as a click, not a pull. */
const CLICK_SLOP = 6;
/** How far a click "tugs" the cord before it springs back. */
const TUG_DEPTH = 16;
/** Seconds for the tug to reach the bottom, where the theme switches. */
const TUG_DOWN_S = 0.13;

/** Cord springs: a quick, slightly bouncy return, like a weighted pull chain. */
const RETURN_SPRING = { type: "spring" as const, stiffness: 520, damping: 15, mass: 0.7 };
const HOVER_SPRING = { type: "spring" as const, stiffness: 300, damping: 24 };
/** Sway hint cadence, and the key that ends it once the switch has been used. */
const SWAY_EVERY_MS = 7000;
const CORD_USED_KEY = "theme-cord-used";

/**
 * A pull-cord theme switch: an icon chip hanging on a cord from the top of the screen. Pull it down and
 * let go, or click it / press Enter or Space (the cord gives a short tug), and it calls
 * `onToggle`, which switches the theme. The chip shows Reactive Resume's Material Symbols
 * icons (light_mode / dark_mode) and the new one turns in.
 *
 * Adapted from 21st.dev "LightPullThemeSwitcher".
 *
 * Stability notes:
 * - The icon is chosen by `dark:` classes, not React state, so it is right on the first
 *   paint and flips in the same frame as the rest of the page.
 * - Hover is detected on a stationary hit area and only nudges the visuals, so moving the
 *   chip can never pull it out from under the cursor (no hover on/off loop).
 * - A press that barely moves is a click even if it technically started a drag.
 */
export const LightPullThemeSwitcher = memo(function LightPullThemeSwitcher({
  onToggle,
  className,
}: {
  /** Switch the theme; returns the theme now showing. Keep it stable (see ThemeToggle). */
  onToggle: () => "light" | "dark";
  className?: string;
}) {
  const reduceMotion = usePrefersReducedMotion();
  const chipRef = useRef<HTMLButtonElement>(null);
  const travelRef = useRef(0);
  const busyRef = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [armed, setArmed] = useState(false);
  // Re-keyed on every switch so the icon's turn-in animation plays again.
  const [swap, setSwap] = useState<{ key: number } | null>(null);

  const y = useMotionValue(0);
  // The pull ring follows the cord, smoothed so it never jitters.
  const pull = useSpring(useTransform(y, [0, PULL_THRESHOLD], [0, 1], { clamp: true }), {
    stiffness: 380,
    damping: 34,
  });
  const ringScale = useTransform(pull, [0, 1], [0.85, 1.25]);

  // Discoverability hint (Reactive Resume): the cord sways gently every 7 s until the switch
  // is used once, then never again (remembered in localStorage). Off under reduced motion,
  // while the tab is hidden, and while the cord is hovered or held.
  const sway = useMotionValue(0);
  const busyHintRef = useRef(false);
  busyHintRef.current = hovered || dragging;
  useEffect(() => {
    if (reduceMotion) return;
    try {
      if (localStorage.getItem(CORD_USED_KEY)) return;
    } catch {
      // Storage blocked: still hint, it just won't be remembered.
    }
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible" || busyHintRef.current) return;
      animate(sway, [0, 3.5, -2.5, 1.2, 0], { duration: 1.6, ease: "easeInOut" });
    }, SWAY_EVERY_MS);
    return () => window.clearInterval(id);
  }, [reduceMotion, sway]);

  const fire = () => {
    try {
      localStorage.setItem(CORD_USED_KEY, "1");
    } catch {
      // ignore
    }
    sway.set(0);
    // Re-key the icon first, synchronously, while the page's styles are still settled: done
    // after onToggle, this render landed between the theme curtain's snapshot and the swap, and
    // framer-motion's layout measurement forced an extra full-page style pass there.
    if (!reduceMotion) flushSync(() => setSwap((v) => ({ key: (v?.key ?? 0) + 1 })));
    onToggle();
  };

  /**
   * Click / keyboard: a short tug down, switch at the bottom of it, spring back.
   * The switch runs on a timer beside the animation rather than after it, so a stalled
   * frame can never swallow the toggle.
   */
  const tug = () => {
    if (busyRef.current) return;
    if (reduceMotion) {
      fire();
      return;
    }
    busyRef.current = true;
    animate(y, TUG_DEPTH, { type: "tween", duration: TUG_DOWN_S, ease: [0.4, 0, 0.7, 1] }).then(() =>
      animate(y, 0, RETURN_SPRING),
    );
    window.setTimeout(fire, TUG_DOWN_S * 1000);
    window.setTimeout(() => {
      busyRef.current = false;
    }, 450);
  };

  return (
    // Stationary hit area: hover is decided here, so the moving chip can't flicker it.
    <div
      className={cn("relative flex h-11 w-10 items-center justify-center", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {/* Sway hint: pivots at the top of the cord (10rem above the chip). */}
      <m.div style={{ rotate: sway, transformOrigin: "50% -10rem" }}>
      {/* Hover nudge ("pull me"), off while the cord is being pulled. */}
      <m.div
        animate={{ y: hovered && !dragging ? 3 : 0 }}
        transition={HOVER_SPRING}
        className="relative"
      >
        <m.button
          ref={chipRef}
          type="button"
          title="Switch theme (pull or click)"
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.02, bottom: 0.5 }}
          dragMomentum={false}
          dragSnapToOrigin
          dragTransition={{ bounceStiffness: RETURN_SPRING.stiffness, bounceDamping: RETURN_SPRING.damping }}
          style={{ y }}
          onPointerDown={() => {
            travelRef.current = 0;
          }}
          onDragStart={() => setDragging(true)}
          onDrag={(_, info) => {
            travelRef.current = Math.max(travelRef.current, Math.abs(info.offset.y));
            setArmed(info.offset.y > PULL_THRESHOLD);
          }}
          onDragEnd={(_, info) => {
            setDragging(false);
            setArmed(false);
            if (info.offset.y > PULL_THRESHOLD) fire();
          }}
          onClick={() => {
            // A real pull already decided (above). A press that barely moved is a click.
            if (travelRef.current > CLICK_SLOP) return;
            tug();
          }}
          className={cn(
            "group/chip relative z-10 grid size-8 touch-none select-none place-items-center rounded-full border border-border bg-card text-foreground shadow-e1 transition-[background-color,border-color,box-shadow] duration-quick ease-enter hover:border-input hover:shadow-e2",
            dragging ? "cursor-grabbing" : "cursor-grab",
          )}
        >
          {/* Cord: runs from the chip up past the top of the screen, so it stretches as you pull. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-full left-1/2 h-40 w-px -translate-x-1/2 bg-gradient-to-t from-foreground/40 to-foreground/10"
          />
          {/* Pull ring: grows in the accent as the cord nears the switch point */}
          <m.span
            aria-hidden="true"
            style={{ opacity: pull, scale: ringScale }}
            className="pointer-events-none absolute -inset-1 rounded-full border-2 border-primary/50"
          />
          {/* Reactive Resume's icons: sun in light theme, moon in dark. Chosen by the dark: class,
              so the right one is there on first paint and flips with the page in the same frame.
              Re-keyed on each switch so the new icon turns in. */}
          <span
            key={swap?.key ?? 0}
            aria-hidden="true"
            className="relative grid size-5 place-items-center"
            style={swap ? { animation: "icon-turn-in var(--d3) var(--ease) both" } : undefined}
          >
            <Icon name="light_mode" size={20} className="dark:hidden" />
            <Icon name="dark_mode" size={20} className="hidden dark:inline-block" />
          </span>
          {/* The button's name, chosen the same way as the icon (by the dark: class), so it is
              right on first paint and the switch never re-renders when the theme changes. */}
          <span className="sr-only dark:hidden">Switch to dark theme</span>
          <span className="sr-only hidden dark:inline">Switch to light theme</span>
        </m.button>
      </m.div>
      </m.div>

      {/* Hint while pulled far enough: letting go now switches */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 top-[calc(100%+2.4rem)] -translate-x-1/2 whitespace-nowrap rounded-full border border-border/70 bg-background/95 px-2 py-0.5 text-micro font-medium text-muted-foreground shadow-sm transition-[opacity,transform] [transition-duration:var(--d2)] [transition-timing-function:var(--ease)]",
          armed ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
        )}
      >
        Let go
      </span>
    </div>
  );
});
