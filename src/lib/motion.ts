import type { CSSProperties } from "react";

/**
 * Motion tokens, shared by framer-motion and CSS animations.
 * CSS mirrors these values as custom properties (`--d1`, `--d2`, `--d3`,
 * `--ease`, `--ease-out-strong`, `--ease-in-out-strong` in globals.css).
 *
 * Sourced & adapted from Reactive Resume (MIT): short, consistent durations,
 * intentional spring physics, and decisive ease-out curves so the entire
 * portfolio animates with a unified, enterprise rhythm.
 */

/** Durations in seconds. D1: micro feedback/hover/press, D2: dialogs/menus/expand, D3: sheets/toasts/panels. */
export const D1 = 0.12;
export const D2 = 0.2;
export const D3 = 0.32;

/** Exits run at 70% of the enter duration (e.g. `D2 * EXIT = 140ms`). */
export const EXIT = 0.7;

/** The default curve: quick out of the gate, long soft landing (`ease-enter`). */
export const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Stronger ease-out for elements settling firmly (drawers, reveals). */
export const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

/** On-screen movement curve for sliding indicators, reorders, and tabs. */
export const EASE_MOVE = [0.77, 0, 0.175, 1] as const;

/** Spring transition for active indicators and tabs (interruptible mid-flight). */
export const TAB_SPRING = { type: "spring", duration: 0.4, bounce: 0.3 } as const;

/** Smooth spring for metric counters and dials. */
export const METRIC_SPRING = { visualDuration: 0.8, bounce: 0 } as const;

/**
 * The one arrival recipe (P2-24): something entering from nothing rises 8 px and fades in
 * over D3 on the shared ease. Sections use it as they scroll in; items inside a list use it
 * with `staggerDelay(index)`. The page transition (6 px over D2) is the only other entrance.
 * Under reduced motion, MotionConfig drops the rise and keeps the fade.
 */
export const ARRIVE = { opacity: 0, y: 8 } as const;
export const ARRIVED = { opacity: 1, y: 0 } as const;
export const ARRIVE_TRANSITION = { duration: D3, ease: EASE } as const;

/** Delay for the index-th list item arriving together: 30 ms apart, capped at 150 ms. */
export const staggerDelay = (index: number) => Math.min(index, 5) * 0.03;

/** The index-th item of a list's first appearance: 30ms apart, capped at 150ms (first 6 staggered). */
export const stagger = (index: number): CSSProperties =>
  ({ "--stagger": `${Math.min(index, 5) * 30}ms` }) as CSSProperties;

/**
 * Micro-interaction class: an icon or status popping into place (scale .9 → 1 + fade over D1).
 * A keyframe (`.pop-in` in globals.css) because Tailwind 3 has no `starting:` variant.
 * Re-key the element to replay it.
 */
export const POP_CLASS = "pop-in";
