import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import ProjectGrid, { type GridProject } from "@/components/projects/ProjectGrid";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl, getProjectSlug } from "@/lib/project-utils";
import { PAGES, metadataFor } from "@/lib/seo-pages";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/seo";

export const metadata = metadataFor("projects");

const ORDER = ["Infrastructure & DevOps", "CI/CD", "Security", "Data & Analytics", "Automation & AI", "Web Apps"];

export default function ProjectsPage() {
  const projects: GridProject[] = PROJECTS.map((p) => ({
    slug: getProjectSlug(p) ?? p.name,
    name: p.name,
    category: p.category ?? "Case study",
    summary: p.summary ?? p.description,
    image: p.image,
    href: getProjectDetailUrl(p) ?? "/projects",
    metrics: p.metrics ?? [],
    tags: p.tags,
  })).sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));
  const categories = ORDER.filter((c) => projects.some((p) => p.category === c));

  return (
    <>
      <JsonLd data={breadcrumbSchema([["Projects", "/projects"]])} />
      <JsonLd
        data={collectionPageSchema({
          path: PAGES.projects.path,
          name: PAGES.projects.title,
          description: PAGES.projects.description,
          itemType: "TechArticle",
          items: projects.filter((p) => p.href !== "/projects").map((p) => ({ name: p.name, path: p.href })),
        })}
      />
      <PageHeader
        eyebrow="Work"
        chapter="II"
        bubble="Each one has the problem, the decision, and the number it moved."
        title={
          <>
            Case studies, <span className="italic text-accent">with the numbers.</span>
          </>
        }
        lead={
          <p>
            {PROJECTS.length} write-ups from production work and side projects: the problem, the architecture, the decisions and trade-offs, and
            what changed afterwards.
          </p>
        }
      />
      <section aria-labelledby="case-studies" className="container-page pb-12">
        <h2 id="case-studies" className="sr-only">
          Case studies
        </h2>
        <ProjectGrid projects={projects} categories={categories} />
      </section>
    </>
  );
}
