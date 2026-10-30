import { flushSync } from "react-dom";

export type ThemeName = "light" | "dark";

type DocWithVT = Document & { startViewTransition?: (update: () => Promise<void> | void) => unknown };

const NO_TRANSITIONS = "*,*::before,*::after{transition:none!important}";

/**
 * Swap the theme class with CSS transitions off, so every colour changes at once instead of each
 * element easing between palettes on its own schedule (which reads as flicker). `commit` runs in
 * the same pass (the caller updates next-themes there), so the whole page is restyled once, not
 * once per listener. Returns a function that turns transitions back on.
 */
function swapTheme(next: ThemeName, commit?: () => void): () => void {
  const root = document.documentElement;
  const style = document.createElement("style");
  style.textContent = NO_TRANSITIONS;
  document.head.append(style);

  root.classList.remove(next === "dark" ? "light" : "dark");
  root.classList.add(next);
  root.style.colorScheme = next;
  commit?.();
  void window.getComputedStyle(root).color; // one style pass while transitions are off

  // Nothing changes value when this is removed, so no transition starts; the next frame's style
  // pass picks it up, no forced pass needed.
  return () => style.remove();
}

/**
 * Switch the site theme. `setTheme` is next-themes' setter: it runs inside `flushSync`, so
 * next-themes and every component that reads the theme update in this same pass.
 *
 * With `animate`, the change plays as a curtain: the browser keeps a still picture of the old
 * page on screen (View Transitions API) while the page restyles behind it, then the new theme
 * sweeps down over it. No restyling happens during the sweep, so it stays smooth on a heavy page.
 * Without View Transitions support, or with reduced motion, the theme changes instantly.
 */
export function switchTheme(next: ThemeName, setTheme: (t: ThemeName) => void, { animate = false } = {}) {
  const commit = () => flushSync(() => setTheme(next));
  const doc = document as DocWithVT;

  if (!animate || typeof doc.startViewTransition !== "function") {
    const restore = swapTheme(next, commit);
    // A timer, not rAF: rAF never fires in a hidden tab, which would leave transitions off.
    window.setTimeout(restore, 1);
    return;
  }

  // The sweep itself is CSS: ::view-transition-new(root) in globals.css.
  let restore: (() => void) | null = null;
  const transition = doc.startViewTransition(async () => {
    // flushSync has run every effect by the time this returns, and observers (the skyline
    // re-reads colours on a class change) run as microtasks before the new picture is taken,
    // so all of it happens behind the still picture, none of it mid-sweep.
    restore = swapTheme(next, commit);
  }) as { finished?: Promise<void> } | undefined;
  // Transitions come back once the sweep ends: the browser restyles the page at that moment
  // anyway, so turning them back on there costs no extra pass (doing it before the sweep did).
  const done = () => restore?.();
  if (transition?.finished) transition.finished.then(done, done);
  else window.setTimeout(done, 1000);
}
