import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import BlogIndex, { type IndexPost } from "@/components/blog/BlogIndex";
import { MEDIUM_PROFILE, POSTS, TOPICS, formatDate, hrefOf, readingLabel, searchText, sourceLabel, topicOf } from "@/lib/blog";
import { PAGES, metadataFor } from "@/lib/seo-pages";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/seo";

export const metadata = metadataFor("blog");

export default function BlogPage() {
  const live = POSTS.filter((p) => !p.comingSoon);
  const [featured, ...rest] = live;
  const toIndex = (p: (typeof live)[number]): IndexPost => ({
    title: p.title,
    description: p.description,
    href: hrefOf(p),
    date: p.date,
    dateLabel: formatDate(p.date),
    topic: p.topic,
    topicLabel: topicOf(p).short,
    meta: [readingLabel(p), sourceLabel(p)].filter(Boolean).join(" · "),
    haystack: searchText(p),
  });
  const topics = TOPICS.filter((t) => live.some((p) => p.topic === t.id)).map((t) => ({ id: t.id, label: t.short }));

  return (
    <>
      <JsonLd data={breadcrumbSchema([["Blog", "/blog"]])} />
      <JsonLd
        data={collectionPageSchema({
          path: PAGES.blog.path,
          name: PAGES.blog.title,
          description: PAGES.blog.description,
          itemType: "BlogPosting",
          items: live.map((p) => ({ name: p.title, path: hrefOf(p) })),
        })}
      />
      <PageHeader
        eyebrow="Writing"
        chapter="VIII"
        bubble="What production taught me, written down so it costs you less."
        title={
          <>
            Notes from production, <span className="italic text-accent">written down.</span>
          </>
        }
        lead={
          <p>
            Terraform, Kubernetes, CI/CD security, migrations and on-call, from real work. Also on{" "}
            <a href={MEDIUM_PROFILE} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">
              Medium
            </a>{" "}
            and via the{" "}
            <a href="/feed.xml" className="text-accent underline underline-offset-4">
              RSS feed
            </a>
            .
          </p>
        }
      />

      {featured && (
        <section aria-label="Latest article" className="container-page pb-16">
          <Link
            href={hrefOf(featured)}
            className="comic-panel-link group relative block overflow-hidden rounded-md bg-night p-8 text-night-ink sm:p-12 dark:bg-panel dark:text-ink"
          >
            <span aria-hidden className="speed-lines pointer-events-none absolute inset-0 opacity-60 [--ink:236_233_226]" />
            <span aria-hidden className="sfx pointer-events-none absolute right-8 top-8 hidden rotate-[-8deg] text-6xl lg:block">
              New!
            </span>
            <p className="comic-caption comic-caption-light relative">
              Latest issue · {formatDate(featured.date, "long")} · {topicOf(featured).label}
            </p>
            <h2 className="display relative mt-6 max-w-4xl text-[clamp(2rem,5vw,3.75rem)] transition-colors group-hover:text-[#fb923c]">{featured.title}</h2>
            <p className="relative mt-5 max-w-2xl text-night-ink/75 dark:text-ink-2">{featured.description}</p>
            <span className="relative mt-8 inline-flex items-center gap-2 border-2 border-[#15171a] bg-[#fb923c] px-4 py-2 text-sm font-bold text-[#15171a] shadow-[3px_3px_0_#15171a] transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
              Read the article <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
          </Link>
        </section>
      )}

      <section aria-label="All articles" className="container-page pb-12">
        <BlogIndex posts={rest.map(toIndex)} topics={topics} />
      </section>
    </>
  );
}
