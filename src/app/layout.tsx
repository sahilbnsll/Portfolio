import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Providers from "@/components/Providers";
import ScrollToTop from "@/components/ScrollToTop";
import PageRail from "@/components/PageRail";
import PageTransition from "@/components/PageTransition";
import JsonLd from "@/components/JsonLd";
import { cn } from "@/lib/utils";
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, SITE_KEYWORDS, TITLE_TEMPLATE, X_HANDLE } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
// The skill map's Overview bento. Loaded with the global styles, not from the component: imported
// there, the stylesheet arrived after hydration and React re-rendered the whole home page.
import "@/components/skills/skill-bento.css";
import MainContentProvider from "@/components/MainContentProvider";
import IntroGate from "@/components/intro/IntroGate";
import MacbookIntro, { IntroTrack } from "@/components/intro/MacbookIntro";
import MacbookOutro from "@/components/intro/MacbookOutro";
import { setIntroGeometry } from "@/lib/intro";

// The intro is turned on (class "mb-on" on <html>, before the first paint), so without JavaScript the
// page is simply the page. It stays off for:
// - localStorage "mb-intro" = "off" (the end-to-end tests use it to test the page itself);
// - crawlers and link-preview bots, and the very tall windows search engines render pages in, so
//   search engines always see the page's content, never the laptop scene covering it;
// - an address with a #section, which goes straight to that section.
// On the home page a reload starts from the shut laptop again: the browser does not restore the
// old scroll position.
const INTRO_GEOMETRY_SCRIPT = `try{var d=document.documentElement,off=false;try{off=localStorage.getItem("mb-intro")==="off"}catch(e){}if(!off&&!location.hash&&innerHeight<=1800&&!/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|whatsapp|telegram/i.test(navigator.userAgent)){d.classList.add("mb-on");if(location.pathname==="/"&&"scrollRestoration" in history)history.scrollRestoration="manual"}}catch(e){}try{(${setIntroGeometry.toString()})()}catch(e){}`;

// Typography from Reactive Resume's design system: Hanken Grotesk for UI and reading,
// Newsreader (variable, with optical sizes) for display headings and lead paragraphs.
// Both are self-hosted (latin subsets of the Google Fonts variable files, SIL OFL 1.1, see
// src/fonts/README.md) so dev, build and CI never depend on fonts.googleapis.com.
const hanken = localFont({
  src: "../fonts/hanken-grotesk-latin.woff2",
  variable: "--font-sans",
  weight: "100 900",
  style: "normal",
  display: "swap",
});
// Material Symbols Rounded subset (150 glyphs, 52 KB). `block` so a glyph never flashes
// its ligature name while the font loads.
const icons = localFont({
  src: "../fonts/material-symbols-rounded.woff2",
  variable: "--font-icons",
  weight: "300",
  display: "block",
});
const newsreader = localFont({
  src: [
    { path: "../fonts/newsreader-latin.woff2", weight: "200 800", style: "normal" },
    { path: "../fonts/newsreader-italic-latin.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
  // Georgia is a close serif fallback, used as-is (no size-adjusted fallback face).
  adjustFontFallback: false,
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: TITLE_TEMPLATE,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "technology",
  // The web app manifest is src/app/manifest.ts; Next links it on its own.
  alternates: {
    canonical: SITE_URL,
    types: { "application/rss+xml": [{ url: "/feed.xml", title: "Sahil Bansal: blog" }] },
  },
  formatDetection: { telephone: false, address: false, email: false },
  icons: {
    icon: [
      { url: "/icon-32.png?v=6", type: "image/png", sizes: "32x32" },
      { url: "/icon.png?v=6", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico?v=6", sizes: "any" },
    ],
    shortcut: "/favicon.ico?v=6",
    apple: "/apple-touch-icon.png?v=6",
  },
  appleWebApp: { title: SITE_NAME, statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    site: X_HANDLE,
    creator: X_HANDLE,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

// Browser chrome colours follow the site's own light and dark backgrounds (globals.css).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f7f3" },
    { media: "(prefers-color-scheme: dark)", color: "#100f0c" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased",
          hanken.variable,
          newsreader.variable,
          icons.variable,
        )}
      >
        {/* Sizes the home page's MacBook intro before the first paint (src/lib/intro.ts). */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_GEOMETRY_SCRIPT }} />
        <JsonLd />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
        >
          Skip to main content
        </a>
        <Providers>
          {/* Home page only: the MacBook intro (src/components/intro). It must sit before the page
              column (its CSS reaches the column with `.mb-overlay ~ .mb-page`), and its scroll room
              after it, so the column can stay sticky while the intro plays. */}
          <IntroGate>
            <MacbookIntro />
          </IntroGate>
          <div className="mb-page bg-background relative z-0 flex min-h-screen flex-col">
            <Header />
            <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 sm:px-6 md:px-8 lg:px-10">
              <MainContentProvider>
                <PageTransition>{children}</PageTransition>
              </MainContentProvider>
            </div>
            <PageRail />
            <Footer />
          </div>
          {/* The intro's scroll room, then the outro (it plays past the footer once the intro is done). */}
          <IntroGate>
            <IntroTrack />
            <MacbookOutro />
          </IntroGate>
          <ScrollToTop />
        </Providers>
        {process.env.NODE_ENV === "production" ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  );
}
