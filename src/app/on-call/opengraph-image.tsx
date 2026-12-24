import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "You're on call: a playable production incident";

export default function Image() {
  return ogCard({
    kicker: "Playable incident",
    title: "The pager just went off. Your turn.",
    body: "A real P1 from Sahil's merchant platform. Read the graphs, find the cause, bring it back.",
    chips: ["90 minutes", "One database", "Rank S to D"],
  });
}
