"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ArrowRight, Check, Loader2, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Walkthroughs for every case study, built only from what the case study already says
 * (detail.architecture and detail.pipeline in data/projects.json). The merchant platform has its
 * own, richer pair in SystemWalkthrough.tsx.
 */

type Step = { title: string; component: string; detail: string };

/**
 * Step through the architecture one part at a time: tabs with arrow-key movement. Every panel is
 * in the page (inactive ones hidden), so search engines, find-in-page and print still see it all.
 */
export function ArchitectureWalk({
  steps,
  name,
}: {
  steps: Step[];
  name: string;
}) {
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent) => {
    const n = steps.length;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (at + 1) % n
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (at - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    setAt(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="case-walk">
      <div
        role="tablist"
        aria-label={`Parts of ${name}`}
        onKeyDown={onKey}
        className="flex flex-wrap items-center gap-y-2"
      >
        {steps.map((s, i) => (
          <div key={s.title} className="flex items-center">
            <button
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`part-${i}`}
              aria-selected={i === at}
              aria-controls={`part-panel-${i}`}
              tabIndex={i === at ? 0 : -1}
              onClick={() => setAt(i)}
              className={cn(
                "min-h-10 border-2 border-frame px-2.5 py-1.5 font-mono text-[0.7rem] font-semibold uppercase tracking-[0.08em] transition-colors",
                i === at
                  ? "bg-ink text-paper shadow-[2px_2px_0_rgb(var(--accent))] dark:bg-accent dark:text-accent-ink dark:shadow-[2px_2px_0_rgb(var(--shade))]"
                  : "bg-paper text-ink-2 hover:text-ink",
              )}
            >
              <span className={i === at ? undefined : "text-accent"}>
                {String(i + 1).padStart(2, "0")}
              </span>{" "}
              {s.title}
            </button>
            {i < steps.length - 1 && (
              <ArrowRight
                aria-hidden
                className="mx-1 size-4 shrink-0 text-ink-3"
              />
            )}
          </div>
        ))}
      </div>

      {steps.map((s, i) => (
        <div
          key={s.title}
          id={`part-panel-${i}`}
          role="tabpanel"
          aria-labelledby={`part-${i}`}
          hidden={i !== at}
          className={cn("case-walk-panel comic-panel mt-5 gap-6 rounded-md bg-paper p-5 sm:p-7 md:grid-cols-[1fr_9rem]", i === at ? "grid" : "hidden")}
        >
          <div className="min-w-0">
            <p className="font-mono text-xs text-accent">{s.component}</p>
            <h3 className="display mt-1 text-2xl leading-tight">{s.title}</h3>
            <p className="mt-4 max-w-2xl leading-relaxed text-ink-2">
              {s.detail}
            </p>
          </div>
          <p
            aria-hidden
            className="hidden flex-col items-end justify-between md:flex"
          >
            <span className="display text-6xl leading-none text-accent">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="flex gap-1.5">
              {steps.map((_, j) => (
                <span
                  key={j}
                  className={cn(
                    "size-2.5 border-2 border-frame",
                    j <= i ? "bg-accent" : "bg-paper",
                  )}
                />
              ))}
            </span>
          </p>
        </div>
      ))}
      <p className="mt-3 text-xs text-ink-2">
        Part {at + 1} of {steps.length}. Use the arrow keys to move along.
      </p>
    </div>
  );
}

type Stage = { stage: string; tool: string; detail: string };
type StageState = "waiting" | "running" | "done" | "failed" | "skipped";

/**
 * Run a change through the case study's delivery pipeline, one stage after another (compressed to
 * well under a second each). "Fail a check" stops it at the last stage before the final one, to show
 * that nothing after a failed gate runs. Instant under reduced motion.
 */
