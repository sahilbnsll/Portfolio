// Pure rules for the photo pile on the home page (`PhotoDeck`). No DOM and no React, so they are unit-tested
// in Node (`deck.test.ts`). Adapted from a card-deck carousel reference: the pile pose, the
// per-card tilt and the "was that a throw?" decision are the parts worth keeping.

/** Index `i` wrapped into `0..n-1`; `0` for an empty deck. */
export function wrap(i: number, n: number): number {
  return n > 0 ? ((i % n) + n) % n : 0;
}

/** How many cards below the top one are drawn (the rest wait invisibly underneath). */
export const VISIBLE_BEHIND = 3;

export type Pose = { y: number; scale: number; rotate: number; opacity: number; shade: number };

/** Resting pose of the card `depth` places down the pile (0 = top). */
export function deckPose(depth: number, tilt: number, reduce = false): Pose {
  const d = Math.min(depth, VISIBLE_BEHIND);
  return {
    y: d ? -d * 12 : 0,
    scale: 1 - d * 0.04,
    rotate: depth === 0 || reduce ? 0 : tilt,
    opacity: depth > VISIBLE_BEHIND ? 0 : 1,
    // 0 = lit, 1 = fully dimmed: cards further down the pile sit in shadow.
    shade: d * 0.1,
  };
}

/** A stable, slightly random tilt per card, in `[-max, max]` degrees (the same on every render). */
export function tiltFor(i: number, max: number): number {
  const u = (((i + 1) * 2654435761) >>> 0) / 4294967296;
  return (u * 2 - 1) * max;
}

/**
 * Did a drag end as a throw? `dx`/`dy` is how far the card moved (px), `vx`/`vy` its release
 * speed (px/ms), `w` the card width. Far enough, or quick enough after a short move.
 */
export function isThrow(dx: number, dy: number, vx: number, vy: number, w: number): boolean {
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(vx, vy);
  return dist > w * 0.28 || (speed > 0.55 && dist > 24);
}

/** Where a thrown card flies to, continuing the direction it was released in. */
export function flyTarget(dx: number, dy: number, w: number): { x: number; y: number } {
  const len = Math.hypot(dx, dy);
  // A throw with no clear direction (a button press) goes right.
  const ux = len < 1 ? 1 : dx / len;
  const uy = len < 1 ? 0 : dy / len;
  const reach = Math.max(len + w * 0.6, w * 1.3);
  return { x: ux * reach, y: uy * reach - 24 };
}

/** `1` -> `"01"`. */
export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}
