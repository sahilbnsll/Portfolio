import { Fragment, type ReactNode } from "react";
import { ArrowRight, Check, ChevronRight } from "lucide-react";
import { PlayRegion } from "@/components/ui/play-card";
import { vars } from "@/components/projects/visual-kit";
import { CHEVRON_CLASS, SUMMARY_CLASS } from "@/lib/case-study-system";
import { parseDecisionTitle, type DecisionShape } from "@/lib/decision-parse";
import { cn } from "@/lib/utils";
import "./system.css";

export type Decision = { title: string; context: string; decision: string };

/**
 * The Decisions section: each decision (`detail.decisions`) as the choice its title names. "EC2 over
 * managed SFTP" is drawn as the rejected option (struck through and dimmed) giving way to the chosen
 * one (an accent chip with a check); "X, not Y" and "X instead of Y" read the same, "Sling for MySQL,
 * DLT for MongoDB" as one tool per job, and any other title as the title with a check. Only the
 * title's own words are used (src/lib/decision-parse.ts). The context and the decision sentences open
 * from "Why". The picture is decorative; the title is the card's (visually hidden) heading.
 */
export default function DecisionCards({ decisions }: { decisions: Decision[] }) {
  if (decisions.length === 0) return null;
  return (
    <ul data-slot="decisions" className="grid items-start gap-3 sm:grid-cols-2">
      {decisions.map((d, i) => {
        const shape = parseDecisionTitle(d.title);
        return (
          <li key={`${i}-${d.title}`} data-animate data-spotlight data-tilt="4" className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-e1">
            {shape.kind === "plain" ? (
              <div className="flex items-start gap-2.5">
                <PlayRegion className="pt-0.5">
                  <CheckBadge delay={0.3} />
                </PlayRegion>
                <h3 className="min-w-0 text-ui font-semibold leading-snug text-foreground">{d.title}</h3>
              </div>
            ) : (
              <>
                <h3 className="sr-only">{d.title}</h3>
                <PlayRegion className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2">
                  <Picture shape={shape} />
                </PlayRegion>
              </>
            )}
            <details className="group/disc mt-3 border-t border-border/60 pt-2.5">
              <summary className={SUMMARY_CLASS}>
                <ChevronRight aria-hidden="true" className={CHEVRON_CLASS} />
                Why
              </summary>
              <dl className="mt-2 space-y-2.5">
                <div>
                  <dt className="font-mono text-micro uppercase tracking-widest text-muted-foreground">Context</dt>
                  <dd className="mt-0.5 text-small leading-relaxed text-muted-foreground">{d.context}</dd>
                </div>
                <div>
                  <dt className="font-mono text-micro uppercase tracking-widest text-muted-foreground">Decision</dt>
                  <dd className="mt-0.5 text-small leading-relaxed text-foreground">{d.decision}</dd>
                </div>
              </dl>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

function Picture({ shape }: { shape: Exclude<DecisionShape, { kind: "plain" }> }) {
  if (shape.kind === "over")
    return (
      <>
        {shape.rejected.map((r, k) => (
          <Fragment key={k}>
            {k > 0 && <span className="font-mono text-micro text-muted-foreground">or</span>}
            <Rejected i={k}>{r}</Rejected>
          </Fragment>
        ))}
        <ArrowRight
          style={vars({ "--d": `${0.95 + (shape.rejected.length - 1) * 0.25}s` })}
          className="cx-dec-arrow size-4 shrink-0 text-muted-foreground"
        />
        <Chosen delay={1.15 + (shape.rejected.length - 1) * 0.25}>{shape.chosen}</Chosen>
      </>
    );

  if (shape.kind === "split")
    return (
      <span className="flex w-full flex-col gap-2">
        {shape.pairs.map((p, k) => (
          <span key={k} className="flex min-w-0 flex-wrap items-center gap-2">
            <Neutral>{p.use}</Neutral>
            <ArrowRight style={vars({ "--d": `${0.3 + k * 0.45}s` })} className="cx-dec-arrow size-4 shrink-0 text-muted-foreground" />
            <Chosen delay={0.5 + k * 0.45}>{p.choice}</Chosen>
          </span>
        ))}
      </span>
    );

  return (
    <>
      <Neutral>{shape.options[0]}</Neutral>
      <span className="font-mono text-micro text-muted-foreground">vs</span>
      <Neutral>{shape.options[1]}</Neutral>
    </>
  );
}

const CHIP = "rounded-md border px-2 py-1 text-small font-medium leading-snug [overflow-wrap:anywhere]";

/** The option not taken: it starts as a live option, gets struck through, and rests dimmed. */
function Rejected({ i, children }: { i: number; children: ReactNode }) {
  return (
    <span style={vars({ "--i": i })} className="relative inline-flex min-w-0 max-w-full">
      <span className={cn(CHIP, "border-border bg-muted text-muted-foreground")}>{children}</span>
      <span className={cn(CHIP, "cx-dec-live absolute inset-0 border-input bg-card text-foreground")}>{children}</span>
      <span className="cx-dec-strike pointer-events-none absolute inset-x-1.5 top-1/2 h-0.5 -mt-px rounded-full bg-muted-foreground" />
    </span>
  );
}

function Chosen({ delay, children }: { delay: number; children: ReactNode }) {
  return (
    <span
      style={vars({ "--d": `${delay}s` })}
      className={cn(CHIP, "cx-dec-pick inline-flex min-w-0 max-w-full items-center gap-1.5 border-primary/40 bg-accent-soft font-semibold text-accent-text")}
    >
      <CheckBadge delay={delay + 0.45} />
      <span className="min-w-0">{children}</span>
    </span>
  );
}

function Neutral({ children }: { children: ReactNode }) {
  return <span className={cn(CHIP, "min-w-0 max-w-full border-border bg-secondary text-foreground")}>{children}</span>;
}

function CheckBadge({ delay }: { delay: number }) {
  return (
    <span
      style={vars({ "--d": `${delay}s` })}
      className="cx-dec-check grid size-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
    >
      <Check className="size-3" strokeWidth={3} />
    </span>
  );
}
