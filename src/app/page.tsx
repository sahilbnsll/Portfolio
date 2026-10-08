import type { Metadata } from "next";
import HomePage from "@/components/home/HomePage";
import { getGitHubContributions } from "@/lib/github-contributions";
import { SITE_URL, SITE_TITLE, SITE_DESCRIPTION, SITE_NAME, OG_IMAGE_PATH } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE_PATH],
  },
};

// The home page is a static server component (client islands inside HomePage); the GitHub
// calendar fetch below re-validates it every 6h (ISR).
export default async function Home() {
  const contributions = await getGitHubContributions();
  return <HomePage contributions={contributions} />;
}
