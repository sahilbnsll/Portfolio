import blogData from "@/data/blog.json";
import { getBlogSlug, isExternalBlogPost, type BlogPost } from "@/lib/blog-utils";
import { CONTACT_EMAIL, SITE_DESCRIPTION, SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/seo";

// RSS 2.0 feed of every published post (on this site or elsewhere), newest first. Linked from the
// page head (alternates.types in the root layout) so readers and aggregators can find it.
export const dynamic = "force-static";

type Post = BlogPost & { tags?: string[] };

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const linkFor = (post: Post): string => {
  if (isExternalBlogPost(post)) return post.href ?? SITE_URL;
  const slug = getBlogSlug(post);
  return slug ? absoluteUrl(`/blog/${slug}`) : absoluteUrl("/blog");
};

export function GET() {
  const posts = ((blogData.posts ?? []) as Post[])
    .filter((p) => !p.comingSoon)
    .sort((a, b) => b.date.localeCompare(a.date));

  const items = posts
    .map((p) => {
      const link = linkFor(p);
      return `    <item>
      <title>${escape(p.title)}</title>
      <link>${escape(link)}</link>
      <guid isPermaLink="true">${escape(link)}</guid>
      <pubDate>${new Date(`${p.date}T00:00:00Z`).toUTCString()}</pubDate>
      ${p.description ? `<description>${escape(p.description)}</description>` : ""}
${(p.tags ?? []).map((t) => `      <category>${escape(t)}</category>`).join("\n")}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(`${SITE_NAME}: blog`)}</title>
    <link>${absoluteUrl("/blog")}</link>
    <atom:link href="${absoluteUrl("/feed.xml")}" rel="self" type="application/rss+xml" />
    <description>${escape(SITE_DESCRIPTION)}</description>
    <language>en</language>
    <managingEditor>${CONTACT_EMAIL} (${SITE_NAME})</managingEditor>
    ${posts[0] ? `<lastBuildDate>${new Date(`${posts[0].date}T00:00:00Z`).toUTCString()}</lastBuildDate>` : ""}
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
