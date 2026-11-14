import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import Markdown from "react-markdown";
import data from "@/data/projects.json";
import { projectSchema } from "@/lib/schemas";
import { getProjectSlug } from "@/lib/project-utils";
import { Badge } from "@/components/ui/Badge";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import BrowserFrame from "@/components/BrowserFrame";
import ProjectFeatures from "@/components/projects/ProjectFeatures";
import StoryStrip from "@/components/case-study/StoryStrip";
import MetricTiles from "@/components/case-study/MetricTiles";
import BeforeAfter from "@/components/case-study/BeforeAfter";
import StackTiles from "@/components/case-study/StackTiles";
import DecisionCards from "@/components/case-study/DecisionCards";
import ArchitectureDiagram from "@/components/case-study/ArchitectureDiagram";
import PipelineTrack from "@/components/case-study/PipelineTrack";
import IncidentCards from "@/components/case-study/IncidentCards";
import { parseStory } from "@/lib/story-strip";
import { JOB_TITLE, SITE_URL, WEBSITE_ID, breadcrumbSchema, metaDescription, pageMetadata, personRef } from "@/lib/seo";
import { Icon } from "@/components/ui/icon";

const parsed = projectSchema.parse(data);

function normalizeCaseStudyDescription(markdown: string) {
  return markdown
    .replace(/\n\*\*Solution:\*\*/g, "\n\n**Solution:**")
    .replace(/\n\*\*Impact:\*\*/g, "\n\n**Impact:**");
}

function CaseStudySection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-12 rounded-2xl border border-border/50 bg-card/30 p-6 sm:p-7">
      <div className="mb-6 space-y-2">
        <h2 className="font-serif text-2xl font-bold">{title}</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

function SectionEmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border/60 bg-background/40 p-4">
      <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
    </div>
  );
}

export function generateStaticParams() {
  return parsed.projects
    .map((p) => getProjectSlug(p))
    .filter((s): s is string => Boolean(s))
    .map((slug) => ({ slug }));
}

type Props = { params: { slug: string } | Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = parsed.projects.find((p) => getProjectSlug(p) === slug);
  if (!project) return { title: "Project not found", robots: { index: false, follow: true }, alternates: { canonical: null } };

  // "<name> Case Study | Sahil Bansal" when that stays within 60 characters, else just the name.
  const title = project.name.length <= 34 ? `${project.name} Case Study` : project.name;
  // The one-line summary reads better in a search result than the start of "Problem: ...".
  const description = metaDescription(project.summary ?? project.description, [
    `A case study by Sahil Bansal, ${JOB_TITLE}.`,
    "A case study by Sahil Bansal.",
  ]);
  // The share image is ./opengraph-image.tsx (a 1200x630 card per case study); Next adds it to
  // og:image and twitter:image, so none is set here.
  return pageMetadata({
    title,
    description,
    path: `/projects/${slug}`,
    keywords: [...project.tags, ...(project.category ? [project.category] : []), "case study", "Sahil Bansal"],
    ogType: "article",
    article: {
      ...(project.updated ? { modifiedTime: project.updated } : {}),
      ...(project.category ? { section: project.category } : {}),
      tags: project.tags,
    },
  });
}

