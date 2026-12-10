import data from "@/data/projects.json";
import { OG_CONTENT_TYPE, OG_SIZE, clip, ogCard, ogPicture } from "@/lib/og";
import { getProjectSlug } from "@/lib/project-utils";

// Share card for a case study: category, project name, one-line summary, its stack, and its cover
// (public/img/og/<slug>.jpg).
// Edge functions have a 1 MB limit on Vercel's plan, so this reads the raw JSON with a
// type-only helper: no zod schema (src/lib/projects.ts) and no icon library in the bundle.
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Case study by Sahil Bansal, DevOps & Platform Engineer";

type CardData = { name: string; description: string; summary?: string; category?: string; slug?: string; href?: string; tags?: string[]; image?: string };
const PROJECTS = data.projects as CardData[];

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = PROJECTS.find((p) => getProjectSlug(p) === slug);
  // A long name takes three lines next to the cover, so it gets a shorter summary and fewer chips.
  const long = (project?.name.length ?? 0) > 40;
  return ogCard({
    kicker: project?.category ? `Case study · ${project.category}` : "Case study",
    title: project?.name ?? "Case study",
    body: project ? clip(project.summary ?? project.description, long ? 80 : 95) : undefined,
    chips: project?.tags?.slice(0, long ? 3 : 4),
    picture: project?.image ? await ogPicture(slug) : null,
  });
}
