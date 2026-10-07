"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ClippedAreaChart, formatDay, type ChartPoint } from "@/components/ui/advanced-stats-utils/charts";
import { TimelineAnimation } from "@/components/ui/advanced-stats-utils/timeline-animation";

/**
 * AdvancedStats, adapted from the 21st.dev component for the visitor-stats panel:
 * one clipped area chart, a "this week" card, an engagement card and a KPI row.
 *
 * Every figure comes from Vercel Web Analytics via /api/stats; nothing is sample data.
 * Deltas are only shown when there is a previous period to compare against.
 * Colours use the site's shadcn tokens, so it works in light and dark.
 */

export interface VisitorDay {
  date: string;
  visitors: number;
  pageviews: number;
}

export interface VisitorStats {
  today: number;
  week: number;
  month: number;
  pageViews?: { today: number; week: number; month: number };
  todayDelta?: number;
  weekDelta?: number;
  monthTrend?: number[];
  monthPageviewTrend?: number[];
  days?: VisitorDay[];
}

type Metric = "visitors" | "pageviews";

const METRICS: Record<Metric, { label: string; noun: string; color: string }> = {
  visitors: { label: "Visitors", noun: "visitors", color: "#10b981" },
  pageviews: { label: "Page views", noun: "page views", color: "#0ea5e9" },
};

const fmt = (n: number) => n.toLocaleString("en-US");
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Prefer the dated days from the API; fall back to the plain trend arrays (dates derived, UTC). */
function toDays(stats: VisitorStats): VisitorDay[] {
  if (stats.days?.length) return stats.days;
  const v = stats.monthTrend ?? [];
  const p = stats.monthPageviewTrend ?? [];
  const n = Math.max(v.length, p.length);
  const today = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
  return Array.from({ length: n }, (_, i) => ({
    date: new Date(today - (n - 1 - i) * 86400000).toISOString().slice(0, 10),
    visitors: v[i] ?? 0,
    pageviews: p[i] ?? 0,
  }));
}

/** Percent change, or null when there is nothing to compare against. */
function change(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

function Delta({ value, className }: { value: number | null; className?: string }) {
  if (value === null || value === 0) return null;
  const up = value > 0;
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums",
        up
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-rose-500/10 text-rose-700 dark:text-rose-400",
        className,
      )}
    >
      {up ? "+" : ""}
      {value}%
    </span>
  );
}

