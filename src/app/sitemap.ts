import type { MetadataRoute } from "next";
import { dbReady } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";
import projectsData from "@/data/projects.json";
import blogData from "@/data/blog.json";
import { projectSchema } from "@/lib/schemas";
import { getProjectSlug } from "@/lib/project-utils";
import { getBlogSlug, isExternalBlogPost, type BlogPost } from "@/lib/blog-utils";

const parsedProjects = projectSchema.parse(projectsData);
const posts = (blogData.posts ?? []) as BlogPost[];
const newestPostDate = posts
  .filter((p) => !p.comingSoon)
  .map((p) => p.date)
  .sort()
  .pop();

// The newest recorded project change: when the projects index (and the home page, which lists the
// featured projects) last changed. No dates are invented: only `updated` fields and post dates.
const newestProjectDate = parsedProjects.projects
  .map((p) => p.updated)
  .filter((d): d is string => Boolean(d))
  .sort()
  .pop();
// When pages without dated content last changed: the redesign rewrote all of them on 2026-12-09.
const PAGE_UPDATED = { now: "2026-12-10", uses: "2026-12-23", status: "2026-12-24", savings: "2026-12-24", tools: "2026-12-24", incidents: "2026-12-10", resume: "2026-12-10", contact: "2026-12-17", about: "2026-12-24", legal: "2026-12-24", home: "2026-12-23" };

const newestOf = (...dates: (string | undefined)[]) =>
  dates.filter((d): d is string => Boolean(d)).sort().pop();

export default function sitemap(): MetadataRoute.Sitemap {
  const homeDate = newestOf(newestProjectDate, newestPostDate, PAGE_UPDATED.home);
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, ...(homeDate ? { lastModified: new Date(homeDate) } : {}), changeFrequency: "weekly", priority: 1 },
    {
      url: `${SITE_URL}/projects`,
      ...(newestProjectDate ? { lastModified: new Date(newestProjectDate) } : {}),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/blog`,
      // The newest post, wherever it is published, is when the index last changed.
      ...(newestPostDate ? { lastModified: new Date(newestPostDate) } : {}),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    { url: `${SITE_URL}/resume`, lastModified: new Date(PAGE_UPDATED.resume), changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/contact`, lastModified: new Date(PAGE_UPDATED.contact), changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/about`, lastModified: new Date(PAGE_UPDATED.about), changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/now`, lastModified: new Date(PAGE_UPDATED.now), changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/uses`, lastModified: new Date(PAGE_UPDATED.uses), changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/status`, lastModified: new Date(PAGE_UPDATED.status), changeFrequency: "daily", priority: 0.4 },
    { url: `${SITE_URL}/aws-savings`, lastModified: new Date(PAGE_UPDATED.savings), changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/incidents`, lastModified: new Date(PAGE_UPDATED.incidents), changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/on-call`, lastModified: new Date(PAGE_UPDATED.tools), changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/downtime`, lastModified: new Date(PAGE_UPDATED.tools), changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/recruiter`, lastModified: new Date(PAGE_UPDATED.tools), changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/job-match`, lastModified: new Date(PAGE_UPDATED.tools), changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/stamps`, lastModified: new Date(PAGE_UPDATED.tools), changeFrequency: "monthly", priority: 0.3 },
    ...(dbReady() ? [{ url: `${SITE_URL}/wall`, lastModified: new Date(PAGE_UPDATED.tools), changeFrequency: "weekly" as const, priority: 0.4 }] : []),
    { url: `${SITE_URL}/break-it`, lastModified: new Date(PAGE_UPDATED.tools), changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/terraform-plan`, lastModified: new Date(PAGE_UPDATED.tools), changeFrequency: "monthly", priority: 0.6 },
    ...["privacy", "terms", "cookies"].map((p) => ({
      url: `${SITE_URL}/${p}`,
      lastModified: new Date(p === "terms" ? "2026-12-09" : PAGE_UPDATED.legal),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];

  // lastModified only where a project records `updated` (no invented dates).
  const projectRoutes: MetadataRoute.Sitemap = parsedProjects.projects
    .map((p) => ({ slug: getProjectSlug(p), updated: p.updated, image: p.image }))
    .filter((p): p is { slug: string; updated: string | undefined; image: typeof p.image } => Boolean(p.slug))
    .map(({ slug, updated, image }) => ({
      url: `${SITE_URL}/projects/${slug}`,
      // Undated case studies count from the projects data's last recorded change.
      ...(updated ?? newestProjectDate ? { lastModified: new Date((updated ?? newestProjectDate) as string) } : {}),
      changeFrequency: "monthly",
      priority: 0.7,
      // the cover, so image search can find it with its page
      ...(typeof image === "string" ? { images: [new URL(image, SITE_URL).toString()] } : {}),
    }));

  const blogRoutes: MetadataRoute.Sitemap = posts
    .filter((p) => !p.comingSoon && !isExternalBlogPost(p))
    .map((p) => ({ slug: getBlogSlug(p), date: p.date }))
    .filter((p): p is { slug: string; date: string } => Boolean(p.slug))
    .map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: new Date(p.date),
      changeFrequency: "yearly",
      priority: 0.6,
    }));

  return [...staticRoutes, ...projectRoutes, ...blogRoutes];
}
