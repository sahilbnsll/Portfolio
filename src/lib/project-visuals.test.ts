import { describe, expect, it } from "vitest";
import data from "@/data/projects.json";
import { PROJECT_VISUALS } from "@/components/projects/visuals";

const projects = data.projects;

describe("project visuals registry", () => {
  it("every project feature references a valid visual in PROJECT_VISUALS", () => {
    const registryKeys = Object.keys(PROJECT_VISUALS);
    expect(registryKeys.length).toBeGreaterThan(0);

    for (const project of projects) {
      const features = project.detail?.features ?? [];
      for (const feature of features) {
        expect(
          registryKeys,
          `Visual "${feature.visual}" in project "${project.slug}" must exist in PROJECT_VISUALS`
        ).toContain(feature.visual);
        expect(typeof PROJECT_VISUALS[feature.visual]).toBe("function");
      }
    }
  });

  it("every visual in PROJECT_VISUALS is referenced by exactly one project", () => {
    const allReferencedVisuals: string[] = [];
    for (const project of projects) {
      const features = project.detail?.features ?? [];
      for (const feature of features) {
        allReferencedVisuals.push(feature.visual);
      }
    }

    const registryKeys = Object.keys(PROJECT_VISUALS);
    for (const key of registryKeys) {
      const occurrences = allReferencedVisuals.filter((v) => v === key).length;
      expect(
        occurrences,
        `Visual "${key}" must be referenced exactly once in projects.json (found ${occurrences})`
      ).toBe(1);
    }
  });

  it("every project has at least 2 features with title, body, and visual", () => {
    for (const project of projects) {
      const features = project.detail?.features ?? [];
      expect(features.length, `Project "${project.slug}" should have features`).toBeGreaterThanOrEqual(2);
      for (const f of features) {
        expect(f.visual.trim()).toBeTruthy();
        expect(f.title.trim()).toBeTruthy();
        expect(f.body.trim()).toBeTruthy();
      }
    }
  });
});
