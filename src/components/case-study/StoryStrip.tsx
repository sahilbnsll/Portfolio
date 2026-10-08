"use client";

import { CircleAlert, Sparkles, TrendingUp, Wrench, type LucideIcon } from "lucide-react";
import { usePlay } from "@/components/ui/play-card";
import { vars } from "@/components/projects/visual-kit";
import { parseStory, type StoryKind } from "@/lib/story-strip";
import { cn } from "@/lib/utils";
import "./summary.css";

/**
 * The case study's Problem → Solution → Impact as a strip of connected steps (stacked on phones):
 * each step is a card with its label and sentence (real text, from `description`), joined by a
 * connector a packet travels along when the strip scrolls into view; the last step settles with an
 * accent. Only the nodes, connectors and accent are decorative (`aria-hidden`, remounted on replay);
 * the text never moves. Returns null when fewer than two steps parse (a short entry), so the page
 * shows its overview line alone.
 *
 * Client component only for the shared play trigger: all steps animate as one story.
 */

const ICON: Record<StoryKind, LucideIcon> = {
  problem: CircleAlert,
  solution: Wrench,
  impact: TrendingUp,
  other: Sparkles,
};

/** Node and label colours per step: problem in the danger tone, the rest in the green accent. */
const NODE: Record<StoryKind, string> = {
  problem: "bg-danger-soft text-danger-text",
  solution: "border border-primary/30 bg-accent-soft text-accent-text",
  impact: "bg-primary text-primary-foreground",
  other: "border border-border bg-secondary text-foreground",
};
const LABEL: Record<StoryKind, string> = {
  problem: "text-danger-text",
  solution: "text-accent-text",
  impact: "text-accent-text",
  other: "text-muted-foreground",
};

const SM_COLS: Record<number, string> = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" };

/** Timeline: the packet takes STEP seconds per hop; each node pops as it arrives. */
const STEP = 1.05;
const HOP = 0.85;

export default function StoryStrip({ description }: { description: string }) {
  const parts = parseStory(description).slice(0, 4);
  const { ref, run, onPointerEnter } = usePlay<HTMLOListElement>(0.35);
  if (parts.length < 2) return null;
  const last = parts.length - 1;

  return (
    <ol
      ref={ref}
      onPointerEnter={onPointerEnter}
      data-play={run > 0 ? "true" : "false"}
      data-slot="story-strip"
      className={cn("ph grid grid-cols-1 gap-4 sm:gap-6", SM_COLS[parts.length])}
    >
      {parts.map((part, i) => {
        const Icon = ICON[part.kind];
        const kind: StoryKind = i === last ? "impact" : part.kind === "impact" ? "solution" : part.kind;
        const arrive = 0.1 + i * STEP;
        return (
          <li key={`${i}-${part.label}`} className="relative flex min-w-0 gap-3 sm:flex-col">
            {/* Node and connector to the next step: a column on phones, a row from 640 px. */}
            <div aria-hidden="true" className="relative w-8 shrink-0 sm:h-8 sm:w-full">
              <span className="relative block size-8">
                {i === last && (
                  <span
                    key={`ping-${run}`}
                    style={vars({ "--d": `${arrive + 0.15}s` })}
                    className="cs-ping absolute inset-0 rounded-full border-2 border-primary/60"
                  />
                )}
                <span
                  key={`node-${run}`}
                  style={vars({ "--d": `${arrive}s` })}
                  className={cn("cs-pop relative grid size-8 place-items-center rounded-full shadow-e1", NODE[kind])}
                >
                  <Icon className="size-4" strokeWidth={2.25} />
                </span>
              </span>
              {i < last && (
                <span className="absolute -bottom-3 left-[0.9375rem] top-9 w-0.5 rounded-full bg-border sm:-right-5 sm:bottom-auto sm:left-9 sm:top-[0.9375rem] sm:h-0.5 sm:w-auto">
                  <span
                    key={`fill-${run}`}
                    style={vars({ "--d": `${arrive + 0.2}s`, "--t": `${HOP}s` })}
                    className="cs-fill absolute inset-0 rounded-full bg-primary/60"
                  />
                  <span
                    key={`packet-${run}`}
                    style={vars({ "--d": `${arrive + 0.2}s`, "--t": `${HOP}s` })}
                    className="cs-packet absolute inset-0"
                  >
                    <span className="absolute left-1/2 top-0 -ml-[0.3125rem] -mt-[0.3125rem] size-2.5 rounded-full bg-primary shadow-e1 sm:left-0 sm:top-1/2" />
                  </span>
                </span>
              )}
            </div>

            <div
              className={cn(
                "relative isolate min-w-0 flex-1 rounded-xl border p-3 sm:p-4",
                i === last ? "border-primary/40 bg-card" : "border-border bg-card",
              )}
            >
              {i === last && (
                <span
                  key={`settle-${run}`}
                  aria-hidden="true"
                  style={vars({ "--d": `${arrive + 0.1}s` })}
                  className="cs-settle absolute inset-0 -z-10 rounded-[inherit] bg-accent-soft"
                />
              )}
              <p className={cn("font-mono text-micro font-semibold uppercase tracking-widest", LABEL[kind])}>
                {part.label}
                <span className="sr-only">:</span>
              </p>
              <p
                className={cn(
                  "mt-1.5 break-words text-small leading-relaxed",
                  i === last ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {part.text}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
