// Styles: mac-screen.css, imported by the lazily loaded modules that show this screen
// (IntroLaptop3D, MacbookFallbackStyles), so phones, which never play the intro, never download it.
import { LiveBattery, LiveClock } from "./MacStatusLive";
import type { CSSProperties, ReactNode } from "react";
import Image from "@/components/ui/image";
import { siGithub, siMedium, siX } from "simple-icons";
import projectsData from "@/data/projects.json";
import { CONTACT_EMAIL, SOCIAL_LINKS } from "@/lib/seo";

/**
 * A static, decorative macOS Tahoe desktop with a Safari 26 window, drawn for the scroll-driven
 * "MacBook opens and loads my portfolio" intro. Server component: no state, no behaviour.
 *
 * It fills its parent (the laptop's 16:10 display) and sizes everything in container units of
 * `.mb-screen`, except the Safari window rect, which comes from --mb-win-x/y/w/h (px).
 * Every element is drawn in its final visible state; the intro animates the class hooks
 * (.mb-wallpaper, .mb-menubar, .mb-dock, .mb-dock-safari, .mb-dock-dot, .mb-safari, .mb-toolbar,
 * .mb-address, .mb-url-placeholder, .mb-url, .mb-url-char, .mb-url-progress, .mb-viewport,
 * .mb-startpage) with scroll-driven CSS. All icons are original drawings, not Apple artwork.
 */

const URL_TEXT = "sahilbansal.net";

/* The menu bar shows the frontmost app's menus: Finder's until Safari launches, then Safari's. */
const FINDER_MENUS = ["File", "Edit", "View", "Go", "Window", "Help"];
const SAFARI_MENUS = ["File", "Edit", "View", "History", "Bookmarks", "Window", "Help"];

/* Safari's Start Page, made Sahil's: his profiles under Favourites, his projects under Frequently
   Visited (live links and cover images straight from projects.json). Every tile is a real link. */
