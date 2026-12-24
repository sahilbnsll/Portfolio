import JsonLd from "@/components/JsonLd";
import TryIt from "@/components/tools/TryIt";
import { TOOLS, type ToolPath } from "@/data/try-it";
import CasePages, { type Case } from "@/components/projects/CasePages";
import PageHeader from "@/components/PageHeader";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl, getProjectSlug } from "@/lib/project-utils";
import { PAGES, metadataFor } from "@/lib/seo-pages";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/seo";

export const metadata = metadataFor("projects");

const ORDER = ["Infrastructure & DevOps", "CI/CD", "Security", "Data & Analytics", "Automation & AI", "Web Apps"];

/** Dense scenes that can lose their edges; the rest are diagrams and posters that need to be seen whole. */
const FILL = new Set(["bnypay-jira-service-desk", "auth0-migration", "astha-portfolio", "iaaf-2026"]);

export default function ProjectsPage() {
  const cases: Case[] = PROJECTS.map((p) => ({
    slug: getProjectSlug(p) ?? p.name,
    name: p.name,
    ...p.shelf,
    category: p.category ?? "Case study",
    summary: p.summary ?? p.description,
    image: p.image,
    fill: FILL.has(getProjectSlug(p) ?? ""),
    more: (p.metrics ?? []).filter((m) => !m.includes(p.shelf.figure)).slice(0, 2),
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
          items: cases.filter((e) => e.href !== "/projects").map((e) => ({ name: e.name, path: e.href })),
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
            {cases.length} write-ups from production work and side projects: the problem, the architecture, the trade-offs, and what changed
            afterwards.
          </p>
        }
      />
      <CasePages cases={cases} />
      <div id="tools" className="container-page scroll-mt-28 pb-20">
        <TryIt tools={Object.keys(TOOLS) as ToolPath[]} title="Or work it yourself" />
      </div>
    </>
  );
}
