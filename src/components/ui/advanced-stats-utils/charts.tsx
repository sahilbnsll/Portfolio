"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { area, curveMonotoneX, line, scaleLinear } from "d3";

export interface ChartPoint {
  /** ISO date, `YYYY-MM-DD`. */
  date: string;
  value: number;
}

const HEIGHT = 240;
const M = { top: 16, right: 10, bottom: 28, left: 34 };

export const formatDay = (date: string, style: "short" | "long" = "short") =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: style === "long" ? "long" : "short",
    day: "numeric",
    timeZone: "UTC",
  });

/**
 * Area chart whose coloured part is clipped to the point you are inspecting: hover
 * (or arrow-key) along it and everything after that day fades back, so the shape of
 * "up to here" reads at a glance. With nothing inspected, the whole range is lit.
 *
 * Measured in real pixels (ResizeObserver) so dots and labels never stretch.
 */
export function ClippedAreaChart({
  points,
  color,
  label,
  onInspect,
}: {
  points: ChartPoint[];
  /** Hex colour for the lit area and line. */
  color: string;
  /** What a value means, for the accessible summary ("visitors"). */
  label: string;
  onInspect?: (index: number | null) => void;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => onInspect?.(active), [active, onInspect]);

  // A new series (metric switch) starts un-inspected.
  useEffect(() => setActive(null), [points]);

  const values = points.map((p) => p.value);
  const max = Math.max(1, ...values);
  const n = points.length;

  const geo = useMemo(() => {
    if (!width || n < 2) return null;
    const x = scaleLinear().domain([0, n - 1]).range([M.left, width - M.right]);
    const y = scaleLinear().domain([0, max * 1.15]).range([HEIGHT - M.bottom, M.top]).nice();
    const areaPath = area<number>()
      .x((_, i) => x(i))
      .y0(y(0))
      .y1((d) => y(d))
      .curve(curveMonotoneX)(values) ?? "";
    const linePath = line<number>()
      .x((_, i) => x(i))
      .y((d) => y(d))
      .curve(curveMonotoneX)(values) ?? "";
    const ticks = y.ticks(3).filter((t) => Number.isInteger(t));
    return { x, y, areaPath, linePath, ticks };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, n, max, values.join(",")]);

  const pick = (clientX: number) => {
    if (!geo || !wrapRef.current) return;
    const left = wrapRef.current.getBoundingClientRect().left;
    const i = Math.round(geo.x.invert(clientX - left));
    setActive(Math.max(0, Math.min(n - 1, i)));
  };

  const clipX = geo ? (active === null ? width : geo.x(active)) : 0;
  const allZero = values.every((v) => v === 0);
  const labelIdx = n > 2 ? [0, Math.floor((n - 1) / 2), n - 1] : [0, n - 1];

  return (
    <div ref={wrapRef} className="relative w-full" style={{ height: HEIGHT }}>
      {geo && (
        <svg
          width={width}
          height={HEIGHT}
          role="group"
          tabIndex={0}
          aria-label={`Daily ${label} for the last ${n} days. Use the left and right arrow keys to inspect a day.`}
          className="block touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          style={{ borderRadius: 12 }}
          onPointerMove={(e) => pick(e.clientX)}
          onPointerDown={(e) => pick(e.clientX)}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              const step = e.key === "ArrowLeft" ? -1 : 1;
              setActive((a) => Math.max(0, Math.min(n - 1, (a ?? n - 1) + (a === null ? 0 : step))));
            } else if (e.key === "Home") setActive(0);
            else if (e.key === "End") setActive(n - 1);
            else if (e.key === "Escape") setActive(null);
          }}
        >
          <defs>
            <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.32} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
            <clipPath id={`${uid}-clip`}>
              <rect x={0} y={0} height={HEIGHT} style={{ width: clipX, transition: "width 160ms ease-out" }} />
            </clipPath>
          </defs>

          {/* Grid and y labels */}
          {geo.ticks.map((t) => (
            <g key={t}>
              <line
                x1={M.left}
                x2={width - M.right}
                y1={geo.y(t)}
                y2={geo.y(t)}
                className="stroke-border"
                strokeDasharray={t === 0 ? undefined : "3 4"}
              />
              <text x={M.left - 8} y={geo.y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                {t.toLocaleString("en-US")}
              </text>
            </g>
          ))}

          {/* Unlit series */}
          <path d={geo.areaPath} className="fill-foreground/[0.04]" />
          <path d={geo.linePath} fill="none" className="stroke-foreground/20" strokeWidth={1.5} />

          {/* Lit series, clipped to the inspected day */}
          <g clipPath={`url(#${uid}-clip)`}>
            <path d={geo.areaPath} fill={`url(#${uid}-fill)`} />
            <path d={geo.linePath} fill="none" stroke={color} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
          </g>

          {/* X labels */}
          {labelIdx.map((i, k) => (
            <text
              key={i}
              x={geo.x(i)}
              y={HEIGHT - 8}
              textAnchor={k === 0 ? "start" : k === labelIdx.length - 1 ? "end" : "middle"}
              className="fill-muted-foreground text-[11px]"
            >
              {formatDay(points[i].date)}
            </text>
          ))}

          {/* Inspected day */}
          {active !== null && (
            <g>
              <line
                x1={geo.x(active)}
                x2={geo.x(active)}
                y1={M.top}
                y2={HEIGHT - M.bottom}
                className="stroke-foreground/30"
                strokeDasharray="3 3"
              />
              <circle
                cx={geo.x(active)}
                cy={geo.y(values[active])}
                r={4.5}
                fill={color}
                className="stroke-background"
                strokeWidth={2.5}
              />
            </g>
          )}
        </svg>
      )}

      {allZero && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          No visits recorded in this period yet.
        </p>
      )}
    </div>
  );
}
