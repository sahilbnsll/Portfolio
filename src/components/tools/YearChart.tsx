"use client";

import { useState } from "react";
import { money, PHASE_START, year, type Estimate } from "@/lib/savings";
import { cn } from "@/lib/utils";

/** Twelve months of the bill: what is still paid, and what the plan takes off, as its steps land. */
export default function YearChart({ estimate: e }: { estimate: Estimate }) {
  const [at, setAt] = useState<number | null>(null);
  const months = year(e);
  if (e.bill <= 0) return null;
  const shown = at === null ? null : months[at];
  const total = months.reduce((s, m) => s + m.saved, 0);

  return (
    <figure>
      <figcaption className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h3 className="display text-2xl">Your next twelve bills</h3>
        <ul className="flex gap-5 text-sm">
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-3 bg-ink" /> Still pay
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-3 border-2 border-frame bg-accent" /> Saved
          </li>
        </ul>
      </figcaption>
      <p className="mt-2 min-h-[3em] text-sm text-ink-2 sm:min-h-[1.5em]">
        {shown ? (
          <>
            <strong className="font-semibold text-ink">Month {shown.month}:</strong> pay about {money(shown.bill)}, save about {money(shown.saved)}.
          </>
        ) : (
          <>About {money(total)} less over the year, counting each step from the month it can be finished.</>
        )}
      </p>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3" onPointerLeave={() => setAt(null)}>
        <div aria-hidden className="flex h-48 flex-col justify-between text-right font-mono text-[0.7rem] leading-none text-ink-2">
          <span>{money(e.bill)}</span>
          <span>{money(e.bill / 2)}</span>
          <span>$0</span>
        </div>
        <div aria-hidden className="relative grid h-48 grid-cols-12 border-b-2 border-frame">
          <span className="absolute inset-x-0 top-0 border-t border-line" />
          <span className="absolute inset-x-0 top-1/2 border-t border-line" />
          {months.map((m, i) => (
            <div
              key={m.month}
              onPointerEnter={() => setAt(i)}
              onPointerDown={() => setAt(i)}
              className={cn("relative flex flex-col items-center justify-end transition-opacity", at !== null && at !== i && "opacity-45")}
            >
              <span
                className="w-[62%] max-w-6 border-2 border-b-0 border-frame bg-accent transition-[height] duration-300 motion-reduce:transition-none"
                style={{ height: `${(m.saved / e.bill) * 100}%`, visibility: m.saved > 0 ? "visible" : "hidden" }}
              />
              <span
                className="w-[62%] max-w-6 bg-ink transition-[height] duration-300 motion-reduce:transition-none"
                style={{ height: `${(m.bill / e.bill) * 100}%` }}
              />
            </div>
          ))}
        </div>
        <span />
        <div aria-hidden className="mt-1.5 grid grid-cols-12 text-center font-mono text-[0.7rem] text-ink-2">
          {months.map((m) => (
            <span key={m.month}>{m.month}</span>
          ))}
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer py-1 font-semibold underline decoration-2 underline-offset-4 hover:text-accent">
          See the numbers
        </summary>
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="The next twelve months, table">
          <table className="w-full max-w-md text-left tabular-nums">
            <thead className="border-b-2 border-frame">
              <tr>
                <th scope="col" className="py-1.5 pr-4 font-semibold">
                  Month
                </th>
                <th scope="col" className="py-1.5 pr-4 font-semibold">
                  Bill, about
                </th>
                <th scope="col" className="py-1.5 font-semibold">
                  Saved, low to high
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {months.map((m) => (
                <tr key={m.month}>
                  <th scope="row" className="py-1.5 pr-4 font-normal">
                    {m.month}
                  </th>
                  <td className="py-1.5 pr-4">{money(m.bill)}</td>
                  <td className="py-1.5">
                    {money(m.low)}–{money(m.high)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-ink-2">
          Steps for this week count from month {PHASE_START.week}, this month from month {PHASE_START.month} and this quarter from month{" "}
          {PHASE_START.quarter}. Finished steps count from the start.
        </p>
      </details>
    </figure>
  );
}
