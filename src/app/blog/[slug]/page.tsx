import Image from "@/components/ui/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Metadata } from "next";
import { Linkedin } from "lucide-react";
import { siX } from "simple-icons";
import blogContentData from "@/data/blog-content.json";
import socials from "@/data/socials.json";
import PostCover from "@/components/blog/PostCover";
import PostCard from "@/components/blog/PostCard";
import CopyLinkButton from "@/components/blog/CopyLinkButton";
import ReadingProgress from "@/components/blog/ReadingProgress";
import { POSTS, formatDate, isExternal, readingLabel, relatedPosts, slugOf, topicOf, type Post } from "@/lib/blog";
import { JOB_TITLE, SITE_URL, metaDescription, pageMetadata, personRef } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

/**
 * In-site articles, laid out like a Medium story: a 680px column, bold sans title,
 * grey subtitle, author row, hairline action bar, a large serif body, then tags,
 * "Written by" and "More from" blocks.
 */

type BlogContent = { slug: string; title: string; content: string };

const postContents = (blogContentData.posts ?? []) as BlogContent[];
const LINKEDIN = socials.socials.find((s) => s.name === "LinkedIn")?.href ?? "https://linkedin.com";

type Props = { params: { slug: string } | Promise<{ slug: string }> };

const findPost = (slug: string) => POSTS.find((p) => slugOf(p) === slug);

export function generateStaticParams() {
  return POSTS.filter((p) => !isExternal(p))
    .map((p) => slugOf(p))
    .filter((s): s is string => Boolean(s))
    .map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) return { title: "Article not found", robots: { index: false, follow: true }, alternates: { canonical: null } };

  // og:image / twitter:image come from ./opengraph-image.tsx (a card per article).
  return pageMetadata({
    title: post.title,
    // Search results cut titles off around 60 characters: a long title goes without the name suffix.
    absoluteTitle: post.title.length + " | Sahil Bansal".length > 62,
    description: metaDescription(post.description, [
      `${post.readingTime ? `A ${post.readingTime}-minute read` : "An article"} by Sahil Bansal, ${JOB_TITLE}.`,
      `By Sahil Bansal, ${JOB_TITLE}.`,
    ]),
    path: `/blog/${slug}`,
    keywords: [...post.tags, topicOf(post).label, "Sahil Bansal"],
    ogType: "article",
    article: { publishedTime: post.date, section: topicOf(post).label, tags: post.tags },
  });
}

function BrandIcon({ path, className }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-[17px] fill-current", className)}>
      <path d={path} />
    </svg>
  );
}

