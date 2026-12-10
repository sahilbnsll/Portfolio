import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Providers from "@/components/Providers";
import ChatLauncher from "@/components/chat/ChatLauncher";
import JsonLd from "@/components/JsonLd";
import { siteGraph } from "@/lib/seo-schema";
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, SITE_KEYWORDS, TITLE_TEMPLATE, X_HANDLE } from "@/lib/seo";
import "./globals.css";
import SfxLayer from "@/components/manga/SfxLayer";
import PageTurn from "@/components/manga/PageTurn";
import PageFolio from "@/components/manga/PageFolio";

// Self-hosted latin subsets (SIL OFL 1.1, see src/fonts/README.md): no request to Google Fonts.
const sans = localFont({
  src: "../fonts/hanken-grotesk-latin.woff2",
  variable: "--font-sans",
  weight: "100 900",
  display: "swap",
});
const serif = localFont({
  src: [
    { path: "../fonts/newsreader-latin.woff2", style: "normal", weight: "400 700" },
    { path: "../fonts/newsreader-italic-latin.woff2", style: "italic", weight: "400 700" },
  ],
  variable: "--font-serif",
  display: "swap",
});
/** Comic Neue: manga lettering (the contact letter, polaroid captions). Never above the fold, so
 *  it is not preloaded: it loads when first used instead of competing with the hero image. */
const hand = localFont({
  src: [
    { path: "../fonts/comic-neue-latin.woff2", style: "normal", weight: "400" },
    { path: "../fonts/comic-neue-bold-latin.woff2", style: "normal", weight: "700" },
    { path: "../fonts/comic-neue-bold-italic-latin.woff2", style: "italic", weight: "700" },
  ],
  variable: "--font-hand",
  display: "swap",
  preload: false,
});
/** Bangers: comic display caps, for titles and sound effects in the letter. Not preloaded (see above). */
const comic = localFont({
  src: "../fonts/bangers-latin.woff2",
  variable: "--font-comic",
  weight: "400",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: TITLE_TEMPLATE },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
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
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "profile",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    firstName: "Sahil",
    lastName: "Bansal",
    username: "sahilbnsll",
  },
  twitter: { card: "summary_large_image", site: X_HANDLE, creator: X_HANDLE, title: SITE_TITLE, description: SITE_DESCRIPTION },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  // Ownership tags for Google Search Console and Bing Webmaster Tools, from Vercel env vars (the
  // token each tool shows under "HTML tag"). Left out until set.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f3ec" },
    { media: "(prefers-color-scheme: dark)", color: "#141311" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${serif.variable} ${hand.variable} ${comic.variable}`}>
      <body className="min-h-dvh">
        <Providers>
          <a
            href="#main"
            className="sr-only z-[100] rounded-full bg-ink px-4 py-2 text-sm text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to content
          </a>
          <Header />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <Footer />
          <ChatLauncher />
          <SfxLayer />
          <PageTurn />
          <PageFolio />
        </Providers>
        <JsonLd data={siteGraph()} />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
