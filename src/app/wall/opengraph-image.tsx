import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "The wall";

export default function Image() {
  return ogCard({
    kicker: "The wall",
    title: "Leave me a panel.",
    body: "Draw one manga panel in your browser and put it on the wall.",
    chips: ["Draw", "Sign it", "Or don't"],
  });
}
