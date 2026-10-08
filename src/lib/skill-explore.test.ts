import { describe, expect, it } from "vitest";
import skills from "@/data/skills.json";
import { START_ID, nodeById } from "@/lib/skill-graph";
import { SKILL_EXPLORE_EVENT, nodeForSkill } from "./skill-explore";

describe("skill-explore", () => {
  it("finds graph nodes by exact name, ignoring case and spacing", () => {
    expect(nodeForSkill("AWS")?.id).toBe("AWS");
    expect(nodeForSkill("  terraform ")?.id).toBe("Terraform");
    expect(nodeForSkill("kubernetes")).toBeDefined();
  });

  it("does not guess: partial or unknown names have no node", () => {
    expect(nodeForSkill("")).toBeUndefined();
    expect(nodeForSkill("Amazon EKS")).toBeUndefined(); // not a node of its own
    expect(nodeForSkill("terra")).toBeUndefined();
    expect(nodeForSkill("Fortran")).toBeUndefined();
  });

  it("every node it returns exists in the graph", () => {
    for (const c of skills.categories) {
      for (const s of c.skills) {
        const node = nodeForSkill(s.name);
        if (node) expect(nodeById(node.id)).toBe(node);
      }
    }
  });

  it("covers most of the skills list, so the trace buttons are not rare", () => {
    const all = skills.categories.flatMap((c) => c.skills);
    const mapped = all.filter((s) => nodeForSkill(s.name)).length;
    expect(mapped / all.length).toBeGreaterThan(0.6);
  });

  it("exposes a stable event name and the graph's start node", () => {
    expect(SKILL_EXPLORE_EVENT).toBe("skill-explore");
    expect(nodeById(START_ID)).toBeDefined();
  });
});
