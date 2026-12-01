import type Lenis from "lenis";

/**
 * The page's inertial scroll (Lenis, started by src/components/SmoothScroll.tsx), shared so code that
 * moves the window itself can keep the glide in step. Null on touch devices, with reduced motion and
 * in automated browsers, where the page scrolls natively.
 */
let glide: Lenis | null = null;

export function setGlide(instance: Lenis | null) {
  glide = instance;
}

/**
 * Moves the window to `top` in one frame, with no visible jump, and keeps any glide in progress
 * going from there.
 *
 * Lenis animates in its own copy of the scroll position and ignores native scroll events while it
 * glides. Without this, a jump made mid-glide (the MacBook intro handing over to the page scrolls
 * back by the intro's whole length) is undone on Lenis's next frame, which writes its old position
 * back to the window and throws the visitor that far down the page, past the first chapter.
 */
export function jumpScroll(top: number) {
  const left = glide ? glide.targetScroll - glide.animatedScroll : 0; // glide still to travel
  window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
  if (!glide) return;
  // Stand Lenis where the window is and stop the old animation (this first: resize() would set its
  // target to `top` already, and a scrollTo to its own target returns without stopping anything).
  glide.scrollTo(top, { immediate: true, force: true });
  glide.resize(); // the page height may have changed with the jump (the intro's room is gone)
  if (Math.abs(left) > 1) {
    // Finish the glide from the new position, as if the wheel had just asked for it.
    glide.scrollTo(top + left, { programmatic: false, lerp: glide.options.lerp });
  }
}
