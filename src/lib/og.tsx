import { ImageResponse } from "next/og";
import { headers } from "next/headers";
import { JOB_TITLE, SITE_URL } from "@/lib/seo";

/**
 * Share cards (Open Graph / X) for every page, rendered with next/og on the edge runtime (on first
 * request, then cached). The Node runtime of the next/og bundled with Next 14 cannot load its own
 * assets on Windows (invalid file URL), which broke local builds.
 *
 * One template in two tones: "light" (the site's Desk & Paper colours) for pages, "dark" (the
 * site's dark theme) for writing. Every card is a comic panel (ink frame, hard shadow, screentone
 * corner) with a boxed kicker, a heavy grotesk
 * headline, and a footer with the name, the job title and the domain. Type is large enough to read
 * when the card is shown at a third of its size in a feed.
 *
 * A card can carry a picture on the right: a project's cover, Sahil's photo, or a grid of project
 * covers. Pictures are fetched from the site itself when the card is drawn (public/img/og/, JPEG,
 * since Satori reads JPEG and PNG only): bundling them would break the 1 MB edge-function limit.
 * If a picture can't be fetched, the card is drawn without it rather than failing.
 * Satori needs static TTF instances: src/fonts/og/ (used only here, never sent to pages).
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const RUST = "#C2410C";

// The site's paper, ink and rust (src/app/globals.css), light and dark. `frame` draws the comic
// panel borders and `shade` their hard offset shadows, as on the site.
const TONES = {
  light: {
    bg: "#F6F3EC",
    ink: "#15171A",
    ink2: "#4E4F52",
    ink3: "#66635D",
    card: "#FFFFFF",
    line: "#15171A",
    frame: "#15171A",
    shade: "#15171A",
    accent: RUST,
    accentSoft: "#F8DCCB",
    dots: "#C2410C",
  },
  dark: {
    bg: "#141311",
    ink: "#ECE7DD",
    ink2: "#B5AEA2",
    ink3: "#928C83",
    card: "#1E1C19",
    line: "#787268",
    frame: "#ECE7DD",
    shade: "#9A3412",
    accent: "#FB923C",
    accentSoft: "rgba(251,146,60,0.16)",
    dots: "#FB923C",
  },
} as const;

/** A screentone corner: dots that shrink away from the top right, like the site's halftone. */
function halftone(color: string) {
  const dots: { cx: number; cy: number; r: number }[] = [];
  const step = 18;
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 18; col++) {
      const d = Math.hypot(col, row * 1.25) / 14;
      const r = 5.4 * (1 - d);
      if (r > 0.6) dots.push({ cx: 330 - col * step - (row % 2 ? step / 2 : 0), cy: 6 + row * step, r });
    }
  }
  return (
    <svg width="340" height="200" viewBox="0 0 340 200" style={{ position: "absolute", top: 0, right: 0 }}>
      {dots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill={color} fillOpacity={0.32} />
      ))}
    </svg>
  );
}

