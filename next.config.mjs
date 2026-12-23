/** @type {import('next').NextConfig} */

// Content Security Policy for production. Next.js injects inline bootstrap scripts, and the theme
// script runs before paint, so scripts need 'unsafe-inline' (no eval). Everything else is
// same-origin, plus Vercel's analytics endpoints and the Cal.com booking frame. Development keeps no CSP so HMR works.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com",
  "media-src 'self'",
  // the one frame: the Cal.com booking page inside the contact chapter (contact/BookCall.tsx)
  "frame-src https://cal.com https://app.cal.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://formspree.io",
  "upgrade-insecure-requests",
].join("; ");

const isProd = process.env.NODE_ENV === "production";

const nextConfig = {
  // A production build can go to its own folder (NEXT_DIST_DIR=.next-prod) so it never collides
  // with a running dev server in .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  reactStrictMode: true,
  // One stylesheet per page instead of one per component: every extra file is a render-blocking
  // request, with its own headers, ahead of the hero.
  experimental: { cssChunking: false },
  // when this build was made, for the status page
  env: { BUILD_TIME: new Date().toISOString() },
  images: {
    // Our own resized copies (scripts/optimize-images.mjs), not the host's metered optimiser:
    // every Image goes through src/components/ui/image.tsx, which passes the loader.
    loader: "custom",
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  async rewrites() {
    return [
      { source: "/resume.pdf", destination: "/Sahil_Bansal_Resume.pdf" },
      { source: "/manifest.json", destination: "/manifest.webmanifest" },
    ];
  },
  async redirects() {
    // The old site's architecture walkthrough now lives in the merchant-platform case study.
    return [{ source: "/architecture", destination: "/projects/merchant-platform#architecture", permanent: true }];
  },
  async headers() {
    const everywhere = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    ];
    // These only mean something on a page (or an SVG opened as one). On every hashed script, font
    // and resized photo they were 1 KB of headers each.
    const pages = [
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    ];
    if (isProd) pages.push({ key: "Content-Security-Policy", value: csp });
    // Vercel preview and development deployments stay out of search results (see src/app/robots.ts)
    const vercelEnv = process.env.VERCEL_ENV;
    if (vercelEnv && vercelEnv !== "production") everywhere.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
    return [
      { source: "/:path*", headers: everywhere },
      { source: "/((?!_next/static/|img-opt/).*)", headers: pages },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      {
        source: "/img-opt/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
