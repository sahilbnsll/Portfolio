import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Sahil Bansal, DevOps, Cloud & Infrastructure Engineer in Gurugram, India: AWS, Terraform, Kubernetes, GitOps";

export default async function Image() {
  return ogCard({
    kicker: "Portfolio · Gurugram, India",
    title: "Sahil Bansal",
    subtitle: "DevOps, Cloud & Infrastructure Engineer",
    body: "Reliable, cost-efficient AWS platforms, from Terraform to Kubernetes to the pipeline that ships them.",
    chips: ["AWS", "Terraform", "Kubernetes", "GitOps", "Observability"],
    badge: "Open to work",
    picture: await ogPicture("avatar"),
    pictureShape: "portrait",
    footerNote: "Open to DevOps, Platform & SRE roles",
  });
}
