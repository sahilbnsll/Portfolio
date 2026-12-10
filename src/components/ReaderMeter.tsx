"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The header's readership meter: this week's readers on a small inked chip; open it for a panel
 * with the last 30 days drawn as inked bars, today in orange. Numbers come from /api/stats (Vercel
 * Web Analytics, cookieless). It loads once the page is idle, and hides itself when there is no data.
 */

type Day = { date: string; visitors: number; pageviews: number };
type Stats = { available: true; today: number; week: number; month: number; pageviews: number; days: Day[] };
type Range = "today" | "week" | "month";

const RANGES: { id: Range; label: string; days: number }[] = [
  { id: "today", label: "Today", days: 1 },
  { id: "week", label: "7 days", days: 7 },
  { id: "month", label: "30 days", days: 30 },
];

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtDay = (iso: string) => short.format(new Date(`${iso}T00:00:00Z`));
const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k` : String(n));

export default function ReaderMeter({ className }: { className?: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<Range>("week");
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    let gone = false;
    const load = () =>
      fetch("/api/stats")
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => !gone && s?.available && setStats(s as Stats))
        .catch(() => {});
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(load, { timeout: 3000 });
    else setTimeout(load, 1500);
    return () => {
      gone = true;
    };
  }, []);

  // close on Escape and on a click anywhere else
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  if (!stats) return null;

  const span = RANGES.find((r) => r.id === range)!;
  const shown = stats.days.slice(-span.days);
  const visitors = shown.reduce((n, d) => n + d.visitors, 0);
  const views = shown.reduce((n, d) => n + d.pageviews, 0);
  const max = Math.max(1, ...stats.days.map((d) => d.visitors));
  const first = stats.days[0];

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${stats.week} readers this week. Show readership`}
        title="Readers this week"
        className={cn(
          "flex h-10 items-center gap-1.5 rounded-md px-2.5 text-ink-2 transition-colors hover:bg-panel hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
          open && "bg-panel text-ink",
        )}
      >
        <Eye className="size-[18px]" aria-hidden />
        <span className="font-mono text-xs font-semibold tabular-nums">{compact(stats.week)}</span>
      </button>

      {open && (
        <div
          id={id}
          role="region"
          aria-label="Readership"
          className="reader-panel absolute right-0 top-[calc(100%+0.6rem)] z-[90] w-[min(23rem,calc(100vw-2rem))] border-2 border-frame glass-strong p-5 text-ink shadow-[6px_6px_0_rgb(var(--shade))]"
        >
          <p className="comic-caption">Readership</p>
          <p className="mt-4 flex items-baseline gap-2">
            <span className="display text-5xl leading-none text-accent tabular-nums">{visitors.toLocaleString("en-US")}</span>
            <span className="text-sm text-ink-2">
              {visitors === 1 ? "reader" : "readers"} · {views.toLocaleString("en-US")} page views
            </span>
          </p>

          <div role="radiogroup" aria-label="Period" className="mt-4 inline-flex border-2 border-frame">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={range === r.id}
                onClick={() => setRange(r.id)}
                className={cn(
                  "px-3 py-1 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.1em] transition-colors [&:not(:last-child)]:border-r-2 [&:not(:last-child)]:border-frame",
                  range === r.id ? "bg-ink text-paper" : "text-ink-2 hover:bg-panel hover:text-ink",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* thirty inked bars; the chosen period is inked, the rest pencilled; today in orange */}
          <figure className="mt-5">
            {/* pt-4: headroom for the "max" label, so the tallest bar stops under it */}
            <div className="screentone relative flex h-32 items-end gap-[3px] border-b-2 border-frame px-0.5 pt-4" aria-hidden>
              {stats.days.map((d, i) => {
                const inRange = i >= stats.days.length - span.days;
                const today = i === stats.days.length - 1;
                return (
                  <span
                    key={d.date}
                    title={`${fmtDay(d.date)}: ${d.visitors} ${d.visitors === 1 ? "reader" : "readers"}`}
                    className={cn(
                      "reader-bar block flex-1 origin-bottom",
                      today ? "bg-accent" : inRange ? "bg-ink" : "bg-ink/25",
                    )}
                    style={{ height: `${Math.max(3, (d.visitors / max) * 100)}%`, animationDelay: `${i * 18}ms` }}
                  />
                );
              })}
              <span className="absolute right-0.5 top-0 font-mono text-[0.6rem] leading-none text-ink-2">{max} max</span>
            </div>
            <figcaption className="mt-1.5 flex justify-between font-mono text-[0.6rem] uppercase tracking-[0.08em] text-ink-2">
              <span>{first ? fmtDay(first.date) : ""}</span>
              <span>Today</span>
            </figcaption>
            <p className="sr-only">
              Readers: {stats.today} today, {stats.week} this week, {stats.month} in the last 30 days.
            </p>
          </figure>

          <p className="mt-4 text-[0.72rem] leading-snug text-ink-2">
            Live from Vercel Web Analytics: anonymous, no cookies, refreshed every ten minutes.
          </p>
        </div>
      )}
    </div>
  );
}
