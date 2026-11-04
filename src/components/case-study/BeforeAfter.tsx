"use client";

import { Check, X } from "lucide-react";
import { usePlay } from "@/components/ui/play-card";
import { vars } from "@/components/projects/visual-kit";
import { cn } from "@/lib/utils";
import "./summary.css";

export type BeforeAfterRow = { label: string; before: string; after: string };

/**
 * `detail.beforeAfter` as one card per row: its label on top, then two lanes. The "before" lane
 * (danger tone, X) dims to a struck-through grey as the accent "after" lane slides in with a check,
 * once, when the card scrolls into view. Both texts are the information, so both stay in the
 * finished picture, as real text ("Before:" / "After:" for screen readers); only the tints, icons
 * and flash are decorative. Rests on the finished picture (server render, reduced motion).
 */

function Row({ row }: { row: BeforeAfterRow }) {
  // Plays once: the lanes carry text, so they are not remounted for hover replays.
  const { ref, run } = usePlay<HTMLLIElement>(0.5);
  return (
    <li ref={ref} data-tilt="3" className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-4 shadow-e1">
      <h3 className="text-ui font-semibold leading-snug text-foreground">{row.label}</h3>
      <div data-play={run > 0 ? "true" : "false"} className="ph mt-3 flex flex-1 flex-col gap-2">
        <p className="relative isolate flex items-start gap-2.5 rounded-lg border border-border bg-secondary px-3 py-2 text-small leading-snug text-muted-foreground">
          {/* The danger tint the lane starts with, fading to grey: the "before" dims. */}
          <span
            aria-hidden="true"
            style={vars({ "--d": "0.55s" })}
            className="cs-dimout absolute -inset-px -z-10 rounded-[inherit] border border-danger/30 bg-danger-soft"
          />
          <span
            aria-hidden="true"
            style={vars({ "--d": "0.15s" })}
            className="cs-pop mt-px grid size-5 shrink-0 place-items-center rounded-full bg-danger-soft text-danger-text"
          >
            <X className="size-3" strokeWidth={3} />
          </span>
          <span className="min-w-0 break-words line-through decoration-danger-text/50">
            <span className="sr-only">Before: </span>
            {row.before}
          </span>
        </p>
        <p
          style={vars({ "--d": "0.85s" })}
          className="cs-slide relative flex items-start gap-2.5 rounded-lg border border-primary/30 bg-accent-soft px-3 py-2 text-small font-medium leading-snug text-foreground"
        >
          <span
            aria-hidden="true"
            style={vars({ "--d": "1.35s" })}
            className="cs-flash pointer-events-none absolute -inset-px rounded-[inherit] ring-2 ring-primary/50"
          />
          <span
            aria-hidden="true"
            style={vars({ "--d": "1.25s" })}
            className="cs-pop mt-px grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            <Check className="size-3" strokeWidth={3} />
          </span>
          <span className="min-w-0 break-words">
            <span className="sr-only">After: </span>
            {row.after}
          </span>
        </p>
      </div>
    </li>
  );
}

export default function BeforeAfter({ rows }: { rows: BeforeAfterRow[] }) {
  const list = rows.filter((r) => r.before.trim() || r.after.trim());
  if (list.length === 0) return null;
  return (
    <ul data-slot="before-after" className={cn("grid gap-3", list.length > 1 && "sm:grid-cols-2")}>
      {list.map((row, i) => (
        <Row key={`${i}-${row.label}`} row={row} />
      ))}
    </ul>
  );
}
