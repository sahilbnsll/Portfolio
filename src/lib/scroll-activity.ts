/**
 * Marks the page as "scrolling" while the user scrolls, so decorative motion can pause
 * and leave the whole frame budget to the scroll itself.
 *
 * Sets `data-scrolling` on <html> (CSS pauses background animations with it) and exposes
 * `isScrolling()` for canvas loops. One passive listener is shared by every caller and is
 * attached on first use.
 */

const IDLE_MS = 160;

let scrolling = false;
let idleTimer: number | undefined;
let attached = false;

function onScroll() {
  if (!scrolling) {
    scrolling = true;
    document.documentElement.setAttribute("data-scrolling", "");
  }
  window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    scrolling = false;
    document.documentElement.removeAttribute("data-scrolling");
  }, IDLE_MS);
}

/** Start tracking (idempotent). Call from an effect. */
export function trackScrollActivity(): void {
  if (attached || typeof window === "undefined") return;
  attached = true;
  window.addEventListener("scroll", onScroll, { passive: true });
}

/** True while the page is being scrolled, and for a short moment after. */
export function isScrolling(): boolean {
  return scrolling;
}
