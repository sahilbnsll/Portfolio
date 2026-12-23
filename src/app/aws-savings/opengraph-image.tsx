import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "AWS savings estimator";

export default function Image() {
  return ogCard({
    kicker: "Free tool",
    title: "How much could your AWS bill lose?",
    body: "Paste your bill, get a step-by-step plan with the commands to carry it out. Runs in your browser.",
    chips: ["Reads your bill", "11 steps", "CLI + Terraform"],
  });
}
