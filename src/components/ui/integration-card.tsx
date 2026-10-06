"use client";

import * as React from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Card, CardContent } from "@/components/ui/Card";

/**
 * Integration card: one node in the middle, the nodes it connects to around it.
 * Pick a neighbour and it glides to the centre while its own connections fan
 * out, so the card becomes a way to walk a graph rather than a static diagram.
 *
 * Adapted from the 21st.dev "integration-card" for this portfolio:
 *  - the project's own Card (no @base-ui / motion dependencies)
 *  - Tailwind 3 syntax and shadcn HSL tokens, light and dark surfaces
 *  - data-driven: pass a focus node and its neighbours, get callbacks back
 *  - connectors are computed from the same layout as the tiles (the "animated
 *    beam" idea from Magic UI), so they always meet the tiles at any size
 *  - motion is CSS plus SMIL, gated until the card is on screen, and switched
 *    off for prefers-reduced-motion
 */

export interface IntegrationNode {
  id: string;
  label: string;
  /** Accent colour (hex) used for the focus glow and highlights. */
  color: string;
  /** Brand logo image. */
  iconSrc?: string;
  /** A glyph shown on a solid `color` tile. */
  icon?: React.ReactNode;
  /** Photo that fills the tile. */
  photoSrc?: string;
}

type Role = "focus" | "neighbor" | "leaving";

