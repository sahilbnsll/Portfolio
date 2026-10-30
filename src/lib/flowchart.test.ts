import { describe, expect, it } from "vitest";
import data from "@/data/projects.json";
import {
  NARROW_MAX,
  WIDE_MAX,
  describeConnections,
  diagramLayouts,
  layoutFlowchart,
  parseFlowchart,
  splitStatements,
  wrapLabel,
  DIAGRAM_METRICS,
  type FlowLayout,
  type Flowchart,
} from "./flowchart";

type Detail = { architectureMermaid?: string };
const sources = (data.projects as { slug?: string; detail?: Detail }[])
  .filter((p) => p.detail?.architectureMermaid)
  .map((p) => [p.slug!, p.detail!.architectureMermaid!] as const);

// What each real diagram must read as (nodes, edges, subgraphs, direction).
const EXPECTED: Record<string, { nodes: number; edges: number; groups: number; direction: string }> = {
  lumacv: { nodes: 12, edges: 12, groups: 5, direction: "LR" },
  "claude-superpack": { nodes: 8, edges: 7, groups: 0, direction: "TB" },
  "naukri-bot": { nodes: 7, edges: 5, groups: 0, direction: "TB" },
  zabesync: { nodes: 6, edges: 6, groups: 4, direction: "LR" },
  "merchant-platform": { nodes: 9, edges: 8, groups: 4, direction: "TB" },
  "data-pipeline": { nodes: 6, edges: 5, groups: 4, direction: "LR" },
  "iac-migration": { nodes: 7, edges: 7, groups: 4, direction: "LR" },
  "cicd-optimization": { nodes: 8, edges: 8, groups: 5, direction: "TB" },
  "observability-platform": { nodes: 10, edges: 9, groups: 4, direction: "TB" },
  "auth0-migration": { nodes: 7, edges: 6, groups: 4, direction: "LR" },
  fitpal: { nodes: 6, edges: 5, groups: 4, direction: "TB" },
  mypostcards: { nodes: 7, edges: 6, groups: 4, direction: "LR" },
  "iaaf-2026": { nodes: 6, edges: 5, groups: 4, direction: "LR" },
};

const parse = (src: string) => {
  const chart = parseFlowchart(src);
  if (!chart) throw new Error(`did not parse:\n${src}`);
  return chart;
};
const node = (c: Flowchart, id: string) => c.nodes.find((n) => n.id === id)!;

