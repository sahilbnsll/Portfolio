"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { enteringProgress, useScrollProgress } from "@/lib/scroll-progress";
import { CAP, SHUTTER, approach, blades, glyphOf, layout, num, restPivot } from "@/lib/glyphs";

/**
 * The footer's oversized name, drawn as SVG from a built-in geometric alphabet (`lib/glyphs.ts`),
 * so it looks the same everywhere and loads no font. Adapted from a "shutter glyph footer" reference.
 *
 * - Rises into place as the footer scrolls in: the whole line with `--p` (as before), each letter a
 *   little further than the last, so they settle one after another.
 * - Hover a letter: it slices along its waist and lights up in the site's rose-to-sky gradient.
 *   Click one and it flips.
 * - The N of BANSAL is a "shutter": three blades meeting at a pivot that eases toward the pointer
 *   (one request, three ways out, like a load balancer). Click it and the blades turn a quarter.
 *
 * Decorative (`aria-hidden`): the name is already the heading link above it. Without hover, or with
 * reduced motion, it is a still wordmark, and nothing runs while the pointer is away.
 */

const FIRST = "SAHIL";
const LAST = "BANSAL";
const SHUTTER_AT = 2; // the N in BANSAL
const PAD_X = 6; // room for the hover slice, so it is not clipped at the edges
const PAD_Y = 4;
const REST_EPS = 0.05; // the pivot counts as arrived this close to its target

type Word = { text: string; shutterAt: number };
const WORDS: Word[] = [
  { text: FIRST, shutterAt: -1 },
  { text: LAST, shutterAt: SHUTTER_AT },
];

export default function FooterWordmark() {
  const areaRef = useRef<HTMLDivElement>(null);
  const riseRef = useRef<HTMLDivElement>(null);
  // `--p` (0 -> 1) is written on the rise wrapper as the footer enters; CSS does the rest.
  useScrollProgress(areaRef, enteringProgress, riseRef);

  const widest = useMemo(() => Math.max(...WORDS.map((w) => layout(w.text, w.shutterAt).width)), []);
  let order = 0;

  return (
    <div ref={areaRef} className="mx-auto mt-10 max-w-6xl px-6 pb-4 max-[540px]:mt-7">
      <div className="relative w-full cursor-default select-none overflow-hidden" aria-hidden="true">
        <div ref={riseRef} className="wordmark-rise flex flex-col items-start gap-1 sm:flex-row sm:items-end sm:gap-[3.2%]">
          {WORDS.map((w) => {
            const first = order;
            order += w.text.length;
            return <Word key={w.text} word={w} firstIndex={first} widest={widest} />;
          })}
        </div>
      </div>
    </div>
  );
}

