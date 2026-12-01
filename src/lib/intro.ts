/**
 * The home page's MacBook intro (src/components/intro/): shared helpers.
 *
 * How it works, in one paragraph: the page itself (`.mb-page`, the layout's main column) is
 * `position: sticky` for the first `introLength()` pixels of scroll, so it holds still while the
 * intro plays; a fixed overlay draws the laptop around it. The live page is scaled into the Safari
 * window on the laptop's screen, and at the end both zoom so the window fills the screen, where
 * the page's transform is exactly none: the intro hands over to the real page, not a picture of
 * it. Every animation is a CSS scroll-driven animation (macbook-intro.css), so it runs on the
 * compositor. This module only sizes things once per window size.
 */
import { jumpScroll } from "@/lib/smooth-scroll";

/** Scroll distance the intro takes up, in px; 0 when it is not running (other pages, phones,
 *  reduced motion, browsers without scroll-driven animations). */
export function introLength(): number {
  if (typeof document === "undefined") return 0;
  const track = document.querySelector<HTMLElement>(".mb-track");
  return track && track.offsetParent !== null ? track.offsetHeight : 0;
}

/**
 * Ends the intro for the rest of the visit (a reload starts it again): the laptop and its scroll room
 * go, the page becomes the page, and the window scrolls back by the room's length in the same frame,
 * so what is on screen does not move. Called when the visitor reaches the page, skips, or jumps to a
 * section or into the page with the keyboard.
 */
export function finishIntro() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (root.classList.contains("mb-finished")) return;
  const length = introLength();
  const y = window.scrollY;
  root.classList.add("mb-finished");
  measurePage(); // the column is full height now; the outro pins it by that height
  // jumpScroll also carries the smooth-scroll glide across the jump; a plain scrollTo mid-glide got
  // undone on the next frame and threw the visitor a whole intro's length down, past chapter 1.
  if (length) jumpScroll(Math.max(0, y - length));
}

/** Writes the page column's height to --mb-page-h: the outro pins the column with its bottom at the
 *  window's bottom (sticky, top = window height - column height). */
export function measurePage() {
  if (typeof document === "undefined") return;
  const page = document.querySelector<HTMLElement>(".mb-page");
  if (!page) return;
  // A custom property on <html> restyles the whole page, so only write a real change.
  const value = `${page.offsetHeight}px`;
  const root = document.documentElement;
  if (root.style.getPropertyValue("--mb-page-h") !== value) root.style.setProperty("--mb-page-h", value);
}

/** Where to scroll so `el` sits at the top of the window. Jumping to a section ends the intro first. */
export function scrollTopFor(el: HTMLElement): number {
  finishIntro();
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return el.getBoundingClientRect().top + window.scrollY - margin;
}

/**
 * Sizes the laptop for the window and writes the numbers the CSS needs as custom properties on
 * <html>. Self-contained (no imports, no closures) because it is also inlined into the page as a
 * script, so the very first paint already has the right geometry.
 *
 * The Safari window's page area is given the window's own aspect ratio, so the live page scaled
 * into it shows exactly one screenful, and scaling the laptop by 1/s0 makes it fill the window.
 */
export function setIntroGeometry() {
  const root = document.documentElement;
  const vw = root.clientWidth; // excludes the scrollbar, like the page itself
  const vh = window.innerHeight;
  // Custom properties on <html> restyle the whole page, so only rewrite them when the size changed.
  // The version part makes a changed layout recompute even at the same size (and dev hot reloads).
  const size = `v6:${vw}x${vh}`;
  if (root.dataset.mbSize === size) return;
  root.dataset.mbSize = size;
  // The whole laptop has to fit, base included: the base is a deck reaching toward the viewer, so
  // in perspective its front edge lands lower (and wider) than the hinge by f = P / (P - depth).
  // Start large and shrink until the laptop fits with equal room above and below. TILT is the
  // look-from-above pose the laptop holds while open (macbook-intro.css), which drops the front
  // edge a little further.
  const P = Math.max(2400, vh * 3); // perspective distance
  const oy = vh * 0.4; // eye height (perspective origin)
  const TILT = (14 * Math.PI) / 180;
  let sw = Math.min(vw * 0.62, vh * 0.62 * 1.6);
  let sh = 0, bezel = 0, chin = 0, lidW = 0, lidH = 0, lip = 0, deck = 0, lidTop = 0;
  for (let i = 0; i < 40; i++) {
    sh = sw / 1.6; // the display is 16:10
    bezel = sw * 0.016;
    chin = sw * 0.024;
    lidW = sw + 2 * bezel;
    lidH = sh + bezel + chin;
    lip = sw * 0.028; // the base's front edge: a 14" MacBook Pro is about 1.1cm thick below the lid
    deck = lidH; // the shut lid covers the base exactly; a deeper base reads as a lid left ajar
    const f = P / (P - deck);
    const below = f * (lip + deck * Math.sin(TILT)); // front lip and the tilt's drop, in perspective
    lidTop = (vh - oy * (1 - f) - f * lidH - below) / (1 + f);
    if (lidTop >= vh * 0.06 && lidW * f <= vw * 0.94) break;
    sw *= 0.97;
  }
  const sx = (vw - sw) / 2;
  const sy = lidTop + bezel;
  // macOS chrome, in the same proportions MacScreen draws them (cqw = 1% of the display width).
  const menubar = sw * 0.026;
  const toolbar = sw * 0.044;
  const dock = sw * (0.009 + 0.054);
  const gap = sw * 0.012;
  const availH = sh - dock - gap - (menubar + gap);
  const aspect = vw / vh;
  const pageW = Math.min(sw * 0.9, (availH - toolbar) * aspect);
  const pageH = pageW / aspect;
  const winW = pageW;
  const winH = pageH + toolbar;
  const winX = (sw - winW) / 2;
  const winY = menubar + gap + (availH - winH) / 2;
  const r0x = sx + winX;
  const r0y = sy + winY + toolbar;
  const s0 = pageW / vw;
  const k = 1 / s0;
  const px = (n: number) => `${n.toFixed(2)}px`;
  const vars: Record<string, string> = {
    "--mb-vh": px(vh),
    "--mb-sw": px(sw),
    "--mb-sh": px(sh),
    "--mb-bezel": px(bezel),
    "--mb-chin": px(chin),
    "--mb-lid-w": px(lidW),
    "--mb-lid-h": px(lidH),
    "--mb-lid-x": px(sx - bezel),
    "--mb-lid-y": px(lidTop),
    "--mb-lip": px(lip),
    "--mb-deck": px(deck),
    "--mb-p": px(P),
    "--mb-oy": px(oy),
    "--mb-win-x": px(winX),
    "--mb-win-y": px(winY),
    "--mb-win-w": px(winW),
    "--mb-win-h": px(winH),
    "--mb-r0x": px(r0x),
    "--mb-r0y": px(r0y),
    "--mb-s0": s0.toFixed(5),
    "--mb-k": k.toFixed(5),
    "--mb-tx": px(-k * r0x),
    "--mb-ty": px(-k * r0y),
  };
  for (const name in vars) root.style.setProperty(name, vars[name]);
}
