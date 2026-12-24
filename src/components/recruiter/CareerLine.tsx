"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { Role } from "@/lib/recruiter";
import { cn } from "@/lib/utils";

/**
 * The career drawn to scale, a month as wide as any other: jobs on the top line, freelance work under
 * it. Opening a role in the list inks its stretch of the line, and the line opens the roles.
 */
export default function CareerLine({ roles, from, to }: { roles: Role[]; from: number; to: number }) {
  const [open, setOpen] = useState(0);
  const years = [];
  for (let y = Math.ceil(from / 12); y * 12 < to; y++) years.push(y);
  // a job that starts in the last month of the one before it is drawn from the month after
  const starts = roles.map((r) => (roles.some((o) => o !== r && o.freelance === r.freelance && o.from < r.from && o.to >= r.from) ? r.from + 1 : r.from));
  // freelance names hang under the line; one that follows straight on hangs a row lower
  const low = roles.map((r) => r.freelance && roles.some((o) => o !== r && o.freelance && o.from < r.from && o.to >= r.from - 1));
  const left = (m: number) => `${((m - from) / (to - from)) * 100}%`;
  return (
    <div>
      <div aria-hidden className="relative mb-10 hidden h-44 md:block">
        {years.map((y) => (
          <span key={y} className="absolute bottom-0 top-0 border-l-2 border-dashed border-frame/25 pl-2 text-sm font-semibold text-ink-2" style={{ left: left(y * 12) }}>
            {y}
          </span>
        ))}
        {roles.map((r, i) => (
          <button
            key={r.company + r.start}
            type="button"
            tabIndex={-1}
            onClick={() => setOpen(i)}
            title={`${r.company}, ${r.length}`}
            style={{ left: left(starts[i]), width: `calc(${((r.to - starts[i] + 1) / (to - from)) * 100}% - 3px)` }}
            className={cn(
              "absolute whitespace-nowrap border-2 border-frame text-left font-bold transition-[background-color,transform] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none",
              r.freelance ? "top-[5.75rem] h-6 text-xs" : "top-9 h-12 px-1.5 text-xs lg:px-2 lg:text-[0.8125rem]",
              open === i ? "bg-accent text-accent-ink" : r.freelance ? "bg-panel" : "bg-paper",
            )}
          >
            {r.freelance ? (
              <>
                {low[i] && <span className="absolute right-1 top-full h-7 border-r-2 border-frame/40" />}
                <span className={cn("absolute right-0 bg-paper font-semibold", low[i] ? "top-[calc(100%+1.85rem)]" : "top-[calc(100%+0.35rem)]", open === i ? "text-accent" : "text-ink")}>
                  {r.short}
                </span>
              </>
            ) : r.to - r.from >= 4 ? (
              r.short.split(" ")[0]
            ) : (
              <span className={cn("absolute left-full top-1/2 ml-2 -translate-y-1/2", open === i ? "text-accent" : "text-ink")}>{r.short}</span>
            )}
          </button>
        ))}
        <span className="absolute inset-x-0 top-[5.4rem] h-[3px] bg-frame" />
      </div>
      <ol className="border-t-2 border-frame">
        {roles.map((r, i) => {
          const on = open === i;
          return (
            <li key={r.company + r.start} className="border-b-2 border-frame/15">
              <h3>
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={`role-${i}`}
                  onClick={() => setOpen(on ? -1 : i)}
                  className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-0.5 py-4 text-left sm:grid-cols-[13rem_minmax(0,1fr)_auto]"
                >
                  <span className="text-sm text-ink-2 max-sm:order-3 max-sm:col-span-2">
                    {r.start === r.end ? r.start : `${r.start} to ${r.end}`}
                    <span className="font-semibold text-ink sm:block"><span className="sm:hidden">, </span>{r.length}</span>
                  </span>
                  <span className="text-lg font-bold leading-snug group-hover:text-accent">
                    {r.company}
                    <span className="block text-base font-normal text-ink-2">{r.title}</span>
                  </span>
                  <Plus aria-hidden className={cn("size-5 shrink-0 transition-transform duration-200 motion-reduce:transition-none", on && "rotate-45")} />
                </button>
              </h3>
              <div id={`role-${i}`} hidden={!on} className="rv-open pb-6 sm:pl-[14.5rem]">
                <ul className="max-w-prose space-y-2 leading-relaxed">
                  {r.did.map((d) => (
                    <li key={d} className="relative pl-5 before:absolute before:left-0 before:top-[0.6em] before:size-2 before:rotate-45 before:bg-accent">
                      {d}
                    </li>
                  ))}
                </ul>
                {r.tools.length > 0 && <p className="mt-3 text-sm text-ink-2">With {r.tools.join(", ")}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
