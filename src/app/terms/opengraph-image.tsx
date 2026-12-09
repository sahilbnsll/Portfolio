import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Terms of use of sahilbansal.net";

export default function Image() {
  return ogCard({
    kicker: "Small print",
    title: "Terms of use",
    body: "The terms for using sahilbansal.net: its content, the AI assistant and the contact form.",
    chips: ["Content", "AI assistant", "Contact form"],
  });
}
