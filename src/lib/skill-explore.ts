import { SKILL_NODES, labelOf, nodeById, type SkillNode } from "@/lib/skill-graph";

/**
 * Joins the skills list ("skills & expertise") to the skill-dependency graph below it, so a skill
 * in a category dialog can be followed to where it sits in the map.
 */

/** Fired on `window` with the node id as `detail`; the skill explorer starts its trail there. */
export const SKILL_EXPLORE_EVENT = "skill-explore";

/** The graph node for a skill name, matched exactly (by id or label) and case-insensitively. */
export function nodeForSkill(name: string): SkillNode | undefined {
  const q = name.trim().toLowerCase();
  if (!q) return undefined;
  return SKILL_NODES.find((n) => n.id.toLowerCase() === q || labelOf(n).toLowerCase() === q);
}

const scrollToGraph = () => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("skill-graph")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
};

/** Bring the graph into view without changing where it starts. */
export function showSkillGraph() {
  if (typeof window !== "undefined") scrollToGraph();
}

/** Scroll to the graph and start exploring from this node. Unknown ids do nothing. */
export function requestSkillExplore(id: string) {
  if (typeof window === "undefined" || !nodeById(id)) return;
  scrollToGraph();
  window.dispatchEvent(new CustomEvent<string>(SKILL_EXPLORE_EVENT, { detail: id }));
}
