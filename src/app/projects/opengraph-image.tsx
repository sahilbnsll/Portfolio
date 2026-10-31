import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "DevOps and cloud infrastructure projects and case studies by Sahil Bansal";

export default async function Image() {
  const grid = await Promise.all(["merchant-platform", "lumacv", "observability-platform", "iac-migration"].map(ogPicture));
  return ogCard({
    kicker: "Projects · Case studies",
    title: "Cloud platforms, pipelines and the products on top",
    body: "What was built, why, and what it changed.",
    chips: ["AWS", "Terraform", "CI/CD", "Observability"],
    grid,
  });
}
