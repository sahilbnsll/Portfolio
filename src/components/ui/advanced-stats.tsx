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

/** A tiny trend line for a KPI tile. */
function Spark({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(1)},${(26 - (v / max) * 24).toFixed(1)}`);
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="h-8 w-full" aria-hidden="true">
      <polygon points={`0,28 ${pts.join(" ")} 100,28`} fill={color} opacity="0.14" />
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

function Delta({ value, className }: { value: number | null; className?: string }) {
  if (value === null || value === 0) return null;
  const up = value > 0;
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums",
        up
          ? "bg-primary/10 text-accent-text"
          : "bg-danger/10 text-danger-text",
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

  const vSeries = days.map((d) => d.visitors);
  const pSeries = days.map((d) => d.pageviews);
  const kpis = [
    { label: "Visitors today", value: fmt(stats.today), delta: todayChange, note: "vs yesterday", series: vSeries.slice(-14), color: METRICS.visitors.color },
    { label: "Visitors, 7 days", value: fmt(thisWeek), delta: weekChange, note: "vs previous 7 days", series: vSeries.slice(-14), color: METRICS.visitors.color },
    { label: `Visitors, ${days.length || 30} days`, value: fmt(visitors30), delta: null, note: "unique visitors", series: vSeries, color: METRICS.visitors.color },
    { label: `Page views, ${days.length || 30} days`, value: fmt(pageviews30), delta: null, note: "across all pages", series: pSeries, color: METRICS.pageviews.color },
  ];

  return (
    <section ref={timelineRef} className="flex flex-col gap-4">
      {/* Headline numbers first */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {kpis.map((kpi, i) => (
          <TimelineAnimation
            key={kpi.label}
            animationNum={1 + i}
            timelineRef={timelineRef}
            className={cn(
              "overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-b from-card to-muted/30 p-4 shadow-e1 transition-colors sm:p-5",
              kpi.delta === null || kpi.delta === 0
                ? "hover:border-foreground/20"
                : kpi.delta > 0
                  ? "hover:border-primary/50 hover:bg-primary/[0.06]"
                  : "hover:border-danger/50 hover:bg-danger/[0.06]",
            )}
          >
            <p className="text-small text-muted-foreground">{kpi.label}</p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground sm:text-4xl">{kpi.value}</p>
              <Delta value={kpi.delta} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{kpi.note}</p>
            <div className="-mx-4 -mb-4 mt-3 sm:-mx-5 sm:-mb-5">
              <Spark values={kpi.series} color={kpi.color} />
            </div>
          </TimelineAnimation>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Main chart */}
        <TimelineAnimation
          animationNum={1}
          timelineRef={timelineRef}
          className="rounded-3xl border border-border/70 bg-gradient-to-br from-primary/[0.08] via-muted/30 to-muted/30 p-5 sm:p-6 lg:col-span-2"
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
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-small font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    metric === key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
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
            className="flex flex-1 flex-col justify-between rounded-3xl border border-accent-card-border bg-accent-card p-6 text-accent-card-foreground shadow-lg dark:shadow-[0_8px_32px_-8px_rgba(104,186,127,0.2)]"
          >
            <div>
              <p className="text-sm font-medium text-accent-card-muted">This week</p>
              <p className="mt-1 text-xl font-semibold tracking-tight text-accent-card-foreground">Visitors in the last 7 days</p>
            </div>
            <div className="mt-8">
              <div className="flex items-end justify-between gap-3">
                <span className="text-4xl font-semibold tabular-nums tracking-tight text-accent-card-foreground">{fmt(thisWeek)}</span>
                {weekChange !== null && (
                  <span className="mb-1 text-xs font-medium text-accent-card-muted">
                    {weekChange > 0 ? "+" : ""}
                    {weekChange}% vs the 7 days before
                  </span>
                )}
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-accent-card-foreground/20">
                  <div className="h-full rounded-full bg-accent-card-foreground" style={{ width: `${(thisWeek / weekScale) * 100}%` }} />
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-accent-card-foreground/20">
                  <div className="h-full rounded-full bg-accent-card-foreground/50" style={{ width: `${(lastWeek / weekScale) * 100}%` }} />
                </div>
                <p className="text-xs text-accent-card-muted">Previous 7 days: {fmt(lastWeek)}</p>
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

    </section>
  );
}
