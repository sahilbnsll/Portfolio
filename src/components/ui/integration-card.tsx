"use client";

import * as React from "react";
import Image from "@/components/ui/image";

import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Integration card: one node in the middle, the nodes it connects to around it.
 * Pick a neighbour and it glides to the centre while its own connections fan
 * out, so the card becomes a way to walk a graph rather than a static diagram.
 *
 * Adapted from the 21st.dev "integration-card" for this portfolio:
 *  - the project's own Card (no @base-ui / motion dependencies)
 *  - Tailwind 3 syntax and shadcn HSL tokens, light and dark surfaces
 *  - data-driven: pass a focus node and its neighbours, get callbacks back
 *  - motion is CSS only, gated until the card is on screen, and switched off
 *    for prefers-reduced-motion
 *
 * How it moves: every tile is placed with a transform (never left/top), so glides run on the
 * compositor. Each neighbour hangs on a tether, a line anchored at the centre whose angle and
 * length transition with the same spring as its tile, so lines follow tiles instead of blinking
 * out and being redrawn. Newcomers burst out of the centre, leavers drift outward and fade, and a
 * light runs out along each tether now and then.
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
  /** Still tucked behind the centre, waiting to burst out. */
  hidden: boolean;
  delay: number; // burst delay, ms
}

const GLIDE_MS = 900;
// The site's spring (src/app/motion.css), with a plain ease-out where linear() is unsupported.
const SPRING = "var(--ease-map, cubic-bezier(0.16, 1, 0.3, 1))";
const RX = 0.37;
const RY = 0.345;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Evenly spaced points on an ellipse around the centre, symmetric for any count. */
function slot(k: number, n: number) {
  const start = n % 2 === 1 ? -90 : -90 + 180 / n;
  const a = ((start + (360 / n) * k) * Math.PI) / 180;
  return { x: 50 + Math.cos(a) * RX * 100, y: 50 + Math.sin(a) * RY * 100 };
}

