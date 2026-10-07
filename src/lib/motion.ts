/**
 * Motion tokens, shared by framer-motion code. CSS uses the same values as custom
 * properties (`--d1`, `--d2`, `--d3`, `--ease`, `--ease-out-strong` in globals.css).
 *
 * Borrowed from Reactive Resume (MIT, github.com/AmruthPillai/Reactive-Resume): short,
 * consistent durations and one decisive ease-out, so everything on the site moves with
 * the same rhythm.
 */

/** Durations in seconds. d1: micro feedback, d2: most UI, d3: larger surfaces. */
export const D1 = 0.12;
export const D2 = 0.2;
export const D3 = 0.32;

/** The default curve: quick out of the gate, long soft landing. */
export const EASE = [0.2, 0.8, 0.2, 1] as const;
/** Stronger ease-out for things that should settle firmly (drawers, reveals). */
export const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;
