"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { range, type Lever, type RegionId, type Status } from "@/lib/savings";
import { PLAYBOOK } from "@/lib/savings-playbook";
import { cn } from "@/lib/utils";
import { Code } from "./CopyButton";

const BASIS = { measured: "Counted", part: "Partly counted", assumed: "Assumed" } as const;

/** One step of the plan: what it saves, a tick for when it's done, and how to do it underneath. */
export default function PlanStep({ lever: l, top, region, onStatus }: { lever: Lever; top: number; region: RegionId; onStatus: (s?: Status) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const play = PLAYBOOK[l.id];
  const local = (code: string) => code.replaceAll("us-east-1", region);
  const skipped = l.status === "skip";
  const done = l.status === "done";
  const nothing = !skipped && l.high < 0.5;

  return (
    <li className="py-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5">
        <input
          id={`${id}-done`}
          type="checkbox"
          checked={done}
          disabled={skipped || nothing}
          onChange={(e) => onStatus(e.target.checked ? "done" : undefined)}
          aria-label={`${l.label}: done`}
          className="mt-1"
        />
        <div className={cn("grid min-w-0 gap-x-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]", !skipped && "lg:grid-rows-[auto_1fr]")}>
          <div className="lg:col-start-1">
            <h4 className={cn("text-lg font-semibold leading-snug", (skipped || done) && "text-ink-2", done && "line-through decoration-2")}>
              {l.label}
            </h4>
            {!skipped && <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-ink-2">{l.what}</p>}
          </div>
          <div className="mt-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0.5">
            <p className="font-mono text-sm font-semibold tabular-nums lg:text-base">
              {skipped ? "Left out" : nothing ? "Nothing counted" : `${range(l.low, l.high)} a month`}
            </p>
            {!skipped && (
              <>
                {!nothing && (
                  <span aria-hidden className="mt-2 block h-2.5 border-2 border-frame bg-paper">
                    {/* solid to the low end, then lighter to the high end */}
                    <span className="relative block h-full">
                      <span
                        className="absolute inset-y-0 left-0 bg-accent/45 transition-[width] duration-300 motion-reduce:transition-none"
                        style={{ width: `${(l.high / top) * 100}%` }}
                      />
                      <span
                        className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-300 motion-reduce:transition-none"
                        style={{ width: `${(l.low / top) * 100}%` }}
                      />
                    </span>
                  </span>
                )}
                <p className="mt-2.5 text-xs leading-relaxed text-ink-2">
                  {!nothing && <strong className={cn("font-semibold", l.basis === "assumed" ? "text-ink" : "text-accent")}>{BASIS[l.basis]}:</strong>}{" "}
                  {l.assumption}
                  {l.capped && " That is more than its line of the bill, so it was cut to fit. Check the line."}
                </p>
              </>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-6 lg:col-start-1">
            {!skipped && (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`${id}-how`}
                onClick={() => setOpen((o) => !o)}
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold hover:text-accent"
              >
                How to do it
                <span className="sr-only">: {l.label}</span>
                <ChevronDown
                  aria-hidden
                  className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}
                />
              </button>
            )}
            <button
              type="button"
              onClick={() => onStatus(skipped ? undefined : "skip")}
              className="inline-flex min-h-10 items-center text-sm text-ink-2 underline decoration-1 underline-offset-4 hover:text-ink"
            >
              {skipped ? "Put it back" : "Already in place"}
              <span className="sr-only">: {l.label}</span>
            </button>
          </div>
        </div>
      </div>

      <div id={`${id}-how`} hidden={!open || skipped} className="plan-how mt-3 space-y-5 border-2 border-frame bg-panel p-4 sm:ml-[2.125rem] sm:p-5">
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div className="flex gap-2">
            <dt className="text-ink-2">Takes</dt>
            <dd className="font-semibold">{l.effort}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-ink-2">Risk</dt>
            <dd className="font-semibold">{l.risk}</dd>
          </div>
        </dl>
        <ol className="max-w-[62ch] list-decimal space-y-1.5 pl-5 text-sm leading-relaxed marker:font-mono marker:font-semibold marker:text-accent">
          {play.steps.map((s) => (
            <li key={s} className="pl-1">
              {s}
            </li>
          ))}
        </ol>
        <Code title={l.id === "rightsizing" ? "Ask Compute Optimizer" : "Find it (read-only)"} code={local(play.find)} />
        {play.fix && <Code title={play.fix.label} code={local(play.fix.code)} />}
        <p className="max-w-[62ch] text-sm leading-relaxed">
          <strong className="font-semibold">Watch out.</strong> {play.watch}
        </p>
      </div>
    </li>
  );
}
