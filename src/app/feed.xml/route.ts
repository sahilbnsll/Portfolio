import { feedPosts } from "@/lib/feed";
import { CONTACT_EMAIL, SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "@/lib/seo";

// RSS 2.0 feed of every published post (on this site or elsewhere), newest first, with the whole
// text of the ones that live here. Linked from the head of every page.
export const dynamic = "force-static";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const cdata = (s: string) => `<![CDATA[${s.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;

export async function GET() {
  const posts = await feedPosts();
  const items = posts
    .map(
      (p) => `    <item>
      <title>${escape(p.title)}</title>
      <link>${escape(p.url)}</link>
      <guid isPermaLink="true">${escape(p.url)}</guid>
      <pubDate>${p.date.toUTCString()}</pubDate>
      <dc:creator>${SITE_NAME}</dc:creator>
      <description>${escape(p.summary)}</description>
${p.tags.map((t) => `      <category>${escape(t)}</category>`).join("\n")}${p.html ? `\n      <content:encoded>${cdata(p.html)}</content:encoded>` : ""}
    </item>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escape(`${SITE_NAME}: writing`)}</title>
    <link>${absoluteUrl("/blog")}</link>
    <atom:link href="${absoluteUrl("/feed.xml")}" rel="self" type="application/rss+xml" />
    <description>${escape(SITE_DESCRIPTION)}</description>
    <language>en</language>
    <managingEditor>${CONTACT_EMAIL} (${SITE_NAME})</managingEditor>
    <image>
      <url>${absoluteUrl("/icon-192.png")}</url>
      <title>${escape(`${SITE_NAME}: writing`)}</title>
      <link>${absoluteUrl("/blog")}</link>
    </image>
    ${posts[0] ? `<lastBuildDate>${posts[0].date.toUTCString()}</lastBuildDate>` : ""}
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
