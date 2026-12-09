import { flushSync } from "react-dom";

export type ThemeName = "light" | "dark";

type DocWithVT = Document & { startViewTransition?: (update: () => Promise<void> | void) => { finished?: Promise<void> } };

const NO_TRANSITIONS = "*,*::before,*::after{transition:none!important}";

/**
 * Swap the theme class with CSS transitions off, so every colour changes at once instead of each
 * element easing between palettes on its own schedule (which reads as flicker). `commit` runs in the
 * same pass (the caller updates next-themes there). Returns a function that turns transitions back on.
 */
function swapTheme(next: ThemeName, commit: () => void): () => void {
  const root = document.documentElement;
  const style = document.createElement("style");
  style.textContent = NO_TRANSITIONS;
  document.head.append(style);
  root.classList.remove(next === "dark" ? "light" : "dark");
  root.classList.add(next);
  root.style.colorScheme = next;
  commit();
  void window.getComputedStyle(root).color; // one style pass while transitions are off
  return () => style.remove();
}

/**
 * Switch the site theme. With `animate`, the new theme is printed onto the page like a manga
 * screentone: the browser holds a still picture of the old page (View Transitions API) while the
 * page restyles behind it, then the new page shows through a field of halftone dots that grow
 * outward from `origin` until they merge (the CSS is ::view-transition-new(root) in globals.css).
 * Without View Transitions, or with reduced motion, the theme changes at once.
 */
export function switchTheme(
  next: ThemeName,
  setTheme: (t: ThemeName) => void,
  { animate = false, origin }: { animate?: boolean; origin?: { x: number; y: number } } = {},
) {
  const commit = () => flushSync(() => setTheme(next));
  const doc = document as DocWithVT;

  if (!animate || typeof doc.startViewTransition !== "function") {
    const restore = swapTheme(next, commit);
    // A timer, not rAF: rAF never fires in a hidden tab, which would leave transitions off.
    window.setTimeout(restore, 1);
    return;
  }

  const root = document.documentElement;
  if (origin) {
    root.style.setProperty("--theme-x", `${Math.round(origin.x)}px`);
    root.style.setProperty("--theme-y", `${Math.round(origin.y)}px`);
  }
  let restore: (() => void) | null = null;
  const transition = doc.startViewTransition(() => {
    restore = swapTheme(next, commit);
  });
  const done = () => restore?.();
  if (transition?.finished) transition.finished.then(done, done);
  else window.setTimeout(done, 1000);
}
