import skillsData from "@/data/skills.json";
import careerData from "@/data/career.json";
import educationData from "@/data/education.json";
import certificationsData from "@/data/certifications.json";
import projectsData from "@/data/projects.json";
import blogContent from "@/data/blog-content.json";
import { POSTS, formatDate, hrefOf, isExternal, slugOf, sourceLabel, topicOf, type Post } from "@/lib/blog";
import { SKILL_NODES, labelOf } from "@/lib/skill-graph";
import { blank, heading, out, row, tip } from "./lines";
import type { TLine } from "./types";

/** Data views over the same JSON the site renders, shaped for the terminal. */

export const slugify = (s: string): string =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// ── Projects ────────────────────────────────────────────────────────────────

type ProjectRow = (typeof projectsData.projects)[number];
export const PROJECTS: ProjectRow[] = projectsData.projects ?? [];

export const projectSlug = (p: { slug?: string; href?: string }): string =>
  p.slug ?? (p.href ? (String(p.href).split("/projects/")[1] ?? "") : "");

export const PROJECT_SLUGS = new Set(PROJECTS.map(projectSlug).filter(Boolean));

export const findProject = (slug: string) => PROJECTS.find((p) => projectSlug(p) === slug);

export function projectLines(p: ProjectRow): TLine[] {
  const links = (p.links ?? []) as { name?: string; href: string }[];
  return [
    ...(p.category ? [row("category", p.category, "key")] : []),
    out(p.summary ?? p.description.replace(/\*\*/g, "").slice(0, 220)),
    ...(p.metrics?.length ? [row("metrics", p.metrics.join(" · "), "key")] : []),
    ...(p.tags?.length ? [row("stack", p.tags.join(", "), "key")] : []),
    row("case study", `https://www.sahilbansal.net/projects/${projectSlug(p)}`, "key"),
    ...links.filter((l) => /^https?:/.test(l.href)).map((l) => row(l.name ?? "link", l.href, "key")),
  ];
}

// ── Skills ──────────────────────────────────────────────────────────────────

export const SKILL_CATEGORIES = skillsData.categories ?? [];

export function skillLines(skills: { name: string; level?: number; description?: string }[]): TLine[] {
  return skills.map((s) =>
    out(`- ${s.name}${typeof s.level === "number" ? ` ${s.level}%` : ""}${s.description ? ` — ${s.description}` : ""}`),
  );
}

/** Skill-graph lookup by id or label, case-insensitive ("argocd", "eks"). */
export function findSkillNode(query: string) {
  const q = query.trim().toLowerCase();
  return (
    SKILL_NODES.find((n) => n.id.toLowerCase() === q || labelOf(n).toLowerCase() === q) ??
    SKILL_NODES.find((n) => n.id.toLowerCase().includes(q) || labelOf(n).toLowerCase().includes(q))
  );
}

// ── Experience and education ────────────────────────────────────────────────

type OrgRow = {
  name: string;
  positions: { title: string; start: string; end?: string; description?: string[] }[];
};
export const ORGS: OrgRow[] = (careerData.career ?? []) as OrgRow[];
export const SCHOOLS: OrgRow[] = (educationData.education ?? []) as OrgRow[];

export function orgLines(org: OrgRow, all = true): TLine[] {
  return org.positions.flatMap((p) => {
    const when = p.end ? `${p.start} → ${p.end}` : `${p.start} → Present`;
    return [
      out(`${org.name} — ${p.title} (${when})`),
      ...(p.description ?? []).slice(0, all ? undefined : 2).map((d) => out(`  • ${d}`, "muted")),
    ];
  });
}

// ── Certifications ──────────────────────────────────────────────────────────

type CertRow = { name: string; organization: string; issueDate: string; credentialId?: string; credentialUrl?: string };
export const CERTS: CertRow[] = (certificationsData.certifications ?? []) as CertRow[];

export function certLines(c: CertRow): TLine[] {
  return [
    out(`${c.name}`),
    row("issuer", c.organization, "key"),
    row("issued", c.issueDate, "key"),
    ...(c.credentialId ? [row("credential", c.credentialId, "key")] : []),
    ...(c.credentialUrl ? [row("verify", c.credentialUrl, "key")] : []),
  ];
}

// ── Blog ────────────────────────────────────────────────────────────────────

export { POSTS };

export const SITE_POST_SLUGS = new Set(POSTS.map(slugOf).filter((x): x is string => Boolean(x)));

/** In-site posts have a slug; Medium posts get a file name from their title. */
export function postFileSlug(post: Post, taken: Set<string>): string {
  let base = slugOf(post) ?? slugify(post.title).slice(0, 48).replace(/-+$/, "");
  let name = base;
  for (let i = 2; taken.has(name); i++) name = `${base}-${i}`;
  taken.add(name);
  return name;
}

export const postLink = (post: Post): string =>
  isExternal(post) ? hrefOf(post) : `https://www.sahilbansal.net${hrefOf(post)}`;

export function postLines(post: Post): TLine[] {
  const slug = slugOf(post);
  const content = slug ? (blogContent.posts as { slug: string; content: string }[]).find((p) => p.slug === slug) : undefined;
  return [
    heading(post.title),
    row("date", `${formatDate(post.date)} · ${topicOf(post).short} · ${sourceLabel(post)}`, "key"),
    row("tags", post.tags.join(", "), "key"),
    row("url", postLink(post), "key"),
    blank(),
    ...(content ? content.content.split("\n").map((l) => out(l)) : [out(post.description ?? "")]),
    ...(content ? [] : [tip("This article lives on Medium; open the link above to read it.")]),
  ];
}
