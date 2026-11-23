/** @type {import('next').NextConfig} */
const nextConfig = {
  // A production build can go to its own folder (NEXT_DIST_DIR=.next-prod) so it never collides
  // with a running dev server in .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Which commit this build is, for the terminal's `neofetch` and `git log`. Set by Vercel
  // at build time; empty in local development.
  env: {
    NEXT_PUBLIC_COMMIT_SHA: process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    NEXT_PUBLIC_COMMIT_REF: process.env.VERCEL_GIT_COMMIT_REF ?? "",
  },
  images: {
    // Our own resized copies (scripts/optimize-images.mjs), not the host's metered optimiser:
    // every Image goes through src/components/ui/image.tsx, which passes the loader.
    loader: "custom",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.simpleicons.org",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.21st.dev",
        pathname: "/**",
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  transpilePackages: ["maplibre-gl"],
  async rewrites() {
    return [
      // Short alias: /resume.pdf serves the same file as /Sahil_Bansal_Resume.pdf
      { source: "/resume.pdf", destination: "/Sahil_Bansal_Resume.pdf" },
      // The web app manifest moved to src/app/manifest.ts (/manifest.webmanifest); old links still work.
      { source: "/manifest.json", destination: "/manifest.webmanifest" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
