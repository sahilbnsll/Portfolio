// Small deterministic line charts for decorative illustrations (the About cards). Pure, so the
// shapes are the same on the server and the client and are unit-tested in Node.

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * `n` values in 0..1 that drift from `from` to `to` with `jitter` of noise (0 = a straight line,
 * 0.3 = jagged). The same seed always gives the same series.
 */
export function series(n: number, seed: number, from: number, to: number, jitter = 0.15): number[] {
  const rand = mulberry32(seed);
  const count = Math.max(2, Math.floor(n));
  return Array.from({ length: count }, (_, i) => {
    const base = from + ((to - from) * i) / (count - 1);
    return Math.min(1, Math.max(0, base + (rand() - 0.5) * 2 * jitter));
  });
}

const f = (v: number) => String(Math.round(v * 100) / 100);

/** Points for values in 0..1 (1 = top) inside a `w` x `h` box with `pad` around it. */
export function points(values: number[], w: number, h: number, pad = 2): [number, number][] {
  const n = values.length;
  return values.map((v, i) => [pad + ((w - pad * 2) * i) / Math.max(1, n - 1), pad + (h - pad * 2) * (1 - v)]);
}

/** An open polyline path through the values. */
export function linePath(values: number[], w: number, h: number, pad = 2): string {
  return points(values, w, h, pad)
    .map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`)
    .join("");
}

/** The same line closed down to the bottom edge, for a filled area. */
export function areaPath(values: number[], w: number, h: number, pad = 2): string {
  const pts = points(values, w, h, pad);
  if (pts.length === 0) return "";
  const first = pts[0];
  const last = pts[pts.length - 1];
  return `${linePath(values, w, h, pad)}L${f(last[0])} ${f(h)}L${f(first[0])} ${f(h)}Z`;
}
