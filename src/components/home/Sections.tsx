import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import ProjectMorphCard from "@/components/ui/project-morph-card";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl } from "@/lib/project-utils";
import { POSTS, formatDate, hrefOf, isExternal, readingLabel, sourceLabel, topicOf } from "@/lib/blog";
import { duration } from "@/lib/experience";
import careerData from "@/data/career.json";
import skillsData from "@/data/skills.json";
import testimonialsData from "@/data/testimonials.json";
import { CONTACT_EMAIL } from "@/lib/seo";
import GitHubActivity from "@/components/home/GitHubActivity";
import type { GitHubContributions } from "@/lib/github-contributions";
import { GITHUB_LOGIN } from "@/lib/github-contributions";

/** Section heading: a comic caption naming the chapter, a serif title, and an optional link on the right. */
export function SectionHead({
  chapter,
  label,
  title,
  link,
  id,
}: {
  chapter: string;
  label: string;
  title: React.ReactNode;
  link?: { href: string; label: string };
  id: string;
}) {
  return (
    <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="comic-caption mb-5">
          Chapter {chapter} — {label}
        </p>
        <h2 id={id} className="display max-w-3xl text-[clamp(2.2rem,5vw,4rem)]">
          {title}
        </h2>
      </div>
      {link &&
        (link.href.startsWith("http") ? (
          <a href={link.href} target="_blank" rel="noopener noreferrer" className="cta-link self-start md:self-end">
            {link.label} <ArrowUpRight className="size-4" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <Link href={link.href} className="cta-link self-start md:self-end">
            {link.label} <ArrowRight className="size-4" aria-hidden />
          </Link>
        ))}
    </div>
  );
}

const FEATURED = ["merchant-platform", "iac-migration", "cicd-optimization", "observability-platform", "auth0-migration", "lumacv"];

/**
 * Chapter II. The comic's status light floods the screen orange and shows this chapter's heading; this
 * section carries on in the same orange and, with motion allowed, pulls itself up by the 44svh of the
 * stage below that heading (which takes the top 56svh), so the cards rise in right under it while the
 * comic is still pinned. Without motion the heading is a block above.
 */
export function SelectedWork() {
  const projects = FEATURED.map((slug) => PROJECTS.find((p) => p.slug === slug)).filter((p) => p !== undefined);
  return (
    <section
      id="work"
      aria-labelledby="work-title"
      className="halftone relative z-10 bg-flood pb-24 pt-2 text-flood-ink motion-safe:-mt-[44svh] motion-safe:scroll-mt-[56svh]"
    >
      <div className="container-page">
        <h2 id="work-title" className="sr-only">
          Selected work: platforms that paid for themselves
        </h2>
        <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p, i) => (
            <li key={p.slug} className="[--pmc-ink:#15171a] [--pmc-shade:#15171a]">
              <ProjectMorphCard
                priority={i < 3}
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
        <p className="mt-10 font-mono text-xs uppercase tracking-[0.12em] text-flood-ink/75">
          Hover, focus or tap a card for the summary.
        </p>
      </div>
    </section>
  );
}

