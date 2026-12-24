import { H, INKS, NIBS, PAPERS, STAMP_AT, STAMPS, toPath, W, type Art, type Look, type Stroke } from "@/lib/wall";

/*
 * What a panel looks like, once, as plain shapes. The page turns them into React elements
 * (Drawing.tsx); share cards and saved pictures turn them into an SVG file. No ids, gradients or
 * filters, so sixty panels on one page can't clash and every renderer draws them the same.
 */
export type Part = { tag: "rect" | "path" | "g"; a: Record<string, string | number>; kids?: Part[] };

const INK = INKS[0][1];
const LIGHT = INKS[2][1];
const path = (d: string, a: Part["a"]): Part => ({ tag: "path", a: { d, ...a } });
/** Rows of printed dots: a dashed line whose dashes have no length, only round ends. */
const dots = (y: number, size: number, gap: number, start: number, stroke: string): Part =>
  path(`M${start} ${y}H${W + gap}`, { stroke, strokeWidth: size, strokeDasharray: `.01 ${gap}`, strokeLinecap: "round" });
/** The same "random" number every time, so a panel never changes. */
const noise = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const list = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");
const int = Math.round;

function backdrop(back: number, dark: boolean): Part[] {
  const ink = dark ? LIGHT : INK;
  switch (back) {
    case 1:
      return [{ tag: "g", a: { opacity: 0.32 }, kids: Array.from({ length: 22 }, (_, i) => dots(7 + i * 14, 3.4, 16, i % 2 ? 8 : 0, ink)) }];
    case 2:
      return [path(list(19, (i) => `M${i * 20 + 20} 0V${H}`) + list(14, (i) => `M0 ${i * 20 + 20}H${W}`), { stroke: ink, strokeWidth: 1, opacity: 0.22 })];
    case 3:
      return [
        path(
          list(64, (i) => {
            const l = 10 + int(noise(i + 90) * 22);
            return `M${int(noise(i) * 440)} ${int(noise(i + 40) * 290)}l${-int(l / 3)} ${l}`;
          }),
          { stroke: ink, strokeWidth: 1.6, strokeLinecap: "round", opacity: 0.42 },
        ),
      ];
    case 4:
      return [
        path(list(46, (i) => `M${int(noise(i) * W)} ${int(noise(i + 60) * H)}h.01`), { stroke: ink, strokeWidth: 2.4, strokeLinecap: "round", opacity: 0.6 }),
        path(
          list(8, (i) => {
            const r = 6 + int(noise(i + 7) * 6);
            return `M${int(20 + noise(i + 200) * 360)} ${int(16 + noise(i + 300) * 250) - r}q1 ${r - 1} ${r} ${r}q${1 - r} 1 ${-r} ${r}q-1 ${1 - r} ${-r} ${-r}q${r - 1} -1 ${r} ${-r}z`;
          }),
          { fill: ink, opacity: 0.6 },
        ),
      ];
    case 5: {
      const row = (seed: number, low: number, high: number) => {
        let x = 0;
        let d = `M0 ${H}`;
        for (let i = 0; x < W; i++) {
          const w = 22 + int(noise(i + seed) * 26);
          const y = H - low - int(noise(i + seed + 30) * high);
          d += `V${y}h${int(w / 2)}${i % 3 === 1 ? "v-12h3v12" : ""}H${Math.min(W, x + w)}`;
          x += w;
        }
        return `${d}V${H}z`;
      };
      return [path(row(3, 70, 80), { fill: ink, opacity: 0.12 }), path(row(17, 24, 60), { fill: ink, opacity: 0.22 })];
    }
    case 6:
      return [path(list(12, (i) => `M${i * 60 - 280} ${H}l${H} ${-H}h30l${-H} ${H}z`), { fill: ink, opacity: 0.12 })];
    case 7:
      return [
        path(
          list(7, (i) => `M${i % 2 ? -20 : 0} ${156 + i * 22}${"q10 -15 20 0q10 15 20 0".repeat(11)}`),
          { stroke: ink, strokeWidth: 2.4, strokeLinecap: "round", opacity: 0.32 },
        ),
      ];
    default:
      return [];
  }
}

