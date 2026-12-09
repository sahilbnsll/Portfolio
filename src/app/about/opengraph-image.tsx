import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "About Sahil Bansal, DevOps & Platform Engineer in Gurugram, India";

export default function Image() {
  return ogCard({
    kicker: "About",
    title: "I like production boring.",
    body: "DevOps and platform engineer in Gurugram: AWS, Terraform and Kubernetes, three years on call, now at BNY Finserv.",
    chips: ["AWS", "Terraform", "Kubernetes"],
  });
}