/** Medium-style hairline bar: where the post came from on the left, sharing on the right. */
function ActionBar({ post, url, className }: { post: Post; url: string; className?: string }) {
  const topic = topicOf(post);
  const iconBtn =
    "inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div className={cn("flex items-center justify-between gap-3 border-y border-border/70 px-1 py-1.5", className)}>
      <Link
        href={`/blog?topic=${topic.id}`}
        className="inline-flex items-center gap-2 rounded-full px-2 py-1 text-small text-muted-foreground transition-colors hover:text-foreground"
      >
        <span className="size-1.5 rounded-full" style={{ background: topic.color }} aria-hidden="true" />
        {topic.label}
      </Link>
      <div className="flex items-center gap-2">
        {post.canonicalUrl && (
          <a
            href={post.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Read original story on ${post.source}`}
            title={`Read original story on ${post.source}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Read on {post.source}</span>
            <Icon name="arrow_outward" size={13} />
          </a>
        )}
        <div className="flex items-center gap-0.5">
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on LinkedIn"
            title="Share on LinkedIn"
            className={iconBtn}
          >
            <Linkedin className="size-[17px]" aria-hidden="true" />
          </a>
          <a
            href={`https://x.com/intent/post?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on X"
            title="Share on X"
            className={iconBtn}
          >
            <BrandIcon path={siX.path} className="size-[15px]" />
          </a>
          <CopyLinkButton iconOnly />
        </div>
      </div>
    </div>
  );
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) notFound();

  const content = postContents.find((p) => p.slug === slug);
  const more = relatedPosts(post, 4);
  const url = `${SITE_URL}/blog/${slug}`;
  const reading_ = readingLabel(post);

  // Structured data for search engines. `<` is escaped so content can never close the script tag.
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    keywords: post.tags.join(", "),
    articleSection: topicOf(post).label,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: `${url}/opengraph-image`,
    author: personRef,
    publisher: personRef,
  }).replace(/</g, "\\u003c");

  return (
    <div className="pb-24 pt-6 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <ReadingProgress targetId="article-body" />
      <article className="mx-auto max-w-[680px]">
        <Link
          href="/blog"
          className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <Icon name="arrow_back" size={16} className="transition-transform group-hover:-translate-x-0.5" />
          All articles
        </Link>

        <header className="mt-8 sm:mt-10">
          <h1 className="text-balance text-[2rem] font-bold leading-[1.2] tracking-[-0.022em] text-foreground sm:text-[2.625rem] sm:leading-[1.18]">
            {post.title}
          </h1>
          <p className="mt-3 text-pretty text-[1.2rem] leading-snug text-muted-foreground sm:text-[1.375rem]">
            {post.description}
          </p>

          <div className="mt-8 flex items-center gap-3">
            <Image
              src="/img/avatar.jpg"
              alt=""
              width={88}
              height={88}
              sizes="44px"
              className="size-11 rounded-full object-cover"
            />
            <div className="flex min-w-0 flex-col gap-0.5 text-sm">
              <div className="flex flex-wrap items-center gap-x-2">
                <span className="font-medium text-foreground">Sahil Bansal</span>
                <span className="text-muted-foreground" aria-hidden="true">
                  ·
                </span>
                <a
                  href={LINKEDIN}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent-text transition-colors hover:underline"
                >
                  Connect
                </a>
              </div>
              <p className="text-muted-foreground">
                {reading_ && <span>{reading_}</span>}
                {reading_ && <span aria-hidden="true"> · </span>}
                <time dateTime={post.date}>{formatDate(post.date)}</time>
                {post.source === "LinkedIn" && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>From LinkedIn</span>
                  </>
                )}
                {post.source === "Medium" && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>Originally on Medium</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <ActionBar post={post} url={url} className="mt-8" />
        </header>

        <PostCover post={post} className="mt-10 aspect-[16/9] rounded-md" />

        <div id="article-body" className="medium-body mt-10">
          {post.comingSoon ? (
            <p>This article is on its way.</p>
          ) : (
            <Markdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children }) => {
                  const external = !!href && /^https?:\/\//.test(href);
                  return (
                    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      {children}
                    </a>
                  );
                },
              }}
            >
              {content?.content ?? "This article is on its way."}
            </Markdown>
          )}
        </div>

        {post.canonicalUrl && (
          <aside
            className="my-10 rounded-2xl border border-border/70 bg-muted/30 p-5 sm:p-6"
            aria-label="Original publication notice"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Originally published on {post.source}
                </p>
                <p className="text-xs text-muted-foreground">
                  Prefer reading on {post.source} or want to join the discussion? You can open the original story anytime.
                </p>
              </div>
              <a
                href={post.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <span>Open on {post.source}</span>
                <Icon name="arrow_outward" size={14} />
              </a>
            </div>
          </aside>
        )}

        <ul className="mt-12 flex flex-wrap gap-2" aria-label="Tags">
          {post.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-muted px-4 py-2 text-sm text-foreground/80">
              {tag}
            </li>
          ))}
        </ul>

        <ActionBar post={post} url={url} className="mt-8" />
      </article>

      {/* Written by */}
      <section className="mx-auto mt-16 max-w-[680px]">
        <Image
          src="/img/avatar.jpg"
          alt=""
          width={144}
          height={144}
          sizes="72px"
          className="size-[4.5rem] rounded-full object-cover"
        />
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.016em] text-foreground">Written by Sahil Bansal</h2>
            <p className="mt-2 max-w-[48ch] text-body leading-relaxed text-muted-foreground">
              DevOps and platform engineer. I write about the infrastructure decisions I have had to live with.
            </p>
          </div>
          <a
            href={LINKEDIN}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            Connect
          </a>
        </div>
      </section>

      {more.length > 0 && (
        <aside aria-labelledby="more-from" className="mx-auto mt-14 max-w-[680px] border-t border-border/70 pt-12">
          <h2 id="more-from" className="text-base font-semibold text-foreground">
            More from Sahil Bansal
          </h2>
          <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2">
            {more.map((p) => (
              <PostCard key={p.title} post={p} />
            ))}
          </div>
          <Link
            href="/blog"
            className="mt-12 inline-flex h-10 items-center rounded-full border border-foreground/80 px-5 text-sm font-medium text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            See all from Sahil Bansal
          </Link>
        </aside>
      )}
    </div>
  );
}
