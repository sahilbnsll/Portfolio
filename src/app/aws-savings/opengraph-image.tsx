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
    body: "The same levers as a real cost audit: rightsizing, commitments, Spot, storage, NAT traffic and cleanup. Runs in your browser.",
    chips: ["Rightsizing", "Commitments", "Spot"],
  });
}
