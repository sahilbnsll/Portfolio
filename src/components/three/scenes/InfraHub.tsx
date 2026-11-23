"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";
import { useNearOnce } from "@/hooks/useNearOnce";

/**
 * "Ship a change": the delivery path Sahil builds, run live. A commit travels through test, build
 * and scan, infrastructure plan, GitOps sync, a canary, an SLO check and promotion, each stage
 * lighting its block on a 3D board while its log streams beside it. "Ship a bad change" breaks the
 * canary: Prometheus catches the error-budget burn and ArgoCD rolls back on its own.
 *
 * The board is decoration for what the panel already says, so without WebGL (or in the server
 * HTML) the stage list, the log and the buttons are the whole thing.
 */

// The 3D slot (drei, three.js and the board) loads in its own chunk after first paint: nothing from
// three.js may land in the home page's first bundle.
const PipelineSlot = dynamic(() => import("./InfraHubSlot"), { ssr: false, loading: () => <div className="h-full w-full" /> });

export type StageStatus = "pending" | "run" | "ok" | "fail" | "rollback" | "skipped";

export type Stage = {
  id: string;
  name: string;
  tool: string;
  short: string;
  verb: string;
  /** The tool's logo (public/icons/tools). */
  logo: string;
  /** The real duration this step takes in production, in seconds (they add up to about 6 min). */
  secs: number;
  log: string[];
  failLog?: string[];
};

export const STAGES: Stage[] = [
  { id: "commit", logo: "/icons/tools/Git.svg", name: "Commit", tool: "Git", short: "Git", verb: "commit", secs: 2, log: ["$ git push origin main", "→ a1f3c9e feat(api): faster tenant lookup"] },
  { id: "test", logo: "/icons/tools/GithubActions.svg", name: "Test", tool: "GitHub Actions", short: "GHA", verb: "test", secs: 100, log: ["✓ lint and typecheck", "✓ 412 unit tests in 38s", "✓ integration suite in 1m 02s"] },
  { id: "build", logo: "/icons/tools/Docker.svg", name: "Build & scan", tool: "Docker", short: "Docker", verb: "build", secs: 70, log: ["✓ multi-stage image, 142 MB", "✓ Trivy: 0 critical, 0 high", "→ pushed to ECR as :a1f3c9e"] },
  { id: "plan", logo: "/icons/tools/Terraform.svg", name: "Plan infra", tool: "Terraform", short: "TF", verb: "plan", secs: 40, log: ["✓ plan: 0 to add, 1 to change, 0 to destroy", "✓ policy checks passed", "✓ applied in 18s"] },
  { id: "sync", logo: "/icons/tools/Argocd.svg", name: "GitOps sync", tool: "ArgoCD", short: "Argo", verb: "sync", secs: 30, log: ["→ Helm values bumped to a1f3c9e", "✓ synced prod-eu-central-1"] },
  { id: "canary", logo: "/icons/tools/Kubernetes.svg", name: "Canary", tool: "Kubernetes", short: "K8s", verb: "canary", secs: 60, log: ["→ 10% of traffic on 2 of 20 pods", "✓ readiness probes green"] },
  {
    id: "verify",
    logo: "/icons/tools/Prometheus.svg",
    name: "Verify SLOs",
    tool: "Prometheus",
    short: "Prom",
    verb: "verify",
    secs: 50,
    log: ["✓ p99 latency 182 ms (SLO 300 ms)", "✓ error rate 0.02% (SLO 0.5%)"],
    failLog: ["✗ canary error rate 4.8% (SLO 0.5%)", "! alert CanaryErrorBudgetBurn fired"],
  },
  { id: "promote", logo: "/icons/tools/Aws.svg", name: "Promote", tool: "AWS", short: "AWS", verb: "live", secs: 8, log: ["→ canary promoted to 100%", "✓ live in all three AZs"] },
];

const ROLLBACK_LOG = ["↺ ArgoCD rolling back to 9c2e71b", "✓ canary drained, error rate 0.01%"];
const SYNC = STAGES.findIndex((s) => s.id === "sync");
const CANARY = STAGES.findIndex((s) => s.id === "canary");
const VERIFY = STAGES.findIndex((s) => s.id === "verify");

/** How long each stage plays on screen. */
const STEP_MS = 1300;
const ROLLBACK_MS = 1800;

