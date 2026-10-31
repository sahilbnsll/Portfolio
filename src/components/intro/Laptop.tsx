import type { CSSProperties, ReactNode } from "react";
import { MacScreen } from "./MacScreen";

/**
 * The MacBook itself (14" MacBook Pro proportions), shared by the home page's intro and outro. Pure
 * markup: sizes come from the custom properties src/lib/intro.ts writes, motion from the CSS of
 * whichever scene it sits in (macbook-intro.css). `id` keeps each copy's SVG gradient ids unique,
 * because a gradient defined inside a hidden copy cannot paint another copy's logo.
 */
/** The base's front wall where it turns round the rounded front corners: four flat pieces per corner,
 *  each a chord of the quarter circle, turned to face out and shaded darker as it faces more sideways.
 *  Without them the straight front edge stops short of the corners and the deck's top overhangs it. */
const CORNER_WALL: CSSProperties[] = [0, 1, 2, 3].map((i) => {
  const a = ((i + 0.5) * 22.5 * Math.PI) / 180; // 0 faces the front, 90deg faces the side
  return {
    "--sx": (1 - Math.sin(a)).toFixed(4), // in corner radii, from the side
    "--sy": (1 - Math.cos(a)).toFixed(4), // in corner radii, back from the front
    "--a": `${((a * 180) / Math.PI).toFixed(2)}deg`,
    "--shade": (0.98 - i * 0.075).toFixed(3),
  } as CSSProperties;
});

