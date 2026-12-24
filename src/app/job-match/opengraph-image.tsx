import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Job match";

export default function Image() {
  return ogCard({
    kicker: "For recruiters",
    title: "Am I right for the role?",
    body: "Paste a job description and see the matching work, with proof, and an honest list of gaps.",
    chips: ["Proof", "Gaps", "Private"],
  });
}
