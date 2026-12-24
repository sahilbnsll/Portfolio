import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import blogContent from "@/data/blog-content.json";
import { POSTS, hrefOf, isExternal, slugOf } from "@/lib/blog";
import { absoluteUrl } from "@/lib/seo";

/** What /feed.xml and /feed.json share: every published post, newest first, with its full text where it lives here. */
const CONTENT = new Map((blogContent.posts as { slug: string; content: string }[]).map((p) => [p.slug, p.content]));

export type FeedPost = { title: string; url: string; date: Date; summary: string; tags: string[]; html?: string };

/** Readers open a post away from this site, so its links and pictures need full addresses. */
const full = (u: unknown) => (typeof u === "string" && u.startsWith("/") ? absoluteUrl(u) : typeof u === "string" ? u : undefined);

export async function feedPosts(): Promise<FeedPost[]> {
  // loaded here because Next refuses a plain import of react-dom/server in the app folder
  const { renderToStaticMarkup } = await import("react-dom/server");
  return POSTS.filter((p) => !p.comingSoon)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((p) => {
      const text = isExternal(p) ? undefined : CONTENT.get(slugOf(p) ?? "");
      return {
        title: p.title,
        url: full(hrefOf(p))!,
        date: new Date(`${p.date}T00:00:00Z`),
        summary: p.description,
        tags: p.tags,
        html: text
          ? renderToStaticMarkup(
              <Markdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => <h2>{children}</h2>,
                  a: ({ href, children }) => <a href={full(href)}>{children}</a>,
                  // eslint-disable-next-line @next/next/no-img-element -- plain HTML for feed readers
                  img: ({ src, alt }) => <img src={full(src)} alt={alt ?? ""} />,
                }}
              >
                {text}
              </Markdown>,
            )
          : undefined,
      };
    });
}