// Static URLs so the bundler ships the font files with the edge function.
const FONTS = {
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
async function origin(): Promise<string> {
  try {
    const h = await headers();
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
    const res = await fetch(`${await origin()}/img/og/${name}.jpg`);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** As many chips (at most five) as fit on one line, judged by their total length in characters. */
function fitChips(chips: string[], maxChars: number): string[] {
  const out: string[] = [];
  let used = 0;
  for (const chip of chips.slice(0, 5)) {
    used += chip.length + 4;
    if (out.length && used > maxChars) break;
    out.push(chip);
  }
  return out;
}

/** Bytes of a JPEG or PNG, or a data: address. */
type Picture = ArrayBuffer | string | null | undefined;

export type OgCardInput = {
  kicker: string;
  title: string;
  /** A line in the accent colour under the title (the home card's job title). */
  subtitle?: string;
  body?: string;
  /** Small pills under the text: tags, stack, tools. */
  chips?: string[];
  /** Rows of steps joined by arrows, drawn instead of chips (the architecture card). */
  flows?: { label: string; steps: string[] }[];
  /** A green pill in the top right corner, e.g. "Open to work". */
  badge?: string;
  /** Right-hand picture: a cover (16:10 card), a portrait (round) or a wall panel (4:3). */
  picture?: Picture;
  pictureShape?: "cover" | "portrait" | "panel";
  /** Right-hand grid of up to four covers (the projects page). */
  grid?: Picture[];
  tone?: keyof typeof TONES;
  /** Replaces the job title in the footer, where the card already shows it. */
  footerNote?: string;
  /** Cache-Control, for a card that must not be kept for a year. */
  cache?: string;
};

export async function ogCard({
  kicker,
  title,
  subtitle,
  body,
  chips,
  flows,
  badge,
  picture,
  pictureShape = "cover",
  grid,
  tone = "light",
  footerNote,
  cache,
}: OgCardInput) {
  const [sans, sansBold] = await Promise.all([font(FONTS.sans), font(FONTS.sansBold)]);
  const t = TONES[tone];
  const tiles = (grid ?? []).filter((p): p is ArrayBuffer | string => Boolean(p)).slice(0, 4);
  const side = Boolean(picture) || tiles.length >= 2;
  const long = title.length;
  const titleSize = side
    ? long > 64 ? 42 : long > 44 ? 46 : long > 30 ? 54 : 66
    : long > 90 ? 48 : long > 64 ? 54 : long > 40 ? 62 : 76;

  const img = (src: ArrayBuffer | string, w: number, h: number, radius: number) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img src={src as unknown as string} width={w} height={h} style={{ width: w, height: h, objectFit: "cover", borderRadius: radius }} />
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "26px 36px 36px 26px",
          background: t.bg,
          fontFamily: "Hanken",
        }}
      >
        {/* the comic panel: an ink frame with a hard offset shadow */}
        <div
          style={{
            position: "relative",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "40px 56px 34px 52px",
            background: t.bg,
            border: `5px solid ${t.frame}`,
            boxShadow: `10px 10px 0 ${t.shade}`,
            overflow: "hidden",
          }}
        >
          {halftone(t.dots)}
          {/* Top row: monogram, kicker, badge */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 50,
                  height: 50,
                  background: RUST,
                  color: "#FFFFFF",
                  border: `3px solid ${t.frame}`,
                  boxShadow: `4px 4px 0 ${t.shade}`,
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: 0.5,
                }}
              >
                SB
              </div>
              <div
                style={{
                  display: "flex",
                  padding: "7px 14px",
                  fontSize: 21,
                  fontWeight: 600,
                  color: t.ink,
                  background: t.bg,
                  border: `3px solid ${t.frame}`,
                  boxShadow: `4px 4px 0 ${t.shade}`,
                  letterSpacing: 2.4,
                  textTransform: "uppercase",
                }}
              >
                {kicker}
              </div>
            </div>
            {badge ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 18px",
                  borderRadius: 999,
                  background: t.card,
                  border: `3px solid ${t.frame}`,
                  color: t.ink,
                  fontSize: 22,
                  fontWeight: 600,
                }}
              >
                <span style={{ width: 12, height: 12, borderRadius: 999, background: "#16A34A" }} />
                {badge}
              </div>
            ) : null}
          </div>

          {/* Middle: headline, text, chips or flows; picture on the right */}
          <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "flex", fontWeight: 600, fontSize: titleSize, lineHeight: 1.04, letterSpacing: -2.6, color: t.ink }}>
                {title}
              </div>
              {subtitle ? (
                <div style={{ display: "flex", fontSize: side ? 33 : 38, fontWeight: 600, color: t.accent, letterSpacing: -0.3 }}>{subtitle}</div>
              ) : null}
              {body ? <div style={{ display: "flex", fontSize: side ? 27 : 30, lineHeight: 1.38, color: t.ink2 }}>{body}</div> : null}
              {flows && flows.length ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 18 }}>
                  {flows.map((flow) => (
                    <div key={flow.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ display: "flex", width: 112, fontSize: 18, fontWeight: 600, color: t.ink3, letterSpacing: 1.6, textTransform: "uppercase" }}>
                        {flow.label}
                      </div>
                      {flow.steps.map((step, i) => (
                        <div key={step} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {i > 0 ? (
                            // An SVG arrow, so it never depends on a font glyph.
                            <svg width="24" height="14" viewBox="0 0 24 14">
                              <path d="M1 7h20M15 1.5L21 7l-6 5.5" fill="none" stroke={t.accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : null}
                          <div
                            style={{
                              display: "flex",
                              padding: "8px 14px",
                              border: `2.5px solid ${i === 0 ? t.accent : t.frame}`,
                              boxShadow: `3px 3px 0 ${t.shade}`,
                              background: t.card,
                              fontSize: 20,
                              fontWeight: 600,
                              color: t.ink,
                            }}
                          >
                            {step}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : chips && chips.length ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
                  {fitChips(chips, !side ? 66 : picture && pictureShape === "portrait" ? 62 : 44).map((c) => (
                    <div
                      key={c}
                      style={{
                        display: "flex",
                        padding: "6px 16px",
                        border: `2.5px solid ${t.frame}`,
                        boxShadow: `3px 3px 0 ${t.shade}`,
                        background: t.card,
                        fontSize: 21,
                        color: t.ink,
                      }}
                    >
                      {c}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {picture && pictureShape === "portrait" ? (
              <div style={{ display: "flex", padding: 8, borderRadius: 999, background: t.card, border: `5px solid ${t.frame}`, boxShadow: `8px 8px 0 ${t.shade}` }}>
                {img(picture, 250, 250, 999)}
              </div>
            ) : picture ? (
              <div style={{ display: "flex", border: `5px solid ${t.frame}`, boxShadow: `9px 9px 0 ${t.shade}` }}>
                {pictureShape === "panel" ? img(picture, 440, 330, 0) : img(picture, 400, 250, 0)}
              </div>
            ) : tiles.length >= 2 ? (
              <div style={{ display: "flex", flexWrap: "wrap", width: 446, gap: 14 }}>
                {tiles.map((tile, i) => (
                  <div key={i} style={{ display: "flex", border: `4px solid ${t.frame}`, boxShadow: `5px 5px 0 ${t.shade}` }}>
                    {img(tile, 197, 123, 0)}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Footer: who, what, where */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `3px solid ${t.frame}`, paddingTop: 20 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontSize: 30, fontWeight: 600, color: t.ink }}>Sahil Bansal</span>
              <span style={{ fontSize: 24, color: t.ink2 }}>{footerNote ?? JOB_TITLE}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 24, fontWeight: 600, color: t.accent }}>
              <span>sahilbansal.net</span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      ...(cache && { headers: { "Cache-Control": cache } }),
      fonts: [
        { name: "Hanken", data: sans, weight: 400, style: "normal" },
        { name: "Hanken", data: sansBold, weight: 600, style: "normal" },
      ],
    },
  );
}
