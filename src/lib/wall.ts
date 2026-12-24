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

/*
 * A drawing stores places in these lists, so add to the end and never reorder.
 */
export const NIBS = [["Fine", 2], ["Medium", 5], ["Brush", 11], ["Fat", 20]] as const;
export const INKS = [
  ["Black", "#15171a"],
  ["Orange", "#c2410c"],
  ["White", "#fffdf8"],
  ["Red", "#c81e2b"],
  ["Yellow", "#f4b41a"],
  ["Green", "#2f7d4f"],
  ["Sky", "#7cc4e8"],
  ["Blue", "#2356c4"],
  ["Purple", "#6b3fa0"],
  ["Pink", "#e86a92"],
  ["Brown", "#7a4a2b"],
  ["Grey", "#8a8d92"],
  ["Peach", "#f0b48a"],
  ["Teal", "#13888a"],
] as const;
export const LINES = ["Solid", "Dashed", "Dotted", "Marker"] as const;
export const EFFECTS = ["None", "Outline", "Shadow", "Glow"] as const;
/** The third value says whether the paper is dark, so what is printed on it turns light. */
export const PAPERS = [
  ["White", "#fffdf8", false],
  ["Newsprint", "#ece2cb", false],
  ["Sky", "#bfe0ee", false],
  ["Mint", "#c9e4cf", false],
  ["Rose", "#f6cdd3", false],
  ["Sun", "#fbd46d", false],
  ["Rust", "#b23a0a", true],
  ["Night", "#1b1f3a", true],
] as const;
export const BACKDROPS = ["Plain", "Dots", "Grid", "Rain", "Stars", "City", "Stripes", "Waves"] as const;
export const FINISHES = ["None", "Focus lines", "Dot fade", "Jagged frame", "Splatter"] as const;

/** c: which ink, w: which nib, s: line, e: effect, f: filled in, p: x, y, x, y… */
export type Stroke = { c: number; w: number; s?: number; e?: number; f?: 1; p: number[] };
/** Everything about a panel that isn't a line. stamp: 0 for none, or one of STAMPS. */
export type Look = { paper: number; back: number; finish: number; stamp: number };
export type Art = { strokes: Stroke[]; look: Look };
export type Panel = Art & { id: string; name: string; hearts: number };
export const PLAIN: Look = { paper: 0, back: 0, finish: 0, stamp: 0 };

const place = (list: readonly unknown[]) =>
  z
    .number()
    .int()
    .min(0)
    .max(list.length - 1);

