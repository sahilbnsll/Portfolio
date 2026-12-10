import blogData from "@/data/blog.json";
import { getBlogSlug, isExternalBlogPost, type BlogPost } from "@/lib/blog-utils";
import { OG_CONTENT_TYPE, OG_SIZE, clip, ogCard } from "@/lib/og";

// Share card for an in-site article: title, description, date and reading time, in the dark tone.
// Edge functions have a 1 MB limit on Vercel's plan, so this avoids src/lib/blog.ts (which
// pulls in the icon library for topic icons) and reads the raw JSON.
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Article by Sahil Bansal, DevOps & Platform Engineer";

const POSTS = (blogData.posts ?? []) as (BlogPost & { readingTime?: number; tags?: string[] })[];

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = POSTS.find((p) => !isExternalBlogPost(p) && getBlogSlug(p) === slug);
  // Long titles leave less room for the description.
  const bodyMax = !post ? 0 : post.title.length > 80 ? 0 : post.title.length > 50 ? 110 : 150;
  return ogCard({
    tone: "dark",
    kicker: post
      ? ["Article", formatDate(post.date), post.readingTime ? `${post.readingTime} min read` : null].filter(Boolean).join(" · ")
      : "Article",
    title: post?.title ?? "Article",
    body: post?.description && bodyMax ? clip(post.description, bodyMax) : undefined,
    chips: post?.tags?.slice(0, 4),
  });
}
