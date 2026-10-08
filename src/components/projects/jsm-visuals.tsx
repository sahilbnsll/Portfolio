import type { CSSProperties } from "react";
import { Check, ChevronRight } from "lucide-react";

/**
 * Pictures for the Jira Service Management project (BnyPay): the two things that were built, a
 * ticketing tool (a service desk) and a Jira board. They are ILLUSTRATIONS of how those two work, not
 * screenshots, and say so on the panel: they use no ticket names, queue names, statuses beyond Jira's
 * own defaults, or numbers from the real project. Like the philosophy pictures they are decorative
 * (`aria-hidden` on the wrapper), use theme tokens, animate transform and opacity only from CSS
 * (`.ph-*` in `globals.css`) while the wrapper has `data-play="true"`, and rest in their final state.
 */

const vars = (v: Record<string, string | number>) => v as CSSProperties;

const Illustration = () => (
  <span className="absolute right-2.5 top-1.5 font-mono text-micro tracking-widest text-muted-foreground/80">illustration</span>
);

/** A request comes in through the service desk and becomes a ticket in the queue. */
function Ticketing() {
  return (
    <div className="relative flex h-full items-center gap-3 px-4 pb-4">
      <div className="w-[44%] shrink-0 rounded-lg border border-border bg-card p-2.5 shadow-e1">
        <p className="font-mono text-micro tracking-widest text-muted-foreground">request</p>
        <div className="mt-2 space-y-1.5">
          {[100, 72].map((w, i) => (
            <div key={i} className="h-2 rounded-sm bg-muted/80">
              <span style={{ width: `${w}%`, ...vars({ "--i": i }) }} className="ph-field block h-full origin-left rounded-sm bg-primary/60" />
            </div>
          ))}
        </div>
        <span className="ph-submit mt-2.5 flex h-6 items-center justify-center rounded-md bg-primary font-mono text-micro font-semibold text-primary-foreground">
          submit
        </span>
      </div>

      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />

      <div className="relative min-w-0 flex-1">
        <p className="font-mono text-micro tracking-widest text-muted-foreground">queue</p>
        <div className="mt-2 space-y-1.5">
          <div className="relative">
            <span className="ph-hl pointer-events-none absolute -inset-0.5 rounded-lg ring-2 ring-primary/50" />
            <div className="ph-row flex items-center gap-2 rounded-md border border-primary/40 bg-accent-soft px-2 py-1.5">
              <span className="size-1.5 shrink-0 rounded-full bg-primary" />
              <span className="h-1.5 flex-1 rounded-sm bg-primary/40" />
              <span className="ph-pop rounded bg-primary px-1 font-mono text-micro text-primary-foreground" style={vars({ "--d": "2.9s" })}>
                new
              </span>
            </div>
          </div>
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1.5">
              <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
              <span className="h-1.5 flex-1 rounded-sm bg-muted" />
              <span className="font-mono text-micro text-muted-foreground">open</span>
            </div>
          ))}
        </div>
        {/* The request travels from the form to the queue. */}
        <span className="ph-send pointer-events-none absolute left-[-1.6rem] top-1/2 size-1.5 rounded-full bg-primary" />
      </div>

      <p className="absolute inset-x-0 bottom-1.5 text-center font-mono text-micro text-muted-foreground">
        <span style={vars({ "--t": "2.9s" })} className="ph-cap-out absolute inset-x-0">
          a request comes in…
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "2.8s" })} className="ph-cap-in">
          …and becomes a ticket
        </span>
      </p>
      <Illustration />
    </div>
  );
}

const COLUMNS = ["To Do", "In Progress", "Done"];

/** A ticket moves across the board, left to right, from To Do to Done. */
function Board() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-4">
      <div className="relative">
        <div className="grid grid-cols-3 gap-2">
          {COLUMNS.map((name, c) => (
            <div key={name} className="rounded-lg border border-border bg-card/70 p-1.5">
              <p className="mb-1.5 truncate font-mono text-micro tracking-widest text-muted-foreground">{name}</p>
              <div className="h-[3.25rem]">
                {/* One more card waiting in To Do and one already done, so the board looks lived in. */}
                {c === 0 && <span className="mt-[3.5rem] hidden" />}
                {c === 2 && (
                  <div className="mt-[0.1rem] rounded-md border border-border bg-muted/60 px-1.5 py-1">
                    <span className="block h-1.5 w-4/5 rounded-sm bg-muted-foreground/30" />
                    <span className="mt-1 block h-1.5 w-1/2 rounded-sm bg-muted-foreground/20" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        {/* The ticket that moves. It is one column wide and travels by whole columns plus gaps. */}
        <div className="ph-board-card absolute left-1.5 top-[1.9rem] w-[calc((100%-1rem)/3-0.75rem)] rounded-md border border-primary/50 bg-accent-soft px-1.5 py-1 shadow-e1">
          <span className="block h-1.5 w-4/5 rounded-sm bg-primary/50" />
          <span className="mt-1 flex items-center justify-between">
            <span className="block h-1.5 w-1/2 rounded-sm bg-primary/30" />
            <Check style={vars({ "--d": "4s" })} className="ph-pop size-3 text-accent-text" />
          </span>
        </div>
      </div>

      <p className="relative mt-3 h-4 text-center font-mono text-micro text-muted-foreground">
        <span style={vars({ "--t": "1.9s" })} className="ph-cap-out absolute inset-0">
          a ticket starts in To Do
        </span>
        <span style={vars({ "--t": "2.2s", "--d": "1.6s" })} className="ph-cap-blink absolute inset-0">
          picked up: In Progress
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "3.7s" })} className="ph-cap-in absolute inset-0">
          resolved: Done
        </span>
      </p>
      <Illustration />
    </div>
  );
}

export type ProjectVisualId = "ticketing" | "board";

export const PROJECT_VISUALS: Record<ProjectVisualId, () => JSX.Element> = {
  ticketing: Ticketing,
  board: Board,
};
