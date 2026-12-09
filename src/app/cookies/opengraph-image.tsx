import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Cookie policy of sahilbansal.net";

export default function Image() {
  return ogCard({
    kicker: "Small print",
    title: "Cookie policy",
    body: "No tracking or advertising cookies. What the site does keep in your browser, and why.",
    chips: ["No tracking", "No ads", "Preferences only"],
  });
}