export default function Laptop({ id }: { id: string }) {
  const light = `${id}-apple-light`;
  const dark = `${id}-apple-dark`;
  return (
    <div className="mb-stage">
      {/* camera: the look-from-above pose, levelled out before the page loads */}
      <div className="mb-camera">
        <div className="mb-laptop">
          <div className="mb-deck">
            <div className="mb-floor" />
            <div className="mb-desk-mat" />
            <div className="mb-deck-top" />
            <div className="mb-hinge" />
            <div className="mb-speaker mb-speaker-l" />
            <div className="mb-speaker mb-speaker-r" />
            <div className="mb-keyboard">
              <Keyboard />
            </div>
            <div className="mb-trackpad" />
            <div className="mb-lip">
              <span className="mb-lip-notch" />
            </div>
            {CORNER_WALL.map((s, i) => (
              <div key={`l${i}`} className="mb-lip-seg mb-lip-seg-l" style={s} />
            ))}
            {CORNER_WALL.map((s, i) => (
              <div key={`r${i}`} className="mb-lip-seg mb-lip-seg-r" style={s} />
            ))}
          </div>
          <div className="mb-lid">
            <div className="mb-lid-front">
              <div className="mb-display">
                <MacScreen />
                <div className="mb-screen-off" />
                <div className="mb-glare" />
              </div>
              <div className="mb-notch" />
            </div>
            <div className="mb-lid-back">
              <svg
                className="mb-monogram"
                viewBox="0 0 814 1000"
                xmlns="http://www.w3.org/2000/svg"
                style={{ "--mb-apple-l": `url(#${light})`, "--mb-apple-d": `url(#${dark})` } as CSSProperties}
                aria-hidden="true"
              >
                <defs>
                  {/* Mirror-polished inlay: bright reflections across a silver lid */}
                  <linearGradient id={light} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="22%" stopColor="#d2d5dc" />
                    <stop offset="42%" stopColor="#f5f7fa" />
                    <stop offset="58%" stopColor="#e1e4ea" />
                    <stop offset="76%" stopColor="#9ea2aa" />
                    <stop offset="88%" stopColor="#d8dce2" />
                    <stop offset="100%" stopColor="#82858d" />
                  </linearGradient>
                  {/* The same inlay on Space Black: dark, with one bright band */}
                  <linearGradient id={dark} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1a1c20" />
                    <stop offset="18%" stopColor="#45484f" />
                    <stop offset="36%" stopColor="#878c96" />
                    <stop offset="50%" stopColor="#f0f3f8" />
                    <stop offset="64%" stopColor="#b2b7c2" />
                    <stop offset="78%" stopColor="#2c2e33" />
                    <stop offset="90%" stopColor="#52555e" />
                    <stop offset="100%" stopColor="#17191c" />
                  </linearGradient>
                </defs>
                <path
                  className="mb-apple-path"
                  d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8-62.2 0-106.2-56.6-155.5-130.3C46.7 773.1 0 630.5 0 497.5c0-207.7 134.9-318.2 268-318.2 66.7 0 122.4 43.4 164.3 43.4 39.5 0 101.1-46 176.6-46 28.5 0 130.9 2.6 179.2 97.5zM554.1 159.4c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 103.7-30.4 135.5-71.3z"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Keyboard ──────────────────────────────────────────────────────────────────────────────────
   The current MacBook Pro's US layout, drawn once as SVG at its real proportions (about 2.5:1):
   black keys in a black well, a full-height function row with its icons and Touch ID, shifted
   symbols over the digits, the modifier glyphs, and the inverted-T arrows. */

const W = 1000; // drawing width
const GAP = 8;
const UNIT_H = 56; // every row is full height on the current MacBook Pro, the function row too
const R = 7; // corner radius

type Align = "l" | "r" | "c";
/** label: the legend; top: a second legend above it (shifted symbol, or a modifier glyph);
 *  icon: a function-row icon; align: where a word legend sits ("tab" bottom left, "delete" right). */
type Key = {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  top?: string;
  icon?: string;
  align?: Align;
  touchId?: boolean;
  led?: boolean;
};
type Spec = { u: number; label?: string; top?: string; icon?: string; align?: Align; led?: boolean };

/** Lays out one row: widths in key units, stretched so every row is exactly W wide. */
function row(specs: Spec[], y: number, h: number): Key[] {
  const total = specs.reduce((a, s) => a + s.u, 0);
  const unit = (W - GAP * (specs.length - 1)) / total;
  let x = 0;
  return specs.map((s) => {
    const key: Key = { x, y, w: s.u * unit, h, label: s.label ?? "", top: s.top, icon: s.icon, align: s.align, led: s.led };
    x += s.u * unit + GAP;
    return key;
  });
}

/** Character keys; "!1" is shifted "!" over "1". Letters are single. */
const chars = (pairs: string[]): Spec[] =>
  pairs.map((p) => (p.length === 2 ? { u: 1, top: p[0], label: p[1] } : { u: 1, label: p }));

const FN_ICONS = ["dim", "bright", "mission", "spotlight", "dictate", "focus", "rewind", "play", "forward", "mute", "voldown", "volup"];

function layout(): Key[] {
  const keys: Key[] = [];
  let y = 0;
  const fn = row(
    [
      { u: 1.5, label: "esc", align: "l" },
      ...FN_ICONS.map((icon, i): Spec => ({ u: 1, label: `F${i + 1}`, icon })),
      { u: 1 },
    ],
    y,
    UNIT_H,
  );
  fn[fn.length - 1].touchId = true;
  keys.push(...fn);
  y += UNIT_H + GAP;
  const full: Spec[][] = [
    [...chars(["~`", "!1", "@2", "#3", "$4", "%5", "^6", "&7", "*8", "(9", ")0", "_-", "+="]), { u: 1.5, label: "delete", align: "r" }],
    [{ u: 1.5, label: "tab", top: "⇥", align: "l" }, ...chars([..."QWERTYUIOP", "{[", "}]", "|\\"])],
    [{ u: 1.8, label: "caps lock", top: "⇪", align: "l", led: true }, ...chars([..."ASDFGHJKL", ":;", "\"'"]), { u: 1.75, label: "return", align: "r" }],
    [{ u: 2.35, label: "shift", top: "⇧", align: "l" }, ...chars([..."ZXCVBNM", "<,", ">.", "?/"]), { u: 2.35, label: "shift", top: "⇧", align: "r" }],
  ];
  for (const specs of full) {
    keys.push(...row(specs, y, UNIT_H));
    y += UNIT_H + GAP;
  }
  // Bottom row: fn/globe, control, option, command, space, command, option, then the arrows.
  const bottom = row(
    [
      { u: 1, label: "fn", icon: "globe", align: "l" },
      { u: 1, label: "control", top: "⌃", align: "r" },
      { u: 1, label: "option", top: "⌥", align: "r" },
      { u: 1.3, label: "command", top: "⌘", align: "r" },
      { u: 5.1 },
      { u: 1.3, label: "command", top: "⌘", align: "l" },
      { u: 1, label: "option", top: "⌥", align: "l" },
      { u: 3.15 },
    ],
    y,
    UNIT_H,
  );
  const arrows = bottom.pop()!;
  keys.push(...bottom);
  const aw = (arrows.w - 2 * GAP) / 3;
  const half = (UNIT_H - GAP / 2) / 2;
  const ax = arrows.x;
  const low = y + half + GAP / 2;
  keys.push(
    { x: ax, y: low, w: aw, h: half, label: "", icon: "left" },
    { x: ax + aw + GAP, y, w: aw, h: half, label: "", icon: "up" },
    { x: ax + aw + GAP, y: low, w: aw, h: half, label: "", icon: "down" },
    { x: ax + 2 * (aw + GAP), y: low, w: aw, h: half, label: "", icon: "right" },
  );
  return keys;
}

/** Function-row and arrow icons, drawn in a 20x20 box centred on (0, 0). */
function KeyIcon({ name }: { name: string }) {
  const rays = (r0: number, r1: number) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return `M${(Math.cos(a) * r0).toFixed(2)} ${(Math.sin(a) * r0).toFixed(2)}L${(Math.cos(a) * r1).toFixed(2)} ${(Math.sin(a) * r1).toFixed(2)}`;
    }).join("");
  const speaker = "M-7 -2.2h2.6l3.6-3.2v10.8l-3.6-3.2h-2.6z";
  switch (name) {
    case "dim":
      return (
        <g className="mb-key-icon">
          <circle r="2.6" />
          <path d={rays(4.6, 5.8)} />
        </g>
      );
    case "bright":
      return (
        <g className="mb-key-icon">
          <circle r="3" />
          <path d={rays(5, 7.6)} />
        </g>
      );
    case "mission":
      return (
        <g className="mb-key-icon">
          <rect x="-8" y="-6" width="7" height="5" rx="1" />
          <rect x="1" y="-6" width="7" height="5" rx="1" />
          <rect x="-8" y="1" width="7" height="5" rx="1" />
          <rect x="1" y="1" width="7" height="5" rx="1" />
        </g>
      );
    case "spotlight":
      return (
        <g className="mb-key-icon">
          <circle cx="-1.4" cy="-1.4" r="4.4" />
          <path d="M1.8 1.8 6 6" />
        </g>
      );
    case "dictate":
      return (
        <g className="mb-key-icon">
          <rect x="-2.4" y="-7" width="4.8" height="9" rx="2.4" />
          <path d="M-5.2 0a5.2 5.2 0 0 0 10.4 0M0 5.2v2.4" />
        </g>
      );
    case "focus":
      return <path className="mb-key-icon mb-key-solid" d="M2.6 -6.6a6.6 6.6 0 1 0 4.4 9.6a5.4 5.4 0 0 1 -4.4 -9.6z" />;
    case "rewind":
      return <path className="mb-key-solid" d="M0 -4.4v8.8l-6.6-4.4zM7 -4.4v8.8l-6.6-4.4z" />;
    case "forward":
      return <path className="mb-key-solid" d="M0 -4.4v8.8l6.6-4.4zM-7 -4.4v8.8l6.6-4.4z" />;
    case "play":
      return <path className="mb-key-solid" d="M-7 -4.6v9.2l6.4-4.6zM1.6 -4.6h1.9v9.2h-1.9zM5.1 -4.6h1.9v9.2h-1.9z" />;
    case "mute":
      return <path className="mb-key-solid" d={speaker} />;
    case "voldown":
      return (
        <g>
          <path className="mb-key-solid" d={speaker} />
          <path className="mb-key-icon" d="M4.2 -2.4a3.4 3.4 0 0 1 0 4.8" />
        </g>
      );
    case "volup":
      return (
        <g>
          <path className="mb-key-solid" d={speaker} />
          <path className="mb-key-icon" d="M4.2 -2.4a3.4 3.4 0 0 1 0 4.8M6.6 -4.8a6.8 6.8 0 0 1 0 9.6" />
        </g>
      );
    case "globe":
      return (
        <g className="mb-key-icon">
          <circle r="5.6" />
          <ellipse rx="2.4" ry="5.6" />
          <path d="M-5.6 0h11.2" />
        </g>
      );
    case "up":
      return <path className="mb-key-solid" d="M0 -3.4 3.6 2.4h-7.2z" />;
    case "down":
      return <path className="mb-key-solid" d="M0 3.4 3.6 -2.4h-7.2z" />;
    case "left":
      return <path className="mb-key-solid" d="M-3.4 0 2.4 3.6v-7.2z" />;
    case "right":
      return <path className="mb-key-solid" d="M3.4 0 -2.4 3.6v-7.2z" />;
    default:
      return null;
  }
}

