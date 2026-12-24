import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Downtime calculator";

export default function Image() {
  return ogCard({
    kicker: "Free tool",
    title: "How long can it stay down?",
    body: "Turn an uptime promise into minutes, and the minutes into money.",
    chips: ["99.9%", "99.99%", "99.999%"],
  });
}
