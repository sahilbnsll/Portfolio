import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Blog by Sahil Bansal";

export default function Image() {
  return ogCard({
    kicker: "Blog",
    title: "Notes on DevOps, platform engineering and the cloud",
    body: "Practical write-ups from production: CI/CD security, Terraform, Kubernetes, migrations and reliability.",
    chips: ["Security", "Terraform", "Kubernetes", "Migrations", "SRE"],
  });
}
