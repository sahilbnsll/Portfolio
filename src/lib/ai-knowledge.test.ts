import { describe, expect, it } from "vitest";
import careerData from "@/data/career.json";
import educationData from "@/data/education.json";
import certificationsData from "@/data/certifications.json";
import skillsData from "@/data/skills.json";
import projectsData from "@/data/projects.json";
import blogData from "@/data/blog.json";
import testimonialsData from "@/data/testimonials.json";
import routesData from "@/data/routes.json";
import {
  NOT_PUBLISHED,
  PROFILE,
  coreKnowledge,
  depth,
  detailSections,
  latestRole,
  questionContext,
  selectSections,
  yearsOfExperience,
} from "./ai-knowledge";

const core = coreKnowledge();
// Section ids on the home page that the chat may link to as /#id.
const HOME_SECTIONS = ["work", "how-i-work", "experience", "skills", "activity", "terminal", "recommendations", "writing", "services", "contact"];
const ABOUT_SECTIONS = ["principles", "process", "education"];
const ids = (q: string, history?: string) => selectSections({ question: q, history }).map((s) => s.id);

describe("chat knowledge base: core facts from the data files", () => {
  it("lists every employer and every position", () => {
    for (const company of careerData.career) {
      expect(core).toContain(company.name);
      for (const p of company.positions) {
        expect(core).toContain(p.title);
        expect(core).toContain(p.start);
        for (const bullet of p.description) expect(core).toContain(bullet);
      }
    }
  });

  it("lists every project with a link to its case study", () => {
    for (const p of projectsData.projects) {
      const slug = p.slug ?? p.href.replace(/^\/projects\//, "");
      expect(core).toContain(`[${p.name}](/projects/${slug})`);
    }
  });

  it("lists every certification, the degree, every skill and every published post", () => {
    for (const c of certificationsData.certifications) {
      expect(core).toContain(c.name);
      expect(core).toContain(c.organization);
    }
    for (const e of educationData.education) {
      expect(core).toContain(e.name);
      expect(core).toContain(e.positions[0].title);
    }
    for (const cat of skillsData.categories) for (const s of cat.skills) expect(core).toContain(s.name);
    for (const post of blogData.posts.filter((p) => !p.comingSoon)) expect(core).toContain(`(${post.href})`);
    for (const t of testimonialsData.testimonials) expect(core).toContain(t.name);
  });

  it("has the profile, contact details and what is not published", () => {
    expect(core).toContain(PROFILE.location);
    expect(core).toContain(PROFILE.email);
    expect(core).toContain(`https://cal.com/${PROFILE.calLink}`);
    expect(core).toContain("open to DevOps, Platform Engineering, SRE and Cloud Infrastructure roles");
    for (const item of NOT_PUBLISHED) expect(core).toContain(item);
  });

  it("works out the latest role and years of experience from the career data", () => {
    expect(latestRole()).toMatchObject({ company: careerData.career[0].name, end: (careerData.career[0].positions[0] as { end?: string }).end });
    const latest = latestRole();
    expect(core).toContain(`${latest.end ? "Most recently" : "Currently"} ${latest.title} at ${latest.company}`);
    // Employed but still exploring: the assistant must not call him an immediate joiner.
    expect(core).toContain(PROFILE.whyLooking);
    expect(core).not.toMatch(/immediate joiner|join immediately/i);
    expect(yearsOfExperience()).toBeGreaterThanOrEqual(3);
  });

  it("describes skill depth in words, never as raw ratings", () => {
    expect(depth(95)).toBe("strong, production");
    expect(depth(75)).toBe("solid, hands-on");
    expect(depth(40)).toBe("working knowledge");
    const all = [core, ...detailSections().map((s) => s.text)].join("\n");
    expect(all).not.toMatch(/\d+\/100/);
  });

  it("only links to pages that exist", () => {
    const projectSlugs = new Set(projectsData.projects.map((p) => p.slug ?? p.href.replace(/^\/projects\//, "")));
    const postSlugs = new Set(blogData.posts.map((p) => p.href.replace(/^\/blog\//, "")));
    const pages = new Set(routesData.routes.map((r) => r.path));
    const all = [core, ...detailSections().map((s) => s.text)].join("\n");
    const links = Array.from(all.matchAll(/\]\((\/[^)\s]*)\)/g), (m) => m[1]);
    expect(links.length).toBeGreaterThan(20);
    for (const link of links) {
      const [, kind, slug] = /^\/(projects|blog)\/([^/#?]+)$/.exec(link) ?? [];
      if (kind === "projects") expect(projectSlugs.has(slug), link).toBe(true);
      else if (kind === "blog") expect(postSlugs.has(slug), link).toBe(true);
      else if (link.startsWith("/#")) expect(HOME_SECTIONS, link).toContain(link.slice(2));
      else if (link.startsWith("/about#")) expect(ABOUT_SECTIONS, link).toContain(link.slice(7));
      else expect(pages.has(link), link).toBe(true);
    }
  });
});

describe("chat knowledge base: detail sections", () => {
  it("has one section per project, skill group and post", () => {
    const all = detailSections().map((s) => s.id);
    for (const p of projectsData.projects) expect(all).toContain(`project:${p.slug}`);
    for (const c of skillsData.categories) expect(all).toContain(`skills:${c.name}`);
    expect(all).toContain("recommendations");
    expect(all).toContain("site");
  });

  it("picks the sections that match the question", () => {
    expect(ids("Tell me about LumaCV")[0]).toBe("project:lumacv");
    expect(ids("Does he know Kubernetes?")).toContain("skills:Cloud & Infrastructure");
    expect(ids("k8s experience?")).toContain("skills:Cloud & Infrastructure");
    expect(ids("Has he written about terraform state locking?")[0]).toBe("post:you-dont-need-dynamodb-for-terraform-state-locking-anymore");
    expect(ids("What do colleagues say about him?")).toContain("recommendations");
    expect(ids("How was this portfolio built?")).toContain("site");
  });

  it("finds the job where a tool outside the skills list was used", () => {
    expect(ids("Does he know Azure?")).toContain("role:Xebia");
    expect(ids("Has he used React?")).toContain("role:Xebia");
    expect(ids("Tell me about your DevOps experience")).not.toContain("role:Xebia");
  });

  it("maps an employer to the case studies that match the work done there", () => {
    const picked = ids("What did he do at Buyogo?");
    expect(picked).toContain("project:merchant-platform");
    expect(picked.every((id) => id.startsWith("project:"))).toBe(true);
  });

  it("uses recent history for follow-ups, and adds nothing for generic questions", () => {
    expect(ids("how did you cut the cost there?", "Tell me about the merchant platform")).toContain("project:merchant-platform");
    expect(ids("Is Sahil available?")).toEqual([]);
    expect(ids("")).toEqual([]);
  });

  it("stays within the budget", () => {
    const picked = selectSections({ question: "aws terraform kubernetes docker ci/cd prometheus grafana python n8n auth0 dagster" }, { budget: 5000, max: 4 });
    expect(picked.length).toBeLessThanOrEqual(4);
    expect(picked.reduce((n, s) => n + s.text.length, 0)).toBeLessThanOrEqual(5000);
  });
});

describe("questionContext", () => {
  it("takes the latest user message and a little history, without action directives", () => {
    const ctx = questionContext([
      { role: "user", content: "Tell me about LumaCV" },
      { role: "assistant", content: 'It is a resume tool. <<<ACTION:{"type":"navigate","path":"/projects/lumacv"}>>>' },
      { role: "user", content: "What stack?" },
    ]);
    expect(ctx.question).toBe("What stack?");
    expect(ctx.history).toContain("Tell me about LumaCV");
    expect(ctx.history).not.toContain("<<<ACTION");
  });

  it("ignores malformed input", () => {
    expect(questionContext("nope")).toEqual({});
    expect(questionContext([null, 3, { role: "assistant", content: "hi" }])).toEqual({});
  });
});
