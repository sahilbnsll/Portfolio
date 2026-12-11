import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl, getProjectSlug } from "@/lib/project-utils";
import { optimizedImageUrl } from "@/lib/image-loader";

/**
 * What the chat's case-study cards show, built at deploy from the projects data: the assistant
 * names a slug, the card reads the rest from here. Static, so the chat bundle stays small and the
 * numbers on a card are always the case study's own.
 */
export const dynamic = "force-static";

export type CaseCard = { name: string; category: string; results: string[]; href: string; image?: string };

export function GET() {
  const cards: Record<string, CaseCard> = {};
  for (const p of PROJECTS) {
    const slug = getProjectSlug(p);
    const href = getProjectDetailUrl(p);
    if (!slug || !href) continue;
    cards[slug] = {
      name: p.name,
      category: p.category ?? "Case study",
      results: (p.metrics ?? []).slice(0, 2),
      href,
      ...(p.image ? { image: optimizedImageUrl(p.image, 128) } : {}),
    };
  }
  return Response.json(cards, { headers: { "Cache-Control": "public, max-age=3600" } });
}
