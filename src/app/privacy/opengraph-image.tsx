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
    body: "No tracking cookies. What the chatbot and contact form keep, why, and who to ask about it.",
    chips: ["No ads", "No tracking cookies", "Never sold or shared"],
  });
}
