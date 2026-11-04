"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { usePlay } from "@/components/ui/play-card";
import { vars } from "@/components/projects/visual-kit";
import { easeOutCubic, formatCount, parseMetric, type Figure, type Metric, type Note } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import "./summary.css";

/**
 * A project's metric strings (`metrics`, `detail.results`) as tiles in a grid: a headline number as a
 * big figure that counts up once when its tile scrolls into view (a meter under percentages), an
 * "A → B" change as from (struck) → to, and anything else as a short chip with a check. How a string
 * is read is `parseMetric` (src/lib/metrics.ts). Every tile keeps its original string, whole, for
 * screen readers (`sr-only`); the drawn tile is `aria-hidden`, so nothing is read twice. The server
 * render and reduced motion show the final values, in the original's exact format.
 */

const COUNT_MS = 1100;

const MD_COLS: Record<number, string> = { 1: "md:grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" };

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * The number part of a figure. Shows the original text, except while counting: from 0 to the value
 * over ~1.1 s, ease-out, formatted like the original (decimals, thousands commas) and ending on it.
 */
function CountUp({ figure, play }: { figure: Figure; play: boolean }) {
  const { num, value, decimals, grouped } = figure;
  const counts = play && figure.countable && value !== null && value > 0;
  const [text, setText] = useState(() => (counts && !reducedMotion() ? formatCount(0, { decimals, grouped }) : num));

  useEffect(() => {
    if (!counts || value === null || reducedMotion()) {
      setText(num);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / COUNT_MS;
      if (t >= 1) {
        setText(num);
        return;
      }
      setText(formatCount(value * easeOutCubic(t), { decimals, grouped }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [counts, num, value, decimals, grouped]);

  return <>{text}</>;
}

function NoteLine({ note }: { note: Note }) {
  if (note.shift) {
    return (
      <p className="mt-1.5 flex flex-wrap items-center gap-x-1 font-mono text-micro text-muted-foreground">
        <span className="line-through decoration-danger-text/60">{note.shift.from}</span>
        <ArrowRight className="size-3 shrink-0" />
        <span className="font-semibold text-accent-text">{note.shift.to}</span>
      </p>
    );
  }
  return <p className="mt-1.5 break-words text-micro leading-snug text-muted-foreground">{note.text}</p>;
}

function ValueTile({ metric, run }: { metric: Extract<Metric, { kind: "value" }>; run: number }) {
  const { figure, label, extras, note, percent } = metric;
  return (
    <>
      <p className="cs-rise flex flex-wrap items-baseline gap-x-1 leading-none">
        <span className="text-sheet-title font-semibold tracking-tight text-foreground tabular-nums sm:text-title">
          {figure.prefix}
          <CountUp figure={figure} play={run === 1} />
          {figure.suffix}
        </span>
        {figure.unit && <span className="text-small font-medium text-muted-foreground">{figure.unit.trim()}</span>}
      </p>
      {label && (
        <p style={vars({ "--d": "0.15s" })} className="cs-fade mt-2 break-words text-small leading-snug text-muted-foreground">
          {label}
        </p>
      )}
      {note && <NoteLine note={note} />}
      {extras.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-1">
          {extras.map((x, i) => (
            <span
              key={x}
              style={vars({ "--d": `${0.7 + i * 0.1}s` })}
              className="cs-pop rounded-md bg-secondary px-1.5 py-0.5 text-micro font-medium text-muted-foreground"
            >
              {x}
            </span>
          ))}
        </p>
      )}
      <div className="mt-auto pt-3">
        {percent !== null ? (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div style={{ width: `${percent}%` }} className="cs-grow h-full rounded-full bg-primary" />
          </div>
        ) : (
          <div className="cs-grow h-1.5 w-8 rounded-full bg-primary/70" />
        )}
      </div>
    </>
  );
}

function ShiftTile({ metric }: { metric: Extract<Metric, { kind: "shift" }> }) {
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 leading-none">
        <span style={vars({ "--d": "0.05s" })} className="cs-fade relative text-ui font-medium text-muted-foreground">
          {metric.from}
          <span
            style={vars({ "--d": "0.45s", "--t": "0.45s" })}
            className="cs-grow absolute inset-x-0 top-1/2 h-0.5 rounded-full bg-danger-text/70"
          />
        </span>
        <span className="inline-flex items-baseline gap-1.5">
          <ArrowRight style={vars({ "--d": "0.8s" })} className="cs-slide size-4 shrink-0 self-center text-muted-foreground" />
          <span
            style={vars({ "--d": "1.05s" })}
            className="cs-pop text-sheet-title font-semibold tracking-tight text-accent-text tabular-nums sm:text-title"
          >
            {metric.to}
          </span>
        </span>
      </p>
      {metric.label && (
        <p style={vars({ "--d": "0.15s" })} className="cs-fade mt-2 break-words text-small leading-snug text-muted-foreground">
          {metric.label}
        </p>
      )}
      {metric.note && <NoteLine note={metric.note} />}
    </>
  );
}

function TextTile({ metric }: { metric: Extract<Metric, { kind: "text" }> }) {
  return (
    <div className="flex items-start gap-2.5">
      <span
        style={vars({ "--d": "0.1s" })}
        className="cs-pop mt-px grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-text"
      >
        <Check className="size-3.5" strokeWidth={2.75} />
      </span>
      <div className="min-w-0">
        <p className="cs-fade break-words text-small font-medium leading-snug text-foreground">{metric.text}</p>
        {metric.note && <NoteLine note={metric.note} />}
      </div>
    </div>
  );
}

function MetricTile({ metric, index }: { metric: Metric; index: number }) {
  const { ref, run, onPointerEnter } = usePlay<HTMLLIElement>(0.5);
  return (
    <li
      ref={ref}
      onPointerEnter={onPointerEnter}
      data-kind={metric.kind}
      data-spotlight
      data-tilt="5"
      className="min-w-0 rounded-xl border border-border bg-card p-3 shadow-e1 transition-[border-color,box-shadow] duration-standard ease-enter sm:p-4 motion-safe:[@media(hover:hover)]:hover:border-input motion-safe:[@media(hover:hover)]:hover:shadow-e2"
    >
      <span className="sr-only">{metric.source}</span>
      {/* The drawing: remounted on every play (key), so its CSS story restarts; the count runs once. */}
      <div
        key={run}
        aria-hidden="true"
        data-play={run > 0 ? "true" : "false"}
        style={vars({ "--i": index % 4 })}
        className="ph flex h-full flex-col"
      >
        {metric.kind === "value" ? (
          <ValueTile metric={metric} run={run} />
        ) : metric.kind === "shift" ? (
          <ShiftTile metric={metric} />
        ) : (
          <TextTile metric={metric} />
        )}
      </div>
    </li>
  );
}

export default function MetricTiles({ items }: { items: string[] }) {
  const metrics = items.map(parseMetric).filter((m) => m.source);
  if (metrics.length === 0) return null;
  const cols = Math.min(metrics.length, 4);
  return (
    <ul
      data-slot="metric-tiles"
      className={cn(
        "grid gap-3",
        MD_COLS[cols],
        metrics.length === 1
          ? "grid-cols-1"
          : // An odd tile out on the two-column phone grid takes the whole last row.
            "grid-cols-2 [&>li:last-child:nth-child(odd)]:col-span-2 md:[&>li:last-child:nth-child(odd)]:col-span-1",
      )}
    >
      {metrics.map((m, i) => (
        <MetricTile key={`${i}-${m.source}`} metric={m} index={i} />
      ))}
    </ul>
  );
}
