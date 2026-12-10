import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Production: everyone may crawl everything but the API, search engines and AI crawlers alike (the
 * `*` rule covers GPTBot, ClaudeBot, PerplexityBot, Google-Extended and the rest). Vercel preview
 * and development builds (VERCEL_ENV other than "production") disallow everything, so a preview URL
 * never competes with the real site; next.config.mjs also sends them `X-Robots-Tag: noindex`.
 */
export default function robots(): MetadataRoute.Robots {
  const env = process.env.VERCEL_ENV;
  if (env && env !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
