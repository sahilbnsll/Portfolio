import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Break the system";

export default function Image() {
  return ogCard({
    kicker: "Try it",
    title: "Break the system. See what holds.",
    body: "Take down a zone, flood it with traffic or ship a bad version, then switch off the safety nets.",
    chips: ["Zone down", "Traffic x5", "Bad deploy"],
  });
}
