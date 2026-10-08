"use client";

import { useId, useState } from "react";
import { Check } from "lucide-react";
import { usePlay } from "@/components/ui/play-card";
import { vars } from "@/components/projects/visual-kit";
import { pipelineColumns, pipelineTiming } from "@/lib/case-study-system";
import { cn } from "@/lib/utils";
import "./system.css";

export type PipelineStep = { stage: string; tool: string; detail: string };

// Static class names so Tailwind sees them (one row up to five steps, two rows beyond).
const COLS: Record<number, string> = {
  1: "sm:grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
  5: "sm:grid-cols-5",
};

/**
 * The Pipeline section: the delivery steps (`detail.pipeline`) as a track of numbered stops, each
 * with its stage and tool. In view (and on hover) a token runs along the track lighting each stop in
 * turn and lands a check on the last one; at rest the track shows the finished run. Each stop is a
 * button that opens its sentence in a panel under the track. Horizontal from `sm` (two rows past
 * five steps), vertical on phones.
 *
 * The animated parts are decoration layers next to each button, keyed by the play count so they
 * restart on every play; the buttons and panels never remount, so focus and the open step survive.
 */
export default function PipelineTrack({ steps }: { steps: PipelineStep[] }) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(null);
  const { ref, run, onPointerEnter } = usePlay<HTMLOListElement>(0.3);
  if (steps.length === 0) return null;

  const n = steps.length;
  const cols = pipelineColumns(n);
  const t = pipelineTiming(n);
  const play = run > 0 ? "true" : "false";

  return (
    <div data-slot="pipeline">
      <ol ref={ref} onPointerEnter={onPointerEnter} className={cn("grid grid-cols-1 gap-y-3 sm:gap-x-3 sm:gap-y-6", COLS[cols])}>
        {steps.map((s, i) => {
          const last = i === n - 1;
          const nextX = !last && (i + 1) % cols !== 0; // a connector to the right, on wide screens
          const nextY = !last; // a connector downwards, on phones
          const expanded = open === i;
          const travel = vars({ "--d": `${t.travel(i).delay}s`, "--t": `${t.travel(i).duration}s` });
          return (
            <li key={`${i}-${s.stage}`} className="relative">
              {/* The track: grey, with the finished (lit) run drawn over it. */}
              {nextY && <span aria-hidden="true" className="absolute left-[24px] top-[25px] h-[calc(100%+0.75rem)] w-0.5 rounded-full bg-border sm:hidden" />}
              {nextX && <span aria-hidden="true" className="absolute left-1/2 top-[24px] hidden h-0.5 w-[calc(100%+0.75rem)] rounded-full bg-border sm:block" />}
              <span key={`below-${run}`} aria-hidden="true" data-play={play} className="ph pointer-events-none absolute inset-0">
                {nextY && (
                  <>
                    <span style={travel} className="cx-pipe-fill-y absolute left-[24px] top-[25px] h-[calc(100%+0.75rem)] w-0.5 rounded-full bg-primary sm:hidden" />
                    <span style={travel} className="cx-pipe-tok cx-pipe-tok-y absolute left-[20px] top-[25px] h-[calc(100%+0.75rem)] w-2.5 sm:hidden">
                      <span className="absolute -top-[5px] left-0 size-2.5 rounded-full bg-primary ring-4 ring-primary/25" />
                    </span>
                  </>
                )}
                {nextX && (
                  <>
                    <span style={travel} className="cx-pipe-fill-x absolute left-1/2 top-[24px] hidden h-0.5 w-[calc(100%+0.75rem)] rounded-full bg-primary sm:block" />
                    <span style={travel} className="cx-pipe-tok cx-pipe-tok-x absolute left-1/2 top-[20px] hidden h-2.5 w-[calc(100%+0.75rem)] sm:block">
                      <span className="absolute -left-[5px] top-0 size-2.5 rounded-full bg-primary ring-4 ring-primary/25" />
                    </span>
                  </>
                )}
              </span>

              <button
                type="button"
                id={`${id}-step-${i}`}
                aria-expanded={expanded}
                aria-controls={`${id}-panel-${i}`}
                onClick={() => setOpen(expanded ? null : i)}
                className={cn(
                  "relative flex w-full min-w-0 items-start gap-3 rounded-xl border p-2 text-left transition-[border-color,background-color] duration-standard ease-enter focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:flex-col sm:items-center sm:gap-2 sm:text-center",
                  expanded ? "border-primary/50 bg-accent-soft/40" : "border-transparent motion-safe:[@media(hover:hover)]:hover:border-border",
                )}
              >
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-input bg-card font-mono text-caption font-semibold text-muted-foreground">
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5 sm:pt-0">
                  <span className="sr-only">Step {i + 1}: </span>
                  <span className="block text-small font-semibold leading-snug text-foreground">{s.stage}</span>
                  <span className="sr-only">, </span>
                  <span className="mt-1 inline-block max-w-full rounded-md bg-secondary px-1.5 py-0.5 font-mono text-micro text-muted-foreground [overflow-wrap:anywhere]">
                    {s.tool}
                  </span>
                </span>
              </button>

              {/* The stop lights up as the token reaches it; the last one gets the check. */}
              <span key={`above-${run}`} aria-hidden="true" data-play={play} className="ph pointer-events-none absolute inset-0">
                <span
                  style={vars({ "--d": `${t.lit(i)}s` })}
                  className="cx-pipe-ring absolute left-[9px] top-[9px] size-8 rounded-full ring-2 ring-primary/50 sm:left-1/2 sm:-ml-4"
                />
                <span
                  style={vars({ "--d": `${t.lit(i)}s` })}
                  className="cx-pipe-lit absolute left-[9px] top-[9px] grid size-8 place-items-center rounded-full bg-primary font-mono text-caption font-semibold text-primary-foreground shadow-e1 sm:left-1/2 sm:-ml-4"
                >
                  {i + 1}
                </span>
                {last && (
                  <span
                    style={vars({ "--d": `${t.check}s` })}
                    className="cx-pipe-check absolute left-[31px] top-[3px] grid size-[18px] place-items-center rounded-full bg-accent-soft text-accent-text ring-2 ring-card sm:left-1/2 sm:ml-[6px]"
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-3">
        {steps.map((s, i) => (
          <div
            key={`${i}-${s.stage}`}
            id={`${id}-panel-${i}`}
            role="region"
            aria-labelledby={`${id}-step-${i}`}
            hidden={open !== i}
            className="rounded-xl border border-border bg-card p-3.5 shadow-e1"
          >
            <p aria-hidden="true" className="mb-1 font-mono text-micro text-muted-foreground">
              {String(i + 1).padStart(2, "0")} · {s.stage}
            </p>
            <p className="text-small leading-relaxed text-foreground">{s.detail}</p>
          </div>
        ))}
        {open === null && <p className="text-center font-mono text-micro text-muted-foreground">Select a step for its detail</p>}
      </div>
    </div>
  );
}