export default async function ProjectCaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const requestedSlug = slug
    .trim()
    .toLowerCase()
    // Be tolerant if someone passes `/projects/<slug>`-like values.
    .replace(/^\/?projects\//, "")
    .replace(/^\//, "")
    .split("/")[0];

  const project = parsed.projects.find((p) => {
    const slugA = getProjectSlug(p)?.toLowerCase();
    const slugB = p.slug?.trim().toLowerCase();
    const slugFromHref = p.href?.trim().startsWith("/projects/")
      ? p.href.trim().replace(/^\/projects\//, "").split("/")[0].toLowerCase()
      : undefined;
    return (
      slugA === requestedSlug ||
      slugB === requestedSlug ||
      slugFromHref === requestedSlug
    );
  });
  if (!project) notFound();

  const detail = project.detail;
  const caseStudySlug = getProjectSlug(project)!;
  // The neighbours in the projects list, so a visitor can keep reading case studies in order.
  const linked = parsed.projects
    .map((p) => ({ slug: getProjectSlug(p), name: p.name, metric: p.metrics?.[0] }))
    .filter((p): p is { slug: string; name: string; metric: string | undefined } => !!p.slug);
  const at = linked.findIndex((p) => p.slug === caseStudySlug);
  const prev = at > 0 ? linked[at - 1] : undefined;
  const next = at >= 0 && at < linked.length - 1 ? linked[at + 1] : undefined;
  const architecture = detail?.architecture ?? [];
  const decisions = detail?.decisions ?? [];
  const pipeline = detail?.pipeline ?? [];
  const incidents = detail?.incidents ?? [];
  const results = detail?.results && detail.results.length > 0 ? detail.results : (project.metrics ?? []);
  const hasDepth = decisions.length + architecture.length + pipeline.length + incidents.length > 0;
  const architectureMermaid = detail?.architectureMermaid?.trim();

  // Structured data (P3-38): a case study is a TechArticle about the tools it names.
  // `<` is escaped so content can never close the script tag.
  const caseStudyUrl = `${SITE_URL}/projects/${caseStudySlug}`;
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: project.name,
    description: (project.summary ?? project.description).replace(/\*\*/g, "").slice(0, 300),
    url: caseStudyUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": caseStudyUrl },
    image: `${caseStudyUrl}/opengraph-image`,
    ...(project.category ? { articleSection: project.category } : {}),
    keywords: project.tags.join(", "),
    about: project.tags.map((name) => ({ "@type": "Thing", name })),
    ...(project.updated ? { dateModified: project.updated } : {}),
    author: personRef,
    publisher: personRef,
    isPartOf: { "@id": WEBSITE_ID },
  }).replace(/</g, "\\u003c");
  const breadcrumbLd = JSON.stringify(
    breadcrumbSchema([
      ["Projects", "/projects"],
      [project.name, `/projects/${caseStudySlug}`],
    ]),
  ).replace(/</g, "\\u003c");

  return (
    <article className="mx-auto max-w-3xl pb-16 pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbLd }} />
      <Link
        href="/projects"
        className="touch-target mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <Icon name="arrow_back" size={16} />
        All projects
      </Link>

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {project.category && (
            <Badge variant="secondary">{project.category}</Badge>
          )}
          <span className="font-mono text-xs text-muted-foreground">
            /projects/{caseStudySlug}
          </span>
        </div>
        <h1 className="title text-3xl sm:text-4xl">{project.name}</h1>
      </header>

      {project.image &&
        (project.imageFit === "contain" ? (
          // A logo, not a screenshot: shown whole on white, with no browser frame around it.
          <div className="relative mt-10 aspect-[16/9] w-full overflow-hidden rounded-xl border border-border bg-white">
            <Image
              src={project.image}
              alt={`${project.name}: logo`}
              fill
              className="object-contain p-12 sm:p-20"
              sizes="(max-width: 896px) 100vw, 896px"
              priority
            />
          </div>
        ) : (
          <BrowserFrame url={`project.${caseStudySlug}.local`} className="mt-10">
            <div className="relative aspect-[16/9] w-full bg-muted">
              <Image
                src={project.image}
                alt={`${project.name} project screenshot`}
                fill
                className="object-cover"
                sizes="(max-width: 896px) 100vw, 896px"
                priority
              />
            </div>
          </BrowserFrame>
        ))}

      {parseStory(project.description).length >= 2 ? (
        <div className="mt-10">
          <StoryStrip description={project.description} />
        </div>
      ) : (
        <div className="prose prose-neutral dark:prose-invert mt-10 max-w-none">
          <Markdown>{normalizeCaseStudyDescription(project.description)}</Markdown>
        </div>
      )}

      {detail?.overview && (
        <section className="mt-12">
          <h2 className="mb-3 font-serif text-2xl font-bold">Overview</h2>
          <p className="text-muted-foreground leading-relaxed">{detail.overview}</p>
        </section>
      )}

      {results.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 font-serif text-2xl font-bold">Results & metrics</h2>
          <MetricTiles items={results} />
        </section>
      )}

      {detail?.beforeAfter && detail.beforeAfter.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 font-serif text-2xl font-bold">Before / after</h2>
          <BeforeAfter rows={detail.beforeAfter} />
        </section>
      )}

      {detail?.features && detail.features.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-3 font-serif text-2xl font-bold">What I built</h2>
          <ProjectFeatures features={detail.features} />
        </section>
      )}

      {detail?.stackHighlights && detail.stackHighlights.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-3 font-serif text-2xl font-bold">Stack</h2>
          <StackTiles items={detail.stackHighlights} />
        </section>
      )}

      {/* A project with none of this written up (a short entry) skips these four sections
          instead of showing placeholder sentences about it. */}
      {hasDepth && (
        <>
          <CaseStudySection
            title="Decisions"
            description="Key trade-offs and design calls that shaped the final delivery."
          >
            {decisions.length > 0 ? (
              <DecisionCards decisions={decisions} />
            ) : (
              <SectionEmptyState message="Decision records were not published for this case study, but the project summary above captures the main outcome." />
            )}
          </CaseStudySection>

          <CaseStudySection
            title="Architecture"
            description="The primary system boundaries, runtime pieces, and how the project was structured in production."
          >
            {architecture.length > 0 || architectureMermaid ? (
              <ArchitectureDiagram
                mermaid={architectureMermaid}
                components={architecture}
              />
            ) : (
              <SectionEmptyState message="Architecture specifics are intentionally summarized for this project, but the overview and stack sections above outline the implementation shape." />
            )}
          </CaseStudySection>

          <CaseStudySection
            title="Pipeline"
            description="How changes moved from development through validation and deployment."
          >
            {pipeline.length > 0 ? (
              <PipelineTrack steps={pipeline} />
            ) : (
              <SectionEmptyState message="The delivery pipeline is not fully documented for this project, but deployment details are reflected in the shipped outcome and supporting notes above." />
            )}
          </CaseStudySection>

          <CaseStudySection
            title="Incidents"
            description="Operational failures, rehearsals, or recovery moments that changed how the system was run."
          >
            {incidents.length > 0 ? (
              <IncidentCards incidents={incidents} />
            ) : (
              <SectionEmptyState message="No public incident notes were added for this case study. The implementation was stable enough that there were no notable production learnings to document here." />
            )}
          </CaseStudySection>
        </>
      )}

      {(prev || next) && (
        <nav aria-label="More case studies" className="mt-14 grid gap-3 sm:grid-cols-2">
          {[
            prev && { p: prev, label: "Previous project", align: "" },
            next && { p: next, label: "Next project", align: "sm:text-right sm:items-end" },
          ].map((it) =>
            it ? (
              <Link
                key={it.p.slug}
                href={`/projects/${it.p.slug}`}
                data-spotlight
                className={`group flex flex-col gap-1 rounded-2xl border border-border/60 bg-card/40 p-5 transition-colors hover:border-border hover:bg-card/70 ${it.align}`}
              >
                <span className="font-mono text-micro uppercase tracking-widest text-muted-foreground">{it.label}</span>
                <span className="font-serif text-lg leading-snug text-foreground transition-colors group-hover:text-accent-text">{it.p.name}</span>
                {it.p.metric && <span className="text-sm text-muted-foreground">{it.p.metric}</span>}
              </Link>
            ) : null,
          )}
        </nav>
      )}

      <footer className="mt-14 flex flex-wrap gap-4 border-t border-border/40 pt-8">
        <Link
          href="/contact"
          className="touch-target text-sm font-semibold text-primary hover:underline"
        >
          Discuss this project →
        </Link>
        <Link
          href="/projects"
          className="touch-target text-sm text-muted-foreground hover:text-foreground"
        >
          Back to grid
        </Link>
      </footer>
    </article>
  );
}
