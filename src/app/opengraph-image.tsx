import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Sahil Bansal, DevOps and Cloud Engineer";

export default async function Image() {
  return ogCard({
    kicker: "DevOps & Cloud Engineer · Gurugram, India",
    title: "Sahil Bansal",
    body: "Reliable, cost-efficient cloud infrastructure, from Terraform to Kubernetes to the pipeline that ships it.",
    chips: ["AWS", "Terraform", "Kubernetes", "GitHub Actions", "Prometheus"],
    badge: "Open to work",
    picture: await ogPicture("avatar"),
    pictureShape: "portrait",
  });
}
