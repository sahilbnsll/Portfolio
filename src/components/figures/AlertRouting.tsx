"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import Figure from "./Figure";

/** A made-up day of alerts: the hour each fired, and whether it needed a person at once. */
const DAY = [
  0.4, 1.1, 1.3, 2.6, 3.2, 3.3, 4.8, 5.5, 6.1, 6.2, 7.4, 8.0, 8.7, 9.1, 9.2, 9.9, 10.4, 11.3, 11.8, 12.5, 13.1, 13.2, 14.0, 14.9, 15.3, 15.4, 16.2,
  17.0, 17.7, 18.3, 18.8, 19.6, 20.1, 20.9, 21.4, 22.2, 22.3, 23.5,
];
const CRITICAL = new Set([3.2, 15.4, 20.9]);
const NIGHT = DAY.filter((h) => h < 7).length;

/** For the observability essay: the same alerts, before and after routing by severity. */
export default function AlertRouting() {
  const [split, setSplit] = useState(false);
  const lane = (name: string, hours: number[], quiet = false) => (
    <div>
      <p className="flex justify-between text-sm font-semibold">
        {name} <span className="tabular-nums">{hours.length}</span>
      </p>
      <div aria-hidden className="relative mt-1.5 h-14 border-2 border-frame bg-panel">
        <span className="absolute inset-y-0 left-0 bg-ink/10" style={{ width: `${(7 / 24) * 100}%` }} />
        {hours.map((h, i) => (
          <span
            key={h}
            className={cn("absolute size-3 -translate-x-1/2 border-2 border-frame", CRITICAL.has(h) ? "bg-accent" : quiet ? "bg-paper" : "bg-ink")}
            style={{ left: `${(h / 24) * 100}%`, top: `${18 + (i % 3) * 27}%` }}
          />
        ))}
      </div>
    </div>
  );
  return (
    <Figure title="One day of alerts, two ways" note="A made-up day: 38 alerts, 3 of them critical. The shaded part is midnight to 7 am.">
      <div role="group" aria-label="Routing" className="flex w-fit border-2 border-frame">
        {[
          [false, "One channel"],
          [true, "Split by severity"],
        ].map(([v, name]) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={split === v}
            onClick={() => setSplit(v as boolean)}
            className={cn("min-h-11 px-4 text-sm font-semibold", split === v ? "bg-ink text-paper" : "hover:bg-panel")}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="mt-6 min-h-[11.5rem] space-y-5">
        {split ? (
          <>
            {lane(
              "Wakes the person on call",
              DAY.filter((h) => CRITICAL.has(h)),
            )}
            {lane(
              "Waits in chat until morning",
              DAY.filter((h) => !CRITICAL.has(h)),
              true,
            )}
          </>
        ) : (
          lane("Everyone's channel", DAY)
        )}
      </div>
      <p role="status" className="mt-4 text-lg font-semibold">
        {split ? "One alert that night, and it was the real one." : `${NIGHT} alerts before 7 am. One of them mattered.`}
      </p>
    </Figure>
  );
}
