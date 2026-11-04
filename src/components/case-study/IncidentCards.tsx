"use client";

import type { ReactNode } from "react";
import { ChevronRight, Lightbulb, TriangleAlert, Wrench, type LucideIcon } from "lucide-react";
import { usePlay } from "@/components/ui/play-card";
import { vars } from "@/components/projects/visual-kit";
import { CHEVRON_CLASS, INCIDENT_TIMING, SUMMARY_CLASS, severityTone, type SeverityTone } from "@/lib/case-study-system";
import { cn } from "@/lib/utils";
import "./system.css";

export type Incident = { title: string; severity: string; resolution: string; lesson: string };

const SEVERITY_CHIP: Record<SeverityTone, string> = {
  danger: "bg-danger/15 text-danger-text",
  warn: "bg-warn/15 text-warn-text",
  muted: "bg-muted text-muted-foreground",
};
const SEVERITY_DOT: Record<SeverityTone, string> = {
  danger: "border-danger/40 bg-danger-soft text-danger-text",
  warn: "border-warn/50 bg-warn-soft text-warn-text",
  muted: "border-input bg-muted text-muted-foreground",
};

/**
 * The Incidents section: each incident (`detail.incidents`) as a three-stop timeline down its left
 * edge, incident (its severity) > resolution > lesson. The title and the lesson are always shown, the
 * lesson as the highlighted takeaway; the resolution opens on demand. In view (and on hover) the
 * stops light in order and the lesson glows once; at rest the timeline is complete.
 */
export default function IncidentCards({ incidents }: { incidents: Incident[] }) {
  if (incidents.length === 0) return null;
  return (
    <ul data-slot="incidents" className="space-y-3">
      {incidents.map((inc, i) => (
        <IncidentCard key={`${i}-${inc.title}`} incident={inc} />
      ))}
    </ul>
  );
}

function IncidentCard({ incident }: { incident: Incident }) {
  const { ref, run, onPointerEnter } = usePlay<HTMLLIElement>(0.4);
  const tone = severityTone(incident.severity);
  const T = INCIDENT_TIMING;

  return (
    <li ref={ref} onPointerEnter={onPointerEnter} data-animate data-spotlight data-tilt="4" className="rounded-xl border border-border bg-card p-4 shadow-e1">
      <Row>
        <Stop key={`a${run}`} run={run} icon={TriangleAlert} tone={SEVERITY_DOT[tone]} delay={T.dots[0]} line={T.lines[0]} />
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn("rounded-full px-2 py-0.5 font-mono text-micro font-bold", SEVERITY_CHIP[tone])}>{incident.severity}</span>
          <h3 className="min-w-0 text-ui font-semibold leading-snug text-foreground">{incident.title}</h3>
        </div>
      </Row>
      <Row className="mt-3">
        <Stop key={`b${run}`} run={run} icon={Wrench} tone="border-input bg-secondary text-foreground" delay={T.dots[1]} line={T.lines[1]} />
        <details className="group/disc">
          <summary className={SUMMARY_CLASS}>
            <ChevronRight aria-hidden="true" className={CHEVRON_CLASS} />
            Resolution
          </summary>
          <p className="mt-1.5 text-small leading-relaxed text-muted-foreground">{incident.resolution}</p>
        </details>
      </Row>
      <Row className="mt-3">
        <Stop key={`c${run}`} run={run} icon={Lightbulb} tone="border-primary/40 bg-accent-soft text-accent-text" delay={T.dots[2]} glow={T.lesson} />
        <p className="rounded-lg border border-primary/25 bg-accent-soft px-3 py-2 text-small font-medium leading-relaxed text-accent-text">
          <span className="sr-only">Lesson: </span>
          {incident.lesson}
        </p>
      </Row>
    </li>
  );
}

function Row({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("relative min-w-0 pl-9", className)}>{children}</div>;
}

/**
 * One stop of the timeline (decoration, remounted on every play): its dot, the line down to the next
 * stop, and for the lesson a single glow around the takeaway.
 */
function Stop({
  run,
  icon: Icon,
  tone,
  delay,
  line,
  glow,
}: {
  run: number;
  icon: LucideIcon;
  tone: string;
  delay: number;
  line?: { delay: number; duration: number };
  glow?: number;
}) {
  return (
    <span aria-hidden="true" data-play={run > 0 ? "true" : "false"} className="ph pointer-events-none absolute inset-0">
      <span style={vars({ "--d": `${delay}s` })} className={cn("cx-inc-dot absolute left-0 top-0 grid size-6 place-items-center rounded-full border", tone)}>
        <Icon className="size-3.5" strokeWidth={2.25} />
      </span>
      {line && (
        <span
          style={vars({ "--d": `${line.delay}s`, "--t": `${line.duration}s` })}
          className="cx-inc-line absolute left-[11px] top-[28px] h-[calc(100%-20px)] w-0.5 rounded-full bg-border"
        />
      )}
      {glow !== undefined && <span style={vars({ "--d": `${glow}s` })} className="cx-inc-glow absolute inset-y-0 left-9 right-0 rounded-lg ring-2 ring-primary/50" />}
    </span>
  );
}
