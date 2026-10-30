import "./macbook-intro.css";
import { MacScreen } from "./MacScreen";
import IntroControls from "./IntroControls";

/**
 * The home page's opening: a closed MacBook that opens as you scroll, wakes to the macOS desktop,
 * opens Safari, types sahilbansal.net, and zooms in until the Safari window is the page you are on.
 * The page shown in Safari is the live page itself (see src/lib/intro.ts), so the hand-over has
 * nothing to swap. All motion is scroll-driven CSS in macbook-intro.css.
 *
 * Rendered by the root layout before the page column (IntroGate: home page only). The scroll room
 * it needs (`.mb-track`) is rendered after the column, by `IntroTrack`.
 */
export default function MacbookIntro() {
  return (
    <>
      <div className="mb-overlay" aria-hidden="true">
        <div className="mb-backdrop" />
        <div className="mb-title">
          <p className="mb-kicker">~/sahilbansal.net</p>
          <p className="mb-name">Sahil Bansal</p>
          <p className="mb-role">DevOps &amp; Cloud Engineer</p>
        </div>
        <div className="mb-stage">
          {/* camera: the look-from-above pose, levelled out before the page loads */}
          <div className="mb-camera">
            <div className="mb-laptop">
              <div className="mb-deck">
                <div className="mb-floor" />
                <div className="mb-desk-mat" />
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
                    aria-label="Apple logo"
                  >
                    <defs>
                      {/* Realistic mirror-polished chrome reflection gradient (Light mode - Silver MacBook) */}
                      <linearGradient id="mb-apple-light" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="22%" stopColor="#d2d5dc" />
                        <stop offset="42%" stopColor="#f5f7fa" />
                        <stop offset="58%" stopColor="#e1e4ea" />
                        <stop offset="76%" stopColor="#9ea2aa" />
                        <stop offset="88%" stopColor="#d8dce2" />
                        <stop offset="100%" stopColor="#82858d" />
                      </linearGradient>
                      {/* Realistic mirror-polished Space Gray / Midnight reflection gradient (Dark mode) */}
                      <linearGradient id="mb-apple-dark" x1="0%" y1="0%" x2="100%" y2="100%">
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
      </div>
      <IntroControls />
    </>
  );
}

/** The scroll room the intro plays over; sits after the page column so the column can stay sticky. */
export function IntroTrack() {
  return <div className="mb-track" aria-hidden="true" />;
}

/* ── Keyboard ──────────────────────────────────────────────────────────────────────────────────
   A MacBook's layout, drawn once as SVG: the half-height function row with Touch ID at its end,
   five full rows with the wide modifier keys, and the inverted-T arrows beside the right ⌥ key. */

const W = 1000; // drawing width
const GAP = 7;
const UNIT_H = 58; // a full-height key
const FN_H = 34; // the function row
const R = 7; // corner radius

/** align: where a word legend sits (MacBook keys put "tab" bottom left, "delete" bottom right). */
type Key = { x: number; y: number; w: number; h: number; label: string; align?: "l" | "r" | "c"; touchId?: boolean };
type Spec = [units: number, label: string, align?: "l" | "r" | "c"];

/** Lays out one row: widths in key units, stretched so every row is exactly W wide. */
function row(specs: Spec[], y: number, h: number): Key[] {
  const total = specs.reduce((a, [u]) => a + u, 0);
  const unit = (W - GAP * (specs.length - 1)) / total;
  let x = 0;
  return specs.map(([u, label, align]) => {
    const key: Key = { x, y, w: u * unit, h, label, align };
    x += u * unit + GAP;
    return key;
  });
}

const chars = (s: string): Spec[] => [...s].map((c) => [1, c]);

function layout(): Key[] {
  const keys: Key[] = [];
  let y = 0;
  const fnRow: Spec[] = [[1.5, "esc", "l"], ...Array.from({ length: 12 }, (_, i): Spec => [1, `F${i + 1}`]), [1, ""]];
  const fn = row(fnRow, y, FN_H);
  fn[fn.length - 1].touchId = true;
  keys.push(...fn);
  y += FN_H + GAP;
  const full: Spec[][] = [
    [...chars("`1234567890-="), [1.5, "delete", "r"]],
    [[1.5, "tab", "l"], ...chars("QWERTYUIOP[]\\")],
    [[1.8, "caps lock", "l"], ...chars("ASDFGHJKL;'"), [1.7, "return", "r"]],
    [[2.35, "shift", "l"], ...chars("ZXCVBNM,./"), [2.35, "shift", "r"]],
  ];
  for (const specs of full) {
    keys.push(...row(specs, y, UNIT_H));
    y += UNIT_H + GAP;
  }
  // Bottom row: fn control option command space command option, then the inverted-T arrows.
  const bottom = row(
    [
      [1, "fn", "l"],
      [1, "control", "r"],
      [1, "option", "r"],
      [1.25, "command", "r"],
      [5, ""],
      [1.25, "command", "l"],
      [1, "option", "l"],
      [3.2, ""],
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
    { x: ax, y: low, w: aw, h: half, label: "◀" },
    { x: ax + aw + GAP, y, w: aw, h: half, label: "▲" },
    { x: ax + aw + GAP, y: low, w: aw, h: half, label: "▼" },
    { x: ax + 2 * (aw + GAP), y: low, w: aw, h: half, label: "▶" },
  );
  return keys;
}

/** A key's printed legend: one character centred and large, a word small in a bottom corner. */
function Legend({ k }: { k: Key }) {
  if (!k.label) return null;
  const word = k.label.length > 1 && !k.label.startsWith("F");
  if (!word) {
    const size = k.h < UNIT_H ? (k.label.startsWith("F") ? 12 : 11) : 21;
    return (
      <text className="mb-legend" x={k.x + k.w / 2} y={k.y + k.h / 2 + size * 0.36} fontSize={size} textAnchor="middle">
        {k.label}
      </text>
    );
  }
  const size = k.h < UNIT_H ? 12 : 12.5;
  const right = k.align === "r";
  return (
    <text
      className="mb-legend"
      x={right ? k.x + k.w - 7 : k.x + 7}
      y={k.y + k.h - 8}
      fontSize={size}
      textAnchor={right ? "end" : "start"}
    >
      {k.label}
    </text>
  );
}

const KEYS = layout();
const H = FN_H + GAP + 5 * UNIT_H + 4 * GAP;

function Keyboard() {
  return (
    <svg viewBox={`-10 -10 ${W + 20} ${H + 20}`} preserveAspectRatio="none" className="mb-keys">
      <rect className="mb-keys-well" x={-10} y={-10} width={W + 20} height={H + 20} rx={14} />
      {KEYS.map((k, i) =>
        k.touchId ? (
          <g key={i}>
            <rect className="mb-key" x={k.x} y={k.y} width={k.w} height={k.h} rx={R} />
            <circle className="mb-touchid" cx={k.x + k.w / 2} cy={k.y + k.h / 2} r={k.h * 0.32} />
          </g>
        ) : (
          <g key={i}>
            <rect className="mb-key" x={k.x} y={k.y} width={k.w} height={k.h} rx={R} />
            <rect className="mb-key-shine" x={k.x + 2} y={k.y + 1.5} width={k.w - 4} height={k.h * 0.45} rx={R - 2} />
            <Legend k={k} />
          </g>
        ),
      )}
    </svg>
  );
}
