import type { MetadataRoute } from "next";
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
const newestOf = (...dates: (string | undefined)[]) =>
  dates.filter((d): d is string => Boolean(d)).sort().pop();

export default function sitemap(): MetadataRoute.Sitemap {
  const homeDate = newestOf(newestProjectDate, newestPostDate);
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
    { url: `${SITE_URL}/resume`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/contact`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];

  // lastModified only where a project records `updated` (no invented dates).
  const projectRoutes: MetadataRoute.Sitemap = parsedProjects.projects
    .map((p) => ({ slug: getProjectSlug(p), updated: p.updated }))
    .filter((p): p is { slug: string; updated: string | undefined } => Boolean(p.slug))
    .map(({ slug, updated }) => ({
      url: `${SITE_URL}/projects/${slug}`,
      ...(updated ? { lastModified: new Date(updated) } : {}),
      changeFrequency: "monthly",
      priority: 0.7,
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
