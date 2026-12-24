"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import Figure from "./Figure";

// the numbers in the essay
const MAX = 2000;
const POOL = 30;
const SIDECAR = 10;
const TOP = 3000;

/** For the HPA essay: add pods until the database has no connections left, then put a pooler in front. */
export default function ConnectionTax() {
  const id = useId();
  const [pods, setPods] = useState(20);
  const [pooled, setPooled] = useState(false);
  const wants = pods * (pooled ? SIDECAR : POOL);
  const served = Math.min(pods, Math.floor(MAX / (pooled ? SIDECAR : POOL)));
  const failing = pods - served;
  return (
    <Figure
      title="Add pods until it breaks"
      note={`The essay's numbers: max_connections = ${MAX.toLocaleString("en-US")}, ${POOL} connections a pod, and ${SIDECAR} a pod through PgBouncer.`}
    >
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor={`${id}-pods`} className="flex items-baseline justify-between font-semibold">
            Pods <output className="display text-4xl tabular-nums">{pods}</output>
          </label>
          <input
            id={`${id}-pods`}
            type="range"
            min={1}
            max={100}
            value={pods}
            onChange={(e) => setPods(Number(e.target.value))}
            className="mt-2 w-full"
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" checked={pooled} onChange={(e) => setPooled(e.target.checked)} /> PgBouncer in front
        </label>
      </div>

      <div aria-hidden className="mt-6 grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1 sm:gap-1.5">
        {Array.from({ length: 100 }, (_, i) => (
          <span
            key={i}
            className={cn("aspect-square border-2", i < served ? "border-frame bg-ink" : i < pods ? "border-accent bg-accent" : "border-frame/20")}
          />
        ))}
      </div>

      <div className="mt-7">
        <div aria-hidden className="relative h-7 border-2 border-frame">
          <span
            className={cn("absolute inset-y-0 left-0 w-full origin-left transition-transform duration-200", failing ? "bg-accent" : "bg-ink")}
            style={{ transform: `scaleX(${wants / TOP})` }}
          />
          <span className="absolute -inset-y-2 w-[3px] bg-frame outline outline-2 outline-paper" style={{ left: `${(MAX / TOP) * 100}%` }} />
        </div>
        <p className="mt-3 flex flex-wrap justify-between gap-x-6 text-sm">
          <span>
            <strong className="font-semibold tabular-nums">{wants.toLocaleString("en-US")}</strong> connections wanted
          </span>
          <span className="text-ink-2">the database stops at {MAX.toLocaleString("en-US")}</span>
        </p>
      </div>
      <p role="status" className={cn("mt-4 text-lg font-semibold", failing > 0 && "text-accent")}>
        {failing > 0
          ? `${failing} ${failing === 1 ? "pod" : "pods"} can't connect, and keep retrying.`
          : pooled && pods > 66
            ? "Every pod connects. Without the pooler, this was an outage."
            : "Every pod connects."}
      </p>
    </Figure>
  );
}