type Favourite = { label: string; href: string; tone: string; mark: ReactNode };
const brand = (icon: { path: string }) => (
  <svg viewBox="0 0 24 24" className="mb-tile-glyph" focusable="false">
    <path d={icon.path} fill="currentColor" />
  </svg>
);
const FAVOURITES: Favourite[] = [
  { label: "GitHub", href: SOCIAL_LINKS.github, tone: "graphite", mark: brand(siGithub) },
  { label: "LinkedIn", href: SOCIAL_LINKS.linkedin, tone: "azure", mark: "in" },
  { label: "X", href: SOCIAL_LINKS.x, tone: "night", mark: brand(siX) },
  { label: "Medium", href: SOCIAL_LINKS.medium, tone: "ink", mark: brand(siMedium) },
  {
    label: "Email",
    href: `mailto:${CONTACT_EMAIL}`,
    tone: "sky",
    mark: (
      <svg viewBox="0 0 24 24" className="mb-tile-glyph" fill="none" stroke="currentColor" strokeWidth="1.8" focusable="false">
        <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
        <path d="m4 7.5 8 5.5 8-5.5" />
      </svg>
    ),
  },
  {
    label: "Book a call",
    href: "https://cal.com/sahilbansal/quick-chat-with-sahil",
    tone: "forest",
    mark: (
      <svg viewBox="0 0 24 24" className="mb-tile-glyph" fill="none" stroke="currentColor" strokeWidth="1.8" focusable="false">
        <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
        <path d="M3.5 9.5h17M8 3v4M16 3v4" />
        <circle cx="12" cy="14.5" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  { label: "Résumé", href: "/Sahil_Bansal_Resume.pdf", tone: "crimson", mark: "CV" },
];

const project = (slug: string, label: string) => {
  const p = projectsData.projects.find((x) => x.slug === slug)!;
  return { label, href: p.links[0]?.href ?? p.href, image: p.image };
};
const PROJECTS = [
  project("lumacv", "LumaCV"),
  project("mypostcards", "My Postcards"),
  project("iaaf-2026", "IAAF 2026"),
  project("claude-superpack", "Claude Superpack"),
  project("fitpal", "FitPal"),
];

/** Links leave the site in a new tab; the résumé opens in place. Out of the tab order: the
 *  scene is decorative (aria-hidden) and every link here is also on the page itself. */
const linkProps = (href: string) =>
  href.startsWith("http") ? { href, target: "_blank", rel: "noopener noreferrer", tabIndex: -1 } : { href, tabIndex: -1 };

/* ---------- Small glyphs (stroke/fill = currentColor, no ids, so many copies can coexist) ---------- */

function Glyph({ className, viewBox = "0 0 24 24", children }: { className?: string; viewBox?: string; children: ReactNode }) {
  return (
    <svg className={className} viewBox={viewBox} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      {children}
    </svg>
  );
}

function Magnifier({ className }: { className?: string }) {
  return (
    <Glyph className={className}>
      <circle cx="10.5" cy="10.5" r="6.2" strokeWidth="2.2" />
      <path d="M15.2 15.2 20 20" strokeWidth="2.4" />
    </Glyph>
  );
}

/* ---------- Dock icons: 100x100 drawings on a CSS squircle tile ---------- */

function DockIcon({ name, className, children }: { name: string; className?: string; children: ReactNode }) {
  return (
    <span className={`mb-ic mb-ic-${name}${className ? ` ${className}` : ""}`}>
      <svg viewBox="0 0 100 100" focusable="false">
        {children}
      </svg>
    </span>
  );
}

const PETALS = ["#f9a11b", "#fdd329", "#9fd53a", "#30c4a6", "#3c9af5", "#8a6cf2", "#ee5ea8", "#f45a48"];

function Dock() {
  return (
    <div className="mb-dock">
      <span className="mb-dock-item">
        <DockIcon name="finder">
          <path d="M55 -2C49 18 60 34 53 52C48 66 46 72 56 76C50 84 52 94 54 102L102 102L102 -2Z" fill="#1d6fe6" />
          <path d="M55 -2C49 18 60 34 53 52C48 66 46 72 56 76C50 84 52 94 54 102" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.6" />
          <rect x="29" y="28" width="6.5" height="17" rx="3.25" fill="#0f2140" />
          <rect x="66" y="28" width="6.5" height="17" rx="3.25" fill="#0b1a33" />
          <path d="M25 66C38 76 62 77 77 64" fill="none" stroke="#0f2140" strokeWidth="4.2" strokeLinecap="round" />
        </DockIcon>
        <span className="mb-dot" />
      </span>
      <span className="mb-dock-item">
        <DockIcon name="safari" className="mb-dock-safari">
          <circle cx="50" cy="50" r="38" fill="#1478f0" />
          <circle cx="50" cy="50" r="34.5" fill="#2c97ff" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="4.5" strokeDasharray="0.9 3.82" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#fff" strokeWidth="7" strokeDasharray="1.4 45.7" strokeDashoffset="0.7" />
          <path d="M45.6 45.6 73 27 54.4 54.4Z" fill="#ff3b30" />
          <path d="M45.6 45.6 27 73 54.4 54.4Z" fill="#f2f4f7" />
          <circle cx="50" cy="50" r="2.6" fill="#fff" />
        </DockIcon>
        <span className="mb-dot mb-dock-dot" />
      </span>
      <span className="mb-dock-item">
        <DockIcon name="messages">
          <ellipse cx="50" cy="47" rx="31" ry="25" fill="#fff" />
          <path d="M31 61C30 71 24 77 18 80C29 81 38 76 43 70Z" fill="#fff" />
        </DockIcon>
      </span>
      <span className="mb-dock-item">
        <DockIcon name="mail">
          <rect x="17" y="29" width="66" height="44" rx="6.5" fill="#fff" />
          <path d="M21 70 43 50M79 70 57 50" stroke="#c3dcfb" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M20 33 50 55 80 33" fill="none" stroke="#3a8cf3" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round" />
        </DockIcon>
      </span>
      <span className="mb-dock-item">
        <DockIcon name="photos">
          {PETALS.map((c, k) => (
            <ellipse key={c} cx="50" cy="29.5" rx="10.5" ry="17.5" fill={c} fillOpacity=".86" transform={`rotate(${k * 45} 50 50)`} style={{ mixBlendMode: "multiply" }} />
          ))}
        </DockIcon>
      </span>
      <span className="mb-dock-item">
        <DockIcon name="notes">
          <rect x="0" y="0" width="100" height="27" fill="#ffd23f" />
          <rect x="0" y="22" width="100" height="5" fill="#f6c225" />
          <path d="M0 30H100" stroke="#cfcfcf" strokeWidth="1.6" strokeDasharray="2.5 3" />
          <path d="M15 46H85M15 60H85M15 74H85M15 88H66" stroke="#dadadd" strokeWidth="2.2" strokeLinecap="round" />
        </DockIcon>
      </span>
      <span className="mb-dock-item">
        <DockIcon name="terminal">
          <rect x="11" y="13" width="78" height="72" rx="9" fill="#0b0d10" stroke="rgba(255,255,255,.14)" strokeWidth="1.2" />
          <path d="M25 35 37 45 25 55" fill="none" stroke="#eaeaea" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="41" y="52" width="17" height="4.6" rx="1.2" fill="#eaeaea" />
        </DockIcon>
      </span>
      <span className="mb-dock-item">
        <DockIcon name="settings">
          <circle cx="50" cy="50" r="31" fill="none" stroke="#4a4f57" strokeWidth="9" strokeDasharray="7.6 8.63" />
          <circle cx="50" cy="50" r="26.5" fill="#5b6069" />
          <circle cx="50" cy="50" r="21" fill="#c9cdd3" />
          <circle cx="50" cy="50" r="21" fill="none" stroke="#7d828a" strokeWidth="1.2" />
          <path d="M50 31V69M31 50H69M36.6 36.6 63.4 63.4M63.4 36.6 36.6 63.4" stroke="#8b9098" strokeWidth="3.4" />
          <circle cx="50" cy="50" r="9.5" fill="#5b6069" />
          <circle cx="50" cy="50" r="4.2" fill="#c9cdd3" />
        </DockIcon>
      </span>
      <span className="mb-dock-divider" />
      <span className="mb-dock-item">
        <DockIcon name="trash">
          <path d="M26 29 74 29 68.5 87Q68 92 63 92H37Q32 92 31.5 87Z" className="mb-trash-body" />
          <path d="M40 38 41.5 84M50 38V84M60 38 58.5 84" className="mb-trash-rib" />
          <ellipse cx="50" cy="29" rx="25" ry="5" className="mb-trash-rim" />
        </DockIcon>
      </span>
    </div>
  );
}

/* ---------- Menu bar ---------- */

function MenuBar() {
  return (
    <div className="mb-menubar">
      <div className="mb-menu-left">
        <span className="mb-menu-logo">SB</span>
        <span className="mb-menu-apps">
          {(
            [
              ["finder", "Finder", FINDER_MENUS],
              ["safari", "Safari", SAFARI_MENUS],
            ] as const
          ).map(([key, app, menus]) => (
            <span key={key} className={`mb-menu-set mb-menu-${key}`}>
              <span className="mb-menu-app">{app}</span>
              {menus.map((m) => (
                <span key={m} className="mb-menu-item">
                  {m}
                </span>
              ))}
            </span>
          ))}
        </span>
      </div>
      <div className="mb-menu-right">
        <LiveBattery className="mb-status mb-status-battery" />
        <Glyph className="mb-status mb-status-wifi" viewBox="0 0 20 15">
          <path d="M1.8 5.4a11.8 11.8 0 0 1 16.4 0" strokeWidth="2.1" />
          <path d="M4.9 8.6a7.3 7.3 0 0 1 10.2 0" strokeWidth="2.1" />
          <circle cx="10" cy="12.2" r="1.8" fill="currentColor" stroke="none" />
        </Glyph>
        <Glyph className="mb-status mb-status-cc" viewBox="0 0 20 16">
          <rect x="1" y="1.4" width="18" height="5.6" rx="2.8" strokeWidth="1.5" />
          <circle cx="15.7" cy="4.2" r="1.7" fill="currentColor" stroke="none" />
          <rect x="1" y="9" width="18" height="5.6" rx="2.8" strokeWidth="1.5" />
          <circle cx="4.3" cy="11.8" r="1.7" fill="currentColor" stroke="none" />
        </Glyph>
        <Magnifier className="mb-status mb-status-search" />
        <LiveClock className="mb-clock" />
      </div>
    </div>
  );
}

/* ---------- Safari window ---------- */

function Toolbar() {
  return (
    <div className="mb-toolbar">
      <div className="mb-tb-left">
        <span className="mb-lights">
          <span className="mb-light mb-light-close" />
          <span className="mb-light mb-light-min" />
          <span className="mb-light mb-light-max" />
        </span>
        <span className="mb-glass mb-tb-btn">
          <Glyph className="mb-tb-icon">
            <rect x="3" y="5" width="18" height="14" rx="3.6" strokeWidth="1.7" />
            <path d="M9.2 5V19" strokeWidth="1.7" />
            <path d="M5.3 8.6H7M5.3 11.2H7" strokeWidth="1.4" />
          </Glyph>
        </span>
        <span className="mb-glass mb-tb-group">
          <Glyph className="mb-tb-icon">
            <path d="M14.5 5.5 8 12l6.5 6.5" strokeWidth="2" />
          </Glyph>
          <Glyph className="mb-tb-icon mb-tb-icon-off">
            <path d="M9.5 5.5 16 12l-6.5 6.5" strokeWidth="2" />
          </Glyph>
        </span>
      </div>

      <div className="mb-address">
        <span className="mb-url-placeholder">
          <Magnifier className="mb-addr-icon" />
          Search or enter website name
        </span>
        <span className="mb-url-row">
          <Glyph className="mb-addr-icon mb-lock">
            <rect x="5.5" y="10.5" width="13" height="10" rx="2.4" fill="currentColor" stroke="none" />
            <path d="M8.4 10.8V8.2a3.6 3.6 0 0 1 7.2 0v2.6" strokeWidth="2.1" />
          </Glyph>
          <span className="mb-url">
            {URL_TEXT.split("").map((c, n) => (
              <span key={n} className="mb-url-char" style={{ "--i": n } as CSSProperties}>
                {c}
              </span>
            ))}
          </span>
        </span>
        <span className="mb-url-progress" />
        <span className="mb-url-focus" />
      </div>

      <div className="mb-tb-right">
        <span className="mb-glass mb-tb-group">
          <Glyph className="mb-tb-icon">
            <path d="M8.6 9.6H7.4a2.2 2.2 0 0 0-2.2 2.2v6.6a2.2 2.2 0 0 0 2.2 2.2h9.2a2.2 2.2 0 0 0 2.2-2.2v-6.6a2.2 2.2 0 0 0-2.2-2.2h-1.2" strokeWidth="1.7" />
            <path d="M12 2.8v11.4M8.7 6 12 2.8 15.3 6" strokeWidth="1.7" />
          </Glyph>
          <Glyph className="mb-tb-icon">
            <path d="M12 5v14M5 12h14" strokeWidth="1.9" />
          </Glyph>
          <Glyph className="mb-tb-icon">
            <rect x="4" y="4" width="7" height="7" rx="1.9" strokeWidth="1.6" />
            <rect x="13" y="4" width="7" height="7" rx="1.9" strokeWidth="1.6" />
            <rect x="4" y="13" width="7" height="7" rx="1.9" strokeWidth="1.6" />
            <rect x="13" y="13" width="7" height="7" rx="1.9" strokeWidth="1.6" />
          </Glyph>
        </span>
      </div>
    </div>
  );
}

function StartPage() {
  return (
    <div className="mb-startpage">
      <div className="mb-sp-inner">
        <div className="mb-sp-heading">Favourites</div>
        <div className="mb-sp-grid">
          {FAVOURITES.map((f) => (
            <a key={f.label} className="mb-tile" {...linkProps(f.href)}>
              <span className={`mb-tile-icon mb-tone-${f.tone}`}>{f.mark}</span>
              <span className="mb-tile-label">{f.label}</span>
            </a>
          ))}
        </div>

        <div className="mb-sp-heading">Frequently Visited</div>
        <div className="mb-sp-recent">
          {PROJECTS.map((p) => (
            <a key={p.label} className="mb-recent" {...linkProps(p.href)}>
              <span className="mb-recent-thumb">
                {p.image ? <Image src={p.image} alt="" fill sizes="200px" className="mb-recent-img" /> : null}
              </span>
              <span className="mb-recent-label">{p.label}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/* Wave crests, left to right across a 1600x1000 (16:10) canvas. Each wave is filled down to the
   bottom edge; the crest gets a bright highlight line and a fainter echo just below it. */
const WAVES = [
  "M0 500C250 420 520 380 800 430C1090 482 1330 390 1600 290",
  "M0 610C290 520 580 520 880 572C1180 624 1400 540 1600 455",
  "M0 730C250 660 540 668 840 700C1140 732 1370 676 1600 605",
  "M0 860C330 790 650 818 950 840C1250 862 1450 812 1600 780",
];

function Wallpaper() {
  return (
    <div className="mb-wallpaper">
      <svg className="mb-waves" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" focusable="false">
        <path className="mb-wave mb-wave-0" d="M0 0H1600V240C1260 320 980 170 640 220C380 258 180 320 0 290Z" />
        <path className="mb-ribbon mb-ribbon-1" d="M1600 60C1320 150 1120 330 840 395C540 465 270 410 0 500V560C280 470 560 530 860 480C1150 432 1360 270 1600 200Z" />
        <path className="mb-ribbon mb-ribbon-2" d="M1600 0C1400 40 1260 150 1060 220C860 290 640 250 420 300C260 336 120 380 0 430V455C140 405 280 372 440 345C660 308 880 330 1080 262C1280 194 1420 92 1600 50Z" />
        {WAVES.map((d, k) => (
          <g key={d}>
            <path className={`mb-wave mb-wave-${k + 1}`} d={`${d}V1000H0Z`} />
            <path className={`mb-wave-shade mb-wave-shade-${k + 1}`} d={`${d}V1000H0Z`} transform="translate(0 46)" />
            <path className={`mb-crest mb-crest-${k + 1}`} d={d} />
            <path className="mb-crest-echo" d={d} transform="translate(0 9)" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function MacScreen() {
  return (
    <div className="mb-screen" aria-hidden="true">
      <Wallpaper />
      <MenuBar />
      <div className="mb-safari">
        <Toolbar />
        <div className="mb-viewport">
          <StartPage />
        </div>
      </div>
      <Dock />
      <Pointer />
    </div>
  );
}

/** The macOS arrow pointer: it clicks Safari in the Dock, then the address field, and hides while
 *  the address is typed, as macOS does. Its tip is the element's top-left corner. */
function Pointer() {
  return (
    <svg className="mb-pointer" viewBox="0 0 17 25" focusable="false">
      <path
        d="M1.2 1.2v19.6l4.7-4.5 3.3 7.6 3.1-1.3-3.2-7.5h6.6z"
        fill="#000"
        stroke="#fff"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