interface Item {
  node: IntegrationNode;
  x: number; // % of canvas width
  y: number; // % of canvas height
  role: Role;
  delay: number; // entrance delay, ms
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const GLIDE_MS = 600;
const RX = 0.37;
const RY = 0.345;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Evenly spaced points on an ellipse around the centre, symmetric for any count. */
function slot(k: number, n: number) {
  const start = n % 2 === 1 ? -90 : -90 + 180 / n;
  const a = ((start + (360 / n) * k) * Math.PI) / 180;
  return { x: 50 + Math.cos(a) * RX * 100, y: 50 + Math.sin(a) * RY * 100 };
}

function layout(focus: IntegrationNode, neighbors: IntegrationNode[], first: boolean): Item[] {
  const out: Item[] = [{ node: focus, x: 50, y: 50, role: "focus", delay: 0 }];
  neighbors.forEach((n, k) => {
    const p = slot(k, neighbors.length);
    out.push({ node: n, x: p.x, y: p.y, role: "neighbor", delay: (first ? 120 : 260) + k * (first ? 70 : 45) });
  });
  return out;
}

export interface IntegrationProps {
  focus: IntegrationNode;
  neighbors: IntegrationNode[];
  /** Node currently previewed (hovered or keyboard-focused). */
  previewId?: string | null;
  onPreview?: (id: string | null) => void;
  onSelect?: (id: string) => void;
  /** Pairs of neighbours that are also connected to each other. */
  links?: ReadonlyArray<readonly [string, string]>;
}

export function Integration({ focus, neighbors, previewId, onPreview, onSelect, links = [] }: IntegrationProps) {
  const reduceMotion = usePrefersReducedMotion();
  const canvasRef = React.useRef<HTMLDivElement>(null);
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const [size, setSize] = React.useState({ w: 420, h: 360 });
  const [live, setLive] = React.useState(false);
  const [linesOn, setLinesOn] = React.useState(false);
  const [items, setItems] = React.useState<Item[]>(() => layout(focus, neighbors, true));
  const firstRender = React.useRef(true);

  // Track the canvas so sizes and connectors stay in step with the layout.
  React.useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width) setSize({ w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Start the motion once the card is on screen (or immediately in a hidden tab).
  React.useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    if (!("IntersectionObserver" in window) || document.visibilityState === "hidden") {
      setLive(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLive(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // New focus: shared nodes glide to their new spots, newcomers pop in, the rest fade out.
  const key = focus.id + ">" + neighbors.map((n) => n.id).join(",");
  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const next = layout(focus, neighbors, false);
    setItems((prev) => {
      const byId = new Map(next.map((i) => [i.node.id, i]));
      const kept: Item[] = [];
      for (const p of prev) {
        const n = byId.get(p.node.id);
        if (n) {
          // Keep DOM order stable so CSS transitions are not restarted by a reorder.
          kept.push({ ...n, delay: p.role === "leaving" ? n.delay : 0 });
          byId.delete(p.node.id);
        } else {
          kept.push({ ...p, role: "leaving" });
        }
      }
      return [...kept, ...byId.values()];
    });
    const t = window.setTimeout(() => setItems((p) => p.filter((i) => i.role !== "leaving")), GLIDE_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Draw connectors a beat after the tiles settle.
  const initial = React.useRef(true);
  React.useEffect(() => {
    if (!live) return;
    setLinesOn(false);
    const t = window.setTimeout(() => setLinesOn(true), initial.current ? 900 : 480);
    initial.current = false;
    return () => window.clearTimeout(t);
  }, [live, key]);

  const tile = clamp(size.w * 0.118, 40, 60);
  const focusSize = clamp(size.w * 0.2, 60, 92);
  const sizeOf = (role: Role) => (role === "focus" ? focusSize : tile);
  const active = items.filter((i) => i.role !== "leaving");
  const hub = active.find((i) => i.role === "focus");
  const px = (i: Item) => ({ x: (i.x / 100) * size.w, y: (i.y / 100) * size.h });

  return (
    <div ref={canvasRef} className="relative aspect-[4/3.45] w-full select-none">
      {/* Soft glow in the focus colour */}
      <div
        key={focus.id}
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6%] rounded-full"
        style={{
          background: `radial-gradient(closest-side, ${focus.color}30, transparent)`,
          animation: "glow-in 0.8s ease-out both",
        }}
      />

      {/* Connectors */}
      {linesOn && hub && (
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full [--beam:#059669] dark:[--beam:#34d399]"
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
          fill="none"
          aria-hidden="true"
        >
          {/* Connections between neighbours: faint arcs bowing away from the centre */}
          {links.map(([aId, bId]) => {
            const ia = active.find((i) => i.node.id === aId && i.role === "neighbor");
            const ib = active.find((i) => i.node.id === bId && i.role === "neighbor");
            if (!ia || !ib) return null;
            const c = px(hub);
            const a = px(ia);
            const b = px(ib);
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const cx = mx + (mx - c.x) * 0.4;
            const cy = my + (my - c.y) * 0.4;
            const trim = (p: { x: number; y: number }) => {
              const dx = cx - p.x;
              const dy = cy - p.y;
              const d = Math.hypot(dx, dy) || 1;
              return { x: p.x + (dx / d) * (tile / 2 + 6), y: p.y + (dy / d) * (tile / 2 + 6) };
            };
            const p1 = trim(a);
            const p2 = trim(b);
            const hot = previewId === aId || previewId === bId;
            return (
              <path
                key={`${focus.id}-${aId}-${bId}`}
                d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
                pathLength={100}
                strokeLinecap="round"
                strokeWidth={hot ? 1.75 : 1.25}
                className={cn(
                  "transition-[stroke,stroke-width,stroke-opacity] duration-300",
                  hot ? "stroke-emerald-500" : "stroke-foreground/20",
                )}
                style={{ strokeDasharray: "3 5", animation: `fade-in-soft 0.5s ease-out 0.35s both` }}
              />
            );
          })}

          {active
            .filter((i) => i.role === "neighbor")
            .map((i, k) => {
              const a = px(hub);
              const b = px(i);
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const len = Math.hypot(dx, dy) || 1;
              const ux = dx / len;
              const uy = dy / len;
              const x1 = a.x + ux * (focusSize / 2 + 6);
              const y1 = a.y + uy * (focusSize / 2 + 6);
              const x2 = b.x - ux * (tile / 2 + 6);
              const y2 = b.y - uy * (tile / 2 + 6);
              const L = Math.hypot(x2 - x1, y2 - y1);
              const hot = previewId === i.node.id;
              const id = `${uid}b${k}`;
              // Comet: a gradient window that travels from the focus out to the neighbour.
              const w = 0.55;
              const at = (s: number) => ({ x: x1 + (x2 - x1) * s, y: y1 + (y2 - y1) * s });
              const s0 = at(-w);
              const e0 = at(0);
              const s1 = at(1);
              const e1 = at(1 + w);
              // Slow, even pace: ~34 px/s whatever the line length, then a rest before the next pass.
              const travel = clamp(L / 34, 3, 6.5);
              const period = travel + 2.2;
              const begin = `${(k * 0.9).toFixed(2)}s`;
              const anim = (attr: "x1" | "y1" | "x2" | "y2", from: number, to: number) => (
                <animate
                  attributeName={attr}
                  values={`${from};${to};${to}`}
                  keyTimes={`0;${(travel / period).toFixed(3)};1`}
                  calcMode="spline"
                  keySplines="0.4 0 0.6 1;0 0 1 1"
                  dur={`${period.toFixed(2)}s`}
                  begin={begin}
                  repeatCount="indefinite"
                />
              );
              return (
                <g key={`${focus.id}-${i.node.id}`}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    pathLength={100}
                    strokeLinecap="round"
                    strokeWidth={hot ? 2 : 1.25}
                    className={cn(
                      "transition-[stroke-width,stroke] duration-300",
                      hot ? "stroke-emerald-500" : "stroke-foreground/15",
                    )}
                    style={{
                      strokeDasharray: 100,
                      animation: `line-draw 0.55s ${EASE} ${k * 0.04}s both`,
                    }}
                  />
                  {!reduceMotion && L > 8 && (
                    <>
                      <defs>
                        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={s0.x} y1={s0.y} x2={e0.x} y2={e0.y}>
                          <stop offset="0" style={{ stopColor: "var(--beam)", stopOpacity: 0 }} />
                          <stop offset="0.7" style={{ stopColor: "var(--beam)", stopOpacity: 0.9 }} />
                          <stop offset="1" style={{ stopColor: "var(--beam)", stopOpacity: 1 }} />
                          {anim("x1", s0.x, s1.x)}
                          {anim("y1", s0.y, s1.y)}
                          {anim("x2", e0.x, e1.x)}
                          {anim("y2", e0.y, e1.y)}
                        </linearGradient>
                      </defs>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={`url(#${id})`} strokeWidth={9} strokeLinecap="round" opacity={0.16} style={{ filter: "blur(4px)" }} />
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={`url(#${id})`} strokeWidth={hot ? 3 : 2.25} strokeLinecap="round" />
                    </>
                  )}
                </g>
              );
            })}
        </svg>
      )}

      {/* Tiles */}
      {items.map((it) => {
        const { node, role } = it;
        const s = sizeOf(role);
        const isFocus = role === "focus";
        const leaving = role === "leaving";
        const hovered = previewId === node.id && !isFocus;
        const labelAbove = it.y < 40;
        const surface = node.photoSrc ? "bg-background" : node.iconSrc ? "bg-white dark:bg-[#ececef]" : "";

        const body = (
          <span
            className={cn(
              "relative flex size-full items-center justify-center overflow-hidden border transition-[transform,box-shadow] duration-300",
              isFocus ? "rounded-[26%]" : "rounded-[24%]",
              surface,
              "border-black/[0.07] dark:border-white/10",
              !isFocus && "group-hover:scale-[1.08] group-focus-visible:scale-[1.08] group-active:scale-[0.95]",
            )}
            style={{
              ...(node.icon ? { background: node.color } : null),
              transitionTimingFunction: EASE,
              boxShadow: isFocus
                ? `0 0 0 2px ${node.color}80, 0 14px 40px -10px ${node.color}80`
                : hovered
                  ? `0 0 0 2px ${node.color}99, 0 10px 24px -8px ${node.color}80`
                  : "0 1px 2px rgba(0,0,0,0.08), 0 8px 18px -10px rgba(0,0,0,0.35)",
            }}
          >
            {node.photoSrc ? (
              <Image src={node.photoSrc} alt="" width={120} height={120} sizes="96px" loading="eager" className="size-full object-cover" />
            ) : node.iconSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={node.iconSrc} alt="" width={36} height={36} decoding="async" className="size-[56%] object-contain" />
            ) : (
              <span className="flex size-[52%] items-center justify-center text-white">{node.icon}</span>
            )}
          </span>
        );

        const common = {
          style: {
            left: `${it.x}%`,
            top: `${it.y}%`,
            width: s,
            height: s,
            transform: `translate(-50%, -50%) scale(${leaving ? 0.7 : 1})`,
            opacity: leaving ? 0 : 1,
            zIndex: isFocus ? 20 : 10,
            transition: `left ${GLIDE_MS}ms ${EASE}, top ${GLIDE_MS}ms ${EASE}, width ${GLIDE_MS}ms ${EASE}, height ${GLIDE_MS}ms ${EASE}, opacity 320ms ease-out, transform 320ms ease-out`,
          } as React.CSSProperties,
          className: "group absolute outline-none",
        };

        const ready = live || reduceMotion;
        const inner = (
          <span
            className="block size-full"
            style={{
              animation: ready ? `tile-pop 0.55s ${EASE} ${it.delay}ms both` : undefined,
              opacity: ready ? undefined : 0,
            }}
          >
            <span
              className="relative block size-full"
              style={{
                animation:
                  !isFocus && !reduceMotion && live
                    ? `tile-float ${4.6 + (node.id.length % 4) * 0.5}s ease-in-out ${(node.id.length % 5) * 0.4}s infinite`
                    : undefined,
              }}
            >
              {isFocus && !reduceMotion && live && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[26%]"
                  style={{ border: `2px solid ${node.color}`, animation: "hub-pulse 3s ease-out infinite" }}
                />
              )}
              {body}
              {!isFocus && (
                <span
                  className={cn(
                    "pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium leading-none text-muted-foreground transition-colors group-hover:text-foreground group-focus-visible:text-foreground",
                    labelAbove ? "bottom-full mb-1.5" : "top-full mt-1.5",
                    hovered && "text-foreground",
                  )}
                >
                  {node.label}
                </span>
              )}
            </span>
          </span>
        );

        return isFocus || leaving ? (
          <div key={node.id} {...common} aria-current={isFocus ? "true" : undefined} aria-hidden={leaving || undefined}>
            {inner}
          </div>
        ) : (
          <button
            key={node.id}
            type="button"
            {...common}
            aria-label={`Explore ${node.label}`}
            onClick={() => onSelect?.(node.id)}
            onMouseEnter={() => onPreview?.(node.id)}
            onMouseLeave={() => onPreview?.(null)}
            onFocus={() => onPreview?.(node.id)}
            onBlur={() => onPreview?.(null)}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}

export function VisualContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden bg-gradient-to-br from-muted/80 to-muted/30 px-3 py-6 sm:px-6 sm:py-8 lg:items-start lg:pt-[9rem]",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(circle, hsl(var(--foreground) / 0.18) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          WebkitMaskImage: "radial-gradient(ellipse at center, #000 25%, transparent 78%)",
          maskImage: "radial-gradient(ellipse at center, #000 25%, transparent 78%)",
        }}
      />
      <div className="relative z-10 w-full max-w-[520px]">{children}</div>
    </div>
  );
}

export function IntegrationCard({
  visual,
  children,
  className,
}: {
  visual: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "mx-auto flex w-full max-w-[600px] flex-col gap-0 overflow-hidden rounded-2xl border-border/70 bg-card p-0 shadow-sm dark:border-border dark:bg-card/60 lg:min-h-[46rem] lg:max-w-none lg:flex-row",
        className,
      )}
    >
      <VisualContainer className="lg:w-[48%] lg:shrink-0">{visual}</VisualContainer>
      <CardContent className="flex min-w-0 flex-1 flex-col p-5 sm:p-7 lg:p-9">{children}</CardContent>
    </Card>
  );
}

export default IntegrationCard;
