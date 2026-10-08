import { OG_CONTENT_TYPE, OG_SIZE, clip, ogCard } from "@/lib/og";
import { getProjectSlug } from "@/lib/project-utils";
import { PROJECTS } from "@/lib/projects";

// Share card for a case study: category, project name, its one-line impact summary.
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Case study by Sahil Bansal";

export default async function Image({ params }: { params: { slug: string } }) {
  const project = PROJECTS.find((p) => getProjectSlug(p) === params.slug);
  return ogCard({
    kicker: project?.category ? `Case study · ${project.category}` : "Case study",
    title: project?.name ?? "Case study",
    body: project ? clip(project.summary ?? project.description, 150) : undefined,
  });
}
