import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";
import { newestPanels } from "@/lib/wall-data";
import { toSvg } from "@/lib/wall-art";

// Share card for this page (renderer and look: src/lib/og.tsx), with the newest drawing on it. Kept
// for minutes only, so a panel taken down soon leaves the card too.
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "The wall: draw a manga panel and leave it on sahilbansal.net";

export default async function Image() {
  const [panel] = await newestPanels(1, 300);
  return ogCard({
    kicker: "The wall",
    title: "Leave me a panel.",
    body: "Draw one manga panel in your browser and put it on the wall.",
    chips: ["Draw", "Sign it", "Or don't"],
    picture: panel ? `data:image/svg+xml;base64,${btoa(toSvg(panel))}` : undefined,
    pictureShape: "panel",
    cache: "public, max-age=600",
  });
}
