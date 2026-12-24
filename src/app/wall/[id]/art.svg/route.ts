import { logDb } from "@/lib/db";
import { toSvg } from "@/lib/wall-art";
import { panelById } from "@/lib/wall-data";

/** An approved panel as a picture, so other pages can show it without carrying its lines. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const panel = await panelById((await params).id);
    if (!panel) return new Response("Not found", { status: 404 });
    return new Response(toSvg(panel, 800), {
      // short, so a panel that is taken down is gone within minutes
      headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=60, s-maxage=300" },
    });
  } catch (e) {
    logDb("wall art", e);
    return new Response("Unavailable", { status: 503 });
  }
}