/** A key's printed legends, placed as on the real keycaps. */
function Legends({ k }: { k: Key }): ReactNode {
  const cx = k.x + k.w / 2;
  const cy = k.y + k.h / 2;
  // Function row: icon above, small "F1" under it. Arrows: the icon alone.
  if (k.icon && k.label.startsWith("F")) {
    return (
      <>
        <g transform={`translate(${cx} ${k.y + k.h * 0.4})`}>
          <KeyIcon name={k.icon} />
        </g>
        <text className="mb-legend" x={cx} y={k.y + k.h - 9} fontSize={10} textAnchor="middle">
          {k.label}
        </text>
      </>
    );
  }
  if (k.icon && !k.label) {
    return (
      <g transform={`translate(${cx} ${cy})`}>
        <KeyIcon name={k.icon} />
      </g>
    );
  }
  if (!k.label) return null;
  const word = k.label.length > 1;
  if (!word) {
    if (k.top) {
      // Shifted symbol over the unshifted one
      return (
        <>
          <text className="mb-legend" x={cx} y={k.y + k.h * 0.42} fontSize={15} textAnchor="middle">
            {k.top}
          </text>
          <text className="mb-legend" x={cx} y={k.y + k.h * 0.8} fontSize={15} textAnchor="middle">
            {k.label}
          </text>
        </>
      );
    }
    return (
      <text className="mb-legend" x={cx} y={cy + 7} fontSize={19} textAnchor="middle">
        {k.label}
      </text>
    );
  }
  // A word in a bottom corner, its glyph (if any) in the top corner on the same side; the fn key
  // has the globe in its bottom left and "fn" top right.
  const right = k.align === "r";
  const ex = right ? k.x + k.w - 8 : k.x + 8;
  const anchor = right ? "end" : "start";
  if (k.icon === "globe") {
    return (
      <>
        <text className="mb-legend" x={k.x + k.w - 8} y={k.y + 18} fontSize={11.5} textAnchor="end">
          fn
        </text>
        <g transform={`translate(${k.x + 15} ${k.y + k.h - 15})`}>
          <KeyIcon name="globe" />
        </g>
      </>
    );
  }
  return (
    <>
      {k.top ? (
        <text className="mb-legend" x={ex} y={k.y + 20} fontSize={14} textAnchor={anchor}>
          {k.top}
        </text>
      ) : null}
      <text className="mb-legend" x={ex} y={k.y + k.h - 9} fontSize={11.5} textAnchor={anchor}>
        {k.label}
      </text>
      {k.led ? <circle className="mb-key-led" cx={k.x + 10} cy={k.y + 9} r={2.2} /> : null}
    </>
  );
}

const KEYS = layout();
const H = 6 * UNIT_H + 5 * GAP;
/** The keyboard drawing's aspect ratio, for its box in the deck (macbook-intro.css). */
export const KEYBOARD_RATIO = (W + 24) / (H + 24);

function Keyboard() {
  return (
    <svg viewBox={`-12 -12 ${W + 24} ${H + 24}`} className="mb-keys" focusable="false" aria-hidden="true">
      <rect className="mb-keys-well" x={-12} y={-12} width={W + 24} height={H + 24} rx={16} />
      {KEYS.map((k, i) => (
        <g key={i}>
          <rect className="mb-key" x={k.x} y={k.y} width={k.w} height={k.h} rx={R} />
          <rect className="mb-key-face" x={k.x + 1.5} y={k.y + 1} width={k.w - 3} height={k.h - 3.5} rx={R - 1.5} />
          {k.touchId ? (
            <circle className="mb-touchid" cx={k.x + k.w / 2} cy={k.y + k.h / 2} r={k.h * 0.3} />
          ) : (
            <Legends k={k} />
          )}
        </g>
      ))}
    </svg>
  );
}