const StrokeSchema = z
  .object({
    c: place(INKS),
    w: place(NIBS),
    s: place(LINES).optional(),
    e: place(EFFECTS).optional(),
    f: z.literal(1).optional(),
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
  .max(MAX_STROKES)
  .refine((all) => all.reduce((n, s) => n + s.p.length, 0) <= MAX_NUMBERS);

/** Letters, numbers and a little punctuation, so a name can't be a link or a tag. */
export const cleanName = (s: string) =>
  s
    .replace(/[^\p{L}\p{M}\p{N} .,'’&!?-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX);

const hasSomething = (a: { strokes: unknown[]; look: Look }) => a.strokes.length > 0 || a.look.stamp > 0;
export const Post = z
  .object({ name: z.string().max(200).default(""), strokes: Strokes, look: z.lazy(() => LookSchema).default(PLAIN), website: z.string().max(200).optional() })
  .strict()
  .refine(hasSomething);

/** Rows from the database, checked again before they are drawn. */
export function toPanels(rows: unknown): Panel[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r: { id?: unknown; name?: unknown; strokes?: unknown; look?: unknown; hearts?: unknown }) => {
    const s = Strokes.safeParse(r?.strokes);
    if (!s.success || typeof r.id !== "string") return [];
    const l = LookSchema.safeParse(r.look);
    const art = { strokes: s.data, look: l.success ? l.data : PLAIN };
    return hasSomething(art) ? [{ id: r.id, name: cleanName(String(r.name ?? "")), ...art, hearts: Math.max(0, Math.trunc(Number(r.hearts)) || 0) }] : [];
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

/** How long a replay spends on each stroke, in ms: longer lines take longer, the whole panel at most `max`. */
export function replayTimes(strokes: Stroke[], max = 4500): number[] {
  const long = strokes.map(({ p }) => {
    let n = 0;
    for (let i = 2; i < p.length; i += 2) n += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    return Math.max(70, n * 1.6);
  });
  const all = long.reduce((a, b) => a + b, 0);
  return all > max ? long.map((t) => (t / all) * max) : long;
}

/** Something to draw when the page is blank. */
export const PROMPTS = [
  "a server on fire, and someone calm",
  "Friday, 5 pm, deploy",
  "a cat asleep on the load balancer",
  "the face of a green pipeline",
  "your last incident, in one panel",
  "a very small robot with a big wrench",
  "the cloud, but it is raining",
  "you, before and after coffee",
  "a pager that won't stop",
  "a bug running away",
] as const;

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

/** Starts and ends halfway between two of its points, where the smoothing has no corner to show. */
const oval = (x: number, y: number, rx: number, ry: number, n = 28) => {
  const p = ring(x, y, n, () => rx, ry / rx).slice(0, -2);
  const seam = [Math.round((p[0] + p[p.length - 2]) / 2), Math.round((p[1] + p[p.length - 1]) / 2)];
  return [...seam, ...p, ...seam];
};
export const box = (x1: number, y1: number, x2: number, y2: number) => sharp([x1, y1, x2, y1, x2, y2, x1, y2, x1, y1]);
export const circle = (x1: number, y1: number, x2: number, y2: number) =>
  oval((x1 + x2) / 2, (y1 + y2) / 2, Math.max(1, Math.abs(x2 - x1) / 2), Math.max(1, Math.abs(y2 - y1) / 2));
/** A shape filled with one ink and drawn round in black. */
const inked = (c: number, p: number[]): Stroke[] => [
  { c, w: 0, f: 1, p },
  { c: 0, w: 1, p },
];

/**
 * Ready-made marks, so a panel can be made without a mouse or a steady hand. A panel carries one,
 * always in its top right corner. Each is drawn round x, y and stays within 60 of it.
 */
export const STAMPS: { name: string; make: (x: number, y: number) => Stroke[] }[] = [
  { name: "None", make: () => [] },
  { name: "Burst", make: (x, y) => inked(1, sharp(ring(x, y, 20, (i) => (i % 2 ? 26 : 48)))) },
  {
    name: "Bubble",
    make: (x, y) => [
      ...inked(2, sharp([x - 22, y + 20, x - 34, y + 50, x - 2, y + 26])),
      { c: 2, w: 0, f: 1, p: oval(x, y - 4, 52, 32) },
      { c: 0, w: 1, p: oval(x, y - 4, 52, 32) },
      { c: 2, w: 2, p: [x - 17, y + 25, x - 9, y + 25] },
      ...[-20, 0, 20].map((d) => ({ c: 1, w: 2, p: [x + d, y - 4] })),
    ],
  },
  {
    name: "Speed lines",
    make: (x, y) =>
      Array.from({ length: 7 }, (_, i) => ({
        c: 0,
        w: i % 3 ? 0 : 1,
        p: [x - 54 + (i % 2) * 18, y - 36 + i * 12, x + 54 - (i % 3) * 14, y - 36 + i * 12],
      })),
  },
  {
    name: "Server",
    make: (x, y) => [
      ...inked(2, box(x - 34, y - 42, x + 34, y + 42)),
      { c: 0, w: 1, p: [x - 34, y - 14, x + 34, y - 14] },
      { c: 0, w: 1, p: [x - 34, y + 14, x + 34, y + 14] },
      ...[-28, 0, 28].flatMap((d, i) => [
        { c: 0, w: 0, p: [x - 22, y + d, x + 4, y + d] },
        { c: i === 1 ? 1 : 5, w: 2, p: [x + 20, y + d] },
      ]),
    ],
  },
  {
    name: "Heart",
    make: (x, y) =>
      inked(
        3,
        Array.from({ length: 33 }, (_, i) => {
          const t = (i / 32) * Math.PI * 2;
          return [
            Math.round(x + 2.7 * 16 * Math.sin(t) ** 3),
            Math.round(y - 2.7 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))),
          ];
        }).flat(),
      ),
  },
  { name: "Star", make: (x, y) => inked(4, sharp(ring(x, y + 2, 10, (i) => (i % 2 ? 21 : 48)))) },
  {
    name: "Cloud",
    make: (x, y) => [
      ...inked(6, [x - 30, y + 14, x - 50, y + 12, x - 52, y - 10, x - 34, y - 14, x - 32, y - 38, x - 4, y - 44, x + 12, y - 26, x + 36, y - 30, x + 50, y - 8, x + 44, y + 14, x - 30, y + 14]),
      ...[-28, -4, 20].map((d) => ({ c: 7, w: 1, p: [x + d + 6, y + 26, x + d, y + 42] })),
    ],
  },
  {
    name: "Coffee",
    make: (x, y) => [
      { c: 0, w: 1, p: [x + 18, y - 2, x + 46, y - 6, x + 44, y + 26, x + 14, y + 24] },
      ...inked(1, sharp([x - 36, y - 10, x + 22, y - 10, x + 16, y + 42, x - 30, y + 42, x - 36, y - 10])),
      ...[-20, 0].map((d) => ({ c: 0, w: 0, p: [x + d, y - 20, x + d + 8, y - 28, x + d - 4, y - 38, x + d + 4, y - 48] })),
    ],
  },
  {
    name: "Bug",
    make: (x, y) => [
      ...[-12, 6, 24].flatMap((d) => [
        { c: 0, w: 1, p: [x - 20, y + d, x - 44, y + d - 8 + (d + 12) / 2] },
        { c: 0, w: 1, p: [x + 20, y + d, x + 44, y + d - 8 + (d + 12) / 2] },
      ]),
      { c: 0, w: 1, p: [x - 6, y - 30, x - 14, y - 42, x - 22, y - 46] },
      { c: 0, w: 1, p: [x + 6, y - 30, x + 14, y - 42, x + 22, y - 46] },
      { c: 0, w: 1, f: 1, p: oval(x, y - 22, 13, 11, 16) },
      ...inked(3, oval(x, y + 10, 25, 32)),
      { c: 0, w: 1, p: [x, y - 20, x, y + 42] },
      ...[[-13, 2], [13, 2], [-11, 22], [11, 22]].map(([dx, dy]) => ({ c: 0, w: 2, p: [x + dx, y + dy] })),
    ],
  },
  {
    name: "Rocket",
    make: (x, y) => [
      ...inked(4, sharp([x - 12, y + 26, x - 8, y + 50, x, y + 40, x + 8, y + 50, x + 12, y + 26])),
      ...inked(1, sharp([x - 16, y + 2, x - 34, y + 30, x - 14, y + 26])),
      ...inked(1, sharp([x + 16, y + 2, x + 34, y + 30, x + 14, y + 26])),
      ...inked(2, [x, y - 50, x + 22, y - 26, x + 20, y + 12, x + 14, y + 27, x - 14, y + 27, x - 20, y + 12, x - 22, y - 26, x, y - 50]),
      ...inked(6, oval(x, y - 12, 9, 9, 16)),
    ],
  },
  {
    name: "Fire",
    make: (x, y) => [
      ...inked(1, [x + 2, y - 50, x + 10, y - 20, x + 24, y - 24, x + 38, y + 10, x + 26, y + 42, x, y + 46, x - 26, y + 42, x - 38, y + 10, x - 22, y - 14, x - 16, y - 4, x - 12, y - 32, x + 2, y - 50]),
      { c: 4, w: 0, f: 1, p: [x, y - 6, x + 18, y + 20, x + 12, y + 38, x, y + 40, x - 12, y + 38, x - 18, y + 20, x, y - 6] },
    ],
  },
  { name: "Shipped", make: (x, y) => [...inked(5, oval(x, y, 44, 44)), { c: 2, w: 2, p: sharp([x - 20, y + 2, x - 5, y + 18, x + 22, y - 16]) }] },
  {
    name: "Pager",
    make: (x, y) => [
      ...inked(11, box(x - 38, y - 18, x + 38, y + 34)),
      ...inked(4, box(x - 27, y - 7, x + 27, y + 14)),
      { c: 0, w: 0, p: [x - 18, y + 3, x + 16, y + 3] },
      { c: 1, w: 2, p: [x + 26, y + 24] },
      ...[14, 28].map((r) => ({ c: 1, w: 1, p: [x - r, y - 24 - Math.round(r / 3), x, y - 34 - r / 2, x + r, y - 24 - Math.round(r / 3)] })),
    ],
  },
];
/** Top right, and nowhere else. */
export const STAMP_AT = [W - 62, 62] as const;

const LookSchema = z.object({ paper: place(PAPERS), back: place(BACKDROPS), finish: place(FINISHES), stamp: place(STAMPS) }).strict();