export function Experience() {
  const roles = careerData.career.flatMap((c) => c.positions.map((p) => ({ ...p, company: c.name, href: c.href })));
  return (
    <section id="experience" aria-labelledby="experience-title" className="container-page py-24">
      <SectionHead
        id="experience-title"
        chapter="III"
        label="Experience"
        title={
          <>
            Three years of production, <span className="italic text-accent">on call for all of it.</span>
          </>
        }
        link={{ href: "/resume", label: "Full résumé" }}
      />
      {/* one page, a panel per role */}
      <ol className="manga-sheet">
        {roles.map((r) => {
          const end = "end" in r ? r.end : undefined;
          const length = duration(r.start, end);
          return (
            <li key={`${r.company}-${r.start}`} className="manga-cell grid gap-4 px-5 py-7 sm:px-8 md:grid-cols-[13rem_1fr] md:gap-10">
              <div className="font-mono text-xs text-ink-2">
                <p className="text-ink">
                  {r.start} – {end ?? "Present"}
                </p>
                {length && <p className="mt-1">{length}</p>}
                {!end && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-ok">
                    <span aria-hidden className="size-1.5 rounded-full bg-ok" /> Current
                  </p>
                )}
              </div>
              <div>
                <h3 className="text-xl font-semibold tracking-tight">
                  {r.title}{" "}
                  <span className="font-normal text-ink-2">
                    at{" "}
                    <a href={r.href} target="_blank" rel="noopener noreferrer" className="link-underline text-ink">
                      {r.company}
                    </a>
                  </span>
                </h3>
                <ul className="mt-4 max-w-3xl space-y-2 text-[0.95rem] leading-relaxed text-ink-2">
                  {r.description.map((d) => (
                    <li key={d} className="relative pl-5 before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2.5 before:bg-accent">
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-title" className="screentone border-y-2 border-frame bg-panel py-24">
      <div className="container-page">
        <SectionHead
          id="skills-title"
          chapter="IV"
          label="Toolbox"
          title={
            <>
              The stack I reach for, <span className="italic text-accent">and why it&apos;s there.</span>
            </>
          }
        />
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {skillsData.categories.map((c) => (
            <div key={c.name} className="comic-panel rounded-md bg-paper p-5">
              <dt className="eyebrow mb-3 text-ink">{c.name}</dt>
              <dd className="flex flex-wrap gap-1.5">
                {c.skills.map((s) => (
                  <span key={s.name} title={s.description} className="tag bg-paper text-[0.75rem] text-ink">
                    {s.name}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function GitHubSection({ data }: { data: GitHubContributions | null }) {
  const login = data?.login ?? GITHUB_LOGIN;
  return (
    <section id="activity" aria-labelledby="activity-title" className="container-page pt-24">
      <SectionHead
        id="activity-title"
        chapter="V"
        label="Shipping cadence"
        title={
          <>
            A year of commits, <span className="italic text-accent">stacked into a skyline.</span>
          </>
        }
        link={{ href: `https://github.com/${login}`, label: `@${login} on GitHub` }}
      />
      <p className="-mt-6 mb-8 max-w-2xl text-ink-2">Live from my GitHub profile. Flip it flat for the classic heat map, or drag the skyline to orbit it.</p>
      <GitHubActivity data={data} />
    </section>
  );
}

export function Recommendations() {
  const items = testimonialsData.testimonials;
  return (
    <section id="recommendations" aria-labelledby="recs-title" className="container-page py-24">
      <SectionHead
        id="recs-title"
        chapter="VII"
        label="Recommendations"
        title={
          <>
            What the people <span className="italic text-accent">I&apos;ve shipped with</span> say.
          </>
        }
      />
      {/* A manga page of dialogue: each person speaks in a bubble, their face and name under its tail.
          Tails alternate sides, like two people talking across a panel. */}
      <ul className="manga-sheet md:grid-cols-2">
        {/* The newest leads as a wide panel, so an odd count still fills the page. */}
        {items.map((t, i) => {
          const wide = i === 0 && items.length % 2 === 1;
          const right = !wide && i % 2 === 0;
          return (
            <li key={t.name} className={wide ? "manga-cell md:col-span-2" : "manga-cell"}>
              <figure className={`flex h-full flex-col justify-between gap-8 p-6 sm:p-8`}>
                <blockquote className={`speech ${right ? "speech-right" : ""} ${wide ? "display max-w-4xl text-2xl leading-snug" : "display text-xl leading-snug"} text-ink`}>
                  <p>“{t.quote.split("\n\n")[0]}”</p>
                </blockquote>
                <figcaption className={`flex flex-wrap items-center gap-x-3 gap-y-4 ${right ? "flex-row-reverse text-right" : ""}`}>
                  {/* the speaker: an inked face disc with their initials */}
                  <span
                    aria-hidden
                    className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-frame bg-paper font-mono text-xs font-bold text-ink shadow-[3px_3px_0_rgb(var(--shade))]"
                  >
                    {t.avatar}
                  </span>
                  <span className="min-w-0 text-sm">
                    <a href={t.linkedInUrl} target="_blank" rel="noopener noreferrer" className="link-underline font-semibold">
                      {t.name}
                      <span className="sr-only"> on LinkedIn (opens in a new tab)</span>
                    </a>
                    <span className="block break-words text-ink-2">{t.title}</span>
                  </span>
                  {"project" in t && t.project && (
                    <Link
                      href={t.project.href}
                      className={`${right ? "mr-auto" : "ml-auto"} inline-flex min-h-10 items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent hover:underline`}
                    >
                      {t.project.label} <span aria-hidden>→</span>
                    </Link>
                  )}
                </figcaption>
              </figure>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Writing() {
  const posts = POSTS.filter((p) => !p.comingSoon).slice(0, 3);
  return (
    <section id="writing" aria-labelledby="writing-title" className="container-page py-24">
      <SectionHead
        id="writing-title"
        chapter="VIII"
        label="Writing"
        title={
          <>
            Notes from production, <span className="italic text-accent">written down.</span>
          </>
        }
        link={{ href: "/blog", label: "All writing" }}
      />
      <ul className="manga-sheet">
        {posts.map((p) => {
          const external = isExternal(p);
          return (
            <li key={p.title} className="manga-cell">
              <Link
                href={hrefOf(p)}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group grid gap-3 px-5 py-6 transition-colors hover:bg-panel sm:px-8 md:grid-cols-[10rem_1fr_auto] md:items-baseline md:gap-8"
              >
                <span className="font-mono text-xs text-ink-2">{formatDate(p.date)}</span>
                <span>
                  <span className="display block text-2xl transition-colors group-hover:text-accent sm:text-3xl">{p.title}</span>
                  <span className="mt-2 block max-w-2xl text-sm text-ink-2">{p.description}</span>
                </span>
                <span className="flex items-center gap-3 font-mono text-xs text-ink-2">
                  <span>{topicOf(p).short}</span>
                  <span>{readingLabel(p) ?? sourceLabel(p)}</span>
                  <ArrowUpRight className="size-4 text-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

