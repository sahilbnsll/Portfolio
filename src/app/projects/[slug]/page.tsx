import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "@/components/ui/image";
import {
  RequestWalkthrough,
  ShipSimulator,
} from "@/components/projects/SystemWalkthrough";
import {
  ArchitectureWalk,
  PipelineRun,
} from "@/components/projects/CaseWalkthrough";
import Helped from "@/components/Helped";
import ShareLinks from "@/components/ui/share-links";
import JsonLd from "@/components/JsonLd";
import TryIt from "@/components/tools/TryIt";
import BeforeAfter from "@/components/projects/BeforeAfter";
import { BEFORE_AFTER } from "@/data/before-after";
import ProjectMorphCard from "@/components/ui/project-morph-card";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl, getProjectSlug } from "@/lib/project-utils";
import {
  JOB_TITLE,
  SITE_URL,
  WEBSITE_ID,
  breadcrumbSchema,
  metaDescription,
  pageMetadata,
  personRef,
} from "@/lib/seo";
import type { Project } from "@/lib/schemas";
import "@/app/prose.css";

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) =>
  PROJECTS.find((p) => getProjectSlug(p)?.toLowerCase() === slug.toLowerCase());

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => getProjectSlug(p))
    .filter((s): s is string => Boolean(s))
    .map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = find(slug);
  if (!project)
    return {
      title: "Project not found",
      robots: { index: false, follow: true },
    };
  const title =
    project.name.length <= 34 ? `${project.name} Case Study` : project.name;
  const description = metaDescription(project.summary ?? project.description, [
    `A case study by Sahil Bansal, ${JOB_TITLE}.`,
    "A case study by Sahil Bansal.",
  ]);
  return pageMetadata({
    title,
    // a long name drops " | Sahil Bansal" rather than being cut off in search results
    absoluteTitle: title.length + " | Sahil Bansal".length > 62,
    description,
    path: `/projects/${slug}`,
    keywords: [
      ...project.tags,
      ...(project.category ? [project.category] : []),
      "case study",
      "Sahil Bansal",
    ],
    ogType: "article",
    article: {
      ...(project.updated ? { modifiedTime: project.updated } : {}),
      ...(project.category ? { section: project.category } : {}),
      tags: project.tags,
    },
  });
}

