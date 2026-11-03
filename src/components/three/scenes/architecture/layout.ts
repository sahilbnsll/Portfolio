/**
 * The architecture scene as data: where each stop stands, what is built on its plinth, and which
 * stops are linked. Units are scene units (about one pod wide). Everything here is plain numbers so
 * the scene can draw all repeated shapes with a handful of instanced meshes.
 */

export type Mode = "request" | "delivery";

/** A shape on a plinth. Positions are local to the plinth: x/z from its centre, y from its top. */
export type Part = {
  shape: "box" | "cyl";
  x: number;
  y: number;
  z: number;
  /** For cylinders, sx is the diameter and sz is ignored. */
  sx: number;
  sy: number;
  sz: number;
  /** "accent" parts carry the brand colour even when their stop is not selected. */
  tone: "base" | "accent";
  /** Idle motion: pods bob, chart bars rise and fall, queue messages slide, runners blink. */
  anim?: "bob" | "bar" | "slide" | "blink";
  phase: number;
};

export type Kind =
  | "clients"
  | "gateway"
  | "cluster"
  | "queue"
  | "database"
  | "dashboard"
  | "commit"
  | "matrix"
  | "image"
  | "testbed";

export type SceneNode = {
  kind: Kind;
  x: number;
  z: number;
  /** Plinth footprint. */
  w: number;
  d: number;
  parts: Part[];
  /** Height of the tallest part, for hit boxes and label placement. */
  top: number;
};

export type Edge = { from: number; to: number; tap?: boolean };

export type Layout = { nodes: SceneNode[]; edges: Edge[] };

export const PLINTH_H = 0.2;

const box = (x: number, z: number, sx: number, sy: number, sz: number, extra: Partial<Part> = {}): Part => ({
  shape: "box",
  x,
  y: 0,
  z,
  sx,
  sy,
  sz,
  tone: "base",
  phase: 0,
  ...extra,
});

const cyl = (x: number, z: number, diameter: number, sy: number, extra: Partial<Part> = {}): Part => ({
  shape: "cyl",
  x,
  y: 0,
  z,
  sx: diameter,
  sy,
  sz: diameter,
  tone: "base",
  phase: 0,
  ...extra,
});

function parts(kind: Kind): Part[] {
  switch (kind) {
    // Tenants: a block of small buildings, one per merchant, of varied heights.
    case "clients": {
      const h = [0.5, 0.36, 0.64, 0.42, 0.58, 0.32];
      return h.map((sy, i) =>
        box(((i % 3) - 1) * 0.56, (Math.floor(i / 3) - 0.5) * 0.62, 0.38, sy, 0.42, {
          tone: i === 2 ? "accent" : "base",
          anim: "blink",
          phase: i * 0.37,
        }),
      );
    }
    // Two gates side by side: NLB for TCP:22, ALB for HTTPS, each with a lit strip on top.
    case "gateway":
      return [-0.34, 0.34].flatMap((x) => [
        box(x, 0, 0.26, 0.92, 1.3),
        box(x, 0, 0.27, 0.05, 1.31, { y: 0.92, tone: "accent" }),
      ]);
    // EKS: a 3 x 3 grid of pods, two of them freshly scaled up.
    case "cluster":
      return Array.from({ length: 9 }, (_, i) =>
        box(((i % 3) - 1) * 0.74, (Math.floor(i / 3) - 1) * 0.74, 0.5, 0.5, 0.5, {
          tone: i === 2 || i === 6 ? "accent" : "base",
          anim: "bob",
          phase: i * 0.71,
        }),
      );
    // SQS FIFO: messages sliding along a rail into two workers.
    case "queue":
      return [
        box(0, 0.38, 2.0, 0.07, 0.46),
        ...Array.from({ length: 4 }, (_, i) =>
          box(0, 0.38, 0.28, 0.2, 0.32, { y: 0.07, tone: i === 0 ? "accent" : "base", anim: "slide", phase: i / 4 }),
        ),
        box(-0.42, -0.36, 0.5, 0.62, 0.5, { anim: "bob", phase: 0.4 }),
        box(0.42, -0.36, 0.5, 0.62, 0.5, { anim: "bob", phase: 1.9 }),
      ];
    // Postgres: a primary of three discs and a smaller read replica.
    case "database":
      return [
        ...[0, 1, 2].map((i) => cyl(-0.26, 0.14, 1.0, 0.26, { y: i * 0.31 })),
        cyl(-0.26, 0.14, 1.01, 0.04, { y: 0.88, tone: "accent" }),
        ...[0, 1].map((i) => cyl(0.56, -0.5, 0.6, 0.2, { y: i * 0.24 })),
      ];
    // Observability: a screen behind a live bar chart.
    case "dashboard":
      return [
        box(0, -0.5, 1.66, 1.06, 0.08),
        ...Array.from({ length: 5 }, (_, i) =>
          box(-0.64 + i * 0.32, 0.16, 0.22, 0.7, 0.22, { tone: i === 4 ? "accent" : "base", anim: "bar", phase: i * 1.3 }),
        ),
      ];
    // PR & merge: main line of commits with a feature branch joining it.
    case "commit":
      return [
        box(-0.3, 0, 0.06, 0.06, 1.1, { y: 0.07 }),
        box(0.3, -0.12, 0.06, 0.06, 0.56, { y: 0.07 }),
        ...[-0.55, 0, 0.55].map((z, i) => cyl(-0.3, z, 0.36, 0.22, { tone: i === 2 ? "accent" : "base" })),
        ...[-0.4, 0.16].map((z) => cyl(0.3, z, 0.3, 0.18)),
      ];
    // CI matrix: nine runners, checks sweeping across them.
    case "matrix":
      return Array.from({ length: 9 }, (_, i) =>
        box(((i % 3) - 1) * 0.56, (Math.floor(i / 3) - 1) * 0.56, 0.4, 0.28, 0.4, {
          anim: "blink",
          phase: (i % 3) * 0.33 + Math.floor(i / 3) * 0.08,
        }),
      );
    // Docker image: layers stacked from base to app, the top one tagged.
    case "image":
      return [1.3, 1.08, 0.86].map((s, i) =>
        box(0, 0, s, 0.22, s, { y: i * 0.27, tone: i === 2 ? "accent" : "base", anim: "bob", phase: i * 0.9 }),
      );
    // Integration suite: the app container next to throwaway Postgres and Redis.
    case "testbed":
      return [
        box(-0.36, 0, 0.9, 0.68, 0.9),
        box(-0.36, 0, 0.34, 0.06, 0.34, { y: 0.68, tone: "accent" }),
        cyl(0.56, -0.34, 0.48, 0.5, { anim: "bob", phase: 0.6 }),
        cyl(0.56, 0.4, 0.48, 0.34, { anim: "bob", phase: 2.1 }),
      ];
  }
}

