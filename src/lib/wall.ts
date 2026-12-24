import { z } from "zod";

/*
 * Drawings on the wall are pen strokes, not pictures: whole numbers in a 400 by 300 box. They are a
 * few KB each, stay sharp at any size, and can't carry anything but lines.
 */
export const W = 400;
export const H = 300;
export const MAX_STROKES = 200;
export const MAX_NUMBERS = 12_000;
export const NAME_MAX = 24;
export const WIDTHS = [2, 5, 11] as const;
export const INKS = ["#15171a", "#c2410c", "#fffdf8"] as const;

/** c: which ink, w: which nib, p: x, y, x, y… */
export type Stroke = { c: number; w: number; p: number[] };
export type Panel = { id: string; name: string; strokes: Stroke[] };

const StrokeSchema = z
  .object({
    c: z
      .number()
      .int()
      .min(0)
      .max(INKS.length - 1),
    w: z
      .number()
      .int()
      .min(0)
      .max(WIDTHS.length - 1),
    p: z
      .array(
        z
          .number()
          .int()
          .min(-20)
          .max(W + 20),
      )
      .min(2)
      .max(4000),
  })
  .strict()
  .refine((s) => s.p.length % 2 === 0);
const Strokes = z
  .array(StrokeSchema)
  .min(1)
  .max(MAX_STROKES)
  .refine((all) => all.reduce((n, s) => n + s.p.length, 0) <= MAX_NUMBERS);

/** Letters, numbers and a little punctuation, so a name can't be a link or a tag. */
export const cleanName = (s: string) =>
  s
    .replace(/[^\p{L}\p{M}\p{N} .,'’&!?-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX);

export const Post = z.object({ name: z.string().max(200).default(""), strokes: Strokes, website: z.string().max(200).optional() }).strict();

/** Rows from the database, checked again before they are drawn. */
export function toPanels(rows: unknown): Panel[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r: { id?: unknown; name?: unknown; strokes?: unknown }) => {
    const s = Strokes.safeParse(r?.strokes);
    return s.success && typeof r.id === "string" ? [{ id: r.id, name: cleanName(String(r.name ?? "")), strokes: s.data }] : [];
  });
}

/** A stroke as a smooth path: curves through the midpoints of the points drawn. */
export function toPath(p: number[]): string {
  if (p.length < 4) return `M${p[0]} ${p[1]}h.01`;
  let d = `M${p[0]} ${p[1]}`;
  if (p.length === 4) return `${d}L${p[2]} ${p[3]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}

const ring = (cx: number, cy: number, n: number, r: (i: number) => number, squash = 1) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [Math.round(cx + Math.cos(a) * r(i % n)), Math.round(cy + Math.sin(a) * r(i % n) * squash)];
  }).flat();
/** Straight edges: every corner twice, so the smoothing doesn't round it off. */
const sharp = (p: number[]) => {
  const out: number[] = [];
  for (let i = 0; i < p.length; i += 2) out.push(p[i], p[i + 1], p[i], p[i + 1]);
  return out;
};

/** Ready-made marks, so a panel can be made without a mouse or a steady hand. Centred on x, y. */
export const STAMPS: { id: string; name: string; make: (x: number, y: number) => Stroke[] }[] = [
  { id: "burst", name: "Burst", make: (x, y) => [{ c: 1, w: 1, p: sharp(ring(x, y, 20, (i) => (i % 2 ? 24 : 46))) }] },
  {
    id: "bubble",
    name: "Bubble",
    make: (x, y) => [
      { c: 0, w: 1, p: ring(x, y, 24, () => 52, 0.62) },
      { c: 0, w: 1, p: sharp([x - 22, y + 28, x - 34, y + 52, x - 4, y + 32]) },
    ],
  },
  {
    id: "lines",
    name: "Speed lines",
    make: (x, y) =>
      Array.from({ length: 7 }, (_, i) => ({
        c: 0,
        w: i % 3 ? 0 : 1,
        p: [x - 60 + (i % 2) * 18, y - 36 + i * 12, x + 60 - (i % 3) * 14, y - 36 + i * 12],
      })),
  },
  {
    id: "server",
    name: "Server",
    make: (x, y) => [
      { c: 0, w: 1, p: sharp([x - 34, y - 42, x + 34, y - 42, x + 34, y + 42, x - 34, y + 42, x - 34, y - 42]) },
      { c: 0, w: 1, p: [x - 34, y - 14, x + 34, y - 14] },
      { c: 0, w: 1, p: [x - 34, y + 14, x + 34, y + 14] },
      ...[-28, 0, 28].map((dy) => ({ c: 1, w: 2, p: [x + 20, y + dy] })),
    ],
  },
  {
    id: "heart",
    name: "Heart",
    make: (x, y) => [
      {
        c: 1,
        w: 1,
        p: Array.from({ length: 25 }, (_, i) => {
          const t = (i / 24) * Math.PI * 2;
          return [
            Math.round(x + 2.4 * 16 * Math.sin(t) ** 3),
            Math.round(y - 2.4 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))),
          ];
        }).flat(),
      },
    ],
  },
];
/** Where one stamp after another lands. */
export const SPOTS: [number, number][] = [
  [200, 150],
  [92, 88],
  [308, 212],
  [308, 88],
  [92, 212],
];
