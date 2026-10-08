import { ImageResponse } from "next/og";

/**
 * Per-page Open Graph / Twitter cards (Phase 4, P1-35), rendered with next/og on the edge
 * runtime (on first request, then cached). The Node runtime of the next/og bundled with
 * Next 14 cannot load its own assets on Windows (invalid file URL), which broke local builds.
 * Desk & Paper palette, Newsreader title, Hanken Grotesk text, one forest accent rule.
 * Satori needs static TTF instances: src/fonts/og/ (used only here, never sent to pages).
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const INK = "#1C1B15";
const INK_2 = "#4F4D47";
const INK_3 = "#6B6A63";
const DESK = "#F8F7F3";
const LINE = "#DFDEDA";
const FOREST = "#2E6F40";

// Static URLs so the bundler ships the font files with the edge function.
const FONTS = {
  serif: new URL("../fonts/og/Newsreader-Medium.ttf", import.meta.url),
  sans: new URL("../fonts/og/HankenGrotesk-Regular.ttf", import.meta.url),
  sansBold: new URL("../fonts/og/HankenGrotesk-SemiBold.ttf", import.meta.url),
};
const font = (url: URL) => fetch(url).then((r) => r.arrayBuffer());

/** Trim to a whole word within `max` characters. */
export function clip(text: string, max: number): string {
  const clean = text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, clean.lastIndexOf(" ", max)).replace(/[,.;:–-]+$/, "") + "…";
}

export async function ogCard({ kicker, title, body }: { kicker: string; title: string; body?: string }) {
  const [serif, sans, sansBold] = await Promise.all([
    font(FONTS.serif),
    font(FONTS.sans),
    font(FONTS.sansBold),
  ]);
  const titleSize = title.length > 60 ? 54 : title.length > 36 ? 64 : 76;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: DESK, fontFamily: "Hanken" }}>
        <div style={{ width: 14, height: "100%", background: FOREST }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px" }}>
          <div style={{ display: "flex", fontSize: 24, fontWeight: 600, color: INK_3, letterSpacing: 2, textTransform: "uppercase" }}>
            {kicker}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: titleSize, lineHeight: 1.06, letterSpacing: -1.5, color: INK }}>
              {title}
            </div>
            {body ? <div style={{ display: "flex", fontSize: 30, lineHeight: 1.4, color: INK_2, maxWidth: 980 }}>{body}</div> : null}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `2px solid ${LINE}`, paddingTop: 28 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontSize: 28, fontWeight: 600, color: INK }}>Sahil Bansal</span>
              <span style={{ fontSize: 24, color: INK_3 }}>DevOps &amp; Cloud Infrastructure Engineer</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 24, color: INK_2 }}>
              <span style={{ width: 12, height: 12, borderRadius: 999, background: FOREST }} />
              <span>sahilbansal.net</span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Newsreader", data: serif, weight: 500, style: "normal" },
        { name: "Hanken", data: sans, weight: 400, style: "normal" },
        { name: "Hanken", data: sansBold, weight: 600, style: "normal" },
      ],
    },
  );
}
