import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Privacy policy of sahilbansal.net";

export default function Image() {
  return ogCard({
    kicker: "Privacy",
    title: "Privacy policy",
    body: "What this site collects, why, and who to contact about it.",
  });
}