function layout(focus: IntegrationNode, neighbors: IntegrationNode[], first: boolean, hidden: boolean): Item[] {
  const out: Item[] = [{ node: focus, x: 50, y: 50, role: "focus", hidden: false, delay: 0 }];
  neighbors.forEach((n, k) => {
    const p = slot(k, neighbors.length);
    out.push({ node: n, x: p.x, y: p.y, role: "neighbor", hidden, delay: (first ? 160 : 140) + k * (first ? 70 : 50) });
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
  const [size, setSize] = React.useState({ w: 420, h: 360 });
  const [live, setLive] = React.useState(false);
  const [settled, setSettled] = React.useState(false);
  const [items, setItems] = React.useState<Item[]>(() => layout(focus, neighbors, true, true));
  const firstRender = React.useRef(true);
  // Last angle drawn for each tether, so a turn takes the short way round (170° → -170° is 20°).
  const angles = React.useRef(new Map<string, number>());

  // Track the canvas so sizes and tethers stay in step with the layout.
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

  // Start the motion once the card is on screen (or at once in a hidden tab).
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

  // On screen: the first ring bursts out of the centre.
  React.useEffect(() => {
    if (!live && !reduceMotion) return;
    const raf = requestAnimationFrame(() => setItems((p) => p.map((i) => (i.hidden ? { ...i, hidden: false } : i))));
    return () => cancelAnimationFrame(raf);
  }, [live, reduceMotion]);

  // New focus: shared nodes glide to their new spots, newcomers burst out of the centre, the rest
  // drift outward and fade.
  const key = focus.id + ">" + neighbors.map((n) => n.id).join(",");
  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const next = layout(focus, neighbors, false, true);
    setSettled(false);
    setItems((prev) => {
      const byId = new Map(next.map((i) => [i.node.id, i]));
      const kept: Item[] = [];
      for (const p of prev) {
        const n = byId.get(p.node.id);
        if (n) {
          // Keep DOM order stable so CSS transitions are not restarted by a reorder.
          kept.push({ ...n, hidden: false, delay: 0 });
          byId.delete(p.node.id);
        } else if (p.role !== "leaving") {
          kept.push({ ...p, role: "leaving", delay: 0 });
        }
      }
      return [...kept, ...byId.values()];
    });
    // Newcomers are mounted tucked in; a frame later they are released and spring out.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setItems((p) => p.map((i) => (i.hidden ? { ...i, hidden: false } : i))));
    });
    const t = window.setTimeout(() => setItems((p) => p.filter((i) => i.role !== "leaving")), GLIDE_MS);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // The faint neighbour-to-neighbour arcs fade in once everything has landed.
  React.useEffect(() => {
    if (!live && !reduceMotion) return;
    const t = window.setTimeout(() => setSettled(true), reduceMotion ? 0 : GLIDE_MS + 120);
    return () => window.clearTimeout(t);
  }, [live, key, reduceMotion]);

  const tile = clamp(size.w * 0.118, 40, 60);
  const focusSize = clamp(size.w * 0.2, 60, 92);
  const hubX = size.w / 2;
  const hubY = size.h / 2;
  const px = (i: Item) => ({ x: (i.x / 100) * size.w, y: (i.y / 100) * size.h });
  const glide = reduceMotion ? "none" : `transform ${GLIDE_MS}ms ${SPRING}`;
  const anyHot = !!previewId && previewId !== focus.id;

  /** Where an item is drawn right now: tucked at the centre, in its slot, or drifting out. */
  const placeOf = (it: Item) => {
    if (it.hidden && !reduceMotion) return { x: hubX, y: hubY, s: 0.25, o: 0 };
    const p = px(it);
    if (it.role === "leaving") return { x: hubX + (p.x - hubX) * 1.28, y: hubY + (p.y - hubY) * 1.28, s: (tile / focusSize) * 0.6, o: 0 };
    return { x: p.x, y: p.y, s: it.role === "focus" ? 1 : tile / focusSize, o: 1 };
  };

  const tetherOf = (it: Item, k: number) => {
    const p = px(it);
    const dx = p.x - hubX;
    const dy = p.y - hubY;
    const dist = Math.hypot(dx, dy) || 1;
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const prev = angles.current.get(it.node.id);
    if (prev !== undefined) angle += Math.round((prev - angle) / 360) * 360;
    angles.current.set(it.node.id, angle);
    const r1 = focusSize / 2 + 6;
    const r2 = tile / 2 + 6;
    const out = it.hidden || it.role === "leaving" ? 0 : Math.max(0, dist - r1 - r2);
    return { angle, r1, length: out, k };
  };

  const neighborsNow = items.filter((i) => i.role === "neighbor");

  return (
    <div ref={canvasRef} className="relative aspect-[4/3.45] w-full select-none">
      {/* Soft glow in the focus colour, cross-fading as the focus changes */}
      <div
        key={focus.id}
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6%] rounded-full"
        style={{
          background: `radial-gradient(closest-side, ${focus.color}38, transparent)`,
          animation: reduceMotion ? undefined : `glow-in 0.9s ${SPRING} both`,
        }}
      />

      {/* Neighbour-to-neighbour arcs: faint, dashed, only once the ring has landed */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500"
        style={{ opacity: settled ? 1 : 0, transitionDuration: settled ? "500ms" : "120ms" }}
        width={size.w}
        height={size.h}
        viewBox={`0 0 ${size.w} ${size.h}`}
        fill="none"
        aria-hidden="true"
      >
        {settled &&
          links.map(([aId, bId]) => {
            const ia = neighborsNow.find((i) => i.node.id === aId);
            const ib = neighborsNow.find((i) => i.node.id === bId);
            if (!ia || !ib) return null;
            const a = px(ia);
            const b = px(ib);
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const cx = mx + (mx - hubX) * 0.4;
            const cy = my + (my - hubY) * 0.4;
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
                key={`${aId}-${bId}`}
                d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
                strokeLinecap="round"
                strokeWidth={hot ? 1.75 : 1.25}
                className={cn("transition-[stroke,stroke-width] duration-300", hot ? "stroke-primary" : "stroke-foreground/20")}
                style={{ strokeDasharray: "3 5" }}
              />
            );
          })}
      </svg>

      {/* Tethers: anchored at the centre, turning and stretching with their tiles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 [--beam:#059669] dark:[--beam:#34d399]">
        {items
          .filter((i) => i.role !== "focus")
          .map((it, k) => {
            const t = tetherOf(it, k);
            const hot = previewId === it.node.id;
            const dim = anyHot && !hot;
            return (
              <div
                key={it.node.id}
                className="absolute left-0 top-0 h-0"
                style={{
                  width: t.length,
                  transformOrigin: "0 0",
                  transform: `translate3d(${hubX}px, ${hubY}px, 0) rotate(${t.angle}deg) translateX(${t.r1}px)`,
                  opacity: it.role === "leaving" ? 0 : dim ? 0.45 : 1,
                  transition: reduceMotion
                    ? "none"
                    : `transform ${GLIDE_MS}ms ${SPRING}, width ${GLIDE_MS}ms ${SPRING} ${it.hidden ? 0 : it.delay}ms, opacity 300ms ease-out`,
                }}
              >
                <span
                  className={cn(
                    "absolute inset-x-0 -top-px block rounded-full transition-[background-color,height,box-shadow] duration-300",
                    hot ? "h-[2.5px] bg-primary shadow-[0_0_10px_hsl(var(--primary)/0.55)]" : "h-[1.5px] bg-foreground/20",
                  )}
                  style={{
                    transformOrigin: "0 50%",
                    animation: reduceMotion ? undefined : `tether-grow ${GLIDE_MS}ms ${SPRING} ${it.delay}ms both`,
                  }}
                />
                {/* A light that runs out along the tether every few seconds */}
                {!reduceMotion && live && it.role === "neighbor" && t.length > 24 && (
                  <span
                    className="absolute -top-[2px] left-0 block h-[4px] w-[36%] rounded-full"
                    style={{
                      background: "linear-gradient(90deg, transparent, var(--beam))",
                      boxShadow: "0 0 10px var(--beam)",
                      animation: `tether-run ${3.6 + (k % 3) * 0.5}s cubic-bezier(0.45, 0, 0.25, 1) ${0.9 + k * 0.65}s infinite`,
                    }}
                  />
                )}
              </div>
            );
          })}
      </div>

      {/* Tiles */}
      {items.map((it) => {
        const { node, role } = it;
        const isFocus = role === "focus";
        const leaving = role === "leaving";
        const hovered = previewId === node.id && !isFocus;
        const dim = anyHot && !hovered && !isFocus;
        const place = placeOf(it);
        const labelAbove = it.y < 40;
        const surface = node.photoSrc ? "bg-background" : node.iconSrc ? "bg-white dark:bg-[#ececef]" : "bg-popover";
        // Bursting out: each tile leaves the centre a beat after the one before it.
        const delay = it.hidden ? 0 : it.delay;

        const body = (
          <span
            className={cn(
              "relative flex size-full items-center justify-center overflow-hidden border transition-[transform,box-shadow] duration-300",
              isFocus ? "rounded-[26%]" : "rounded-[24%]",
              surface,
              "border-black/[0.07] dark:border-white/10",
              !isFocus && "group-hover:scale-[1.1] group-focus-visible:scale-[1.1] group-active:scale-[0.94]",
            )}
            style={{
              transitionTimingFunction: SPRING,
              boxShadow: isFocus
                ? `0 0 0 2px ${node.color}80, 0 14px 40px -10px ${node.color}80`
                : hovered
                  ? `0 0 0 2px ${node.color}99, 0 12px 28px -8px ${node.color}90`
                  : "0 1px 2px rgba(0,0,0,0.08), 0 8px 18px -10px rgba(0,0,0,0.35)",
            }}
          >
            {node.photoSrc ? (
              <Image src={node.photoSrc} alt="" width={120} height={120} sizes="96px" loading="eager" className="size-full object-cover" />
            ) : node.iconSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={node.iconSrc} alt="" width={36} height={36} decoding="async" className="size-[56%] object-contain" />
            ) : (
              <span className="flex size-[50%] items-center justify-center" style={{ color: node.color }}>
                {node.icon}
              </span>
            )}
          </span>
        );

        const inner = (
          // Gentle idle float, on its own layer so it never fights the glide
          <span
            className="absolute left-0 top-0 block"
            style={{
              animation:
                !isFocus && !reduceMotion && live && !leaving
                  ? `tile-float ${4.6 + (node.id.length % 4) * 0.5}s ease-in-out ${(node.id.length % 5) * 0.4}s infinite`
                  : undefined,
            }}
          >
            {/* The tile, drawn at the centre size and scaled down for a neighbour, so swapping
                roles is one smooth scale instead of a resize */}
            <span
              className="absolute block"
              style={{
                width: focusSize,
                height: focusSize,
                left: -focusSize / 2,
                top: -focusSize / 2,
                transform: `scale(${place.s})`,
                transition: reduceMotion ? "none" : `transform ${GLIDE_MS}ms ${SPRING} ${delay}ms`,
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
            </span>
            {!isFocus && (
              <span
                className={cn(
                  "pointer-events-none absolute left-0 whitespace-nowrap text-micro font-medium leading-none transition-colors duration-300",
                  hovered ? "text-foreground" : "text-muted-foreground",
                )}
                style={{
                  transform: `translate(-50%, ${labelAbove ? `calc(-100% - ${tile / 2 + 7}px)` : `${tile / 2 + 7}px`})`,
                }}
              >
                {node.label}
              </span>
            )}
          </span>
        );

        // Always the same element (a button the size of a neighbour tile), whatever its role, so a
        // tile that becomes the centre keeps its DOM node and glides there instead of being remounted.
        const box = isFocus ? focusSize : tile;
        const interactive = !isFocus && !leaving;
        return (
          <button
            key={node.id}
            type="button"
            className="group absolute left-0 top-0 rounded-[24%] outline-none disabled:cursor-default"
            style={{
              width: box,
              height: box,
              marginLeft: -box / 2,
              marginTop: -box / 2,
              transform: `translate3d(${place.x}px, ${place.y}px, 0)`,
              opacity: dim ? place.o * 0.6 : place.o,
              zIndex: isFocus ? 20 : hovered ? 15 : 10,
              pointerEvents: leaving ? "none" : undefined,
              transition: reduceMotion ? "none" : `${glide} ${delay}ms, opacity ${leaving ? 260 : 380}ms ease-out ${leaving ? 0 : delay}ms`,
            }}
            disabled={!interactive}
            tabIndex={interactive ? undefined : -1}
            aria-current={isFocus ? "true" : undefined}
            aria-hidden={leaving || undefined}
            aria-label={isFocus ? node.label : `Explore ${node.label}`}
            onClick={interactive ? () => onSelect?.(node.id) : undefined}
            onMouseEnter={interactive ? () => onPreview?.(node.id) : undefined}
            onMouseLeave={interactive ? () => onPreview?.(null) : undefined}
            onFocus={interactive ? () => onPreview?.(node.id) : undefined}
            onBlur={interactive ? () => onPreview?.(null) : undefined}
          >
            <span className="absolute" style={{ left: box / 2, top: box / 2 }}>
              {inner}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * The stage behind the map: a dotted plane that drifts a few pixels against the pointer while the
 * map drifts with it, for a touch of depth (mouse only, never with reduced motion).
 */
export function VisualContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const onLeave = () => {
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  };
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden bg-secondary/60 px-3 py-6 sm:px-6 sm:py-8 lg:items-start lg:py-10",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute -inset-4 transition-transform duration-700 ease-out motion-reduce:transition-none motion-reduce:[transform:none]"
        style={{
          backgroundImage: "radial-gradient(circle, hsl(var(--foreground) / 0.18) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          WebkitMaskImage: "radial-gradient(ellipse at center, #000 25%, transparent 78%)",
          maskImage: "radial-gradient(ellipse at center, #000 25%, transparent 78%)",
          transform: "translate3d(calc(var(--px, 0) * -10px), calc(var(--py, 0) * -10px), 0)",
        }}
      />
      <div
        className="relative z-10 w-full max-w-[440px] transition-transform duration-700 ease-out motion-reduce:transition-none motion-reduce:[transform:none]"
        style={{ transform: "translate3d(calc(var(--px, 0) * 5px), calc(var(--py, 0) * 5px), 0)" }}
      >
        {children}
      </div>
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
        "mx-auto flex w-full max-w-[600px] flex-col gap-0 overflow-hidden rounded-xl border-border bg-card p-0 shadow-e1 lg:min-h-[32rem] lg:max-w-none lg:flex-row",
        className,
      )}
    >
      <VisualContainer className="lg:w-[48%] lg:shrink-0">{visual}</VisualContainer>
      <CardContent className="flex min-w-0 flex-1 flex-col p-5 sm:p-6 lg:p-7">{children}</CardContent>
    </Card>
  );
}

export default IntegrationCard;
