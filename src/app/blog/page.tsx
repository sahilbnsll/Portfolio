import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import Shelf, { type Book } from "@/components/blog/Shelf";
import { MEDIUM_PROFILE, POSTS, TOPICS, formatDate, hrefOf, searchText, slugOf, sourceLabel, topicOf } from "@/lib/blog";
import { PAGES, metadataFor } from "@/lib/seo-pages";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/seo";

export const metadata = metadataFor("blog");

/** The top shelf; everything else stands on the bottom one. */
const TOP = new Set(["iac", "kubernetes", "reliability", "observability"]);

/** Without scripts there is no shelf to pull from, so every book lies open, one after another. */
const NO_SCRIPT = ".book{grid-area:auto!important;visibility:visible!important;margin-bottom:3rem}";

export default function BlogPage() {
  const live = POSTS.filter((p) => !p.comingSoon);
  const books: Book[] = live
    .map((p) => {
      const topic = topicOf(p);
      return {
        slug: slugOf(p) ?? p.title,
        title: p.title,
        spine: p.spine,
        minutes: p.readingTime,
        row: TOP.has(p.topic) ? ("top" as const) : ("bottom" as const),
        topic: p.topic,
        topicLabel: topic.short,
        icon: <topic.icon />,
        date: p.date,
        dateLabel: formatDate(p.date),
        source: sourceLabel(p) ?? "",
        description: p.description,
        haystack: searchText(p),
        href: hrefOf(p),
      };
    })
    .sort((a, b) => Number(a.row === "bottom") - Number(b.row === "bottom")); // newest first on each shelf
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

      <section aria-label="All essays" className="container-page pb-16">
        <noscript>
          <style>{NO_SCRIPT}</style>
        </noscript>
        <Shelf books={books} topics={topics} start={books.findIndex((b) => b.href === hrefOf(live[0]))} />
      </section>
    </>
  );
}
