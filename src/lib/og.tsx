import { ImageResponse } from "next/og";
import { headers } from "next/headers";
import { JOB_TITLE, SITE_URL } from "@/lib/seo";

/**
 * Share cards (Open Graph / X) for every page, rendered with next/og on the edge runtime (on first
 * request, then cached). The Node runtime of the next/og bundled with Next 14 cannot load its own
 * assets on Windows (invalid file URL), which broke local builds.
 *
 * One template in two tones: "light" (the site's Desk & Paper colours) for pages, "dark" (the
 * site's dark theme) for writing. Every card has the forest rule on the left, a kicker, a serif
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

const FOREST = "#2E6F40";

const TONES = {
  light: {
    bg: "#F8F7F3",
    ink: "#1C1B15",
    ink2: "#4F4D47",
    ink3: "#6B6A63",
    card: "#FFFFFF",
    line: "#DFDEDA",
    accent: FOREST,
    accentSoft: "#E3EEE5",
    shadow: "rgba(28,27,21,0.16)",
  },
  dark: {
    bg: "#100F0C",
    ink: "#F3F1EA",
    ink2: "#C9C6BC",
    ink3: "#9C998F",
    card: "#1A1915",
    line: "#34322B",
    accent: "#6FC082",
    accentSoft: "rgba(111,192,130,0.14)",
    shadow: "rgba(0,0,0,0.5)",
  },
} as const;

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

type Picture = ArrayBuffer | null | undefined;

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
  /** Right-hand picture: a cover (16:10 card) or a portrait (round). */
  picture?: Picture;
  pictureShape?: "cover" | "portrait";
  /** Right-hand grid of up to four covers (the projects page). */
  grid?: Picture[];
  tone?: keyof typeof TONES;
  /** Replaces the job title in the footer, where the card already shows it. */
  footerNote?: string;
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
}: OgCardInput) {
  const [serif, sans, sansBold] = await Promise.all([font(FONTS.serif), font(FONTS.sans), font(FONTS.sansBold)]);
  const t = TONES[tone];
  const tiles = (grid ?? []).filter((p): p is ArrayBuffer => Boolean(p)).slice(0, 4);
  const side = Boolean(picture) || tiles.length >= 2;
  const long = title.length;
  const titleSize = side
    ? long > 64 ? 42 : long > 44 ? 46 : long > 30 ? 54 : 66
    : long > 90 ? 48 : long > 64 ? 54 : long > 40 ? 62 : 76;

  const img = (src: ArrayBuffer, w: number, h: number, radius: number) => (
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
          background: t.bg,
          fontFamily: "Hanken",
        }}
      >
        <div style={{ width: 16, height: "100%", background: FOREST }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "50px 64px 46px 60px" }}>
          {/* Top row: monogram, kicker, badge */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: FOREST,
                  color: "#F3FAF4",
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: 0.5,
                }}
              >
                SB
              </div>
              <div style={{ display: "flex", fontSize: 23, fontWeight: 600, color: t.ink3, letterSpacing: 2.2, textTransform: "uppercase" }}>
                {kicker}
              </div>
            </div>
            {badge ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 20px",
                  borderRadius: 999,
                  background: t.accentSoft,
                  color: t.accent,
                  fontSize: 22,
                  fontWeight: 600,
                }}
              >
                <span style={{ width: 11, height: 11, borderRadius: 999, background: t.accent }} />
                {badge}
              </div>
            ) : null}
          </div>

          {/* Middle: headline, text, chips or flows; picture on the right */}
          <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: titleSize, lineHeight: 1.14, letterSpacing: -1.5, color: t.ink }}>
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
                              borderRadius: 10,
                              border: `1.5px solid ${i === 0 ? t.accent : t.line}`,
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
                        padding: "7px 18px",
                        borderRadius: 999,
                        border: `1.5px solid ${t.line}`,
                        background: t.card,
                        fontSize: 21,
                        color: t.ink2,
                      }}
                    >
                      {c}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {picture && pictureShape === "portrait" ? (
              <div style={{ display: "flex", padding: 10, borderRadius: 999, background: t.card, border: `2px solid ${t.line}`, boxShadow: `0 18px 40px ${t.shadow}` }}>
                {img(picture, 250, 250, 999)}
              </div>
            ) : picture ? (
              <div style={{ display: "flex", padding: 10, borderRadius: 22, background: t.card, border: `1.5px solid ${t.line}`, boxShadow: `0 22px 48px ${t.shadow}` }}>
                {img(picture, 400, 250, 14)}
              </div>
            ) : tiles.length >= 2 ? (
              <div style={{ display: "flex", flexWrap: "wrap", width: 446, gap: 14 }}>
                {tiles.map((tile, i) => (
                  <div key={i} style={{ display: "flex", padding: 6, borderRadius: 14, background: t.card, border: `1.5px solid ${t.line}`, boxShadow: `0 12px 28px ${t.shadow}` }}>
                    {img(tile, 197, 123, 9)}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Footer: who, what, where */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `2px solid ${t.line}`, paddingTop: 22 }}>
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
      fonts: [
        { name: "Newsreader", data: serif, weight: 500, style: "normal" },
        { name: "Hanken", data: sans, weight: 400, style: "normal" },
        { name: "Hanken", data: sansBold, weight: 600, style: "normal" },
      ],
    },
  );
}
