import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import projectsData from "@/data/projects.json";
import skillsData from "@/data/skills.json";
import { buildSystemPrompt } from "@/lib/ai-prompt";
import { projectSchema } from "@/lib/schemas";
import { getToolIcon } from "@/lib/tool-icons";
import { HOME } from "@/lib/terminal/fs";
import { plain } from "@/lib/terminal/lines";
import { execute } from "@/lib/terminal/shell";
import type { Env, Result } from "@/lib/terminal/types";

// The Jira Service Management entry for BnyPay. The owner gave a short brief (built from scratch for a
// friend's business: a ticketing tool and a Jira board), so these tests also guard against the entry
// growing facts nobody supplied, and against code that assumed every skill has a level.

const SLUG = "bnypay-jira-service-desk";
const project = projectsData.projects.find((p) => p.slug === SLUG);
const skill = skillsData.categories.flatMap((c) => c.skills).find((s) => s.name === "Jira Service Management");

const env: Env = {
  cwd: HOME,
  history: [],
  runtime: { theme: "dark", viewport: { width: 1280, height: 800 }, locale: "en-US", timeZone: "Asia/Calcutta", uptimeMs: 65_000, now: new Date(0) },
};
const text = (r: Result) => r.lines.map(plain).join("\n");
const run = (line: string) => execute(line, env);

describe("BnyPay project", () => {
  it("is valid project data with a unique slug and a local logo", () => {
    expect(project).toBeDefined();
    expect(() => projectSchema.parse(projectsData)).not.toThrow();
    expect(projectsData.projects.filter((p) => p.slug === SLUG)).toHaveLength(1);
    expect(project!.href).toBe(`/projects/${SLUG}`);
    expect(project!.image).toBe("/img/jsm-service-desk.png");
    expect((project as { imageFit?: string }).imageFit).toBeUndefined(); // a 16:9 banner: the default fit fills the card
    expect(existsSync(join(process.cwd(), "public", project!.image!.replace(/^\//, "")))).toBe(true);
  });

  it("shows the two things that were built, as labelled illustrations with no made-up facts", () => {
    const features = project!.detail?.features ?? [];
    expect(features.map((f) => f.visual)).toEqual(["ticketing", "board"]);
    for (const f of features) {
      expect(f.body, f.visual).toMatch(/from scratch/i);
      expect(f.body, f.visual).not.toMatch(/[0-9]/); // no numbers: none were supplied
    }
    const source = readFileSync(join(process.cwd(), "src/components/projects/jsm-visuals.tsx"), "utf8");
    expect(source.match(/<Illustration \/>/g)).toHaveLength(2); // the "illustration" label on both panels
    expect(source).toMatch(/illustration<\/span>/);
    expect(source).not.toMatch(/\bSLA\b|BNY-|BNYPAY-/i);
  });

  it("says only what the owner said: no metrics, results, trade-offs or incidents", () => {
    expect(project!.metrics ?? []).toEqual([]);
    expect(project!.detail?.results ?? []).toEqual([]);
    for (const key of ["decisions", "architecture", "pipeline", "incidents", "beforeAfter"] as const) {
      expect(project!.detail?.[key] ?? [], key).toEqual([]);
    }
    const copy = `${project!.description} ${project!.summary} ${project!.detail?.overview} ${project!.detail?.solution}`;
    expect(copy).toMatch(/from scratch/i);
    expect(copy).toMatch(/ticketing tool/i);
    expect(copy).toMatch(/Jira board/i);
    expect(copy).not.toMatch(/\d+\s*%|\bSLA\b|\bautomation rules?\b|reduced|improved|saved/i);
  });
});

describe("Jira Service Management skill", () => {
  it("exists, has a description, and has no invented level", () => {
    expect(skill).toBeDefined();
    expect(skill!.description).toMatch(/BnyPay/);
    expect("level" in skill!).toBe(false);
  });

  it("has a logo for the skills cards", () => {
    const icon = getToolIcon("Jira Service Management");
    expect(icon).not.toBeNull();
    expect(existsSync(join(process.cwd(), "public", icon!.url.replace(/^\//, "")))).toBe(true);
  });
});

describe("what the chatbot and the terminal know", () => {
  it("the chat prompt lists the project and the skill, and never prints 'undefined/100'", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("Jira Service Management for BnyPay");
    expect(prompt).toContain(`/projects/${SLUG}`);
    expect(prompt).toMatch(/Jira Service Management \(Set up from scratch for BnyPay/);
    expect(prompt).not.toContain("undefined");
  });

  it("the terminal can show the project and find the skill, with no level made up", () => {
    const shown = run(`project ${SLUG}`);
    expect(shown.ok).toBe(true);
    expect(text(shown)).toMatch(/BnyPay/);
    expect(run("ls projects").lines.map(plain).join("\n")).toContain("jira");
    const found = run("skills jira");
    expect(found.ok).toBe(true);
    expect(text(found)).toContain("Jira Service Management");
    expect(text(found)).not.toMatch(/Jira Service Management\s+\d+%/);
    expect(text(found)).not.toContain("undefined");
  });
});
