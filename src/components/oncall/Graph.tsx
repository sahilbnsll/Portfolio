import type { Sample } from "@/lib/oncall";
import { cn } from "@/lib/utils";

/** One live graph: the number now, its line since before the page, and the limit it must stay under. */
export default function Graph({
  label,
  unit,
  field,
  samples,
  top,
  limit,
  bad,
}: {
  label: string;
  unit?: string;
  field: "latency" | "connections" | "backlog";
  samples: Sample[];
  /** the height of the graph, unless the line goes higher */
  top: number;
  limit?: { at: number; label: string };
  bad: boolean;
}) {
  const first = samples[0].t;
  const last = samples[samples.length - 1];
  const span = Math.max(45, last.t) - first;
  const max = Math.max(top, ...samples.map((s) => s[field])) * 1.04;
  const x = (t: number) => ((t - first) / span) * 100;
  const y = (v: number) => 100 - (v / max) * 100;
  const line = samples.map((s) => `${x(s.t).toFixed(2)},${y(s[field]).toFixed(2)}`).join(" ");
  const value = Math.round(last[field]).toLocaleString("en-US");
  return (
    <div className="manga-cell flex min-w-0 flex-col p-2.5 sm:p-4">
      <p className="truncate text-xs font-semibold text-ink-2 sm:text-sm">{label}</p>
      <p className={cn("font-mono text-lg font-bold tabular-nums leading-tight sm:text-2xl", bad && "text-accent")}>
        {value}
        {unit && <span className="text-xs font-semibold sm:text-sm"> {unit}</span>}
        <span className="sr-only">{bad ? ", too high" : ", healthy"}</span>
      </p>
      <div aria-hidden className="relative mt-2 h-10 border-b-2 border-frame sm:h-24">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <polygon points={`0,100 ${line} ${x(last.t).toFixed(2)},100`} className={bad ? "fill-accent/15" : "fill-ink/10"} />
          {/* when the pager went off */}
          <line x1={x(0)} x2={x(0)} y1="0" y2="100" vectorEffect="non-scaling-stroke" className="stroke-ink/30" strokeWidth="1" />
          {limit && limit.at < max && (
            <line
              x1="0"
              x2="100"
              y1={y(limit.at)}
              y2={y(limit.at)}
              vectorEffect="non-scaling-stroke"
              className="stroke-ink"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
          )}
          <polyline
            points={line}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth="2.5"
            strokeLinejoin="round"
            className={bad ? "stroke-accent" : "stroke-ink"}
          />
        </svg>
        <span
          className={cn("absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper", bad ? "bg-accent" : "bg-ink")}
          style={{ left: `${x(last.t)}%`, top: `${y(last[field])}%` }}
        />
        {limit && limit.at < max && (
          <span className="absolute right-0 hidden -translate-y-full bg-paper/80 px-1 text-xs text-ink-2 sm:block" style={{ top: `${y(limit.at)}%` }}>
            {limit.label}
          </span>
        )}
      </div>
    </div>
  );
}
