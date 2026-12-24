"use client";

/**
 * Deployment pipeline: the ordered stages of a run, each with a status, a duration, a log that opens
 * and an optional Retry. Display only: the page owns the data and decides what Retry does.
 *
 * After "Deployment Pipeline" by @rmahammad (21st.dev), redrawn for this site: its props are the
 * same, the look is ink on paper, and CSS does the motion, so it adds no animation library.
 */

import { useId, useState } from "react";
import { Check, ChevronDown, Circle, CircleSlash, LoaderCircle, RotateCcw, SkipForward, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StageStatus = "queued" | "running" | "passed" | "failed" | "cancelled" | "skipped";
export type Stage = {
  /** unique within the pipeline */
  id: string;
  name: string;
  status: StageStatus;
  durationMs?: number;
  /** what the stage printed, shown when it is opened */
  logs?: string[];
};
export type DeploymentPipelineProps = {
  stages: Stage[];
  /** called with a stage's id; Retry shows only when this is given */
  onRetry?: (stageId: string) => void;
  defaultExpandedId?: string;
  label?: string;
  /** say changes aloud: for a run that moves while it is watched */
  live?: boolean;
  className?: string;
};

const STATUS: Record<StageStatus, { label: string; icon: LucideIcon; node: string; retry?: boolean }> = {
  queued: { label: "Queued", icon: Circle, node: "bg-paper text-ink-2 border-dashed" },
  running: { label: "Running", icon: LoaderCircle, node: "bg-flood text-flood-ink" },
  passed: { label: "Passed", icon: Check, node: "bg-ink text-paper" },
  failed: { label: "Failed", icon: X, node: "bg-accent text-accent-ink", retry: true },
  cancelled: { label: "Cancelled", icon: CircleSlash, node: "bg-panel text-ink", retry: true },
  skipped: { label: "Skipped", icon: SkipForward, node: "bg-paper text-ink-2 border-dashed" },
};

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return s % 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s / 60}m`;
}

/** The run in one sentence, for the live region. */
export function summarize(stages: Stage[]): string {
  const done = stages.filter((s) => s.status === "passed").length;
  const bad = stages.find((s) => s.status === "failed" || s.status === "cancelled");
  if (bad) return `Stopped at ${bad.name}: ${STATUS[bad.status].label.toLowerCase()}.`;
  const running = stages.find((s) => s.status === "running");
  if (running) return `Running ${running.name}, ${done} of ${stages.length} done.`;
  return done === stages.length ? `All ${done} stages passed.` : `${done} of ${stages.length} stages done.`;
}

export function DeploymentPipeline({ stages, onRetry, defaultExpandedId, label = "Deployment pipeline", live, className }: DeploymentPipelineProps) {
  const id = useId();
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(defaultExpandedId ? [defaultExpandedId] : []));
  const toggle = (s: string) =>
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(s)) next.add(s);
      return next;
    });

  return (
    <div role="group" aria-label={label} className={className}>
      <ol>
        {stages.map((s, i) => {
          const look = STATUS[s.status];
          const Icon = look.icon;
          const last = i === stages.length - 1;
          const shown = open.has(s.id);
          const logs = s.logs?.length ? s.logs : null;
          return (
            <li key={s.id} className="flex gap-4">
              <div className="flex w-8 shrink-0 flex-col items-center">
                <span className={cn("grid size-8 place-items-center rounded-full border-2 border-frame transition-colors duration-300", look.node)}>
                  <Icon aria-hidden className={cn("size-4", s.status === "running" && "animate-spin motion-reduce:animate-none")} strokeWidth={2.6} />
                </span>
                {/* the line to the next stage is inked in once this one has passed */}
                {!last && (
                  <span aria-hidden className="relative w-[3px] flex-1 bg-frame/20">
                    <span
                      className={cn(
                        "absolute inset-0 origin-top bg-frame transition-transform duration-500 motion-reduce:transition-none",
                        s.status === "passed" ? "scale-y-100" : "scale-y-0",
                      )}
                    />
                  </span>
                )}
              </div>
              <div className={cn("min-w-0 flex-1", !last && "pb-5")}>
                <div className="flex min-h-8 flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-semibold">{s.name}</span>
                  <span className={cn("text-sm", s.status === "failed" ? "font-semibold text-accent" : "text-ink-2")}>
                    {look.label}
                    {s.durationMs !== undefined && <span className="tabular-nums"> in {formatDuration(s.durationMs)}</span>}
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    {look.retry && onRetry && (
                      <button
                        type="button"
                        onClick={() => onRetry(s.id)}
                        className="press inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-frame bg-paper px-3 text-sm font-semibold hover:bg-panel"
                      >
                        <RotateCcw aria-hidden className="size-3.5" /> Retry<span className="sr-only"> {s.name}</span>
                      </button>
                    )}
                    {logs && (
                      <button
                        type="button"
                        onClick={() => toggle(s.id)}
                        aria-expanded={shown}
                        aria-controls={`${id}-${s.id}`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-sm font-medium text-ink-2 hover:text-ink"
                      >
                        {shown ? "Hide log" : "Log"}
                        <span className="sr-only"> of {s.name}</span>
                        <ChevronDown aria-hidden className={cn("size-4 transition-transform", shown && "rotate-180")} />
                      </button>
                    )}
                  </span>
                </div>
                {logs && (
                  <div
                    id={`${id}-${s.id}`}
                    hidden={!shown}
                    className="mt-2 border-2 border-frame bg-term px-3.5 py-3 font-mono text-xs leading-relaxed text-term-fg"
                  >
                    {logs.map((line, n) => (
                      <p key={n} className={cn("whitespace-pre-wrap break-words", line.startsWith("$") && "text-term-accent")}>
                        {line}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {live && (
        <p className="sr-only" role="status">
          {summarize(stages)}
        </p>
      )}
    </div>
  );
}

export default DeploymentPipeline;
