/**
 * A small reader and layered layout for the Mermaid flowchart subset the case studies use
 * (`detail.architectureMermaid` in src/data/projects.json). Pure and dependency-free, so the
 * architecture picture is drawn on the server as plain SVG (components/case-study/ArchitectureDiagram).
 *
 * Supported: `flowchart`/`graph` with TB/TD/BT/LR/RL; node shapes `A[ ]`, `A( )`, `A([ ])`, `A(( ))`,
 * `A((( )))`, `A[( )]` (database), `A[[ ]]`, `A[/ /]`, `A{ }`, `A{{ }}`, `A> ]`; quoted labels, bare
 * ids, `<br/>` in labels; edges `-->`, `---`, `-.->`, `-.-`, `==>`, `===`, `<-->`, `--o`, `--x`, longer
 * variants, labels as `-->|text|` and `-- text -->`; chains `A --> B --> C`; `A & B --> C`;
 * `subgraph … end` (with `id [Title]`); `%%` comments; `;` separators. `classDef`, `class`, `style`,
 * `linkStyle`, `click` and `direction` are read and ignored. Anything else makes the whole source
 * unreadable (`parseFlowchart` returns null) so a half-understood diagram is never drawn.
 */

export type Direction = "TB" | "BT" | "LR" | "RL";
export type NodeShape =
  | "rect"
  | "round"
  | "stadium"
  | "circle"
  | "database"
  | "subroutine"
  | "parallelogram"
  | "diamond"
  | "hexagon"
  | "flag";
export type EdgeEnd = "arrow" | "circle" | "cross" | "none";
export type EdgeStroke = "solid" | "dotted" | "thick";

export interface FlowNode {
  id: string;
  label: string; // lines separated by "\n"
  shape: NodeShape;
  group?: string; // id of the innermost subgraph it was first mentioned in
}
export interface FlowEdge {
  from: string;
  to: string;
  label?: string;
  stroke: EdgeStroke;
  head: EdgeEnd; // at `to`
  tail: EdgeEnd; // at `from`
}
export interface FlowGroup {
  id: string;
  title: string;
  parent?: string;
  nodes: string[];
}
export interface Flowchart {
  direction: Direction;
  nodes: FlowNode[];
  edges: FlowEdge[];
  groups: FlowGroup[];
}

/* ------------------------------------------------------------------------------------------ */
/* Parsing                                                                                     */
/* ------------------------------------------------------------------------------------------ */

const HEADER = /^(?:flowchart|graph)(?:-elk)?(?:\s+(TB|TD|BT|RL|LR))?\s*$/i;
const IGNORED = /^(?:classDef|class|style|linkStyle|click|direction|accTitle|accDescr)\b/;
const ID = /^[\wÀ-ɏ]+(?:-[\wÀ-ɏ]+)*/;

/** Shape openers, longest first; each has the closers it accepts. */
const SHAPES: [string, string[], NodeShape][] = [
  ["(((", [")))"], "circle"],
  ["([", ["])"], "stadium"],
  ["((", ["))"], "circle"],
  ["[(", [")]"], "database"],
  ["[[", ["]]"], "subroutine"],
  ["[/", ["/]", "\\]"], "parallelogram"],
  ["[\\", ["\\]", "/]"], "parallelogram"],
  ["{{", ["}}"], "hexagon"],
  ["(", [")"], "round"],
  ["[", ["]"], "rect"],
  ["{", ["}"], "diamond"],
  [">", ["]"], "flag"],
];

// `-- text -->`, `-. text .->`, `== text ==>` (and their open forms).
const LABELLED_EDGE = /^(<|o|x)?(--|==|-\.)(?![-=.>])\s*(.+?)\s*(-{2,}>|={2,}>|\.-+>|-{2,}[ox](?!\w)|={2,}[ox](?!\w)|\.-+(?!>)|-{3,}|={3,})/;
// `-->`, `---`, `-.->`, `-.-`, `==>`, `===`, `<-->`, `--o`, `--x`, `o--o` …
const PLAIN_EDGE = /^(<|o(?=[-=])|x(?=[-=]))?(-{2,}|={2,}|-\.+-)(>|o(?!\w)|x(?!\w))?/;
const PIPE_LABEL = /^\s*\|([^|]*)\|/;

const end = (c: string | undefined): EdgeEnd =>
  c === ">" || c === "<" ? "arrow" : c === "o" ? "circle" : c === "x" ? "cross" : "none";

