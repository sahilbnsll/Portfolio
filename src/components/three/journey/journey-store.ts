/**
 * Shared, non-React state that connects the page to the backdrop world (NetworkField). Plain
 * mutable fields on purpose: writers are event handlers, the one reader is the backdrop's frame
 * loop, and nothing here should ever cause a React render.
 */
export const journey = {
  /** performance.now() of the last page change, and which way the camera rolls for it. */
  flightAt: -1e9,
  flightDir: 1,
  /** performance.now() and screen position (0..1, y down) of the last theme switch. */
  pulseAt: -1e9,
  pulseX: 0.94,
  pulseY: 0.04,
  /** Mouse position (0..1, y down) and whether a mouse is over the page. */
  pointerX: 0.5,
  pointerY: 0.5,
  pointerOn: false,

  /** A page change: the backdrop flies the camera forward through the field. */
  flight() {
    this.flightAt = performance.now();
    this.flightDir = -this.flightDir;
  },
  /** A theme switch: a pulse of light spreads out from the switch (screen coordinates in px). */
  pulse(clientX?: number, clientY?: number) {
    this.pulseAt = performance.now();
    if (clientX != null && clientY != null && innerWidth > 0 && innerHeight > 0) {
      this.pulseX = clientX / innerWidth;
      this.pulseY = clientY / innerHeight;
    } else {
      this.pulseX = 0.94;
      this.pulseY = 0.04;
    }
  },
  setPointer(clientX: number, clientY: number) {
    this.pointerX = clientX / Math.max(1, innerWidth);
    this.pointerY = clientY / Math.max(1, innerHeight);
    this.pointerOn = true;
  },
  clearPointer() {
    this.pointerOn = false;
  },
};