export function PipelineRun({
  stages,
  name,
}: {
  stages: Stage[];
  name: string;
}) {
  const [states, setStates] = useState<StageState[]>(() =>
    stages.map(() => "waiting"),
  );
  const [failCheck, setFailCheck] = useState(false);
  const [running, setRunning] = useState(false);
  const timers = useRef<number[]>([]);
  const failAt = Math.max(0, stages.length - 2);

  useEffect(
    () => () => timers.current.forEach((t) => window.clearTimeout(t)),
    [],
  );

  const run = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const step = reduce ? 0 : 600;
    const fail = failCheck ? failAt : -1;
    setRunning(true);
    setStates(stages.map(() => "waiting"));
    stages.forEach((_, i) => {
      if (fail >= 0 && i > fail) return;
      timers.current.push(
        window.setTimeout(
          () => setStates((s) => s.map((v, j) => (j === i ? "running" : v))),
          i * step,
        ),
        window.setTimeout(
          () => {
            setStates((s) =>
              s.map((v, j) =>
                j === i
                  ? i === fail
                    ? "failed"
                    : "done"
                  : j > i && i === fail
                    ? "skipped"
                    : v,
              ),
            );
            if (i === fail || i === stages.length - 1) setRunning(false);
          },
          i * step + step * 0.85,
        ),
      );
    });
  };

  const failed = states.includes("failed");
  const finished = states[states.length - 1] === "done";
  const idle = states.every((s) => s === "waiting");

  return (
    <div className="comic-panel overflow-hidden rounded-md bg-term font-mono text-[0.82rem] text-term-fg">
      <div className="flex flex-wrap items-center gap-3 border-b border-term-line bg-term-chrome px-4 py-2.5">
        <span aria-hidden className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span aria-hidden className="size-2.5 rounded-full bg-[#febc2e]" />
        <span aria-hidden className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-1 text-xs text-term-muted">pipeline: {name}</span>
        <label className="ml-auto inline-flex min-h-10 cursor-pointer items-center gap-2 text-xs text-term-muted">
          <input
            type="checkbox"
            checked={failCheck}
            disabled={running}
            onChange={(e) => setFailCheck(e.target.checked)}
            className="size-4 accent-[rgb(var(--accent))]"
          />
          Fail a check
        </label>
        <button
          type="button"
          onClick={run}
          disabled={running}
          className="inline-flex min-h-10 items-center gap-2 border-2 border-term-accent px-3 text-xs font-semibold uppercase tracking-[0.1em] text-term-accent transition-colors hover:bg-term-accent hover:text-term disabled:opacity-60"
        >
          {idle ? (
            "Run the pipeline"
          ) : (
            <>
              <RotateCcw className="size-3.5" aria-hidden /> Run again
            </>
          )}
        </button>
      </div>
      <ol className="space-y-3 p-5">
        {stages.map((s, i) => {
          const st = states[i];
          return (
            <li key={s.stage} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
              <span className="flex items-center gap-2">
                <StageIcon state={st} />
                <span className="text-term-muted">
                  [{i + 1}/{stages.length}]
                </span>
                <span
                  className={cn(
                    st === "skipped" && "text-term-muted line-through",
                  )}
                >
                  {s.stage}
                </span>
                <span className="sr-only">: {st}</span>
              </span>
              <span
                className={cn(
                  "text-term-fg-2",
                  st === "skipped" && "text-term-muted",
                  st === "failed" && "text-[#ff8a80]",
                )}
              >
                <span
                  className={st === "failed" ? undefined : "text-term-info"}
                >
                  {s.tool}
                </span>{" "}
                — {s.detail}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="border-t border-term-line px-5 py-3 text-xs" role="status">
        {failed ? (
          <span className="text-[#ff8a80]">
            Stopped at “{stages[failAt].stage}”. Nothing after it ran.
          </span>
        ) : finished ? (
          <span className="text-term-accent">
            All {stages.length} stages passed.
          </span>
        ) : running ? (
          <span className="text-term-muted">Running…</span>
        ) : (
          <span className="text-term-muted">
            Press “Run the pipeline”. Tick “Fail a check” to see a gate stop it.
          </span>
        )}
      </p>
    </div>
  );
}

function StageIcon({ state }: { state: StageState }) {
  if (state === "done")
    return <Check aria-hidden className="size-4 shrink-0 text-term-accent" />;
  if (state === "failed")
    return <X aria-hidden className="size-4 shrink-0 text-[#ff8a80]" />;
  if (state === "running")
    return (
      <Loader2
        aria-hidden
        className="size-4 shrink-0 text-term-accent motion-safe:animate-spin"
      />
    );
  return (
    <span
      aria-hidden
      className="inline-block size-4 shrink-0 text-center text-term-muted"
    >
      ·
    </span>
  );
}
