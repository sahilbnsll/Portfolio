import { POSTS, formatDate, isExternal, readingLabel, slugOf } from "@/lib/blog";
import { OG_CONTENT_TYPE, OG_SIZE, clip, ogCard } from "@/lib/og";

// Share card for an in-site article: title, description, date and reading time.
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Article by Sahil Bansal";

const IN_SITE = POSTS.filter((p) => !isExternal(p));

export default async function Image({ params }: { params: { slug: string } }) {
  const post = IN_SITE.find((p) => slugOf(p) === params.slug);
  return ogCard({
    kicker: post ? ["Article", formatDate(post.date), readingLabel(post)].filter(Boolean).join(" · ") : "Article",
    title: post?.title ?? "Article",
    body: post?.description ? clip(post.description, 150) : undefined,
  });
}