export type Phase = "idle" | "running" | "rollback" | "live" | "rolledback";
type Line = { text: string; tone: "cmd" | "ok" | "info" | "bad" | "warn" };

const toneOf = (t: string): Line["tone"] =>
  t.startsWith("$") ? "cmd" : t.startsWith("✓") ? "ok" : t.startsWith("✗") ? "bad" : t.startsWith("!") || t.startsWith("↺") ? "warn" : "info";

const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, "0")}`;

/** Live state of a run, shared with the 3D board through a ref (it reads it every frame). */
export type SimState = { stage: number; t: number; reverse: boolean; running: boolean };

export default function InfraHub({ className }: { className?: string }) {
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [status, setStatus] = React.useState<StageStatus[]>(() => STAGES.map(() => "pending"));
  const [lines, setLines] = React.useState<Line[]>([{ text: "main is green. Waiting for a change.", tone: "info" }]);
  const [elapsed, setElapsed] = React.useState(0);
  const sim = React.useRef<SimState>({ stage: -1, t: 0, reverse: false, running: false });
  const timers = React.useRef<number[]>([]);
  const logRef = React.useRef<HTMLOListElement>(null);
  const [boardRef, boardNear] = useNearOnce<HTMLDivElement>();

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  React.useEffect(() => clear, []);
  React.useEffect(() => {
    // Follow the newest line. Not on mount: the log then holds one line, and reading its height
    // would force a layout of the whole page in the middle of hydration.
    const el = logRef.current;
    if (el && lines.length > 1) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const log = (text: string) => setLines((l) => [...l, { text, tone: toneOf(text) }].slice(-40));
  const mark = (i: number, s: StageStatus) => setStatus((st) => st.map((v, k) => (k === i ? s : v)));

  // The 3D board eases along with the run: stage index plus progress through it.
  const drive = (stage: number, ms: number, reverse = false) => {
    const start = performance.now();
    sim.current = { stage, t: 0, reverse, running: true };
    const tick = () => {
      if (sim.current.stage !== stage || sim.current.reverse !== reverse) return;
      sim.current.t = Math.min(1, (performance.now() - start) / ms);
      if (sim.current.t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const run = (bad: boolean) => {
    clear();
    setPhase("running");
    setStatus(STAGES.map(() => "pending"));
    setLines([]);
    setElapsed(0);
    let secs = 0;
    const last = bad ? VERIFY : STAGES.length - 1;

    for (let i = 0; i <= last; i++) {
      const stage = STAGES[i];
      const begin = i * STEP_MS;
      at(begin, () => {
        mark(i, "run");
        drive(i, STEP_MS);
      });
      const out = bad && i === VERIFY ? stage.failLog! : stage.log;
      out.forEach((text, k) => at(begin + ((k + 1) * STEP_MS) / (out.length + 1), () => log(text)));
      secs += stage.secs;
      const done = secs;
      at(begin + STEP_MS - 40, () => {
        setElapsed(done);
        mark(i, bad && i === VERIFY ? "fail" : "ok");
      });
    }

    const end = (last + 1) * STEP_MS;
    if (!bad) {
      at(end, () => {
        sim.current = { stage: STAGES.length, t: 1, reverse: false, running: false };
        setPhase("live");
        log(`✓ shipped in ${clock(secs)} with zero failed requests`);
      });
      return;
    }

    // The bad change: the alert drives an automatic rollback from verify back to sync.
    at(end, () => {
      setPhase("rollback");
      mark(CANARY, "rollback");
      mark(SYNC, "rollback");
      mark(STAGES.length - 1, "skipped");
      drive(VERIFY, ROLLBACK_MS, true);
    });
    ROLLBACK_LOG.forEach((text, k) => at(end + ((k + 1) * ROLLBACK_MS) / (ROLLBACK_LOG.length + 1), () => log(text)));
    at(end + ROLLBACK_MS, () => {
      sim.current = { stage: -1, t: 0, reverse: false, running: false };
      setPhase("rolledback");
      setElapsed(secs + 41);
      log("✓ rolled back automatically in 0:41; 90% of users never saw it");
    });
  };

  const busy = phase === "running" || phase === "rollback";
  const incident = phase === "rollback" || phase === "rolledback";
  const headline =
    phase === "idle"
      ? "Ready to ship"
      : phase === "running"
        ? "Shipping a1f3c9e"
        : phase === "rollback"
          ? "SLO breached, rolling back"
          : phase === "live"
            ? "Live, zero failed requests"
            : "Recovered on its own";
  const sub =
    phase === "idle"
      ? "main is green. Push a change and follow it to production."
      : phase === "running"
        ? "Every gate has to pass before a single user sees it."
        : phase === "rollback"
          ? "Prometheus caught the canary burning its error budget. ArgoCD is reverting."
          : phase === "live"
            ? "Tested, scanned, planned, synced and proven on a canary."
            : "Rolled back in 0:41. 90% of users never saw the bad build.";

  // The stage the board's readout names: the running one, else the last one that moved.
  const runningAt = status.indexOf("run");
  const lastMoved = status.reduce((acc, s, i) => (s !== "pending" && s !== "skipped" ? i : acc), -1);
  const focus = runningAt >= 0 ? runningAt : lastMoved;
  const done = status.filter((s) => s === "ok").length;
  const tone = incident ? "text-danger-text" : "text-accent-text";

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-3xl border border-border bg-card text-foreground shadow-e3",
        className,
      )}
    >
      {/* Console backdrop: a dot field and a glow that turns red during an incident. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 transition-[background-color] duration-700"
        style={{
          backgroundImage: `radial-gradient(ellipse 45% 55% at 32% 55%, ${incident ? "hsl(var(--danger) / 0.14)" : "hsl(var(--primary) / 0.14)"}, transparent 70%), radial-gradient(hsl(var(--foreground) / 0.07) 1px, transparent 1.2px)`,
          backgroundSize: "100% 100%, 22px 22px",
        }}
      />

      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className={cn("inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-micro font-semibold uppercase tracking-[0.12em]", incident ? "border-danger/40 bg-danger-soft" : "border-primary/35 bg-accent-soft", tone)}>
            <span className={cn("size-1.5 rounded-full", incident ? "bg-danger" : "bg-primary", busy && "motion-safe:animate-pulse")} />
            {phase === "rollback" ? "Incident" : phase === "rolledback" ? "Recovered" : busy ? "Deploying" : "Healthy"}
          </span>
          <span className="hidden text-small text-muted-foreground sm:inline">main → production · eu-central-1</span>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(false)}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary py-2 pl-3 pr-4 text-[0.8rem] sm:text-sm font-semibold text-primary-foreground shadow-[0_8px_24px_-10px_hsl(var(--primary)/0.8)] transition-[filter,opacity,transform] duration-quick hover:brightness-110 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            <Icon name="play_arrow" size={18} />
            {phase === "idle" ? "Ship a change" : "Ship again"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(true)}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-background py-2 pl-3 pr-4 text-[0.8rem] sm:text-sm font-semibold text-foreground transition-[border-color,color,background-color,transform] duration-quick hover:border-danger/60 hover:bg-danger-soft hover:text-danger-text active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="warning" size={18} />
            <span className="sm:hidden">Bad change</span>
            <span className="hidden sm:inline">Ship a bad change</span>
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {/* The board */}
        <div className="relative">
          <div ref={boardRef} className="h-[20rem] w-full sm:h-[26rem] lg:h-full lg:min-h-[30rem]">
            {/* The 3D board's code (and three.js) loads as the section comes near, not with the page */}
            {boardNear && <PipelineSlot status={status} sim={sim} phase={phase} className="h-full w-full" />}
          </div>
          <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-micro font-semibold uppercase tracking-[0.14em] text-ink-3">
                {focus >= 0 ? `Stage ${focus + 1} of ${STAGES.length}` : "Waiting for a commit"}
              </p>
              <p className="truncate text-xl font-semibold tracking-tight">
                {focus >= 0 ? STAGES[focus].name : "Nothing in flight"}
                {focus >= 0 && <span className="font-normal text-muted-foreground"> · {STAGES[focus].tool}</span>}
              </p>
            </div>
            <div aria-hidden="true" className="hidden shrink-0 gap-1 sm:flex">
              {STAGES.map((s, i) => (
                <span
                  key={s.id}
                  className={cn(
                    "h-1.5 w-5 rounded-full transition-colors duration-300",
                    status[i] === "ok" ? "bg-primary" : status[i] === "run" ? "bg-primary/60 motion-safe:animate-pulse" : status[i] === "fail" ? "bg-danger" : status[i] === "rollback" ? "bg-warn" : "bg-border",
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Readout, stages and log */}
        <div className="flex min-w-0 flex-col gap-5 border-t border-border p-5 lg:border-l lg:border-t-0">
          <div>
            <p role="status" aria-live="polite" className={cn("text-lg font-semibold tracking-tight", phase === "idle" ? "text-foreground" : tone)}>
              {headline}
            </p>
            <p className="mt-1 text-small leading-relaxed text-muted-foreground">{sub}</p>
            <div className="mt-4 flex items-end gap-6">
              <div>
                <p className="font-mono text-[2.6rem] font-semibold leading-none tabular-nums tracking-tight">{clock(elapsed)}</p>
                <p className="mt-1.5 text-micro font-semibold uppercase tracking-[0.14em] text-ink-3">real pipeline time</p>
              </div>
              <div>
                <p className="font-mono text-[2.6rem] font-semibold leading-none tabular-nums tracking-tight text-foreground/85">
                  {done}
                  <span className="text-ink-3/60">/{STAGES.length}</span>
                </p>
                <p className="mt-1.5 text-micro font-semibold uppercase tracking-[0.14em] text-ink-3">gates passed</p>
              </div>
            </div>
          </div>

          <ol aria-label="Pipeline stages" className="grid grid-cols-2 gap-x-4 gap-y-1 border-y border-border py-3">
            {STAGES.map((s, i) => {
              const st = status[i];
              const ran = st === "ok" || st === "fail" || st === "rollback";
              return (
                <li key={s.id} className="flex min-w-0 items-center gap-2 py-0.5">
                  <StatusIcon s={st} />
                  <span className={cn("min-w-0 truncate text-small", st === "pending" || st === "skipped" ? "text-ink-3" : "font-medium text-foreground")}>{s.name}</span>
                  <span className="ml-auto shrink-0 font-mono text-micro tabular-nums text-ink-3">{ran ? clock(s.secs) : st === "skipped" ? "skip" : ""}</span>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-col">
            <p className="mb-2 flex items-center justify-between text-micro font-semibold uppercase tracking-[0.14em] text-ink-3">
              <span>deploy.log</span>
              <span className="font-mono normal-case tracking-normal">a1f3c9e</span>
            </p>
            <ol
              ref={logRef}
              aria-label="Deploy log"
              data-lenis-prevent
              className="h-44 overflow-y-auto rounded-xl border border-term-line bg-term p-3 font-mono text-[0.72rem] leading-relaxed [scrollbar-color:hsl(var(--term-line))_transparent] [scrollbar-width:thin] lg:h-52"
            >
              {lines.map((l, i) => (
                <li
                  key={i}
                  className={cn(
                    "animate-fade-in-up whitespace-pre-wrap break-words",
                    l.tone === "cmd" ? "text-term-fg" : l.tone === "ok" ? "text-term-accent" : l.tone === "bad" ? "text-term-error" : l.tone === "warn" ? "text-term-warn" : "text-term-fg-2",
                  )}
                >
                  {l.text}
                </li>
              ))}
              {busy && (
                <li aria-hidden="true" className="text-term-muted motion-safe:animate-pulse">
                  ▍
                </li>
              )}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusIcon({ s }: { s: StageStatus }) {
  const base = "flex size-4 shrink-0 items-center justify-center rounded-full";
  if (s === "run") return <span role="img" aria-label="running" className={cn(base, "border-2 border-primary border-t-transparent motion-safe:animate-spin")} />;
  if (s === "ok")
    return (
      <span role="img" aria-label="passed" className={cn(base, "bg-primary text-primary-foreground")}>
        <Icon name="check" size={12} />
      </span>
    );
  if (s === "fail")
    return (
      <span role="img" aria-label="failed" className={cn(base, "bg-danger text-white")}>
        <Icon name="close" size={12} />
      </span>
    );
  if (s === "rollback")
    return (
      <span role="img" aria-label="rolled back" className={cn(base, "bg-warn text-black")}>
        <Icon name="undo" size={12} />
      </span>
    );
  if (s === "skipped") return <span role="img" aria-label="skipped" className={cn(base, "border border-dashed border-input")} />;
  return <span role="img" aria-label="pending" className={cn(base, "border border-input")} />;
}
