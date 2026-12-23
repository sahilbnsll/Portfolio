import JsonLd from "@/components/JsonLd";
import Shelf, { type Book } from "@/components/projects/Shelf";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl, getProjectSlug } from "@/lib/project-utils";
import { PAGES, metadataFor } from "@/lib/seo-pages";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/seo";

export const metadata = metadataFor("projects");

const ORDER = ["Infrastructure & DevOps", "CI/CD", "Security", "Data & Analytics", "Automation & AI", "Web Apps"];

/** Without scripts there is no shelf to pull from, so every book lies open, one after another. */
const NO_SCRIPT = ".book{grid-area:auto!important;visibility:visible!important;margin-bottom:3rem}.book-cover{display:none!important}.book-figure{margin-top:0!important}";

export default function ProjectsPage() {
  const books: Book[] = PROJECTS.map((p) => ({
    slug: getProjectSlug(p) ?? p.name,
    name: p.name,
    ...p.shelf,
    category: p.category ?? "Case study",
    summary: p.summary ?? p.description,
    image: p.image,
    href: getProjectDetailUrl(p) ?? "/projects",
  })).sort((a, b) => Number(a.row === "side") - Number(b.row === "side") || ORDER.indexOf(a.category) - ORDER.indexOf(b.category));

  return (
    <>
      <JsonLd data={breadcrumbSchema([["Projects", "/projects"]])} />
      <JsonLd
        data={collectionPageSchema({
          path: PAGES.projects.path,
          name: PAGES.projects.title,
          description: PAGES.projects.description,
          itemType: "TechArticle",
          items: books.filter((b) => b.href !== "/projects").map((b) => ({ name: b.name, path: b.href })),
        })}
      />
      <header data-chapter="II" className="container-page flex flex-col justify-between gap-5 pb-8 pt-24 lg:flex-row lg:items-end lg:gap-12">
        <div className="lg:shrink-0">
          <p className="comic-caption mb-4">Vol. II · Work</p>
          <h1 className="display text-[clamp(2.4rem,4.6vw,3.75rem)]">
            Case studies, <span className="italic text-accent">with the numbers.</span>
          </h1>
        </div>
        <p className="max-w-sm leading-relaxed text-ink-2 lg:pb-1">
          {books.length} write-ups. Pull one off the shelf: the problem, the decision, and what changed afterwards.
        </p>
      </header>
      <section aria-labelledby="case-studies" className="container-page pb-16">
        <h2 id="case-studies" className="sr-only">
          Case studies
        </h2>
        <noscript>
          <style>{NO_SCRIPT}</style>
        </noscript>
        <Shelf books={books} />
      </section>
    </>
  );
}
