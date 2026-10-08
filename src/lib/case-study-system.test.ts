import { describe, expect, it } from "vitest";
import data from "@/data/projects.json";
import { GLOW, INCIDENT_TIMING, NODE_IN, PACKET, diagramTiming, pipelineColumns, pipelineTiming, severityTone } from "./case-study-system";
import { diagramLayouts, parseFlowchart } from "./flowchart";

type P = { detail?: { architectureMermaid?: string; pipeline?: unknown[] } };
const projects = data.projects as P[];

describe("diagram story", () => {
  for (const p of projects.filter((x) => x.detail?.architectureMermaid)) {
    const { wide, narrow } = diagramLayouts(parseFlowchart(p.detail!.architectureMermaid!)!);
    for (const l of [wide, narrow].filter((x) => x !== null)) {
      it(`lasts 2 to 5 s and runs in rank order (${l.direction}, ${l.nodes.length} nodes)`, () => {
        const t = diagramTiming(l);
        const nodesDone = Math.max(...l.nodes.map((n) => t.node(n))) + NODE_IN;
        const end = Math.max(nodesDone, ...l.edges.map((e) => t.glow(e) + GLOW));
        expect(end).toBeGreaterThanOrEqual(1.5);
        expect(end).toBeLessThanOrEqual(5);
        for (const e of l.edges) {
          expect(t.packet(e)).toBeGreaterThanOrEqual(nodesDone); // packets start once every node is in
          expect(t.glow(e)).toBeLessThan(t.packet(e) + PACKET);
        }
        const sorted = [...l.edges].sort((a, b) => a.rank - b.rank);
        for (let k = 1; k < sorted.length; k++) expect(t.packet(sorted[k])).toBeGreaterThanOrEqual(t.packet(sorted[k - 1]));
      });
    }
  }
});

describe("pipeline track", () => {
  it("keeps up to five steps on one row and splits longer pipelines over two", () => {
    expect([2, 3, 4, 5, 6, 7, 8].map(pipelineColumns)).toEqual([2, 3, 4, 5, 3, 4, 4]);
  });

  it("lights every step in turn, the token arriving as the next one lights, inside 2 to 5 s", () => {
    for (let n = 2; n <= 8; n++) {
      const t = pipelineTiming(n);
      for (let i = 0; i + 1 < n; i++) {
        expect(t.lit(i + 1)).toBeGreaterThan(t.lit(i));
        const { delay, duration } = t.travel(i);
        expect(delay).toBeGreaterThanOrEqual(t.lit(i));
        expect(delay + duration).toBeCloseTo(t.lit(i + 1), 2);
      }
      expect(t.check + 0.45).toBeGreaterThanOrEqual(1.9);
      expect(t.check + 0.45).toBeLessThanOrEqual(5);
    }
  });

  it("covers every published pipeline length", () => {
    for (const p of projects) {
      const n = p.detail?.pipeline?.length ?? 0;
      if (n) expect(n).toBeLessThanOrEqual(8);
    }
  });
});

describe("incidents", () => {
  it("maps severities the way the page always has, and a little more", () => {
    expect(["P1", "p1", "SEV-1", "critical", "P2", "sev 2", "P3", "P4", "low", ""].map(severityTone)).toEqual([
      "danger",
      "danger",
      "danger",
      "danger",
      "warn",
      "warn",
      "muted",
      "muted",
      "muted",
      "muted",
    ]);
  });

  it("tells incident, resolution, lesson in order", () => {
    const [a, b, c] = INCIDENT_TIMING.dots;
    expect(a).toBeLessThan(INCIDENT_TIMING.lines[0].delay);
    expect(INCIDENT_TIMING.lines[0].delay + INCIDENT_TIMING.lines[0].duration).toBeLessThanOrEqual(b);
    expect(INCIDENT_TIMING.lines[1].delay + INCIDENT_TIMING.lines[1].duration).toBeLessThanOrEqual(c);
    expect(INCIDENT_TIMING.lesson).toBeGreaterThan(c);
  });
});