export default function AdvancedStats({ stats }: { stats: VisitorStats }) {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [metric, setMetric] = useState<Metric>("visitors");
  const [inspected, setInspected] = useState<number | null>(null);
  const onInspect = useCallback((i: number | null) => setInspected(i), []);

  const days = useMemo(() => toDays(stats), [stats]);
  const m = METRICS[metric];

  const points: ChartPoint[] = useMemo(
    () => days.map((d) => ({ date: d.date, value: metric === "visitors" ? d.visitors : d.pageviews })),
    [days, metric],
  );

  const visitors30 = sum(days.map((d) => d.visitors)) || stats.month;
  const pageviews30 = sum(days.map((d) => d.pageviews)) || stats.pageViews?.month || 0;
  const thisWeek = sum(days.slice(-7).map((d) => d.visitors)) || stats.week;
  const lastWeek = sum(days.slice(-14, -7).map((d) => d.visitors));
  const weekChange = days.length >= 14 ? change(thisWeek, lastWeek) : null;
  const yesterday = days.at(-2)?.visitors ?? 0;
  const todayChange = change(stats.today, yesterday);
  const pagesPerVisit = visitors30 > 0 ? pageviews30 / visitors30 : 0;
  const busiest = days.reduce<VisitorDay | null>((best, d) => (!best || d.visitors > best.visitors ? d : best), null);
  const weekScale = Math.max(thisWeek, lastWeek, 1);

  const metricTotal = metric === "visitors" ? visitors30 : pageviews30;
  const shown = inspected !== null ? points[inspected] : null;

  const kpis = [
    { label: "Visitors today", value: fmt(stats.today), delta: todayChange, note: "vs yesterday" },
    { label: "Visitors, 7 days", value: fmt(thisWeek), delta: weekChange, note: "vs previous 7 days" },
    { label: `Visitors, ${days.length || 30} days`, value: fmt(visitors30), delta: null, note: "unique visitors" },
    { label: `Page views, ${days.length || 30} days`, value: fmt(pageviews30), delta: null, note: "across all pages" },
  ];

  return (
    <section ref={timelineRef} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Main chart */}
        <TimelineAnimation
          animationNum={1}
          timelineRef={timelineRef}
          className="rounded-3xl border border-border/70 bg-muted/30 p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {shown ? formatDay(shown.date, "long") : `Last ${days.length || 30} days`}
              </p>
              <p className="mt-1 text-4xl font-semibold tabular-nums tracking-tight text-foreground">
                {fmt(shown ? shown.value : metricTotal)}
                <span className="ml-2 text-base font-normal text-muted-foreground">{m.noun}</span>
              </p>
            </div>
            <div role="group" aria-label="Metric" className="inline-flex rounded-full border border-border/80 bg-background/70 p-0.5">
              {(Object.keys(METRICS) as Metric[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={metric === key}
                  onClick={() => setMetric(key)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    metric === key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="size-1.5 rounded-full" style={{ background: METRICS[key].color }} aria-hidden="true" />
                  {METRICS[key].label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-5">
            {points.length > 1 ? (
              <ClippedAreaChart points={points} color={m.color} label={m.noun} onInspect={onInspect} />
            ) : (
              <p className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
                Not enough data to draw a trend yet.
              </p>
            )}
          </div>
        </TimelineAnimation>

        <div className="flex flex-col gap-4">
          {/* This week vs last week */}
          <TimelineAnimation
            animationNum={2}
            timelineRef={timelineRef}
            className="flex flex-1 flex-col justify-between rounded-3xl bg-foreground p-6 text-background shadow-lg"
          >
            <div>
              <p className="text-sm text-background/60">This week</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">Visitors in the last 7 days</p>
            </div>
            <div className="mt-8">
              <div className="flex items-end justify-between gap-3">
                <span className="text-4xl font-semibold tabular-nums tracking-tight">{fmt(thisWeek)}</span>
                {weekChange !== null && (
                  <span className="mb-1 text-xs font-medium text-background/70">
                    {weekChange > 0 ? "+" : ""}
                    {weekChange}% vs the 7 days before
                  </span>
                )}
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-background/15">
                  <div className="h-full rounded-full bg-background" style={{ width: `${(thisWeek / weekScale) * 100}%` }} />
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-background/15">
                  <div className="h-full rounded-full bg-background/45" style={{ width: `${(lastWeek / weekScale) * 100}%` }} />
                </div>
                <p className="text-xs text-background/60">Previous 7 days: {fmt(lastWeek)}</p>
              </div>
            </div>
          </TimelineAnimation>

          {/* Engagement */}
          <TimelineAnimation
            animationNum={3}
            timelineRef={timelineRef}
            className="flex-1 rounded-3xl border border-border/70 bg-muted/30 p-6"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl border border-border/70 bg-background">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="size-5 text-foreground"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 8C15 9.65685 13.6569 11 12 11C10.3431 11 9 9.65685 9 8C9 6.34315 10.3431 5 12 5C13.6569 5 15 6.34315 15 8Z" />
                  <path d="M16 4C17.6569 4 19 5.34315 19 7C19 8.22309 18.2681 9.27523 17.2183 9.7423" />
                  <path d="M13.7143 14H10.2857C7.91876 14 5.99998 15.9188 5.99998 18.2857C5.99998 19.2325 6.76749 20 7.71426 20H16.2857C17.2325 20 18 19.2325 18 18.2857C18 15.9188 16.0812 14 13.7143 14Z" />
                  <path d="M17.7143 13C20.0812 13 22 14.9188 22 17.2857C22 18.2325 21.2325 19 20.2857 19" />
                  <path d="M8 4C6.34315 4 5 5.34315 5 7C5 8.22309 5.73193 9.27523 6.78168 9.7423" />
                  <path d="M3.71429 19C2.76751 19 2 18.2325 2 17.2857C2 14.9188 3.91878 13 6.28571 13" />
                </svg>
              </div>
              <h4 className="font-semibold text-foreground">Engagement</h4>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Visitors opened <span className="font-semibold text-foreground">{pagesPerVisit.toFixed(1)} pages</span> each on
              average over the last {days.length || 30} days.
            </p>
            {busiest && busiest.visitors > 0 && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Busiest day: <span className="font-semibold text-foreground">{formatDay(busiest.date, "long")}</span>, with{" "}
                {fmt(busiest.visitors)} {busiest.visitors === 1 ? "visitor" : "visitors"}.
              </p>
            )}
          </TimelineAnimation>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {kpis.map((kpi, i) => (
          <TimelineAnimation
            key={kpi.label}
            animationNum={4 + i}
            timelineRef={timelineRef}
            className={cn(
              "rounded-2xl border border-border/70 bg-muted/30 p-4 transition-colors sm:p-5",
              kpi.delta === null || kpi.delta === 0
                ? "hover:border-foreground/20"
                : kpi.delta > 0
                  ? "hover:border-emerald-500/50 hover:bg-emerald-500/[0.06]"
                  : "hover:border-rose-500/50 hover:bg-rose-500/[0.06]",
            )}
          >
            <p className="text-[13px] text-muted-foreground">{kpi.label}</p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">{kpi.value}</p>
              <Delta value={kpi.delta} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{kpi.note}</p>
          </TimelineAnimation>
        ))}
      </div>
    </section>
  );
}
