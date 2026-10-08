import { CheckCircle2, Cpu, GitPullRequest } from "lucide-react";
import { areaPath, linePath, points, series } from "@/lib/sparkline";

/**
 * The small pictures in the "why devops?" cards. Each says something about the card it sits in
 * (nothing is left over from the template they were adapted from), draws from theme tokens only
 * (so light and dark both work), is decorative (`aria-hidden`), and is static: no animation, no
 * filters. Charts are drawn from seeded series in `lib/sparkline.ts`.
 */

/** A gauge that is all but full, with the number the card is about. */
export function UptimeVisual() {
  return (
    <div aria-hidden="true" className="relative grid size-32 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" fill="none">
        <circle cx="60" cy="60" r="52" pathLength="100" strokeWidth="7" className="stroke-border" />
        <circle cx="60" cy="60" r="52" pathLength="100" strokeWidth="7" strokeLinecap="round" strokeDasharray="99.2 100" className="stroke-primary" />
      </svg>
      <div className="relative text-center leading-none">
        <span className="block text-[1.625rem] font-semibold tracking-tight text-foreground">99.99%</span>
        <span className="mt-1.5 block text-micro font-medium uppercase leading-tight tracking-wider text-muted-foreground">
          ingress
          <br />
          uptime
        </span>
      </div>
    </div>
  );
}

const BARS = 32;

/** A status strip where every check is passing: boring on purpose. */
export function QuietVisual() {
  return (
    <div aria-hidden="true" className="w-full max-w-[17rem]">
      <div className="flex items-end justify-between gap-1">
        {Array.from({ length: BARS }, (_, i) => (
          <span
            key={i}
            className="h-10 w-full max-w-1.5 rounded-full bg-primary"
            style={{ opacity: 0.3 + (0.7 * i) / (BARS - 1) }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between font-mono text-micro tracking-widest text-muted-foreground">
        <span>30 days ago</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-primary" />
          all checks passing
        </span>
      </div>
    </div>
  );
}

const LOOP = { w: 220, h: 72 };
const LOOP_SERIES = series(36, 21, 0.92, 0.12, 0.07);

/** Time from commit to feedback falling away. */
export function LoopVisual() {
  const pts = points(LOOP_SERIES, LOOP.w, LOOP.h, 3);
  const [lx, ly] = pts[pts.length - 1];
  return (
    <div aria-hidden="true" className="w-full max-w-[17rem]">
      <div className="mb-1 flex items-center justify-between font-mono text-micro tracking-widest text-muted-foreground">
        <span>feedback loop</span>
        <span>faster &#8595;</span>
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${LOOP.w} ${LOOP.h}`} preserveAspectRatio="none" className="block h-[4.5rem] w-full text-primary" fill="none">
          <defs>
            <linearGradient id="about-loop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath(LOOP_SERIES, LOOP.w, LOOP.h, 3)} fill="url(#about-loop)" />
          <path d={linePath(LOOP_SERIES, LOOP.w, LOOP.h, 3)} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-4 ring-card"
          style={{ left: `${(lx / LOOP.w) * 100}%`, top: `${(ly / LOOP.h) * 100}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between font-mono text-micro tracking-widest text-muted-foreground">
        <span>commit</span>
        <span>test</span>
        <span>ship</span>
      </div>
    </div>
  );
}

const TRAFFIC = { w: 240, h: 84 };
const TRAFFIC_SERIES = series(64, 11, 0.18, 0.82, 0.2);

/** A window of traffic climbing, with the spikes that real traffic has. */
export function TrafficVisual() {
  return (
    <div aria-hidden="true" className="w-full overflow-hidden rounded-lg border border-border bg-secondary/40">
      <div className="flex items-center gap-1.5 border-b border-border/70 px-3 py-2">
        <span className="size-2 rounded-full bg-danger/80" />
        <span className="size-2 rounded-full bg-warn/80" />
        <span className="size-2 rounded-full bg-primary/80" />
        <span className="ml-2 font-mono text-micro tracking-widest text-muted-foreground">requests / s</span>
      </div>
      <svg viewBox={`0 0 ${TRAFFIC.w} ${TRAFFIC.h}`} preserveAspectRatio="none" className="block h-[5.5rem] w-full text-primary" fill="none">
        <defs>
          <linearGradient id="about-traffic" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath(TRAFFIC_SERIES, TRAFFIC.w, TRAFFIC.h, 2)} fill="url(#about-traffic)" />
        <path d={linePath(TRAFFIC_SERIES, TRAFFIC.w, TRAFFIC.h, 2)} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

const STEPS = [
  { label: "Git commit", Icon: GitPullRequest, tone: "idle" },
  { label: "CI & security gate", Icon: Cpu, tone: "gate" },
  { label: "Zero-downtime rollout", Icon: CheckCircle2, tone: "done" },
] as const;

const NODE = {
  idle: "border-border bg-secondary text-muted-foreground",
  gate: "border-primary/30 bg-accent-soft text-accent-text",
  done: "border-primary/50 bg-primary text-primary-foreground",
} as const;

/**
 * Commit, gate, rollout. The connectors run only between the nodes and the nodes are solid, so
 * nothing is drawn through an icon, and every label sits inside the card.
 */
export function PipelineVisual() {
  return (
    <ol aria-hidden="true" className="grid w-full grid-cols-3">
      {STEPS.map(({ label, Icon, tone }, i) => (
        <li key={label} className="relative flex flex-col items-center gap-2 text-center">
          {i > 0 && <span className="absolute left-[calc(-50%+1.5rem)] right-[calc(50%+1.5rem)] top-5 h-px bg-border" />}
          <span className={`relative grid size-10 place-items-center rounded-full border ${NODE[tone]}`}>
            <Icon className="size-[1.125rem]" />
          </span>
          <span className="max-w-[6.5rem] text-micro font-medium leading-tight text-muted-foreground">{label}</span>
        </li>
      ))}
    </ol>
  );
}
