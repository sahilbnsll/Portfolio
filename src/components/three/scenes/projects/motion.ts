/**
 * The carousel's position, shared by the 3D scene (which moves it every frame) and the HTML
 * caption and buttons under it (which only read the front panel and ask for steps).
 *
 * `pos` is measured in panels: panel i sits at the front when pos === i (modulo the count).
 * Steps, drags and clicks set `target`; a critically damped spring carries `pos` there, so a throw
 * keeps its speed and lands on a whole panel. While nobody is touching it, the ring rests on a
 * panel for a few seconds and then glides on to the next one (never under reduced motion).
 */

/** Seconds the ring rests on a panel before gliding on by itself. */
const DWELL = 4.2;
/** How long after the last input the gliding comes back, in ms. */
const IDLE_MS = 5000;

const isIdle = (m: CarouselMotion, now: number) => !m.reduced && !m.hover && !m.dragging && now - m.lastInput > IDLE_MS;

export class CarouselMotion {
  readonly n: number;
  pos = 0;
  target = 0;
  vel = 0;
  dragging = false;
  /** The pointer moved far enough during the last press to count as a drag, not a click. */
  moved = false;
  /** A mouse is over the scene: hold still so the panel under it can be clicked. */
  hover = false;
  reduced = false;
  /** Screen pixels a drag travels for one panel (set by the scene from its camera). */
  pxPerPanel = 320;
  onFront?: (index: number, byUser: boolean) => void;

  /** A small visual offset added to `pos` while idle (drawing only). */
  sway = 0;
  private swayWeight = 0;
  /** The current move is the ring's own glide (a softer spring). */
  private gliding = false;
  private rest = 0;
  lastInput = -Infinity;
  private shown = -1;

  constructor(n: number) {
    this.n = n;
  }

  /** The panel index for a position, wrapped into 0..n-1. */
  index(v: number) {
    const n = this.n;
    return ((Math.round(v) % n) + n) % n;
  }

  /** Signed distance in panels from a position to panel i, the short way round. */
  offset(i: number, from = this.pos) {
    const n = this.n;
    let d = (i - from) % n;
    if (d < -n / 2) d += n;
    if (d >= n / 2) d -= n;
    return d;
  }

  touch() {
    this.lastInput = performance.now();
  }

  /** Step forward or back from the panel at the front now. */
  go(step: number) {
    this.target = Math.round(this.target) + step;
    this.settleNow();
  }

  /** Bring panel i to the front, the short way round. */
  to(i: number) {
    this.target = Math.round(this.target + this.offset(i, this.target));
    this.settleNow();
  }

  /** A drag started: the scene moves `pos` directly until release. */
  grab() {
    this.dragging = true;
    this.moved = false;
    this.vel = 0;
    this.gliding = false;
    this.touch();
  }

  /** A drag ended with a speed in panels per second: coast and land on a whole panel. */
  release(speed: number) {
    this.dragging = false;
    this.touch();
    const throwBy = Math.max(-4, Math.min(4, speed * 0.28));
    this.target = Math.round(this.pos + throwBy);
    this.vel = this.reduced ? 0 : speed;
    this.emit(this.target, true);
  }

  private settleNow() {
    this.touch();
    this.gliding = false;
    if (this.reduced) {
      this.pos = this.target;
      this.vel = 0;
    }
    this.emit(this.target, true);
  }

  tick(dt: number, now: number) {
    if (!this.dragging) {
      const idle = isIdle(this, now);
      const settled = Math.abs(this.target - this.pos) < 0.01 && Math.abs(this.vel) < 0.02;
      if (settled) this.gliding = false;
      this.rest = idle && settled ? this.rest + dt : 0;
      if (this.rest > DWELL) {
        this.rest = 0;
        this.gliding = true;
        this.target = Math.round(this.target) + 1;
        this.emit(this.target, false);
      }
      const w = this.reduced ? 12 : this.gliding ? 3.2 : 6.5;
      // two half steps keep the spring steady through a slow frame
      for (let k = 0; k < 2; k++) {
        const h = dt / 2;
        this.vel += (w * w * (this.target - this.pos) - 2 * w * this.vel) * h;
        this.pos += this.vel * h;
      }
    }
    // a slow sway while left alone, so the ring never looks frozen
    this.swayWeight += ((isIdle(this, now) ? 1 : 0) - this.swayWeight) * Math.min(1, dt * 0.8);
    this.sway = this.swayWeight * 0.045 * Math.sin(now * 0.0006);
    this.emit(this.dragging ? this.pos : this.target, false);
  }

  private emit(v: number, byUser: boolean) {
    const i = this.index(v);
    if (i === this.shown) return;
    this.shown = i;
    this.onFront?.(i, byUser);
  }
}
