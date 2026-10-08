import {
  Activity,
  Bot,
  Boxes,
  Container,
  Database,
  GitBranch,
  KeyRound,
  Network,
  PiggyBank,
  Scaling,
  Server,
  ShieldCheck,
  Siren,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import graph from "@/data/skill-graph.json";
import skills from "@/data/skills.json";
import projects from "@/data/projects.json";
import { getToolIcon } from "@/lib/tool-icons";

export type Cat = "language" | "platform" | "tool" | "outcome" | "hub";

export interface SkillNode {
  id: string;
  cat: Cat;
  label?: string;
  /** Key in tool-icons.ts when it differs from `id`. */
  iconKey?: string;
  /** Name in skills.json when it differs from `id`. */
  skill?: string;
  lucide?: string;
  info?: string;
  projects?: string[];
}

export interface SkillLink {
  source: string;
  target: string;
  strength: number;
}

export const SKILL_NODES = graph.nodes as SkillNode[];
export const SKILL_LINKS = graph.links as SkillLink[];
export const START_ID: string = graph.start;

// Reactive Resume's stage hues: equal lightness and chroma, so no category shouts.
export const CAT_COLOR: Record<Cat, string> = {
  language: "#5590CC",
  platform: "#579F68",
  tool: "#AF8433",
  outcome: "#00A0A6",
  hub: "#579F68",
};

export const CAT_LABEL: Record<Cat, string> = {
  language: "Language",
  platform: "Platform",
  tool: "Tool",
  outcome: "Outcome",
  hub: "Start here",
};

export const LUCIDE_ICONS: Record<string, LucideIcon> = {
  Server,
  ShieldCheck,
  PiggyBank,
  Activity,
  Bot,
  Workflow,
  Boxes,
  Container,
  Database,
  GitBranch,
  KeyRound,
  Network,
  Scaling,
  Siren,
};

const BY_ID = new Map(SKILL_NODES.map((n) => [n.id, n]));
export const nodeById = (id: string): SkillNode | undefined => BY_ID.get(id);
export const labelOf = (n: SkillNode): string => n.label ?? n.id;
export const iconUrlOf = (n: SkillNode): string | null =>
  getToolIcon(n.iconKey ?? n.id)?.url ?? null;

const CAT_ORDER: Cat[] = ["outcome", "platform", "tool", "language", "hub"];

const ADJACENT = (() => {
  const m = new Map<string, { id: string; strength: number }[]>();
  for (const n of SKILL_NODES) m.set(n.id, []);
  for (const l of SKILL_LINKS) {
    m.get(l.source)?.push({ id: l.target, strength: l.strength });
    m.get(l.target)?.push({ id: l.source, strength: l.strength });
  }
  return m;
})();

/** Ids directly connected to `id`, in no particular order. */
export const neighborIds = (id: string): Set<string> =>
  new Set((ADJACENT.get(id) ?? []).map((a) => a.id));

/** Connected nodes, strongest links first, capped so they fit around the focus. */
export function neighborsOf(id: string, max = 8): SkillNode[] {
  return (ADJACENT.get(id) ?? [])
    .slice()
    .sort((a, b) => b.strength - a.strength)
    .slice(0, max)
    .map((a) => BY_ID.get(a.id))
    .filter((n): n is SkillNode => !!n)
    .sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || a.id.localeCompare(b.id));
}

const SKILL_INFO = new Map<string, { level?: number; description: string }>();
for (const c of skills.categories) {
  for (const s of c.skills) SKILL_INFO.set(s.name, { level: s.level, description: s.description });
}

export function infoFor(node: SkillNode): { level?: number; text: string } {
  const s = SKILL_INFO.get(node.skill ?? node.id);
  return { level: s?.level, text: s?.description ?? node.info ?? "" };
}

const PROJECTS = new Map(
  projects.projects.map((p) => [p.slug, { slug: p.slug, name: p.name, metric: p.metrics?.[0] ?? "" }]),
);

export interface ProjectRef {
  slug: string;
  name: string;
  metric: string;
}

export const projectsFor = (node: SkillNode): ProjectRef[] =>
  (node.projects ?? []).map((s) => PROJECTS.get(s)).filter((p): p is ProjectRef => !!p);

export const edgeKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

// Hop distance of every node from the start node (breadth-first).
const DIST = (() => {
  const d = new Map<string, number>([[START_ID, 0]]);
  const queue = [START_ID];
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i];
    for (const a of ADJACENT.get(u) ?? []) {
      if (!d.has(a.id)) {
        d.set(a.id, (d.get(u) ?? 0) + 1);
        queue.push(a.id);
      }
    }
  }
  return d;
})();

export const distFromStart = (id: string): number => DIST.get(id) ?? Infinity;

export interface Route {
  /** One representative chain from the start node to `id`, in order. */
  chain: string[];
  /** Every node on any shortest route from the start node to `id`. */
  nodes: Set<string>;
  /** Every connection on those routes, as `edgeKey`s. */
  edges: Set<string>;
}

/** The ways to get from the centre (DevOps) to `id` along the shortest connections. */
export function routeTo(id: string): Route {
  const nodes = new Set<string>([id]);
  const edges = new Set<string>();
  const chain: string[] = [id];
  if (!DIST.has(id)) return { chain, nodes, edges };

  let frontier = [id];
  while (frontier.length) {
    const next: string[] = [];
    for (const u of frontier) {
      for (const a of ADJACENT.get(u) ?? []) {
        if ((DIST.get(a.id) ?? -1) === (DIST.get(u) ?? 0) - 1) {
          edges.add(edgeKey(u, a.id));
          if (!nodes.has(a.id)) {
            nodes.add(a.id);
            next.push(a.id);
          }
        }
      }
    }
    frontier = next;
  }

  // Representative chain: always step to the strongest parent.
  let cur = id;
  while (cur !== START_ID) {
    const parents = (ADJACENT.get(cur) ?? [])
      .filter((a) => (DIST.get(a.id) ?? -1) === (DIST.get(cur) ?? 0) - 1)
      .sort((a, b) => b.strength - a.strength);
    if (!parents.length) break;
    cur = parents[0].id;
    chain.unshift(cur);
  }
  return { chain, nodes, edges };
}
