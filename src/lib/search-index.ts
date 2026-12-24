import blogData from "@/data/blog.json";
import projectsData from "@/data/projects.json";
import routes from "@/data/routes.json";
import skillsData from "@/data/skills.json";
import { getBlogSlug, isExternalBlogPost, type BlogPost } from "@/lib/blog-utils";
import { allIncidents } from "@/lib/incidents";
import { getProjectDetailUrl } from "@/lib/project-utils";
import type { Item } from "@/lib/search";

/** Pages that do something, shown as tools. The name is how the page is called on the site. */
const TOOLS: Record<string, string> = {
  "/aws-savings": "AWS savings estimator",
  "/on-call": "You're on call",
  "/terraform-plan": "Terraform plan checker",
  "/break-it": "Break the system",
  "/downtime": "Downtime calculator",
  "/job-match": "Job match",
};
const NAMES: Record<string, string> = {
  "/": "Home",
  "/projects": "Work",
  "/blog": "Writing",
  "/resume": "Résumé",
  "/resume.pdf": "Résumé (PDF)",
  "/wall": "The wall",
  "/recruiter": "Recruiter mode",
};
const HOME: [string, string, string][] = [
  ["Experience", "/#experience", "BNY Finserv, Buyogo, Capgemini and Qapita"],
  ["Skills", "/#skills", "Every tool, and why it's there"],
  ["Services", "/#services", "What working together looks like"],
  ["Recommendations", "/#recommendations", "What people I've worked with say"],
  ["Education and certifications", "/about#education", "Degree, courses and certificates"],
];

type Loose = { name: string; summary?: string; description?: string; tags?: string[]; category?: string; slug?: string; href?: string };

/** Everything search can find. Built once, on the server, and served as /search.json. */
export function searchIndex(): Item[] {
  const items: Item[] = [];
  for (const r of routes.routes) {
    const name = TOOLS[r.path] ?? NAMES[r.path] ?? r.name[0].toUpperCase() + r.name.slice(1);
    items.push({ kind: TOOLS[r.path] ? "Tool" : "Page", title: name, about: r.description, href: r.path });
  }
  for (const [title, href, about] of HOME) items.push({ kind: "Page", title, about, href });
  for (const p of projectsData.projects as Loose[]) {
    const href = getProjectDetailUrl(p);
    if (href)
      items.push({
        kind: "Case study",
        title: p.name,
        about: p.summary ?? p.description ?? "",
        href,
        words: [p.category, ...(p.tags ?? [])].join(" "),
      });
  }
  for (const p of blogData.posts as (BlogPost & { description: string; tags?: string[] })[]) {
    if (p.comingSoon) continue;
    const away = isExternalBlogPost(p);
    const slug = getBlogSlug(p);
    const href = away ? p.href : slug ? `/blog/${slug}` : null;
    if (href) items.push({ kind: "Essay", title: p.title, about: p.description, href, words: (p.tags ?? []).join(" "), ...(away ? { away } : {}) });
  }
  for (const i of allIncidents())
    items.push({ kind: "Incident", title: i.title, about: i.lesson, href: `/projects/${i.slug}`, words: `${i.severity} ${i.project}` });
  const seen = new Set<string>();
  for (const c of skillsData.categories)
    for (const s of c.skills as { name: string; description?: string }[]) {
      if (seen.has(s.name)) continue;
      seen.add(s.name);
      items.push({ kind: "Skill", title: s.name, about: s.description ?? c.name, href: "/#skills", words: c.name });
    }
  return items;
}
