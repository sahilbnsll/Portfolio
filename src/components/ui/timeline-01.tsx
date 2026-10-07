"use client";

import { useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/icon";
import type { TextPart } from "@/lib/experience";
import { cn } from "@/lib/utils";

export type TimelineEntry = {
  id: string;
  /** Organisation, shown on the company row. */
  org: string;
  href?: string;
  logo?: string;
  title: string;
  period: string;
  /** e.g. "2 yrs 1 mo". */
  duration?: string | null;
  current?: boolean;
  /** Highlights as text parts (metrics flagged); the first is always shown. */
  highlights: TextPart[][];
  technologies: string[];
};

function Rich({ parts }: { parts: TextPart[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.metric ? (
          <span key={i} className="font-medium text-foreground">
            {p.text}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function Entry({ entry, defaultOpen }: { entry: TimelineEntry; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [first, ...rest] = entry.highlights;
  const panelId = `timeline-more-${entry.id}`;

  return (
    <li className="relative pb-10 pl-8 last:pb-0">
      {/* Timeline dot: a ring on the line, filled for the current role */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-px top-3 size-3 -translate-x-1/2 rounded-full border-2 border-primary ring-[6px] ring-card",
          entry.current ? "bg-primary" : "bg-card",
        )}
      />

      <div className="space-y-3">
        {/* Company row: real logo instead of a generic building icon */}
        <div className="flex items-center gap-2.5">
          <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-white shadow-e1">
            {entry.logo ? (
              <Image src={entry.logo} alt="" width={72} height={72} className="size-full object-contain p-1" />
            ) : (
              <Icon name="work" size={18} className="text-muted-foreground" />
            )}
          </span>
          {entry.href ? (
            <a
              href={entry.href}
              target="_blank"
              rel="noreferrer"
              className="text-[15px] font-medium text-foreground underline-offset-4 transition-colors duration-quick hover:underline"
            >
              {entry.org}
            </a>
          ) : (
            <span className="text-[15px] font-medium text-foreground">{entry.org}</span>
          )}
        </div>

        <div>
          <h3 className="font-serif text-xl leading-snug tracking-[-0.01em] text-foreground">{entry.title}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-muted-foreground">
            <Icon name="calendar_today" size={16} className="text-ink-3" />
            <span className="tabular-nums">{entry.period}</span>
            {entry.duration && (
              <span className="inline-flex h-5 items-center rounded-full bg-secondary px-2 text-[11px] font-medium tabular-nums">
                {entry.duration}
              </span>
            )}
            {entry.current && (
              <span className="inline-flex h-5 items-center rounded-full bg-accent-soft px-2 text-[11px] font-medium text-accent-text">
                Current
              </span>
            )}
          </div>
        </div>

        {first && (
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            <Rich parts={first} />
          </p>
        )}

        {rest.length > 0 && (
          <div>
            {/* Reactive Resume-style collapsible: grid rows animate the height, no measuring */}
            <div
              id={panelId}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-standard ease-enter",
                open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <ul className="flex min-h-0 flex-col gap-2 overflow-hidden" aria-hidden={!open}>
                {rest.map((parts, i) => (
                  <li
                    key={i}
                    className={cn(
                      "relative text-pretty pl-4 text-sm leading-relaxed text-muted-foreground sm:text-[15px]",
                      i === rest.length - 1 && "pb-1",
                    )}
                  >
                    <span aria-hidden="true" className="absolute left-0 top-[0.65em] size-1.5 rounded-full bg-input" />
                    <Rich parts={parts} />
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((v) => !v)}
              className="-ml-1.5 mt-1 inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs font-medium text-foreground transition-[background-color,transform] duration-quick ease-enter hover:bg-hover active:scale-[0.97]"
            >
              {open ? "Show less" : `${rest.length} more highlight${rest.length > 1 ? "s" : ""}`}
              <Icon
                name="expand_more"
                size={18}
                className={cn("transition-transform duration-standard ease-enter", open && "rotate-180")}
              />
            </button>
          </div>
        )}

        {entry.technologies.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Technologies">
            {entry.technologies.map((tech) => (
              <li key={tech}>
                <Badge variant="secondary" className="rounded-full border-transparent font-medium text-muted-foreground shadow-none hover:bg-secondary">
                  {tech}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/**
 * Vertical career timeline, adapted from 21st.dev "timeline-01" (shadcnui-blocks): a line with
 * ring dots, the organisation, title, period, a description and tech badges. Customised for
 * this site: real logos, Material Symbols, duration and "Current" chips, emphasised metrics,
 * and extra highlights behind a Reactive Resume-style collapsible. The first entry starts open.
 */
export default function Timeline({ entries, className }: { entries: TimelineEntry[]; className?: string }) {
  return (
    <div className={cn("relative ml-3", className)}>
      {/* Timeline line */}
      <span aria-hidden="true" className="absolute bottom-0 left-0 top-4 border-l-2 border-border" />
      <ol>
        {entries.map((entry, i) => (
          <Entry key={entry.id} entry={entry} defaultOpen={i === 0} />
        ))}
      </ol>
    </div>
  );
}
