import type { FlowLayout, LaidEdge, LaidNode } from "./flowchart";

/**
 * Timing and layout rules for the case-study system pictures (components/case-study:
 * ArchitectureDiagram, PipelineTrack, IncidentCards). Pure, so the stories can be checked to stay
 * inside 2 to 5 seconds whatever the data. Times are in seconds.
 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r3 = (v: number) => Math.round(v * 1000) / 1000;

export const NODE_IN = 0.45; // a diagram node appearing
export const PACKET = 0.6; // a packet crossing one edge
export const GLOW = 0.7; // a node lighting up when a packet arrives

/** Architecture diagram: nodes appear rank by rank, then one packet per edge, in rank order. */
export function diagramTiming(layout: Pick<FlowLayout, "ranks" | "nodes">) {
  const ranks = Math.max(1, layout.ranks);
  const step = clamp(1.2 / ranks, 0.1, 0.22);
  const packetsFrom = (ranks - 1) * step + NODE_IN + 0.1;
  const packetStep = clamp(2.2 / Math.max(1, ranks - 1), 0.25, 0.45);
  const rankOf = new Map(layout.nodes.map((n) => [n.id, n.rank]));
  const packet = (e: Pick<LaidEdge, "rank">) => r3(packetsFrom + e.rank * packetStep);
  return {
    node: (n: Pick<LaidNode, "rank">) => r3(n.rank * step),
    edge: (e: Pick<LaidEdge, "from" | "to">) => r3(Math.max(rankOf.get(e.from) ?? 0, rankOf.get(e.to) ?? 0) * step + 0.15),
    packet,
    glow: (e: Pick<LaidEdge, "rank">) => r3(packet(e) + PACKET * 0.85),
  };
}

/** Pipeline: columns per row on wide screens (one row up to five steps, else two rows). */
export const pipelineColumns = (n: number) => (n <= 5 ? Math.max(1, n) : Math.ceil(n / 2));

/** Pipeline: when each step lights, how long the token takes to the next, when the check lands. */
export function pipelineTiming(n: number) {
  const step = n > 1 ? Math.min(1, 2.6 / (n - 1)) : 0;
  const lit = (i: number) => r3(0.25 + i * step);
  return {
    lit,
    travel: (i: number) => ({ delay: r3(lit(i) + 0.05), duration: r3(Math.max(0.2, step - 0.05)) }),
    check: r3(lit(Math.max(0, n - 1)) + 0.3),
  };
}

/** Incident: the mini timeline, incident -> resolved -> lesson. */
export const INCIDENT_TIMING = {
  dots: [0.15, 1.0, 1.85],
  lines: [
    { delay: 0.45, duration: 0.5 },
    { delay: 1.3, duration: 0.5 },
  ],
  lesson: 2.1,
} as const;

export type SeverityTone = "danger" | "warn" | "muted";

/** P1 (or SEV1, critical) reads as danger, P2 (SEV2, high) as a warning, anything else muted. */
export function severityTone(severity: string): SeverityTone {
  const s = severity.trim().toLowerCase().replace(/[\s-]/g, "");
  if (s === "p1" || s === "sev1" || s === "p0" || s === "sev0" || s === "critical") return "danger";
  if (s === "p2" || s === "sev2" || s === "high") return "warn";
  return "muted";
}

/** The native `<details>` disclosure the cards share: keyboard and screen-reader behaviour for free. */
export const SUMMARY_CLASS =
  "inline-flex cursor-pointer list-none items-center gap-1 rounded-md py-0.5 pr-1 text-small font-medium text-muted-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:[@media(hover:hover)]:hover:text-foreground [&::-webkit-details-marker]:hidden";
export const CHEVRON_CLASS = "size-3.5 shrink-0 transition-transform duration-standard group-open/disc:rotate-90";
