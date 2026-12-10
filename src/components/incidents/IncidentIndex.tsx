"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Incident } from "@/lib/incidents";
import { severityRank } from "@/lib/incidents";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: 0, label: "All" },
  { id: 1, label: "P1" },
  { id: 2, label: "P2" },
  { id: 3, label: "P3" },
] as const;

/** Every incident from the case studies, with a severity filter. */
export default function IncidentIndex({ incidents }: { incidents: Incident[] }) {
  const [rank, setRank] = useState<0 | 1 | 2 | 3>(0);
  const shown = rank ? incidents.filter((i) => severityRank(i.severity) === rank) : incidents;
  const count = (r: number) => (r ? incidents.filter((i) => severityRank(i.severity) === r).length : incidents.length);

  return (
    <div>
      <fieldset>
        <legend className="sr-only">Severity</legend>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <label
              key={f.id}
              className={cn(
                "inline-flex min-h-10 cursor-pointer items-center gap-2 border-2 border-frame px-3.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] transition-[transform,box-shadow,background-color] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                rank === f.id
                  ? "translate-x-0.5 translate-y-0.5 bg-ink text-paper shadow-[1px_1px_0_rgb(var(--shade))] dark:bg-accent dark:text-accent-ink"
                  : "bg-paper text-ink shadow-[3px_3px_0_rgb(var(--shade))] hover:-translate-y-px",
              )}
            >
              <input type="radio" name="severity" className="sr-only" checked={rank === f.id} onChange={() => setRank(f.id)} />
              {f.label}
              <span className={rank === f.id ? "opacity-80" : "text-ink-2"}>{count(f.id)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p role="status" className="sr-only">
        {shown.length} incidents shown
      </p>
      <ol className="manga-sheet mt-8 md:grid-cols-2">
        {shown.map((i) => (
          <li key={`${i.slug}-${i.title}`} className="manga-cell flex flex-col p-6">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-semibold leading-snug">{i.title}</h3>
              <span
                className={cn(
                  "shrink-0 border-2 border-frame px-2 py-0.5 font-mono text-[0.7rem] font-bold",
                  severityRank(i.severity) === 1 ? "bg-accent text-accent-ink" : severityRank(i.severity) === 2 ? "bg-flood text-flood-ink" : "bg-panel text-ink",
                )}
              >
                {i.severity}
              </span>
            </div>
            <dl className="mt-4 space-y-3 text-sm leading-relaxed">
              <div>
                <dt className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-2">Fix</dt>
                <dd className="mt-0.5">{i.resolution}</dd>
              </div>
              <div>
                <dt className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-accent">Lesson</dt>
                <dd className="mt-0.5 text-ink-2">{i.lesson}</dd>
              </div>
            </dl>
            <Link href={`/projects/${i.slug}`} className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold underline decoration-accent decoration-2 underline-offset-4">
              {i.project} <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
