import type { Metadata } from "next";
import Link from "next/link";
import BlogIndex from "@/components/blog/BlogIndex";
import { BLOG_INTRO, MEDIUM_PROFILE, POSTS, featuredPost, formatDate, hrefOf, isExternal } from "@/lib/blog";
import socials from "@/data/socials.json";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/seo";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = {
  title: "Blog & Notes",
  description:
    "Engineering essays and technical deep dives on AWS infrastructure, Terraform automation, Kubernetes, observability, and dev tools by Sahil Bansal.",
  alternates: {
    canonical: absoluteUrl("/blog"),
  },
  openGraph: {
    title: "Blog & Notes | Sahil Bansal",
    description:
      "Engineering essays and technical deep dives on AWS infrastructure, Terraform automation, Kubernetes, observability, and dev tools.",
    url: absoluteUrl("/blog"),
    siteName: SITE_NAME,
    type: "website",
  },
};

const LINKEDIN = socials.socials.find((s) => s.name === "LinkedIn")?.href ?? "https://linkedin.com";

export default function BlogPage() {
  // The announcement pill points at the newest post that is not already featured below.
  const featured = featuredPost();
  const newest = POSTS.find((p) => p !== featured);

  // Blog structured data: every post, wherever it is published (this site, Medium or LinkedIn).
  // `<` is escaped so text can never close the script tag.
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Sahil Bansal's blog",
    url: `${SITE_URL}/blog`,
    author: { "@type": "Person", name: "Sahil Bansal", url: SITE_URL },
    blogPost: POSTS.filter((p) => !p.comingSoon).map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      datePublished: p.date,
      url: isExternal(p) ? hrefOf(p) : absoluteUrl(hrefOf(p)),
      keywords: p.tags.join(", "),
    })),
  }).replace(/</g, "\\u003c");

  return (
    <article className="flex flex-col gap-14 pb-20 pt-8 sm:gap-16 sm:pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <header className="relative flex flex-col items-start gap-6 border-b border-border/60 pb-12 sm:pb-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-32 -z-10 size-[28rem] rounded-full opacity-50 blur-3xl"
          style={{ background: "radial-gradient(circle, #10b98126, transparent 65%)" }}
        />

        {newest && (
          <NewPill
            href={hrefOf(newest)}
            external={isExternal(newest)}
            title={newest.title}
            date={formatDate(newest.date)}
          />
        )}

        <h1 className="title">blog.</h1>
        <p className="max-w-[56ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
          {BLOG_INTRO ?? "Notes on infrastructure, automation and the things that break in production."}
        </p>
      </header>

      <BlogIndex posts={POSTS} />

      <section className="relative overflow-hidden rounded-[1.75rem] border border-border/70 bg-card p-6 shadow-[0_24px_60px_-44px_rgba(0,0,0,0.45)] dark:bg-card/50 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-28 size-80 rounded-full opacity-70 blur-3xl"
          style={{ background: "radial-gradient(circle, #10b98133, transparent 70%)" }}
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-2xl tracking-wide text-foreground sm:text-[1.75rem]">
              New articles land on Medium first.
            </h2>
            <p className="mt-2 max-w-[50ch] text-sm leading-relaxed text-muted-foreground sm:text-body">
              Follow along there, or say hello on LinkedIn if one of these saved you a late night.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={MEDIUM_PROFILE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-[opacity,transform] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Follow on Medium
              <Icon name="arrow_outward" size={16} />
            </a>
            <a
              href={LINKEDIN}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border/80 bg-background/60 px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Connect on LinkedIn
              <Icon name="arrow_outward" size={16} />
            </a>
          </div>
        </div>
      </section>
    </article>
  );
}

function NewPill({ href, external, title, date }: { href: string; external: boolean; title: string; date: string }) {
  const inner = (
    <>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2 py-0.5 text-micro font-semibold text-accent-text">
        <span className="relative flex size-1.5">
          <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
        </span>
        Latest
      </span>
      <span className="min-w-0 truncate text-small text-foreground/85">{title}</span>
      <span className="hidden shrink-0 text-caption text-muted-foreground sm:inline">{date}</span>
      <Icon name="arrow_forward" size={14} className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </>
  );
  const cls =
    "group inline-flex max-w-full items-center gap-2.5 rounded-full border border-border/70 bg-card/70 py-1 pl-1 pr-3 shadow-sm backdrop-blur transition-colors hover:border-foreground/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}
