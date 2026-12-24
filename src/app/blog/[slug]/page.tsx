import type { ComponentType } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown, { type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import { highlight } from "sugar-high";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import AlertRouting from "@/components/figures/AlertRouting";
import ConnectionTax from "@/components/figures/ConnectionTax";
import CopyLink from "@/components/blog/CopyLink";
import Helped from "@/components/Helped";
import ShareLinks from "@/components/ui/share-links";
import TryIt from "@/components/tools/TryIt";
import TeamMemberCard from "@/components/ui/team-member-card";
import blogContent from "@/data/blog-content.json";
import { POSTS, formatDate, isExternal, readingLabel, relatedPosts, slugOf, sourceLabel, topicOf, hrefOf } from "@/lib/blog";
import { JOB_TITLE, SITE_URL, WEBSITE_ID, breadcrumbSchema, metaDescription, pageMetadata, personRef } from "@/lib/seo";
import "@/app/prose.css";

type Props = { params: Promise<{ slug: string }> };

const CONTENT = new Map((blogContent.posts as { slug: string; content: string }[]).map((p) => [p.slug, p.content]));
const findPost = (slug: string) => POSTS.find((p) => slugOf(p) === slug && !p.comingSoon);

const MARKDOWN: Options = {
  remarkPlugins: [remarkGfm],
  components: {
    h1: ({ children }) => <h2>{children}</h2>,
    a: ({ href, children }) => (
      <a href={href} {...(href?.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    ),
    // focusable, so a keyboard can scroll a long line sideways
    table: ({ children }) => (
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Table">
        <table className="!table">{children}</table>
      </div>
    ),
    pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
    code: ({ className, children }) => {
      const text = String(children ?? "");
      const block = /language-/.test(className ?? "") || text.includes("\n");
      if (!block) return <code>{children}</code>;
      return <code dangerouslySetInnerHTML={{ __html: highlight(text.replace(/\n$/, "")) }} />;
    },
    img: ({ src, alt }) => (
      // eslint-disable-next-line @next/next/no-img-element -- markdown images keep their own size
      <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} loading="lazy" decoding="async" />
    ),
  },
};

/** Essays with a figure that works: where it goes (just before this heading) and what it is. */
const FIGURES: Record<string, { before: string; Working: ComponentType }> = {
  "the-hpa-connection-tax-why-horizontal-scaling-is-crashing-your-database": { before: "\n## Implementation", Working: ConnectionTax },
  "observability-oncall-actually-uses": { before: "\n## Three things that went wrong", Working: AlertRouting },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return POSTS.filter((p) => !isExternal(p) && !p.comingSoon)
    .map((p) => slugOf(p))
    .filter((s): s is string => Boolean(s && CONTENT.has(s)))
    .map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) return { title: "Article not found", robots: { index: false, follow: true } };
  const title = post.seoTitle ?? post.title;
  return pageMetadata({
    title,
    absoluteTitle: title.length + " | Sahil Bansal".length > 62,
    description: metaDescription(post.seoDescription ?? post.description, [
      `${post.readingTime ? `A ${post.readingTime}-minute read` : "An article"} by Sahil Bansal, ${JOB_TITLE}.`,
      `By Sahil Bansal, ${JOB_TITLE}.`,
    ]),
    path: `/blog/${slug}`,
    keywords: [...post.tags, topicOf(post).label, "Sahil Bansal"],
    ogType: "article",
    article: { publishedTime: post.date, section: topicOf(post).label, tags: post.tags },
    facts: [...(post.readingTime ? [["Reading time", `${post.readingTime} min`] as [string, string]] : []), ["Topic", topicOf(post).label]],
  });
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = findPost(slug);
  const content = CONTENT.get(slug);
  if (!post || !content) notFound();
  const url = `${SITE_URL}/blog/${slug}`;
  const topic = topicOf(post);
  const figure = FIGURES[slug];
  const cut = figure ? content.indexOf(figure.before) : -1;
  const [first, rest] = cut < 0 ? [content, ""] : [content.slice(0, cut), content.slice(cut)];
  const Working = figure?.Working;
  const more = relatedPosts(post, 3).filter((p) => !p.comingSoon);

  return (
    <article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          datePublished: post.date,
          dateModified: post.date,
          inLanguage: "en",
          wordCount: content.split(/\s+/).length,
          url,
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          image: `${url}/opengraph-image`,
          articleSection: topic.label,
          keywords: post.tags.join(", "),
          author: personRef,
          publisher: personRef,
          isPartOf: { "@id": WEBSITE_ID },
          ...(post.canonicalUrl ? { sameAs: post.canonicalUrl } : {}),
        }}
      />
      <JsonLd
        data={breadcrumbSchema([
          ["Blog", "/blog"],
          [post.title, `/blog/${slug}`],
        ])}
      />

      {/* the article opens on a title panel, with the byline as a strip of panels under it */}
      <header className="container-page max-w-[56rem] pb-10 pt-24 sm:pt-28">
        <Link
          href="/blog"
          className="-ml-1 mb-4 flex min-h-11 w-fit items-center gap-2 rounded-md px-1 text-sm font-medium text-ink-2 hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden /> All writing
        </Link>
        <div className="manga-sheet sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="manga-cell isolate col-span-full px-5 pb-8 pt-6 sm:px-9 sm:pb-10 sm:pt-8">
            <span aria-hidden className="screentone-fade absolute inset-y-0 right-0 -z-10 w-full md:w-2/3" />
            <p className="comic-caption mb-6">
              {topic.label} · <time dateTime={post.date}>{formatDate(post.date, "long")}</time>
            </p>
            <h1 className="display text-[clamp(2.2rem,5vw,4rem)]">{post.title}</h1>
            <p className="mt-6 text-lg leading-relaxed text-ink-2">{post.description}</p>
          </div>
          <p className="manga-cell flex items-center px-5 py-4 text-sm sm:px-9">
            <span>
              <span className="font-semibold">Sahil Bansal</span>
              <span className="text-ink-2"> · {[readingLabel(post), sourceLabel(post)].filter(Boolean).join(" · ")}</span>
            </span>
          </p>
          <div className="manga-cell flex flex-wrap items-center gap-2 px-5 py-3 sm:px-6">
            <CopyLink url={url} />
            {post.canonicalUrl && (
              <a href={post.canonicalUrl} target="_blank" rel="noopener noreferrer" className="chip">
                Read on {post.source} <ArrowUpRight className="size-4" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
          </div>
        </div>
      </header>

      <div className="container-page max-w-[52rem]">
        <div id="article-body" className="prose-site max-w-none">
          <Markdown {...MARKDOWN}>{first}</Markdown>
          {Working && rest && (
            <>
              <Working />
              <Markdown {...MARKDOWN}>{rest}</Markdown>
            </>
          )}
        </div>

        <footer className="mt-16 border-t-2 border-frame pt-8">
          {post.canonicalUrl && (
            <p className="narration mb-8 max-w-xl">
              Originally published on {post.source}.{" "}
              <a
                href={post.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent underline underline-offset-4"
              >
                Read it there
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{" "}
              to clap, comment or follow.
            </p>
          )}
          <ul className="flex flex-wrap gap-2" aria-label="Tags">
            {post.tags.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>
          <Helped path={`/blog/${slug}`} className="mt-8" />
          <ShareLinks url={url} title={post.title} label="Share this article" className="mt-8" />
          <TryIt path={`/blog/${slug}`} className="mt-14" />
          <div className="mt-14">
            <p className="comic-caption mb-6">Written by</p>
            <TeamMemberCard
              jobPosition={`${JOB_TITLE}, Gurugram`}
              firstName="Sahil"
              lastName="Bansal"
              imageUrl="/img/sahil3.jpeg"
              imageAlt="Sahil Bansal in a maroon blazer, looking away from the camera against a blue sky"
              description="I build AWS platforms with Terraform and Kubernetes, and write about what production teaches me."
              href="/about"
              linkLabel="About Sahil Bansal"
            >
              <Link href="/contact" className="btn-primary">
                Get in touch
              </Link>
            </TeamMemberCard>
          </div>
        </footer>
      </div>

      {more.length > 0 && (
        <section aria-labelledby="more-title" className="container-page mt-20">
          <h2 id="more-title" className="display mb-6 text-3xl">
            Keep reading
          </h2>
          <ul className="grid gap-8 md:grid-cols-3">
            {more.map((p) => (
              <li key={p.title}>
                <Link href={hrefOf(p)} className="comic-panel-link group flex h-full flex-col rounded-md bg-paper p-6">
                  <span className="font-mono text-xs text-ink-2">
                    {topicOf(p).short} · {formatDate(p.date)}
                  </span>
                  <span className="display mt-3 text-xl leading-snug group-hover:text-accent">{p.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