function Word({ word, firstIndex, widest }: { word: Word; firstIndex: number; widest: number }) {
  const { items, width } = useMemo(() => layout(word.text, word.shutterAt), [word]);
  const shutter = items.find((i) => i.shutter);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const upId = `fw-up-${uid}`;
  const dnId = `fw-dn-${uid}`;
  const baseId = `fw-base-${uid}`;
  const glowId = `fw-glow-${uid}`;

  const reduce = usePrefersReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const bladeRefs = useRef<(SVGPolygonElement | null)[]>([]);
  const pivot = useRef<[number, number]>(restPivot(0));
  const target = useRef<[number, number]>(restPivot(0));
  const frame = useRef(0);
  const last = useRef(0);
  const [turns, setTurns] = useState(0);
  const turnsRef = useRef(0);
  turnsRef.current = turns;

  const paint = (x: number, y: number) => {
    // Six polygons: three blades for the calm layer, the same three for the lit layer.
    blades(x, y, turnsRef.current).forEach((pts, i) => {
      const points = pts.map(num).join(" ");
      bladeRefs.current[i]?.setAttribute("points", points);
      bladeRefs.current[i + 3]?.setAttribute("points", points);
    });
  };

  // The loop runs only while the pivot is still travelling, then stops until the pointer moves.
  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last.current) / 1000);
    last.current = now;
    const [x, y] = pivot.current;
    const [tx, ty] = target.current;
    let next: [number, number] = [approach(x, tx, 0.12, dt), approach(y, ty, 0.12, dt)];
    const arrived = Math.hypot(next[0] - tx, next[1] - ty) <= REST_EPS;
    if (arrived) next = [tx, ty]; // land exactly on the target, then stop the loop
    pivot.current = next;
    paint(next[0], next[1]);
    frame.current = arrived ? 0 : requestAnimationFrame(tick);
  };
  const kick = () => {
    if (frame.current) return;
    last.current = performance.now();
    frame.current = requestAnimationFrame(tick);
  };

  // A quarter turn moves the resting corner: settle there at once, then ease on from it.
  useEffect(() => {
    const rest = restPivot(turns);
    pivot.current = rest;
    target.current = rest;
    paint(rest[0], rest[1]);
  }, [turns]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const follow = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!shutter || !svg || reduce) return;
    const r = svg.getBoundingClientRect();
    const scale = r.width / (width + PAD_X * 2) || 1;
    target.current = [(e.clientX - r.left) / scale - PAD_X - shutter.x, (e.clientY - r.top) / scale - PAD_Y];
    kick();
  };
  const release = () => {
    if (!shutter) return;
    target.current = restPivot(turnsRef.current);
    kick();
  };

  const flip = (e: MouseEvent<SVGGElement>) => {
    if (reduce) return;
    const el = e.currentTarget;
    el.classList.remove("is-flip");
    void el.getBoundingClientRect(); // restart the animation if it is clicked again mid-flip
    el.classList.add("is-flip");
  };

  return (
    <svg
      ref={svgRef}
      className="fw-svg block h-auto w-full max-sm:w-[var(--word-w)] sm:min-w-0 sm:[flex:var(--word-flex)]"
      style={{ "--word-flex": `${width} 1 0%`, "--word-w": `${Math.round((width / widest) * 1000) / 10}%` } as CSSProperties}
      viewBox={`${-PAD_X} ${-PAD_Y} ${num(width + PAD_X * 2)} ${CAP + PAD_Y * 2}`}
      focusable="false"
      onPointerMove={follow}
      onPointerLeave={release}
    >
      <defs>
        {/* The calm state: a watermark that fades toward the baseline, in whatever ink the theme uses. */}
        <linearGradient id={baseId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={CAP}>
          <stop offset="0.3" style={{ stopColor: "hsl(var(--foreground))", stopOpacity: 0.2 }} />
          <stop offset="1" style={{ stopColor: "hsl(var(--foreground))", stopOpacity: 0.03 }} />
        </linearGradient>
        {/* The lit state, the same gradient the old cursor glow used. */}
        <linearGradient id={glowId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100">
          <stop offset="0" stopColor="#f43f5e" />
          <stop offset="0.3" stopColor="#fb7185" />
          <stop offset="0.55" stopColor="#c084fc" />
          <stop offset="0.8" stopColor="#818cf8" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        {/* Every letter is drawn twice, cut at its waist; hover slides the halves apart. */}
        <clipPath id={upId} clipPathUnits="userSpaceOnUse">
          <rect x={-40} y={-200} width={400} height={252.6} />
        </clipPath>
        <clipPath id={dnId} clipPathUnits="userSpaceOnUse">
          <rect x={-40} y={51.4} width={400} height={250} />
        </clipPath>
      </defs>

      {items.map((it, i) => {
        if (it.ch.trim() === "") return null;
        // Later letters start further down, so they settle one after another as --p reaches 1.
        const lift = { "--lift": 22 + (firstIndex + i) * 9 } as CSSProperties;
        if (it.shutter) {
          const rest = restPivot(0);
          return (
            <g key={i} transform={`translate(${num(it.x)} 0)`}>
              <g className="fw-rise" style={lift}>
                <g className="fw-shutter" onClick={() => setTurns((t) => t + 1)}>
                  <rect width={SHUTTER} height={CAP} fill="transparent" />
                  {[0, 3].map((offset) => (
                    <g key={offset} className={offset ? "fw-glow" : undefined} fill={`url(#${offset ? glowId : baseId})`}>
                      {blades(rest[0], rest[1], 0).map((pts, b) => (
                        <polygon
                          key={b}
                          ref={(el) => {
                            bladeRefs.current[offset + b] = el;
                          }}
                          points={pts.map(num).join(" ")}
                        />
                      ))}
                    </g>
                  ))}
                </g>
              </g>
            </g>
          );
        }
        const g = glyphOf(it.ch);
        const shapes = (
          <>
            <g fill={`url(#${baseId})`}>
              {g.d.map((d, k) => (
                <path key={k} d={d} fillRule="evenodd" />
              ))}
            </g>
            <g className="fw-glow" fill={`url(#${glowId})`}>
              {g.d.map((d, k) => (
                <path key={k} d={d} fillRule="evenodd" />
              ))}
            </g>
          </>
        );
        return (
          <g key={i} transform={`translate(${num(it.x)} 0)`}>
            <g className="fw-rise" style={lift}>
              <g className="fw-letter" onClick={flip} onAnimationEnd={(e) => e.currentTarget.classList.remove("is-flip")}>
                <rect width={g.w} height={CAP} fill="transparent" />
                <g clipPath={`url(#${upId})`}>
                  <g className="fw-half fw-up">{shapes}</g>
                </g>
                <g clipPath={`url(#${dnId})`}>
                  <g className="fw-half fw-dn">{shapes}</g>
                </g>
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
