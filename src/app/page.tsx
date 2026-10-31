import type { Metadata } from "next";
import HomePage from "@/components/home/HomePage";
import { getGitHubContributions } from "@/lib/github-contributions";
import { SITE_TITLE, SITE_DESCRIPTION, pageMetadata, profilePageSchema } from "@/lib/seo";

// `<` is escaped so content can never close the script tag.
const PROFILE_LD = JSON.stringify(profilePageSchema()).replace(/</g, "\\u003c");

export const metadata: Metadata = pageMetadata({
  title: SITE_TITLE,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
  path: "/",
  ogType: "profile",
});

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