function finish(kind: number, dark: boolean): Part[] {
  const ink = dark ? LIGHT : INK;
  switch (kind) {
    case 1:
      return [
        path(
          list(56, (i) => {
            const a = ((i + noise(i) * 0.7) / 56) * Math.PI * 2;
            const half = 0.012 + noise(i + 50) * 0.03;
            const far = (b: number) => `${int(200 + Math.cos(b) * 280)} ${int(150 + Math.sin(b) * 280)}`;
            const near = 0.72 + noise(i + 99) * 0.2;
            return `M${far(a - half)}L${int(200 + Math.cos(a) * 200 * near)} ${int(150 + Math.sin(a) * 150 * near)}L${far(a + half)}z`;
          }),
          { fill: ink },
        ),
      ];
    case 2:
      return [{ tag: "g", a: { opacity: 0.8 }, kids: Array.from({ length: 13 }, (_, i) => dots(H - 3 - i * 9, 10.5 - i * 0.78, 13, i % 2 ? 6.5 : 0, ink)) }];
    case 3: {
      const edge = (n: number, at: (t: number, depth: number) => string) => list(n, (i) => at(i / n, i % 2 ? 4 + noise(i) * 5 : 15 + noise(i + 9) * 9));
      return [
        path(
          `M0 0H${W}V${H}H0zM12 12${edge(26, (t, d) => `L${int(12 + t * 376)} ${int(d)}`)}${edge(20, (t, d) => `L${int(W - d)} ${int(12 + t * 276)}`)}${edge(26, (t, d) => `L${int(388 - t * 376)} ${int(H - d)}`)}${edge(20, (t, d) => `L${int(d)} ${int(288 - t * 276)}`)}z`,
          { fill: ink, fillRule: "evenodd" },
        ),
      ];
    }
    case 4:
      return [2, 5, 10, 17].map((size, k) =>
        path(
          list([26, 16, 8, 4][k], (i) => {
            // most of the ink lands near two corners
            const s = i + k * 31;
            const far = noise(s) ** 1.7 * 150;
            const a = noise(s + 70) * (Math.PI / 2);
            return s % 3 ? `M${int(8 + Math.cos(a) * far)} ${int(H - 8 - Math.sin(a) * far)}h.01` : `M${int(W - 8 - Math.cos(a) * far)} ${int(H - 8 - Math.sin(a) * far * 0.8)}h.01`;
          }),
          { stroke: ink, strokeWidth: size, strokeLinecap: "round" },
        ),
      );
    default:
      return [];
  }
}

/** One line of a drawing, with whatever sits behind it for its effect. */
export function strokeParts(s: Stroke, i: number): Part {
  const d = toPath(s.p);
  const color = INKS[s.c][1];
  const marker = s.s === 3;
  const width = NIBS[s.w][1] * (marker ? 1.8 : 1);
  const line = (stroke: string, more: number, a: Part["a"] = {}): Part =>
    path(d, {
      stroke,
      strokeWidth: width + more,
      ...(s.f ? { fill: stroke } : {}),
      ...(s.s === 1 ? { strokeDasharray: `${width * 2 + 5} ${width * 1.8 + 5}` } : s.s === 2 ? { strokeDasharray: `.01 ${width * 1.7 + 3}` } : {}),
      ...a,
    });
  const kids: Part[] = [];
  if (s.e === 1) kids.push(line(s.c === 0 ? LIGHT : INK, 5));
  if (s.e === 2) kids.push(line(s.c === 0 ? INKS[1][1] : INK, 0, { transform: "translate(4 4)" }));
  if (s.e === 3) kids.push(line(color, 18, { opacity: 0.16 }), line(color, 9, { opacity: 0.26 }));
  kids.push(line(color, 0, marker ? { opacity: 0.5 } : {}));
  return { tag: "g", a: { "data-stroke": i }, kids };
}

export function under(look: Look): Part[] {
  const [, paper, dark] = PAPERS[look.paper];
  return [{ tag: "rect", a: { width: W, height: H, fill: paper } }, ...backdrop(look.back, dark)];
}

/** The stamp, cut out like a sticker so it reads over anything drawn beneath it. */
export function stampParts(stamp: number, [x, y]: readonly [number, number] = STAMP_AT): Part[] {
  const strokes = STAMPS[stamp].make(x, y);
  if (!strokes.length) return [];
  return [
    {
      tag: "g",
      a: { "data-stamp": stamp },
      kids: [
        ...strokes.map((s) => path(toPath(s.p), { stroke: LIGHT, strokeWidth: NIBS[s.w][1] + 9, ...(s.f ? { fill: LIGHT } : {}) })),
        ...strokes.flatMap((s, i) => strokeParts(s, i).kids!),
      ],
    },
  ];
}

export const over = (look: Look): Part[] => [...finish(look.finish, PAPERS[look.paper][2]), ...stampParts(look.stamp)];

const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
/** Parts as SVG text. Everything in them comes from the lists above or from checked numbers. */
export const markup = (parts: Part[]): string =>
  parts.map(({ tag, a, kids }) => `<${tag}${Object.entries(a).map(([k, v]) => ` ${kebab(k)}="${v}"`).join("")}>${kids ? markup(kids) : ""}</${tag}>`).join("");

/** The whole panel as one SVG file, for share cards and saving. */
export const toSvg = ({ strokes, look }: Art, width = 1200) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${width}" height="${(width * H) / W}" fill="none" stroke-linecap="round" stroke-linejoin="round">${markup([...under(look), ...strokes.map(strokeParts), ...over(look)])}</svg>`;