/** The base view turns this far around the model; layouts are written along and across it. */
export const AZIMUTH = 0.62;

/** Places a stop by screen-ish coordinates: u runs left to right across the view, v toward the viewer. */
function node(kind: Kind, u: number, v: number, w: number, d: number): SceneNode {
  const p = parts(kind);
  const top = Math.max(...p.map((q) => q.y + q.sy * (q.anim === "bar" ? 1.3 : 1)));
  const c = Math.cos(AZIMUTH);
  const s = Math.sin(AZIMUTH);
  return { kind, x: u * c + v * s, z: -u * s + v * c, w, d, parts: p, top };
}

/** Request path, in TOPOLOGY_ORDER: clients, load balancers, EKS, queue + workers, Postgres, observability. */
const REQUEST: Layout = {
  nodes: [
    node("clients", -8.6, 0.4, 2.0, 1.9),
    node("gateway", -5.3, -0.4, 1.7, 1.9),
    node("cluster", -1.8, 0.4, 2.7, 2.7),
    node("queue", 1.8, -0.4, 2.4, 1.8),
    node("database", 5.2, 0.4, 2.0, 2.0),
    node("dashboard", 8.6, -0.4, 2.1, 1.7),
  ],
  edges: [
    { from: 0, to: 1 },
    { from: 1, to: 2 },
    { from: 2, to: 3 },
    { from: 3, to: 4 },
    { from: 4, to: 5 },
    { from: 2, to: 5, tap: true },
    { from: 3, to: 5, tap: true },
  ],
};

/** Delivery pipeline, in PIPELINE order. Deploy lands on the same kind of cluster the requests run on. */
const DELIVERY: Layout = {
  nodes: [
    node("commit", -8.6, 0.4, 1.7, 1.8),
    node("matrix", -5.3, -0.4, 2.0, 2.0),
    node("image", -1.9, 0.4, 1.9, 1.9),
    node("testbed", 1.6, -0.4, 2.1, 1.8),
    node("cluster", 5.1, 0.4, 2.7, 2.7),
    node("dashboard", 8.6, -0.4, 2.1, 1.7),
  ],
  edges: [
    { from: 0, to: 1 },
    { from: 1, to: 2 },
    { from: 2, to: 3 },
    { from: 3, to: 4 },
    { from: 4, to: 5 },
  ],
};

export const LAYOUTS: Record<Mode, Layout> = { request: REQUEST, delivery: DELIVERY };

/** Upper bounds for the instanced meshes, so one allocation serves both tours. */
export const MAX_BOXES = Math.max(
  ...Object.values(LAYOUTS).map((l) => l.nodes.reduce((n, s) => n + s.parts.filter((p) => p.shape === "box").length, 0)),
);
export const MAX_CYLS = Math.max(
  ...Object.values(LAYOUTS).map((l) => l.nodes.reduce((n, s) => n + s.parts.filter((p) => p.shape === "cyl").length, 0)),
);
