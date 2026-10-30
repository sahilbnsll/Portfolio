import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Projects and case studies by Sahil Bansal";

export default async function Image() {
  const grid = await Promise.all(["lumacv", "merchant-platform", "mypostcards", "iaaf-2026"].map(ogPicture));
  return ogCard({
    kicker: "Projects · Case studies",
    title: "Cloud platforms, pipelines and the products on top",
    body: "Case studies: what was built, why, and what it changed.",
    chips: ["Infrastructure", "CI/CD", "Observability", "AI", "Web apps"],
    grid,
  });
}
