import { describe, expect, it } from "vitest";
import { SKILL_LINKS, SKILL_NODES, START_ID, distFromStart, edgeKey, neighborIds, neighborsOf, nodeById, routeTo } from "./skill-graph";

// Invariants over the real graph (src/data/skill-graph.json), so they keep holding as nodes
// and links are added. The terminal's `route <skill>` command and the graph view rely on these.

const linked = (a: string, b: string) => neighborIds(a).has(b);

describe("skill graph", () => {
  it("has unique node ids and links only between known nodes", () => {
    const ids = SKILL_NODES.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of SKILL_LINKS) {
      expect(nodeById(l.source), l.source).toBeDefined();
      expect(nodeById(l.target), l.target).toBeDefined();
    }
  });

  it("reaches every skill from the start node", () => {
    expect(distFromStart(START_ID)).toBe(0);
    const unreachable = SKILL_NODES.filter((n) => !Number.isFinite(distFromStart(n.id))).map((n) => n.id);
    expect(unreachable).toEqual([]);
  });

  it("routes every skill along a shortest chain of real connections", () => {
    for (const n of SKILL_NODES) {
      const { chain, nodes, edges } = routeTo(n.id);
      expect(chain[0], n.id).toBe(START_ID);
      expect(chain.at(-1)).toBe(n.id);
      expect(chain.length).toBe(distFromStart(n.id) + 1);
      chain.slice(1).forEach((id, i) => {
        expect(linked(chain[i], id), `${chain[i]} -> ${id}`).toBe(true);
        expect(edges.has(edgeKey(chain[i], id))).toBe(true);
      });
      for (const id of chain) expect(nodes.has(id)).toBe(true);
      // Every highlighted connection steps exactly one hop closer to the start.
      for (const key of edges) {
        const [a, b] = key.split("|");
        expect(nodes.has(a) && nodes.has(b)).toBe(true);
        expect(Math.abs(distFromStart(a) - distFromStart(b))).toBe(1);
      }
    }
  });

  it("returns just the node for an unknown id", () => {
    const r = routeTo("not-a-skill");
    expect(r.chain).toEqual(["not-a-skill"]);
    expect(r.edges.size).toBe(0);
  });

  it("keys connections the same way in both directions", () => {
    expect(edgeKey("AWS", "Terraform")).toBe(edgeKey("Terraform", "AWS"));
  });

  it("lists at most `max` neighbours, all actually connected", () => {
    const ns = neighborsOf(START_ID, 3);
    expect(ns.length).toBeLessThanOrEqual(3);
    for (const n of ns) expect(linked(START_ID, n.id)).toBe(true);
  });
});