/** Inline markdown only (bold, code, links): the data uses **bold** for emphasis. */
function Md({ children }: { children: string }) {
  return (
    <Markdown
      components={{
        p: ({ children }) => <>{children}</>,
        a: ({ href, children }) => (
          <a
            href={href}
            className="text-accent underline underline-offset-4"
            {...(href?.startsWith("http")
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          >
            {children}
          </a>
        ),
        code: ({ children }) => (
          <code className="rounded bg-panel px-1.5 py-0.5 font-mono text-[0.9em]">
            {children}
          </code>
        ),
      }}
      allowedElements={["p", "strong", "em", "code", "a"]}
      unwrapDisallowed
    >
      {children}
    </Markdown>
  );
}

function Block({
  index,
  title,
  children,
}: {
  index: string;
  title: string;
  children: ReactNode;
}) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <section
      aria-labelledby={id}
      className="grid gap-6 border-t-2 border-frame py-14 lg:grid-cols-[14rem_1fr] lg:gap-12"
    >
      <div>
        <p className="comic-caption">Panel {index}</p>
        <h2 id={id} className="display mt-4 text-3xl">
          {title}
        </h2>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** The first sentence of a markdown paragraph, without its emphasis marks. */
function firstSentence(text?: string): string | undefined {
  if (!text) return undefined;
  const plain = text
    .replace(/\*\*/g, "")
    .replace(/^\s*\*\*?[A-Za-z ]+:\*?\*?\s*/, "")
    .trim();
  const m = plain.match(/^.+?[.!?](?=\s|$)/);
  return (m ? m[0] : plain).trim();
}

/**
 * The 30-second version, for a reader skimming: the problem, what I did and what changed, in one
 * panel at the top. Every line is taken from the case study itself.
 */
function ThirtySeconds({ project }: { project: Project }) {
  const d = project.detail ?? {};
  // descriptions are written "**Problem:** … **Solution:** …"; take each part when it is there
  const PARTS = {
    Problem: /\*\*Problem:\*\*\s*([^\n]+)/,
    Solution: /\*\*Solution:\*\*\s*([^\n]+)/,
  };
  const part = (label: keyof typeof PARTS) =>
    PARTS[label].exec(project.description)?.[1];
  const rows = [
    {
      k: "The problem",
      v: firstSentence(
        d.problem ?? part("Problem") ?? d.beforeAfter?.[0]?.before,
      ),
    },
    {
      k: "What I did",
      v: firstSentence(d.solution ?? part("Solution") ?? d.overview),
    },
    {
      k: "What changed",
      v: (d.results?.length ? d.results : project.metrics)
        ?.slice(0, 3)
        .join(" · "),
    },
    { k: "Built with", v: project.tags.slice(0, 6).join(", ") },
  ].filter((r): r is { k: string; v: string } => Boolean(r.v));
  if (rows.length < 3) return null;
  return (
    <aside aria-labelledby="tldr-title" className="container-page mt-10">
      <div className="comic-panel relative bg-paper p-6 sm:p-8">
        <p id="tldr-title" className="comic-caption">
          The 30-second version
        </p>
        <dl className="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-2">
          {rows.map((r) => (
            <div key={r.k}>
              <dt className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent">
                {r.k}
              </dt>
              <dd className="mt-1.5 leading-relaxed">{r.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}

function related(project: Project) {
  return PROJECTS.filter((p) => p !== project)
    .map((p) => ({
      p,
      score:
        (p.category === project.category ? 5 : 0) +
        p.tags.filter((t) => project.tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.p);
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug: requested } = await params;
  const project = find(requested);
  if (!project) notFound();
  const slug = getProjectSlug(project)!;
  const d = project.detail ?? {};
  const url = `${SITE_URL}/projects/${slug}`;
  let n = 0;
  const idx = () => String(++n).padStart(2, "0");

  return (
    <article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TechArticle",
          headline: project.name,
          description: (project.summary ?? project.description)
            .replace(/\*\*/g, "")
            .slice(0, 300),
          url,
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          image: `${url}/opengraph-image`,
          ...(project.category ? { articleSection: project.category } : {}),
          keywords: project.tags.join(", "),
          ...(project.updated ? { dateModified: project.updated } : {}),
          author: personRef,
          publisher: personRef,
          isPartOf: { "@id": WEBSITE_ID },
        }}
      />
      <JsonLd
        data={breadcrumbSchema([
          ["Projects", "/projects"],
          [project.name, `/projects/${slug}`],
        ])}
      />

      {/* The opening spread: one manga sheet with the title panel, the cover and the results. */}
      <header className="container-page pb-4 pt-24 sm:pt-28">
        <Link
          href="/projects"
          className="-ml-1 mb-4 flex min-h-11 w-fit items-center gap-2 rounded-md px-1 text-sm font-medium text-ink-2 hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden /> All case studies
        </Link>
        <div
          className={cn(
            "manga-sheet",
            project.image && "lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]",
          )}
        >
          <div className="manga-cell isolate px-5 pb-8 pt-6 sm:px-9 sm:pb-10 sm:pt-8">
            <span
              aria-hidden
              className="screentone-fade absolute inset-y-0 right-0 -z-10 w-full md:w-2/3"
            />
            <p className="comic-caption mb-6">
              {project.category ?? "Case study"}
            </p>
            <h1 className="display max-w-4xl text-[clamp(2.4rem,5vw,4.6rem)]">
              {project.name}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-2">
              <Md>{project.summary ?? project.description}</Md>
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-2">
              {project.tags.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
            {project.links.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-3">
                {project.links.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost"
                  >
                    {l.name} <ArrowUpRight className="size-4" aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {project.image && (
            <figure className="manga-cell group bg-panel max-lg:aspect-[16/9] lg:min-h-64">
              <Image
                src={project.image}
                alt={`${project.name}: cover picture`}
                fill
                priority
                sizes="(min-width: 1024px) 600px, 100vw"
                className={cn(
                  "manga-photo group-hover:[filter:none]",
                  project.imageFit === "contain"
                    ? "object-contain p-8"
                    : "object-cover",
                )}
              />
              <span
                aria-hidden
                className="screentone pointer-events-none absolute inset-0 transition-opacity duration-500 group-hover:opacity-0"
              />
              <figcaption className="narration absolute bottom-4 left-4 max-w-[80%]">
                Panel 00 · the cover
              </figcaption>
            </figure>
          )}

          {project.metrics && project.metrics.length > 0 && (
            <section aria-label="Results at a glance" className="col-span-full">
              <ul
                className={cn(
                  "grid gap-2",
                  [
                    "",
                    "",
                    "sm:grid-cols-2",
                    "sm:grid-cols-3",
                    "sm:grid-cols-2 lg:grid-cols-4",
                  ][Math.min(project.metrics.length, 4)],
                )}
              >
                {project.metrics.slice(0, 4).map((m, i) => (
                  <li
                    key={m}
                    className="manga-cell flex flex-col gap-3 p-5 sm:p-6"
                  >
                    <span
                      aria-hidden
                      className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-ink-3"
                    >
                      Result {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[0.95rem] font-medium leading-snug">
                      {m}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </header>

      <ThirtySeconds project={project} />

      <div id="case-body" className="container-page mt-16">
        {(d.overview || d.problem || d.solution) && (
          <Block index={idx()} title="Overview">
            <div className="prose-site">
              {d.overview && (
                <p>
                  <Md>{d.overview}</Md>
                </p>
              )}
              {d.problem && (
                <>
                  <h3>The problem</h3>
                  <p>
                    <Md>{d.problem}</Md>
                  </p>
                </>
              )}
              {d.solution && (
                <>
                  <h3>The approach</h3>
                  <p>
                    <Md>{d.solution}</Md>
                  </p>
                </>
              )}
            </div>
          </Block>
        )}

        {d.beforeAfter && d.beforeAfter.length > 0 && (
          <Block index={idx()} title="Before and after">
            {BEFORE_AFTER[slug] && <BeforeAfter {...BEFORE_AFTER[slug]} />}
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Before and after, table">
              <table className="w-full min-w-[36rem] border-collapse text-left text-[0.95rem]">
                <thead>
                  <tr className="border-b border-frame/20 font-mono text-xs uppercase tracking-wider text-ink-2">
                    <th scope="col" className="py-3 pr-4 font-medium">
                      Area
                    </th>
                    <th scope="col" className="py-3 pr-4 font-medium">
                      Before
                    </th>
                    <th scope="col" className="py-3 font-medium text-accent">
                      After
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {d.beforeAfter.map((r) => (
                    <tr
                      key={r.label}
                      className="border-b border-line align-top"
                    >
                      <th scope="row" className="py-4 pr-4 font-semibold">
                        {r.label}
                      </th>
                      <td className="py-4 pr-4 text-ink-2">{r.before}</td>
                      <td className="py-4">{r.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Block>
        )}

        {d.architecture && d.architecture.length > 0 && (
          <Block index={idx()} title="Architecture">
            {/* the merchant platform has its own request walkthrough below, so it keeps the overview grid */}
            {slug === "merchant-platform" || d.architecture.length < 2 ? (
              <ol className="grid gap-4 sm:grid-cols-2">
                {d.architecture.map((a, i) => (
                  <li
                    key={a.title}
                    className="comic-panel rounded-md bg-paper p-5"
                  >
                    <p className="font-mono text-xs text-ink-3">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-2 font-semibold">{a.title}</h3>
                    <p className="mt-1 font-mono text-xs text-accent">
                      {a.component}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-ink-2">
                      {a.detail}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <>
                <p className="mb-6 max-w-2xl text-ink-2">
                  Step through it one part at a time: what each part is and why
                  it is there.
                </p>
                <ArchitectureWalk steps={d.architecture} name={project.name} />
              </>
            )}
          </Block>
        )}

        {slug === "merchant-platform" && (
          <>
            <Block index={idx()} title="Walk a request through it">
              <p className="mb-6 max-w-2xl text-ink-2">
                Pick a hop to see what was hard there, what I chose, and the
                Terraform behind it.
              </p>
              <RequestWalkthrough />
            </Block>
            <Block index={idx()} title="Ship a change">
              <p className="mb-6 max-w-2xl text-ink-2">
                Every change takes the same six gates to production. Run one,
                then break a test and watch the deploy never start.
              </p>
              <ShipSimulator />
            </Block>
          </>
        )}

        {d.pipeline && d.pipeline.length > 0 && (
          <Block index={idx()} title="Delivery pipeline">
            {slug === "merchant-platform" || d.pipeline.length < 2 ? (
              <div className="comic-panel overflow-hidden rounded-md bg-term font-mono text-[0.85rem] text-term-fg">
                <div className="flex items-center gap-1.5 border-b border-term-line bg-term-chrome px-4 py-2.5">
                  <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="size-2.5 rounded-full bg-[#febc2e]" />
                  <span className="size-2.5 rounded-full bg-[#28c840]" />
                  <span className="ml-3 text-xs text-term-muted">
                    pipeline: {slug}
                  </span>
                </div>
                <ol className="space-y-3 p-5">
                  {d.pipeline.map((s, i) => (
                    <li
                      key={s.stage}
                      className="grid gap-1 sm:grid-cols-[11rem_1fr]"
                    >
                      <span>
                        <span className="text-term-accent">✓</span>{" "}
                        <span className="text-term-muted">
                          [{i + 1}/{d.pipeline!.length}]
                        </span>{" "}
                        {s.stage}
                      </span>
                      <span className="text-term-fg-2">
                        <span className="text-term-info">{s.tool}</span> —{" "}
                        {s.detail}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <>
                <p className="mb-6 max-w-2xl text-ink-2">
                  Every change goes through these stages in order. Run one, then
                  fail a check and watch the rest never start.
                </p>
                <PipelineRun stages={d.pipeline} name={slug} />
              </>
            )}
          </Block>
        )}

        {d.decisions && d.decisions.length > 0 && (
          <Block index={idx()} title="Decisions">
            {/* each decision is a speech bubble: the call, in my words */}
            <ul className="space-y-10">
              {d.decisions.map((x) => (
                <li key={x.title} className="speech">
                  <h3 className="text-lg font-semibold">{x.title}</h3>
                  <p className="mt-2 text-ink-2">
                    <span className="font-mono text-xs uppercase tracking-wider text-ink-3">
                      Context ·{" "}
                    </span>
                    {x.context}
                  </p>
                  <p className="mt-1">
                    <span className="font-mono text-xs uppercase tracking-wider text-accent">
                      Decision ·{" "}
                    </span>
                    {x.decision}
                  </p>
                </li>
              ))}
            </ul>
            {d.tradeoffs && (
              <p className="comic-panel screentone mt-10 rounded-md bg-panel p-5 text-[0.95rem] leading-relaxed">
                <span className="font-semibold">Trade-offs. </span>
                <Md>{d.tradeoffs}</Md>
              </p>
            )}
          </Block>
        )}

        {d.incidents && d.incidents.length > 0 && (
          <Block index={idx()} title="Incidents and lessons">
            <ul className="grid gap-4 md:grid-cols-2">
              {d.incidents.map((x) => (
                <li
                  key={x.title}
                  className="comic-panel rounded-md bg-paper p-5"
                >
                  <p className="inline-block bg-accent px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent-ink">
                    {x.severity}
                  </p>
                  <h3 className="mt-2 font-semibold">{x.title}</h3>
                  <p className="mt-3 text-sm text-ink-2">{x.resolution}</p>
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">Lesson: </span>
                    {x.lesson}
                  </p>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {d.results && d.results.length > 0 && (
          <Block index={idx()} title="Results">
            <ul className="space-y-3 text-[1.05rem]">
              {d.results.map((r) => (
                <li
                  key={r}
                  className="relative pl-6 before:absolute before:left-0 before:top-[0.75em] before:h-px before:w-3 before:bg-accent"
                >
                  <Md>{r}</Md>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {d.stackHighlights && d.stackHighlights.length > 0 && (
          <Block index={idx()} title="Stack">
            <ul className="flex flex-wrap gap-2">
              {d.stackHighlights.map((s) => (
                <li key={s} className="tag text-[0.8rem] text-ink">
                  {s}
                </li>
              ))}
            </ul>
          </Block>
        )}
        <TryIt path={`/projects/${slug}`} className="mt-16" />
        <div className="mt-14 space-y-8 border-t-2 border-frame pt-8">
          <Helped path={`/projects/${slug}`} />
          <ShareLinks url={url} title={project.name} label="Share this case study" />
        </div>
      </div>

      {/* the next chapter: the same orange screentone page the home comic floods into */}
      <section
        aria-labelledby="related-title"
        className="halftone mt-16 border-t-2 border-[#15171a] bg-flood py-20 text-flood-ink"
      >
        <div className="container-page">
          <p className="comic-caption comic-caption-light mb-6">Next chapter</p>
          <h2 id="related-title" className="display mb-10 text-4xl">
            More case studies
          </h2>
          <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {related(project).map((p) => (
              <li
                key={p.name}
                className="[--pmc-ink:#15171a] [--pmc-shade:#15171a]"
              >
                <ProjectMorphCard
                  project={{
                    name: p.name,
                    category: p.category ?? "Case study",
                    summary: p.summary ?? p.description,
                    image: p.image,
                    href: getProjectDetailUrl(p) ?? "/projects",
                    metrics: p.metrics ?? [],
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}
