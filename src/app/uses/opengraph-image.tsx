import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Tools Sahil Bansal uses and how sahilbansal.net is built";

export default function Image() {
  return ogCard({
    kicker: "Uses",
    title: "Tools, stack and how this site is built",
    body: "The tools behind the DevOps and platform work, and the stack and tests this site ships with.",
    chips: ["AWS", "Terraform", "Kubernetes"],
  });
}
