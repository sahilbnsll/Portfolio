import { ImageResponse } from "next/og";
import { headers } from "next/headers";
import { SITE_URL } from "@/lib/seo";

/**
 * Share cards (Open Graph / X) for every page, rendered with next/og on the edge runtime (on first
 * request, then cached). The Node runtime of the next/og bundled with Next 14 cannot load its own
 * assets on Windows (invalid file URL), which broke local builds.
 *
 * Desk & Paper palette, Newsreader title, Hanken Grotesk text, one forest accent rule. A card can
 * carry a picture on the right: a project's cover, Sahil's photo, or a grid of project covers.
 * Pictures are fetched from the site itself when the card is drawn (src/../public/img/og/, JPEG,
 * since Satori reads JPEG and PNG only): bundling them would break the 1 MB edge-function limit.
 * If a picture can't be fetched, the card is drawn without it rather than failing.
 * Satori needs static TTF instances: src/fonts/og/ (used only here, never sent to pages).
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const INK = "#1C1B15";
const INK_2 = "#4F4D47";
const INK_3 = "#6B6A63";
const DESK = "#F8F7F3";
const CARD = "#FFFFFF";
const LINE = "#DFDEDA";
const FOREST = "#2E6F40";
const FOREST_SOFT = "#E3EEE5";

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

/** The site's own address for this request (so local and preview builds fetch their own files). */
function origin(): string {
  try {
    const h = headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (host) {
      const local = /^(localhost|127\.|\[::1\])/.test(host);
      return `${h.get("x-forwarded-proto") ?? (local ? "http" : "https")}://${host}`;
    }
  } catch {
    /* no request (build): fall through */
  }
  return SITE_URL;
}

/** A picture from public/img/og/, or null if it can't be fetched. */
export async function ogPicture(name: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(`${origin()}/img/og/${name}.jpg`);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

type Picture = ArrayBuffer | null | undefined;

export type OgCardInput = {
  kicker: string;
  title: string;
  body?: string;
  /** Small pills under the text: tags, stack, tools. */
  chips?: string[];
  /** A green "available" pill in the top right corner. */
  badge?: string;
  /** Right-hand picture: a cover (16:10 card) or a portrait (round). */
  picture?: Picture;
  pictureShape?: "cover" | "portrait";
  /** Right-hand grid of up to four covers (the projects page). */
  grid?: Picture[];
};

export async function ogCard({ kicker, title, body, chips, badge, picture, pictureShape = "cover", grid }: OgCardInput) {
  const [serif, sans, sansBold] = await Promise.all([font(FONTS.serif), font(FONTS.sans), font(FONTS.sansBold)]);
  const tiles = (grid ?? []).filter((p): p is ArrayBuffer => Boolean(p)).slice(0, 4);
  const side = Boolean(picture) || tiles.length >= 2;
  const titleSize = side
    ? title.length > 56 ? 44 : title.length > 34 ? 52 : 62
    : title.length > 60 ? 54 : title.length > 36 ? 64 : 76;

  const img = (src: ArrayBuffer, w: number, h: number, radius: number) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img src={src as unknown as string} width={w} height={h} style={{ width: w, height: h, objectFit: "cover", borderRadius: radius }} />
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: DESK, fontFamily: "Hanken" }}>
        <div style={{ width: 14, height: "100%", background: FOREST }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px 52px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", fontSize: 22, fontWeight: 600, color: INK_3, letterSpacing: 2, textTransform: "uppercase" }}>
              {kicker}
            </div>
            {badge ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 18px",
                  borderRadius: 999,
                  background: FOREST_SOFT,
                  color: FOREST,
                  fontSize: 21,
                  fontWeight: 600,
                }}
              >
                <span style={{ width: 10, height: 10, borderRadius: 999, background: FOREST }} />
                {badge}
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 22 }}>
              <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: titleSize, lineHeight: 1.06, letterSpacing: -1.5, color: INK }}>
                {title}
              </div>
              {body ? <div style={{ display: "flex", fontSize: side ? 25 : 29, lineHeight: 1.4, color: INK_2 }}>{body}</div> : null}
              {chips && chips.length ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
                  {chips.slice(0, 5).map((c) => (
                    <div
                      key={c}
                      style={{
                        display: "flex",
                        padding: "6px 16px",
                        borderRadius: 999,
                        border: `1.5px solid ${LINE}`,
                        background: CARD,
                        fontSize: 19,
                        color: INK_2,
                      }}
                    >
                      {c}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {picture && pictureShape === "portrait" ? (
              <div style={{ display: "flex", padding: 10, borderRadius: 999, background: CARD, border: `2px solid ${LINE}`, boxShadow: "0 18px 40px rgba(28,27,21,0.14)" }}>
                {img(picture, 250, 250, 999)}
              </div>
            ) : picture ? (
              <div style={{ display: "flex", padding: 10, borderRadius: 22, background: CARD, border: `1.5px solid ${LINE}`, boxShadow: "0 22px 48px rgba(28,27,21,0.16)" }}>
                {img(picture, 430, 269, 14)}
              </div>
            ) : tiles.length >= 2 ? (
              <div style={{ display: "flex", flexWrap: "wrap", width: 460, gap: 14 }}>
                {tiles.map((t, i) => (
                  <div key={i} style={{ display: "flex", padding: 6, borderRadius: 14, background: CARD, border: `1.5px solid ${LINE}`, boxShadow: "0 12px 28px rgba(28,27,21,0.12)" }}>
                    {img(t, 204, 128, 9)}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `2px solid ${LINE}`, paddingTop: 24 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontSize: 27, fontWeight: 600, color: INK }}>Sahil Bansal</span>
              <span style={{ fontSize: 22, color: INK_3 }}>DevOps &amp; Cloud Engineer</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, color: INK_2 }}>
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
