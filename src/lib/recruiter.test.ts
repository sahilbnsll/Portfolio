import { describe, expect, it } from "vitest";
import projects from "@/data/projects.json";
import testimonials from "@/data/testimonials.json";
import { ANSWERS, brief, FACTS, REFERENCES, RESULTS, ROLES, SKILLS } from "./recruiter";

const slugs = new Set((projects.projects as { slug?: string }[]).map((p) => p.slug));

describe("recruiter mode", () => {
  it("quotes people word for word", () => {
    for (const r of REFERENCES) expect(r.full, r.name).toContain(r.quote);
  });
  it("links every claim to a page that exists", () => {
    for (const { href } of [...RESULTS, ...ANSWERS]) {
      expect(href).toBeTruthy();
      const slug = href.match(/^\/projects\/([^#]+)/)?.[1];
      if (slug) expect(slugs).toContain(slug);
    }
  });
  it("never lists a skill as both known and missing", () => {
    const names = SKILLS.flatMap((g) => g.skills.map((k) => k.name));
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThan(40);
  });
  it("shows every recommendation", () => {
    expect(REFERENCES).toHaveLength(testimonials.testimonials.length);
    for (const r of REFERENCES) expect(r.full, r.name).toContain(r.quote);
  });
  it("links a skill to its case study under either name", () => {
    const work = (name: string) => SKILLS.flatMap((g) => g.skills).find((k) => k.name === name)?.work.length;
    for (const name of ["Amazon EKS", "Amazon ECS", "Auth0"]) expect(work(name), name).toBeGreaterThan(0);
  });
  it("draws every role on the line, newest first", () => {
    expect(ROLES[0].end).toBe("now");
    for (const r of ROLES) expect(r.to, r.company).toBeGreaterThanOrEqual(r.from);
    for (const f of FACTS) expect(`${f.value} ${f.says}`).not.toMatch(/undefined|null/);
  });
  it("copies as plain text, without private details", () => {
    const text = brief();
    expect(text).toContain("resume.pdf");
    expect(text).not.toMatch(/undefined|24 August|<|\*\*/);
    expect(text.length).toBeLessThan(2500);
  });
});
