import type { Project } from "@/lib/schemas";

/** What a project card needs. Pages pass this shape to client components, so the full
 * case-study text (detail, metrics) never reaches the client bundle or the RSC payload. */
export type CardProject = Pick<Project, "name" | "description" | "summary" | "image" | "imageFit" | "tags" | "category" | "href" | "slug" | "links">;

export function toCardProject({ name, description, summary, image, imageFit, tags, category, href, slug, links }: Project): CardProject {
  return { name, description, summary, image, imageFit, tags, category, href, slug, links };
}

/** Slug from explicit field or href path. */
export function getProjectSlug(project: Pick<Project, "slug" | "href">): string | null {
  if (project.slug?.trim()) return project.slug.trim();
  const href = project.href?.trim();
  if (href?.startsWith("/projects/")) {
    const s = href.replace(/^\/projects\//, "").split("/")[0];
    if (s) return s;
  }
  return null;
}

export function getProjectDetailUrl(project: Pick<Project, "slug" | "href">): string | null {
  const slug = getProjectSlug(project);
  return slug ? `/projects/${slug}` : null;
}
