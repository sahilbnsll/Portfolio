import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";
import { panelById } from "@/lib/wall-data";
import { toSvg } from "@/lib/wall-art";

// Share card for one panel: the drawing itself, framed. Kept for an hour only, so a panel taken
// down stops being served.
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "A panel from the wall on sahilbansal.net";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const panel = await panelById(id).catch(() => null);
  return ogCard({
    kicker: "The wall",
    title: panel?.name ? `A panel by ${panel.name}` : "A panel by a visitor",
    body: "Watch it being drawn, or leave one of your own.",
    picture: panel ? `data:image/svg+xml;base64,${btoa(toSvg(panel))}` : undefined,
    pictureShape: "panel",
    cache: "public, max-age=3600",
  });
}
