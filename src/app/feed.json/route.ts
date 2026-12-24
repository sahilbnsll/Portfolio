import { feedPosts } from "@/lib/feed";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/seo";

// The same posts as /feed.xml in JSON Feed 1.1 (https://www.jsonfeed.org), for readers and scripts that prefer it.
export const dynamic = "force-static";

export async function GET() {
  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: `${SITE_NAME}: writing`,
    home_page_url: absoluteUrl("/blog"),
    feed_url: absoluteUrl("/feed.json"),
    description: SITE_DESCRIPTION,
    icon: absoluteUrl("/icon-512.png"),
    favicon: absoluteUrl("/icon-32.png"),
    language: "en",
    authors: [{ name: SITE_NAME, url: `${SITE_URL}/`, avatar: absoluteUrl("/img/avatar.jpg") }],
    items: (await feedPosts()).map((p) => ({
      id: p.url,
      url: p.url,
      title: p.title,
      summary: p.summary,
      // an item needs a body; a post that lives elsewhere has its summary
      ...(p.html ? { content_html: p.html } : { content_text: p.summary }),
      date_published: p.date.toISOString(),
      tags: p.tags,
    })),
  };
  return new Response(JSON.stringify(feed), { headers: { "Content-Type": "application/feed+json; charset=utf-8" } });
}
