import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Reading stamps";

export default function Image() {
  return ogCard({
    kicker: "Stamps",
    title: "Collect the whole set.",
    body: "Finish a case study, an essay or a tool and it stamps your card.",
    chips: ["Case studies", "Essays", "Tools"],
  });
}
