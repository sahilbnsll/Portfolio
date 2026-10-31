import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx). Writing uses the dark tone.
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Blog by Sahil Bansal: notes on DevOps, cloud and infrastructure engineering";

export default function Image() {
  return ogCard({
    tone: "dark",
    kicker: "Blog",
    title: "Notes on DevOps, cloud and infrastructure",
    body: "Practical write-ups from production: CI/CD security, Terraform, Kubernetes, migrations and reliability.",
    chips: ["Terraform", "Kubernetes", "CI/CD security", "Migrations", "Observability"],
  });
}