/** Label text as it is meant to be read: quotes, `<br/>`, simple tags and entities resolved. */
export function cleanLabel(raw: string): string {
  let s = raw.trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1);
  if (s.length >= 2 && s.startsWith("`") && s.endsWith("`")) s = s.slice(1, -1);
  s = s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?[a-z][^<>]*>/gi, "")
    .replace(/#quot;/g, '"')
    .replace(/#amp;/g, "&")
    .replace(/#lt;/g, "<")
    .replace(/#gt;/g, ">")
    .replace(/#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
  return s
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/** Statements: one per line or `;`, with `%%` comments and a front-matter block removed. */
export function splitStatements(source: string): string[] {
  let body = source.replace(/\r\n?/g, "\n");
  const front = /^\s*---\n[\s\S]*?\n---[ \t]*(?:\n|$)/.exec(body);
  if (front) body = body.slice(front[0].length);
  const out: string[] = [];
  for (const line of body.split("\n")) {
    let cur = "";
    let quoted = false;
    let depth = 0;
    for (let k = 0; k < line.length; k++) {
      const ch = line[k];
      if (ch === '"') quoted = !quoted;
      if (!quoted) {
        if (ch === "%" && line[k + 1] === "%" && depth === 0) break;
        if (ch === "[" || ch === "(" || ch === "{") depth++;
        else if (ch === "]" || ch === ")" || ch === "}") depth = Math.max(0, depth - 1);
        else if (ch === ";" && depth === 0) {
          if (cur.trim()) out.push(cur.trim());
          cur = "";
          continue;
        }
      }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

type NodeRef = { id: string; label?: string; shape?: NodeShape };

function readLabel(s: string, from: number, closers: string[]): { label: string; end: number } | null {
  let j = from;
  while (s[j] === " ") j++;
  if (s[j] === '"') {
    const q = s.indexOf('"', j + 1);
    if (q < 0) return null;
    let k = q + 1;
    while (s[k] === " ") k++;
    for (const c of closers) if (s.startsWith(c, k)) return { label: s.slice(j, q + 1), end: k + c.length };
    return null;
  }
  let best = -1;
  let bestLen = 0;
  for (const c of closers) {
    const p = s.indexOf(c, from);
    if (p >= 0 && (best < 0 || p < best)) {
      best = p;
      bestLen = c.length;
    }
  }
  return best < 0 ? null : { label: s.slice(from, best), end: best + bestLen };
}

/** One node/edge statement. Returns null when the statement is not understood. */
function parseChain(s: string): { refs: NodeRef[]; edges: { from: string; to: string; edge: Omit<FlowEdge, "from" | "to"> }[] } | null {
  let i = 0;
  const skip = () => {
    while (i < s.length && /\s/.test(s[i])) i++;
  };

  const readNode = (): NodeRef | null => {
    const m = ID.exec(s.slice(i));
    if (!m) return null;
    const id = m[0];
    i += id.length;
    const cls = /^:::[\w-]+/.exec(s.slice(i));
    if (cls) i += cls[0].length;
    let j = i;
    while (s[j] === " ") j++;
    for (const [open, closers, shape] of SHAPES) {
      if (!s.startsWith(open, j)) continue;
      const lab = readLabel(s, j + open.length, closers);
      if (!lab) continue;
      i = lab.end;
      const cls2 = /^:::[\w-]+/.exec(s.slice(i));
      if (cls2) i += cls2[0].length;
      return { id, label: cleanLabel(lab.label), shape };
    }
    return { id };
  };

  const readGroup = (): NodeRef[] | null => {
    const first = readNode();
    if (!first) return null;
    const group = [first];
    for (;;) {
      const mark = i;
      skip();
      if (s[i] !== "&") {
        i = mark;
        return group;
      }
      i++;
      skip();
      const next = readNode();
      if (!next) return null;
      group.push(next);
    }
  };

  const readEdge = (): Omit<FlowEdge, "from" | "to"> | null => {
    const rest = s.slice(i);
    const lab = LABELLED_EDGE.exec(rest);
    if (lab) {
      i += lab[0].length;
      const [, tail, open, text, close] = lab;
      const body = open + close;
      const headChar = close.endsWith(">") ? ">" : /[ox]$/.test(close) ? close.slice(-1) : undefined;
      return {
        label: cleanLabel(text) || undefined,
        stroke: body.includes(".") ? "dotted" : body.includes("=") ? "thick" : "solid",
        head: end(headChar),
        tail: end(tail),
      };
    }
    const m = PLAIN_EDGE.exec(rest);
    if (!m) return null;
    const [whole, tail, body, head] = m;
    if (!head && (body === "--" || body === "==")) return null; // `--` alone opens a labelled edge
    i += whole.length;
    let label: string | undefined;
    const pipe = PIPE_LABEL.exec(s.slice(i));
    if (pipe) {
      i += pipe[0].length;
      label = cleanLabel(pipe[1]) || undefined;
    }
    return {
      label,
      stroke: body.includes(".") ? "dotted" : body.includes("=") ? "thick" : "solid",
      head: end(head),
      tail: end(tail),
    };
  };

  skip();
  const first = readGroup();
  if (!first) return null;
  const refs = [...first];
  const edges: { from: string; to: string; edge: Omit<FlowEdge, "from" | "to"> }[] = [];
  let prev = first;
  skip();
  while (i < s.length) {
    const edge = readEdge();
    if (!edge) return null;
    skip();
    const next = readGroup();
    if (!next) return null;
    refs.push(...next);
    for (const a of prev) for (const b of next) edges.push({ from: a.id, to: b.id, edge });
    prev = next;
    skip();
  }
  return { refs, edges };
}

function parseSubgraphTitle(rest: string, n: number): { id: string; title: string } {
  const text = rest.trim();
  if (!text) return { id: `subgraph-${n}`, title: "" };
  const withTitle = /^([^\s[]+)\s*\[\s*(.*?)\s*\]$/.exec(text);
  if (withTitle) return { id: withTitle[1], title: cleanLabel(withTitle[2]) };
  if (text.startsWith('"')) return { id: `subgraph-${n}`, title: cleanLabel(text) };
  return { id: text, title: cleanLabel(text) };
}

/** Reads a Mermaid flowchart. Null when the source is not a flowchart this reader understands. */
export function parseFlowchart(source: string | undefined | null): Flowchart | null {
  if (!source || !source.trim()) return null;
  const statements = splitStatements(source);
  if (!statements.length) return null;
  const header = HEADER.exec(statements[0]);
  if (!header) return null;
  const d = (header[1] ?? "TB").toUpperCase();
  const direction: Direction = d === "TD" ? "TB" : (d as Direction);

  const nodes = new Map<string, FlowNode>();
  const edges: FlowEdge[] = [];
  const groups: FlowGroup[] = [];
  const stack: FlowGroup[] = [];

  const touch = (ref: NodeRef) => {
    let node = nodes.get(ref.id);
    if (!node) {
      node = { id: ref.id, label: ref.label ?? ref.id, shape: ref.shape ?? "rect" };
      nodes.set(ref.id, node);
    } else if (ref.label !== undefined) {
      node.label = ref.label;
      node.shape = ref.shape ?? node.shape;
    }
    const g = stack[stack.length - 1];
    if (g && node.group === undefined) {
      node.group = g.id;
      g.nodes.push(node.id);
    }
  };

  for (const st of statements.slice(1)) {
    if (/^end$/i.test(st)) {
      if (!stack.length) return null;
      stack.pop();
      continue;
    }
    const sub = /^subgraph\b(.*)$/i.exec(st);
    if (sub) {
      const { id, title } = parseSubgraphTitle(sub[1], groups.length + 1);
      const g: FlowGroup = { id, title, parent: stack[stack.length - 1]?.id, nodes: [] };
      groups.push(g);
      stack.push(g);
      continue;
    }
    if (IGNORED.test(st)) continue;
    const chain = parseChain(st);
    if (!chain) return null;
    chain.refs.forEach(touch);
    for (const e of chain.edges) edges.push({ from: e.from, to: e.to, ...e.edge });
  }
  if (stack.length || !nodes.size) return null;

  // A node named after a subgraph (an edge to the subgraph itself) reads as the subgraph's title.
  for (const g of groups) {
    const n = nodes.get(g.id);
    if (n && n.label === n.id && g.title) n.label = g.title;
  }
  for (const e of edges) if (e.label === undefined) delete e.label;

  return { direction, nodes: [...nodes.values()], edges, groups: groups.filter((g) => g.nodes.length > 0) };
}

/** Labels on one line, for text alternatives. */
export const flatLabel = (label: string) => label.replace(/\n/g, " ");

/** The diagram as sentences: one per connection, then any node with no connection. */
export function describeConnections(chart: Flowchart): string[] {
  const label = new Map(chart.nodes.map((n) => [n.id, flatLabel(n.label)]));
  const linked = new Set<string>();
  const lines = chart.edges.map((e) => {
    linked.add(e.from);
    linked.add(e.to);
    const arrow = e.head !== "none" && e.tail !== "none" ? "↔" : e.head === "none" && e.tail !== "none" ? "←" : e.head === "none" ? "—" : "→";
    return `${label.get(e.from)} ${arrow} ${label.get(e.to)}${e.label ? ` (${flatLabel(e.label)})` : ""}`;
  });
  for (const n of chart.nodes) if (!linked.has(n.id)) lines.push(flatLabel(n.label));
  return lines;
}

/* ------------------------------------------------------------------------------------------ */
/* Label wrapping                                                                              */
/* ------------------------------------------------------------------------------------------ */

/** Breaks a word that is longer than a line after `-`, `/`, `.`, `_` or `+`, then hard at `max`. */
function breakWord(word: string, max: number): string[] {
  const parts = word.match(/[^-/._+]*[-/._+]*/g)?.filter(Boolean) ?? [word];
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if (cur && cur.length + p.length > max) {
      out.push(cur);
      cur = "";
    }
    cur += p;
    while (cur.length > max) {
      out.push(cur.slice(0, max));
      cur = cur.slice(max);
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** Wraps a label into lines of at most `maxChars` characters (explicit line breaks are kept). */
export function wrapLabel(text: string, maxChars: number): string[] {
  const max = Math.max(4, Math.floor(maxChars));
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(" ").filter(Boolean)) {
      const pieces = word.length > max ? breakWord(word, max) : [word];
      pieces.forEach((piece, k) => {
        const joiner = k === 0 && line ? " " : "";
        if (!line) line = piece;
        else if (line.length + joiner.length + piece.length <= max) line += joiner + piece;
        else {
          lines.push(line);
          line = piece;
        }
      });
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [""];
}

/* ------------------------------------------------------------------------------------------ */
/* Layout                                                                                      */
/* ------------------------------------------------------------------------------------------ */

export interface LayoutMetrics {
  fontSize: number;
  lineHeight: number;
  charWidth: number;
  padX: number;
  padY: number;
  minWidth: number;
  nodeGap: number; // between neighbours in one rank
  rankGap: number; // between ranks
  labelFontSize: number;
  labelLineHeight: number;
  labelCharWidth: number;
  margin: number;
}

export interface LayoutOptions extends LayoutMetrics {
  /** Orientation to draw in (defaults to the chart's own). */
  direction?: Direction;
  /** Longest node-label line, in characters. */
  maxChars: number;
  /** Stagger any rank wider than this (across the flow) over two ranks. */
  maxRankWidth?: number;
}

export type Point = [number, number];

export interface LaidNode {
  id: string;
  lines: string[];
  shape: NodeShape;
  group?: number; // index into `groups`
  rank: number;
  x: number; // top-left
  y: number;
  w: number;
  h: number;
}

export interface LaidHead {
  kind: EdgeEnd;
  tip: Point;
  dir: Point; // unit vector pointing into the node
}

export interface LaidEdge {
  from: string; // real source (data direction)
  to: string;
  d: string; // SVG path
  stroke: EdgeStroke;
  heads: LaidHead[];
  label?: { lines: string[]; x: number; y: number; w: number; h: number }; // centre x/y
  rank: number; // rank of the real source
  waypoints: Point[]; // 7 points evenly spaced along the edge, source to target
}

export interface FlowLayout {
  direction: Direction;
  maxChars: number;
  width: number;
  height: number;
  ranks: number;
  nodes: LaidNode[];
  edges: LaidEdge[];
  groups: { id: string; title: string }[];
  fontSize: number;
  lineHeight: number;
  labelFontSize: number;
  labelLineHeight: number;
}

export const ARROW = 7;
const R2 = (v: number) => Math.round(v * 100) / 100;

type V = {
  real: number; // node index, or -1 for a bend point of a long edge
  layer: number;
  cross: number; // size across the flow
  flow: number; // size along the flow
  pos: number; // centre, across the flow
  order: number;
  label?: { lines: string[]; w: number; h: number };
};

type RenderEdge = { from: number; to: number; label?: string; stroke: EdgeStroke; head: EdgeEnd; tail: EdgeEnd };

/** Pool-adjacent-violators: positions in a fixed order, at least `sep[i]` apart, closest to `want`. */
function isotonic(want: number[], sep: number[]): number[] {
  const n = want.length;
  const off: number[] = [0];
  for (let i = 1; i < n; i++) off[i] = off[i - 1] + sep[i - 1];
  const e = want.map((w, i) => w - off[i]);
  const blocks: { sum: number; count: number }[] = [];
  for (const v of e) {
    blocks.push({ sum: v, count: 1 });
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1];
      const a = blocks[blocks.length - 2];
      if (a.sum / a.count <= b.sum / b.count) break;
      a.sum += b.sum;
      a.count += b.count;
      blocks.pop();
    }
  }
  const out: number[] = [];
  for (const b of blocks) for (let k = 0; k < b.count; k++) out.push(b.sum / b.count + off[out.length]);
  return out;
}

function cubicPoint(p: Point, c1: Point, c2: Point, q: Point, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p[0] + b * c1[0] + c * c2[0] + d * q[0], a * p[1] + b * c1[1] + c * c2[1] + d * q[1]];
}

/** Smooth path through `pts`, leaving and entering every point along the flow axis. */
function segments(pts: Point[], vertical: boolean): [Point, Point, Point, Point][] {
  const out: [Point, Point, Point, Point][] = [];
  for (let k = 0; k + 1 < pts.length; k++) {
    const p = pts[k];
    const q = pts[k + 1];
    const c1: Point = vertical ? [p[0], (p[1] + q[1]) / 2] : [(p[0] + q[0]) / 2, p[1]];
    const c2: Point = vertical ? [q[0], (p[1] + q[1]) / 2] : [(p[0] + q[0]) / 2, q[1]];
    out.push([p, c1, c2, q]);
  }
  return out;
}

/** `count` points evenly spaced along the curve. */
function sample(segs: [Point, Point, Point, Point][], count: number): Point[] {
  const dense: Point[] = [];
  for (const [p, c1, c2, q] of segs) for (let t = 0; t <= 24; t++) if (t > 0 || !dense.length) dense.push(cubicPoint(p, c1, c2, q, t / 24));
  const len: number[] = [0];
  for (let k = 1; k < dense.length; k++) len[k] = len[k - 1] + Math.hypot(dense[k][0] - dense[k - 1][0], dense[k][1] - dense[k - 1][1]);
  const total = len[len.length - 1] || 1;
  const out: Point[] = [];
  let k = 0;
  for (let s = 0; s < count; s++) {
    const want = (total * s) / (count - 1);
    while (k < len.length - 2 && len[k + 1] < want) k++;
    const span = len[k + 1] - len[k] || 1;
    const t = Math.min(1, Math.max(0, (want - len[k]) / span));
    out.push([R2(dense[k][0] + (dense[k + 1][0] - dense[k][0]) * t), R2(dense[k][1] + (dense[k + 1][1] - dense[k][1]) * t)]);
  }
  return out;
}

/** Lays the chart out in layers (Sugiyama style): ranks by longest path, crossings reduced by barycentre. */
export function layoutFlowchart(chart: Flowchart, o: LayoutOptions): FlowLayout {
  const direction = o.direction ?? chart.direction;
  const horizontal = direction === "LR" || direction === "RL";
  const n = chart.nodes.length;
  const index = new Map(chart.nodes.map((nd, k) => [nd.id, k]));
  const groupIndex = new Map(chart.groups.map((g, k) => [g.id, k]));

  // Edges as drawn: an unlabelled pair A→B, B→A becomes one line with two heads.
  const edges: RenderEdge[] = [];
  for (const e of chart.edges) {
    const a = index.get(e.from)!;
    const b = index.get(e.to)!;
    if (a === b) continue; // self-loops are listed in the text alternative only
    if (!e.label && e.tail === "none") {
      const twin = edges.find((r) => r.from === b && r.to === a && !r.label && r.stroke === e.stroke && r.tail === "none");
      if (twin) {
        twin.tail = e.head;
        continue;
      }
    }
    if (edges.some((r) => r.from === a && r.to === b && r.label === e.label && r.stroke === e.stroke && r.head === e.head && r.tail === e.tail)) continue;
    edges.push({ from: a, to: b, label: e.label, stroke: e.stroke, head: e.head, tail: e.tail });
  }

  // Break cycles: depth-first from the nodes in the order the source first links them.
  const out: number[][] = Array.from({ length: n }, () => []);
  edges.forEach((e, k) => out[e.from].push(k));
  const state = new Array(n).fill(0);
  const reversed = new Array(edges.length).fill(false);
  const visit = (u: number) => {
    state[u] = 1;
    for (const k of out[u]) {
      const v = edges[k].to;
      if (state[v] === 1) reversed[k] = true;
      else if (state[v] === 0) visit(v);
    }
    state[u] = 2;
  };
  for (const e of edges) if (state[e.from] === 0) visit(e.from);
  for (let u = 0; u < n; u++) if (state[u] === 0) visit(u);

  const lu = (k: number) => (reversed[k] ? edges[k].to : edges[k].from);
  const lv = (k: number) => (reversed[k] ? edges[k].from : edges[k].to);

  // Longest-path ranks.
  const preds: number[][] = Array.from({ length: n }, () => []);
  const succs: number[][] = Array.from({ length: n }, () => []);
  edges.forEach((_, k) => {
    succs[lu(k)].push(lv(k));
    preds[lv(k)].push(lu(k));
  });
  const indeg = preds.map((p) => p.length);
  const queue = chart.nodes.map((_, k) => k).filter((k) => indeg[k] === 0);
  const topo: number[] = [];
  const rank = new Array(n).fill(0);
  while (queue.length) {
    const u = queue.shift()!;
    topo.push(u);
    for (const v of succs[u]) {
      rank[v] = Math.max(rank[v], rank[u] + 1);
      if (--indeg[v] === 0) queue.push(v);
    }
  }
  // A source that only feeds something further down sits right above it, not at the top.
  for (const u of [...topo].reverse()) {
    if (preds[u].length === 0 && succs[u].length > 0) rank[u] = Math.min(...succs[u].map((v) => rank[v])) - 1;
  }
  const used = [...new Set(rank)].sort((a, b) => a - b);
  const compact = new Map(used.map((r, k) => [r, k]));
  for (let u = 0; u < n; u++) rank[u] = compact.get(rank[u])!;

  // Node boxes.
  const lines = chart.nodes.map((nd) => wrapLabel(nd.label, o.maxChars));
  const boxW = lines.map((ls) => Math.max(o.minWidth, Math.ceil(Math.max(...ls.map((l) => l.length)) * o.charWidth + 2 * o.padX)));
  const boxH = chart.nodes.map((nd, k) => lines[k].length * o.lineHeight + 2 * o.padY + (nd.shape === "database" ? 8 : 0));

  // A rank too wide for the page is staggered: every other node that nothing below depends on
  // moves down one rank (a fan-out of four becomes two rows of two).
  if (o.maxRankWidth) {
    const crossOf = (u: number) => (horizontal ? boxH[u] : boxW[u]);
    for (let r = 0; r <= Math.max(...rank); r++) {
      const members = chart.nodes.map((_, u) => u).filter((u) => rank[u] === r);
      const through = edges.filter((_, k) => rank[lu(k)] < r && rank[lv(k)] > r).length;
      const span = members.reduce((s, u) => s + crossOf(u), 0) + (members.length - 1) * o.nodeGap + through * o.nodeGap * 0.6 + 2 * o.margin;
      if (span <= o.maxRankWidth) continue;
      const movable = members.filter((u) => succs[u].every((v) => rank[v] >= r + 2));
      if (movable.length < 2) continue;
      movable.filter((_, k) => k % 2 === 1).forEach((u) => (rank[u] = r + 1));
    }
  }
  const ranks = Math.max(...rank) + 1;

  // Layered graph: real nodes on even layers, bend points (and edge labels) in between.
  const vs: V[] = chart.nodes.map((_, k) => ({
    real: k,
    layer: rank[k] * 2,
    cross: horizontal ? boxH[k] : boxW[k],
    flow: horizontal ? boxW[k] : boxH[k],
    pos: 0,
    order: k,
  }));
  const chains: number[][] = edges.map((e, k) => {
    const a = lu(k);
    const b = lv(k);
    const chain = [a];
    const from = vs[a].layer;
    const to = vs[b].layer;
    const mid = Math.floor((from + to) / 2) | 1;
    for (let L = from + 1; L < to; L++) {
      const v: V = { real: -1, layer: L, cross: 0, flow: 0, pos: 0, order: vs.length };
      if (e.label && L === Math.min(Math.max(mid, from + 1), to - 1)) {
        const ls = wrapLabel(e.label, Math.max(8, o.maxChars));
        const w = Math.ceil(Math.max(...ls.map((l) => l.length)) * o.labelCharWidth + 10);
        const h = ls.length * o.labelLineHeight + 4;
        v.label = { lines: ls, w, h };
        v.cross = horizontal ? h : w;
        v.flow = horizontal ? w : h;
      }
      chain.push(vs.length);
      vs.push(v);
    }
    chain.push(b);
    return chain;
  });

  const layerCount = Math.max(...vs.map((v) => v.layer)) + 1;
  const layers: number[][] = Array.from({ length: layerCount }, () => []);
  vs.forEach((v, k) => layers[v.layer].push(k));
  const up: number[][] = vs.map(() => []);
  const down: number[][] = vs.map(() => []);
  for (const c of chains)
    for (let k = 0; k + 1 < c.length; k++) {
      down[c[k]].push(c[k + 1]);
      up[c[k + 1]].push(c[k]);
    }

  // Ordering: barycentre sweeps, keeping the ordering with the fewest crossings.
  const at = new Array(vs.length).fill(0);
  layers.forEach((layer) => {
    layer.sort((a, b) => vs[a].order - vs[b].order);
    layer.forEach((v, k) => (at[v] = k));
  });
  const crossings = () => {
    let c = 0;
    for (let L = 0; L + 1 < layerCount; L++) {
      const segs: [number, number][] = [];
      for (const v of layers[L]) for (const w of down[v]) segs.push([at[v], at[w]]);
      for (let a = 0; a < segs.length; a++)
        for (let b = a + 1; b < segs.length; b++) if ((segs[a][0] - segs[b][0]) * (segs[a][1] - segs[b][1]) < 0) c++;
    }
    return c;
  };
  let best = layers.map((l) => [...l]);
  let bestC = crossings();
  for (let it = 0; it < 16 && bestC > 0; it++) {
    const goingDown = it % 2 === 0;
    const order = goingDown ? layers.map((_, L) => L).slice(1) : layers.map((_, L) => L).reverse().slice(1);
    for (const L of order) {
      const bary = new Map<number, number>();
      for (const v of layers[L]) {
        const nb = goingDown ? up[v] : down[v];
        bary.set(v, nb.length ? nb.reduce((s, w) => s + at[w], 0) / nb.length : at[v]);
      }
      layers[L].sort((a, b) => bary.get(a)! - bary.get(b)! || at[a] - at[b]);
      layers[L].forEach((v, k) => (at[v] = k));
    }
    const c = crossings();
    if (c < bestC) {
      bestC = c;
      best = layers.map((l) => [...l]);
    }
  }
  best.forEach((l, L) => {
    layers[L] = l;
    l.forEach((v, k) => (at[v] = k));
  });

  // Positions across the flow: pulled towards neighbours, never closer than the gaps allow.
  const gapBetween = (a: number, b: number) => {
    const ra = vs[a].real >= 0 || vs[a].label;
    const rb = vs[b].real >= 0 || vs[b].label;
    const g = ra && rb ? o.nodeGap : ra || rb ? o.nodeGap * 0.6 : 8;
    return (vs[a].cross + vs[b].cross) / 2 + g;
  };
  for (const layer of layers) {
    let p = 0;
    layer.forEach((v, k) => {
      if (k > 0) p += gapBetween(layer[k - 1], v);
      vs[v].pos = p;
    });
    const mid = p / 2;
    for (const v of layer) vs[v].pos -= mid;
  }
  const place = (L: number, mode: "up" | "down" | "both") => {
    const layer = layers[L];
    if (!layer.length) return;
    const want = layer.map((v) => {
      const nb = mode === "up" ? up[v] : mode === "down" ? down[v] : [...up[v], ...down[v]];
      return nb.length ? nb.reduce((s, w) => s + vs[w].pos, 0) / nb.length : vs[v].pos;
    });
    const sep = layer.slice(1).map((v, k) => gapBetween(layer[k], v));
    isotonic(want, sep).forEach((p, k) => (vs[layer[k]].pos = p));
  };
  for (let it = 0; it < 12; it++) {
    for (let L = 1; L < layerCount; L++) place(L, "up");
    for (let L = layerCount - 2; L >= 0; L--) place(L, "down");
  }
  for (let it = 0; it < 4; it++) for (let L = 0; L < layerCount; L++) place(L, "both");

  // Positions along the flow.
  const thick = layers.map((layer) => Math.max(0, ...layer.map((v) => vs[v].flow)));
  const layerStart: number[] = [];
  let f = o.margin;
  for (let L = 0; L < layerCount; L++) {
    if (L > 0) f += o.rankGap / 2;
    layerStart[L] = f;
    f += thick[L];
  }
  const flowEnd = f + o.margin;
  const centre = (v: number) => layerStart[vs[v].layer] + thick[vs[v].layer] / 2;

  let minC = Infinity;
  let maxC = -Infinity;
  for (const v of vs) {
    minC = Math.min(minC, v.pos - v.cross / 2);
    maxC = Math.max(maxC, v.pos + v.cross / 2);
  }
  const crossEnd = maxC - minC + 2 * o.margin;
  const width = R2(horizontal ? flowEnd : crossEnd);
  const height = R2(horizontal ? crossEnd : flowEnd);

  // Layout space (c = across, f = along) to SVG space, mirrored for BT and RL.
  const toXY = (c: number, fl: number): Point => {
    const cc = c - minC + o.margin;
    let x = horizontal ? fl : cc;
    let y = horizontal ? cc : fl;
    if (direction === "RL") x = width - x;
    if (direction === "BT") y = height - y;
    return [R2(x), R2(y)];
  };

  const nodes: LaidNode[] = chart.nodes.map((nd, k) => {
    const [cx, cy] = toXY(vs[k].pos, centre(k));
    return {
      id: nd.id,
      lines: lines[k],
      shape: nd.shape,
      group: nd.group !== undefined ? groupIndex.get(nd.group) : undefined,
      rank: rank[k],
      x: R2(cx - boxW[k] / 2),
      y: R2(cy - boxH[k] / 2),
      w: boxW[k],
      h: boxH[k],
    };
  });

  // Ports: the edges leaving (or entering) one side of a node are spread along that side.
  const port = new Map<string, number>();
  const spread = (v: number, others: number[], side: "out" | "in") => {
    const sorted = [...new Set(others)].sort((a, b) => vs[a].pos - vs[b].pos);
    const span = Math.min(vs[v].cross * 0.6, (sorted.length - 1) * 14);
    sorted.forEach((w, k) => port.set(`${side}:${v}:${w}`, sorted.length > 1 ? -span / 2 + (span * k) / (sorted.length - 1) : 0));
  };
  vs.forEach((v, k) => {
    if (v.real < 0) return;
    spread(k, down[k], "out");
    spread(k, up[k], "in");
  });

  const laidEdges: LaidEdge[] = edges.map((e, k) => {
    const c = chains[k];
    const a = c[0];
    const b = c[c.length - 1];
    const pts: Point[] = [];
    pts.push(toXY(vs[a].pos + (port.get(`out:${a}:${c[1]}`) ?? 0), centre(a) + vs[a].flow / 2));
    for (const v of c.slice(1, -1)) pts.push(toXY(vs[v].pos, centre(v)));
    pts.push(toXY(vs[b].pos + (port.get(`in:${b}:${c[c.length - 2]}`) ?? 0), centre(b) - vs[b].flow / 2));

    // Heads at the layout ends (a reversed edge was laid out target-first).
    const endKind = reversed[k] ? e.tail : e.head;
    const startKind = reversed[k] ? e.head : e.tail;
    const ax = horizontal ? 0 : 1; // the flow axis in SVG space
    const heads: LaidHead[] = [];
    const drawn = pts.map((p) => [...p] as Point);
    const last = drawn.length - 1;
    const endSign = Math.sign(pts[last][ax] - pts[last - 1][ax]) || 1;
    const startSign = Math.sign(pts[1][ax] - pts[0][ax]) || 1;
    if (endKind !== "none") {
      drawn[last][ax] = R2(drawn[last][ax] - endSign * ARROW);
      heads.push({ kind: endKind, tip: pts[last], dir: ax ? [0, endSign] : [endSign, 0] });
    }
    if (startKind !== "none") {
      drawn[0][ax] = R2(drawn[0][ax] + startSign * ARROW);
      heads.push({ kind: startKind, tip: pts[0], dir: ax ? [0, -startSign] : [-startSign, 0] });
    }
    const segs = segments(drawn, !horizontal);
    const d =
      `M${drawn[0][0]},${drawn[0][1]}` +
      segs.map(([, c1, c2, q]) => `C${R2(c1[0])},${R2(c1[1])} ${R2(c2[0])},${R2(c2[1])} ${q[0]},${q[1]}`).join("");
    let waypoints = sample(segments(pts, !horizontal), 7);
    if (reversed[k]) waypoints = waypoints.reverse();

    const labelV = c.find((v) => vs[v].label);
    let label: LaidEdge["label"];
    if (labelV !== undefined) {
      const lb = vs[labelV].label!;
      const [lx, ly] = toXY(vs[labelV].pos, centre(labelV));
      label = { lines: lb.lines, x: lx, y: ly, w: lb.w, h: lb.h };
    }
    return {
      from: chart.nodes[e.from].id,
      to: chart.nodes[e.to].id,
      d,
      stroke: e.stroke,
      heads,
      label,
      rank: rank[e.from],
      waypoints,
    };
  });

  return {
    direction,
    maxChars: o.maxChars,
    width,
    height,
    ranks,
    nodes,
    edges: laidEdges,
    groups: chart.groups.map((g) => ({ id: g.id, title: g.title || g.id })),
    fontSize: o.fontSize,
    lineHeight: o.lineHeight,
    labelFontSize: o.labelFontSize,
    labelLineHeight: o.labelLineHeight,
  };
}

/** Metrics for mono labels at 12 px (character width measured generously so labels never clip). */
export const DIAGRAM_METRICS: LayoutMetrics = {
  fontSize: 12,
  lineHeight: 15,
  charWidth: 7.5,
  padX: 10,
  padY: 9,
  minWidth: 56,
  nodeGap: 20,
  rankGap: 44,
  labelFontSize: 11,
  labelLineHeight: 13,
  labelCharWidth: 6.9,
  margin: 6,
};

export const NARROW_METRICS: LayoutMetrics = { ...DIAGRAM_METRICS, padX: 8, padY: 8, minWidth: 48, nodeGap: 12, rankGap: 38 };

/**
 * The first layout that fits `maxWidth`: each orientation in turn, with ever shorter label lines.
 * If none fits, the narrowest one (it is scaled down to the container).
 */
export function fitLayout(chart: Flowchart, maxWidth: number, metrics: LayoutMetrics, directions: Direction[], charSteps: number[]): FlowLayout {
  let narrowest: FlowLayout | null = null;
  for (const direction of directions)
    for (const maxChars of charSteps) {
      const l = layoutFlowchart(chart, { ...metrics, direction, maxChars, maxRankWidth: maxWidth });
      if (l.width <= maxWidth) return l;
      if (!narrowest || l.width < narrowest.width) narrowest = l;
    }
  return narrowest!;
}

export const WIDE_MAX = 700;
export const NARROW_MAX = 300;

/**
 * The two pictures a page needs: `wide` keeps the chart's own direction when it fits the column
 * (else top-to-bottom), `narrow` is always vertical for phones. `narrow` is null when `wide` already
 * fits a phone.
 */
export function diagramLayouts(chart: Flowchart): { wide: FlowLayout; narrow: FlowLayout | null } {
  const vertical: Direction = chart.direction === "BT" ? "BT" : "TB";
  const own = chart.direction === "LR" || chart.direction === "RL" ? [chart.direction, vertical] : [vertical];
  const wide = fitLayout(chart, WIDE_MAX, DIAGRAM_METRICS, own, [20, 16, 12]);
  if ((wide.direction === "TB" || wide.direction === "BT") && wide.width <= NARROW_MAX) return { wide, narrow: null };
  const narrow = fitLayout(chart, NARROW_MAX, NARROW_METRICS, [vertical], [18, 14, 12, 10, 9, 8]);
  return { wide, narrow };
}
