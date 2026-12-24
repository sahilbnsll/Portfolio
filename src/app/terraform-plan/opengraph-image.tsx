import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Terraform plan checker";

export default function Image() {
  return ogCard({
    kicker: "Free tool",
    title: "Is that Terraform plan safe to apply?",
    body: "Paste it and see what it would delete, replace or open to the internet. Runs in your browser.",
    chips: ["Data loss", "Open ports", "Outages"],
  });
}