describe("parseFlowchart on every diagram in projects.json", () => {
  it("covers all published diagrams", () => {
    expect(sources.map(([slug]) => slug).sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  for (const [slug, src] of sources) {
    it(`${slug}: reads every node, edge and subgraph`, () => {
      const c = parse(src);
      const want = EXPECTED[slug];
      expect({ nodes: c.nodes.length, edges: c.edges.length, groups: c.groups.length, direction: c.direction }).toEqual(want);
      // Every edge points at a declared node and every label is clean text.
      const ids = new Set(c.nodes.map((n) => n.id));
      for (const e of c.edges) {
        expect(ids.has(e.from) && ids.has(e.to)).toBe(true);
      }
      for (const n of c.nodes) expect(n.label).not.toMatch(/^[[(]|[\])]$/);
    });
  }

  it("lumacv: subgraphs, a database, chains and two-way edges", () => {
    const c = parse(sources.find(([s]) => s === "lumacv")![1]);
    expect(node(c, "S")).toMatchObject({ label: "Supabase Auth + Postgres", shape: "database", group: "Infra" });
    expect(node(c, "X").label).toBe("Client-side PDF/DOCX extraction");
    expect(c.groups.map((g) => g.title)).toEqual(["Input", "Client", "AI", "Infra", "Output"]);
    expect(c.groups.find((g) => g.id === "AI")!.nodes).toEqual(["P", "A", "T", "F"]);
    // `U --> X --> P --> A --> T` is four edges.
    expect(c.edges.slice(0, 4).map((e) => `${e.from}>${e.to}`)).toEqual(["U>X", "X>P", "P>A", "A>T"]);
    const both = c.edges.filter((e) => e.head === "arrow" && e.tail === "arrow").map((e) => `${e.from}-${e.to}`);
    expect(both).toEqual(["S-T", "Z-U"]);
  });

  it("claude-superpack: edge labels, and arrows inside a label are text", () => {
    const c = parse(sources.find(([s]) => s === "claude-superpack")![1]);
    expect(node(c, "PA").label).toBe("codebase-recon -> planning-changes -> verifying-evidence -> reviewing-before-done");
    expect(node(c, "C").label).toBe("superpack: classify scope x risk");
    expect(c.edges.filter((e) => e.label).map((e) => e.label)).toEqual(["content-activated", "gate table"]);
  });

  it("zabesync: a subgraph id with a bracketed title containing &", () => {
    const c = parse(sources.find(([s]) => s === "zabesync")![1]);
    expect(c.groups.map((g) => [g.id, g.title])).toEqual([
      ["ingest", "Trigger & control"],
      ["compute", "Automation"],
      ["data", "State & assets"],
      ["publish", "Outbound"],
    ]);
    expect(node(c, "S").shape).toBe("database");
  });

  it("naukri-bot: two separate flows and a label with a URL-like text", () => {
    const c = parse(sources.find(([s]) => s === "naukri-bot")![1]);
    expect(node(c, "C").label).toBe("cron-job.org");
    expect(c.edges.map((e) => e.label).filter(Boolean)).toEqual(["Ping every 5m", "Scheduled Time"]);
  });
});

describe("parseFlowchart syntax", () => {
  it("reads every direction keyword, `graph` too, and defaults to top-to-bottom", () => {
    expect(parse("graph TD\nA-->B").direction).toBe("TB");
    expect(parse("flowchart BT\nA-->B").direction).toBe("BT");
    expect(parse("flowchart RL\nA-->B").direction).toBe("RL");
    expect(parse("graph LR;A-->B").direction).toBe("LR");
    expect(parse("flowchart\nA-->B").direction).toBe("TB");
  });

  it("reads every node shape", () => {
    const c = parse(
      [
        "flowchart TB",
        "a[Rect] --> b(Round) --> c([Stadium]) --> d((Circle)) --> e[(Database)]",
        "f{Diamond} --> g>Flag] --> h[[Sub]] --> i{{Hex}} --> j[/Para/] --> k(((Double)))",
      ].join("\n"),
    );
    expect(c.nodes.map((n) => `${n.id}:${n.shape}:${n.label}`)).toEqual([
      "a:rect:Rect",
      "b:round:Round",
      "c:stadium:Stadium",
      "d:circle:Circle",
      "e:database:Database",
      "f:diamond:Diamond",
      "g:flag:Flag",
      "h:subroutine:Sub",
      "i:hexagon:Hex",
      "j:parallelogram:Para",
      "k:circle:Double",
    ]);
  });

  it("reads quoted labels, <br/> line breaks, entities and bare ids", () => {
    const c = parse('flowchart LR\n  A["Load [raw] (v2)"] --> B[Line one<br/>line two]\n  B --> C\n  C --> D["#quot;quoted#quot; &amp; done"]');
    expect(node(c, "A").label).toBe("Load [raw] (v2)");
    expect(node(c, "B").label).toBe("Line one\nline two");
    expect(node(c, "C")).toMatchObject({ label: "C", shape: "rect" });
    expect(node(c, "D").label).toBe('"quoted" & done');
  });

  it("reads every edge style, with pipe and inline labels", () => {
    const c = parse(
      [
        "flowchart TB",
        "A --> B",
        "A --- C",
        "A -.-> D",
        "A ==> E",
        "A -->|yes| F",
        "A -- maybe --> G",
        "A -. later .-> H",
        "A == hot ==> I",
        "A <--> J",
        "A --o K",
        "A --x L",
        "A ----> M",
        "A -.- N",
      ].join("\n"),
    );
    const got = c.edges.map((e) => [e.to, e.stroke, e.tail, e.head, e.label ?? ""].join(" "));
    expect(got).toEqual([
      "B solid none arrow ",
      "C solid none none ",
      "D dotted none arrow ",
      "E thick none arrow ",
      "F solid none arrow yes",
      "G solid none arrow maybe",
      "H dotted none arrow later",
      "I thick none arrow hot",
      "J solid arrow arrow ",
      "K solid none circle ",
      "L solid none cross ",
      "M solid none arrow ",
      "N dotted none none ",
    ]);
  });

  it("expands & on either side of an edge", () => {
    const c = parse("flowchart TB\nA & B --> C & D");
    expect(c.edges.map((e) => e.from + e.to)).toEqual(["AC", "AD", "BC", "BD"]);
  });

  it("keeps the first label given to a node unless it is redefined, and ignores comments and styling", () => {
    const c = parse(
      [
        "%%{init: {'theme': 'dark'}}%%",
        "flowchart LR",
        "  %% a comment line",
        "  A[Start] --> B[Next] %% trailing comment",
        "  B --> A",
        "  classDef hot fill:#f00",
        "  class A hot",
        "  style B stroke:#333",
        "  linkStyle 0 stroke:#f00",
        "  click A callback",
        "  A:::hot --> C",
      ].join("\n"),
    );
    expect(c.nodes.map((n) => n.label)).toEqual(["Start", "Next", "C"]);
    expect(c.edges).toHaveLength(3);
  });

  it("assigns nodes to nested subgraphs and accepts the quoted and plain title forms", () => {
    const c = parse(
      ["flowchart TB", 'subgraph outer["Outer box"]', "  A", "  subgraph inner [Inner]", "    B --> C", "  end", "end", 'subgraph "Loose title"', "  D", "end", "A --> D"].join("\n"),
    );
    expect(c.groups.map((g) => [g.title, g.parent ?? "", g.nodes.join("")])).toEqual([
      ["Outer box", "", "A"],
      ["Inner", "outer", "BC"],
      ["Loose title", "", "D"],
    ]);
  });

  it("splits statements on ; but not inside labels", () => {
    expect(splitStatements("graph TD; A[x;y] --> B; B --> C")).toEqual(["graph TD", "A[x;y] --> B", "B --> C"]);
  });

  it("refuses what it does not understand instead of drawing half a diagram", () => {
    expect(parseFlowchart("")).toBeNull();
    expect(parseFlowchart(undefined)).toBeNull();
    expect(parseFlowchart("sequenceDiagram\nA->>B: hi")).toBeNull();
    expect(parseFlowchart("flowchart TB\nA --> ")).toBeNull();
    expect(parseFlowchart("flowchart TB\nA -- B")).toBeNull();
    expect(parseFlowchart("flowchart TB\nA[unclosed --> B")).toBeNull();
    expect(parseFlowchart("flowchart TB\nsubgraph X\nA --> B")).toBeNull(); // no `end`
    expect(parseFlowchart("flowchart TB\nend")).toBeNull();
    expect(parseFlowchart("flowchart TB")).toBeNull(); // no nodes
  });

  it("describes each connection as a sentence for screen readers", () => {
    const c = parse("flowchart LR\nA[Merchants] --> B[SFTP tier]\nB <--> C[(Store)]\nC -->|feeds| D\nE[Lonely]");
    expect(describeConnections(c)).toEqual(["Merchants → SFTP tier", "SFTP tier ↔ Store", "Store → D (feeds)", "Lonely"]);
  });
});

describe("wrapLabel", () => {
  it("wraps on spaces and keeps explicit breaks", () => {
    expect(wrapLabel("Upstash Rate Limiter", 12)).toEqual(["Upstash Rate", "Limiter"]);
    expect(wrapLabel("one\ntwo three", 20)).toEqual(["one", "two three"]);
  });

  it("breaks long words after hyphens and slashes, then hard", () => {
    expect(wrapLabel("debugging-systematically / securing-changes", 14)).toEqual(["debugging-", "systematically", "/ securing-", "changes"]);
    expect(wrapLabel("abcdefghijkl", 5)).toEqual(["abcde", "fghij", "kl"]);
    for (const l of wrapLabel("lib/llm-client.ts + lib/fact-validator.ts", 9)) expect(l.length).toBeLessThanOrEqual(9);
  });
});

const overlaps = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function checkLayout(l: FlowLayout) {
  // Boxes never overlap each other or an edge label, and stay inside the picture.
  const boxes = [...l.nodes, ...l.edges.flatMap((e) => (e.label ? [{ x: e.label.x - e.label.w / 2, y: e.label.y - e.label.h / 2, w: e.label.w, h: e.label.h }] : []))];
  for (let a = 0; a < boxes.length; a++) {
    const b = boxes[a];
    expect(b.x).toBeGreaterThanOrEqual(-0.01);
    expect(b.y).toBeGreaterThanOrEqual(-0.01);
    expect(b.x + b.w).toBeLessThanOrEqual(l.width + 0.01);
    expect(b.y + b.h).toBeLessThanOrEqual(l.height + 0.01);
    for (let c = a + 1; c < boxes.length; c++) expect(overlaps(b, boxes[c])).toBe(false);
  }
  // Every edge starts on its source box and ends on its target box.
  const byId = new Map(l.nodes.map((n) => [n.id, n]));
  const onEdge = (p: [number, number], n: { x: number; y: number; w: number; h: number }) =>
    p[0] >= n.x - 0.5 && p[0] <= n.x + n.w + 0.5 && p[1] >= n.y - 0.5 && p[1] <= n.y + n.h + 0.5 &&
    (Math.abs(p[0] - n.x) < 0.6 || Math.abs(p[0] - n.x - n.w) < 0.6 || Math.abs(p[1] - n.y) < 0.6 || Math.abs(p[1] - n.y - n.h) < 0.6);
  for (const e of l.edges) {
    expect(e.waypoints).toHaveLength(7);
    expect(onEdge(e.waypoints[0], byId.get(e.from)!)).toBe(true);
    expect(onEdge(e.waypoints[6], byId.get(e.to)!)).toBe(true);
    for (const h of e.heads) expect([e.waypoints[0], e.waypoints[6]].some((p) => Math.hypot(p[0] - h.tip[0], p[1] - h.tip[1]) < 0.6)).toBe(true);
    expect(e.d).toMatch(/^M[\d.,-]+(C[\d., -]+)+$/);
  }
}

describe("layoutFlowchart", () => {
  for (const [slug, src] of sources) {
    it(`${slug}: lays out without overlaps, in both page widths`, () => {
      const c = parse(src);
      const { wide, narrow } = diagramLayouts(c);
      checkLayout(wide);
      expect(wide.width).toBeLessThanOrEqual(WIDE_MAX);
      if (narrow) {
        checkLayout(narrow);
        expect(["TB", "BT"]).toContain(narrow.direction);
        expect(narrow.width).toBeLessThanOrEqual(NARROW_MAX);
      } else {
        expect(wide.width).toBeLessThanOrEqual(NARROW_MAX);
      }
      // Every node is drawn once, ranks follow the arrows of a non-cyclic chart.
      expect(wide.nodes.map((n) => n.id)).toEqual(c.nodes.map((n) => n.id));
    });
  }

  it("keeps a left-to-right chart horizontal when it fits, and turns it vertical when it does not", () => {
    const get = (slug: string) => diagramLayouts(parse(sources.find(([s]) => s === slug)![1]));
    expect(get("zabesync").wide.direction).toBe("LR");
    expect(get("data-pipeline").wide.direction).toBe("LR");
    expect(get("lumacv").wide.direction).toBe("TB"); // nine ranks do not fit across the column
    expect(get("merchant-platform").wide.direction).toBe("TB");
  });

  it("ranks along the arrows, puts a feeder right above what it feeds, and merges a two-way pair", () => {
    const c = parse("flowchart TB\nA --> B --> C --> D\nX --> D\nB --> E\nE --> B");
    const l = layoutFlowchart(c, { ...DIAGRAM_METRICS, maxChars: 16 });
    const rank = Object.fromEntries(l.nodes.map((n) => [n.id, n.rank]));
    expect(rank).toEqual({ A: 0, B: 1, C: 2, D: 3, X: 2, E: 2 });
    expect(l.edges).toHaveLength(5); // B→E and E→B are drawn as one line with two heads
    expect(l.edges.find((e) => e.from === "B" && e.to === "E")!.heads).toHaveLength(2);
    const y = Object.fromEntries(l.nodes.map((n) => [n.id, n.y]));
    expect(y.A).toBeLessThan(y.B);
    expect(y.C).toBeLessThan(y.D);
  });

  it("mirrors for bottom-to-top and right-to-left", () => {
    const tb = layoutFlowchart(parse("flowchart TB\nA --> B"), { ...DIAGRAM_METRICS, maxChars: 16 });
    const bt = layoutFlowchart(parse("flowchart BT\nA --> B"), { ...DIAGRAM_METRICS, maxChars: 16 });
    const rl = layoutFlowchart(parse("flowchart RL\nA --> B"), { ...DIAGRAM_METRICS, maxChars: 16 });
    expect(tb.nodes[0].y).toBeLessThan(tb.nodes[1].y);
    expect(bt.nodes[0].y).toBeGreaterThan(bt.nodes[1].y);
    expect(rl.nodes[0].x).toBeGreaterThan(rl.nodes[1].x);
    for (const l of [tb, bt, rl]) checkLayout(l);
  });

  it("routes a long edge around the rank it skips and survives cycles, isolated nodes and self-loops", () => {
    const c = parse("flowchart TB\nA --> B --> C --> A\nA --> C\nC --> C\nZ[Alone]");
    const l = layoutFlowchart(c, { ...DIAGRAM_METRICS, maxChars: 16 });
    checkLayout(l);
    expect(l.edges.some((e) => e.from === "C" && e.to === "C")).toBe(false);
  });

  it("is deterministic", () => {
    const src = sources[0][1];
    expect(diagramLayouts(parse(src))).toEqual(diagramLayouts(parse(src)));
  });
});
