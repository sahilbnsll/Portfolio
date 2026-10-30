import type { Metadata } from "next";
import HomePage from "@/components/home/HomePage";
import { getGitHubContributions } from "@/lib/github-contributions";
import { SITE_URL, SITE_TITLE, SITE_DESCRIPTION, SITE_NAME, profilePageSchema, X_HANDLE } from "@/lib/seo";

// `<` is escaped so content can never close the script tag.
const PROFILE_LD = JSON.stringify(profilePageSchema()).replace(/</g, "\\u003c");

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
  },
  twitter: {
    site: X_HANDLE,
    creator: X_HANDLE,
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

// The home page is a static server component (client islands inside HomePage); the GitHub
// calendar fetch below re-validates it every 6h (ISR).
export default async function Home() {
  const contributions = await getGitHubContributions();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: PROFILE_LD }} />
      <HomePage contributions={contributions} />
    </>
  );
}
