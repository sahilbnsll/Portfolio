import Link from "next/link";
import Image from "@/components/ui/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl } from "@/lib/project-utils";
import {
  POSTS,
  formatDate,
  hrefOf,
  isExternal,
  readingLabel,
  sourceLabel,
  topicOf,
} from "@/lib/blog";
import { duration, metricParts, roleLink } from "@/lib/experience";
import careerData from "@/data/career.json";
import skillsData from "@/data/skills.json";
import testimonialsData from "@/data/testimonials.json";
import GitHubActivity from "@/components/home/GitHubActivity";
import Figures from "@/components/home/Figures";
import ToolIndex from "@/components/home/ToolIndex";
import Certificates from "@/components/home/Certificates";
import WorkRail from "@/components/home/WorkRail";
import Scene from "@/components/manga/Scene";
import Polaroid from "@/components/manga/Polaroid";
import type { GitHubContributions } from "@/lib/github-contributions";
import { GITHUB_LOGIN } from "@/lib/github-contributions";
import "./chapters.css";

/*
 * The home chapters. No two share a template: II is a filmstrip that pans sideways, III a route
 * drawn as you read, IV a run of type you point into, V a counter over the skyline, VII a thread
 * of speech bubbles, VIII an editorial index (VI and IX live in page.tsx and Services.tsx). The
 * motion is CSS driven by <Scene> (`--p` and `data-seen`); see ./chapters.css.
 */

const FEATURED = [
  "merchant-platform",
  "iac-migration",
  "cicd-optimization",
  "observability-platform",
  "auth0-migration",
  "lumacv",
];

/** The first sentence of a summary. */
const firstLine = (t: string) =>
  (t.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? t).trim();

/** "Cut AWS spend…" → "I cut AWS spend…": a résumé line, said in my own voice. */
export function said(line: string): string {
  return `I ${line.charAt(0).toLowerCase()}${line.slice(1)}${/[.!?]$/.test(line) ? "" : "."}`;
}

/** A section's caption: "Vol. III — Experience". */
function Caption({
  n,
  label,
  className = "",
}: {
  n: string;
  label: string;
  className?: string;
}) {
  return (
    <p className={`comic-caption ${className}`}>
      Vol. {n} — {label}
    </p>
  );
}

/**
 * Chapter II. The comic floods the screen orange; the chapter carries on in that orange as a
 * filmstrip of case studies, each one a whole inked panel: the picture, the headline result
 * lettered over it, what it was and what else it changed. On wide screens the page pins and the
 * strip pans sideways as you scroll; on phones it is a strip you swipe. A rail underneath says
 * which one is in front and jumps to any of them.
 */
export function SelectedWork() {
  const projects = FEATURED.map((slug) =>
    PROJECTS.find((p) => p.slug === slug),
  ).filter((p) => p !== undefined);
  return (
    <Scene
      as="section"
      id="work"
      aria-labelledby="work-title"
      mode="track"
      className="ch-work halftone"
      style={{ "--n": projects.length } as React.CSSProperties}
    >
      <div className="ch-work-stage">
        <div className="ch-work-scroller">
          <ol className="ch-work-track">
            <li className="ch-work-intro">
              <Caption n="II" label="Case files" />
              <h2
                id="work-title"
                className="display mt-6 text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]"
              >
                Six platforms, <span className="italic">case by case.</span>
              </h2>
              <p
                className="sfx ch-work-sfx mt-8 text-[clamp(2.4rem,4vw,3.6rem)]"
                aria-hidden
              >
                KA-CHING!
              </p>
              <p
                aria-hidden
                className="ch-work-hint mt-auto font-mono text-xs uppercase tracking-[0.14em]"
              >
                Keep scrolling →
              </p>
            </li>
            {projects.map((p, i) => {
              const href = getProjectDetailUrl(p) ?? "/projects";
              const [headline, ...more] = p.metrics ?? [];
              return (
                <li
                  key={p.slug}
                  className="ch-work-slide"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <article className="ch-work-panel">
                    {p.image && (
                      <Link
                        href={href}
                        tabIndex={-1}
                        aria-hidden
                        className="ch-work-art"
                      >
                        <Image
                          src={p.image}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 34vw, 86vw"
                          className={`manga-photo ${"imageFit" in p && p.imageFit === "contain" ? "is-contain" : ""}`}
                        />
                      </Link>
                    )}
                    <div className="ch-work-copy">
                      <p className="narration ch-work-case">
                        Case {String(i + 1).padStart(2, "0")} · {p.category}
                      </p>
                      {headline && (
                        <p aria-hidden className="ch-burst ch-work-metric">
                          <span className="sfx">{headline}</span>
                        </p>
                      )}
                      <h3 className="ch-work-title">
                        <Link href={href} className="link-underline">
                          {p.name}
                        </Link>
                      </h3>
                      <p className="ch-work-sum">
                        {headline && <span className="sr-only">{headline}. </span>}
                        {firstLine(p.summary ?? p.description)}
                      </p>
                      {more.length > 0 && (
                        <ul className="ch-work-facts">
                          {more.slice(0, 2).map((m) => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      )}
                      {p.tags?.length ? (
                        <ul className="ch-work-tags" aria-label="Built with">
                          {p.tags.slice(0, 4).map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      ) : null}
                      <Link href={href} className="ch-work-cta">
                        Read the case study <ArrowRight className="size-4" aria-hidden />
                        <span className="sr-only">: {p.name}</span>
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>
        <WorkRail names={projects.map((p) => p.name)} />
      </div>
    </Scene>
  );
}

/**
 * Chapter III. A route drawn down the page as you read, the way a career actually runs: each role
 * is a stop on it, alternating sides, its dates stamped on, its headline result lettered like a
 * sound effect over speed lines and said in a speech bubble. Client work is a smaller stop with
 * the built site taped beside it. Years are narration boxes on the line.
 */
export function Experience() {
  const roles = careerData.career.flatMap((c) =>
    c.positions.map((p) => ({
      ...p,
      end: "end" in p ? p.end : undefined,
      company: c.name,
      href: c.href,
      logo: c.logo,
    })),
  );
  const teams = new Set(roles.map((r) => r.company)).size;
  const thisYear = new Date().getFullYear();
  const yearOf = (end?: string) => Number(end?.match(/\d{4}/)?.[0] ?? thisYear);
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="ch-exp container-page py-24 sm:py-32"
    >
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr_auto] lg:items-end">
        <div>
          <Caption n="III" label="Experience" />
          <h2
            id="experience-title"
            className="display mt-6 text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]"
          >
            Three years of production,{" "}
            <span className="italic text-accent">on call for all of it.</span>
          </h2>
        </div>
        {/* phones: the line and the photo side by side; wide screens: two cells of the grid */}
        <div className="flex items-end gap-5 sm:gap-8 lg:contents">
          <div className="lg:pb-2">
            <p className="text-lg text-ink-2">
              {roles.length} roles across {teams} teams, one rule: if I did it
              by hand twice, it becomes code.
            </p>
            <Link href="/resume" className="cta-link mt-5">
              Full résumé <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <Polaroid
            src="/img/sahil7.jpeg"
            caption="The engineer on the pager"
            tilt={3}
            sizes="(min-width: 1024px) 12rem, 9rem"
            className="w-32 shrink-0 sm:w-40 lg:w-44 xl:w-48"
          />
        </div>
      </div>

      <Scene as="ol" mode="follow" className="ch-route mt-20 sm:mt-24">
        {roles.map((r, i) => {
          const end = r.end;
          const length = duration(r.start, end);
          const [lead, ...more] = r.description;
          const freelance = roleLink(r.title) === "for";
          const year = yearOf(end);
          const newYear = i === 0 || year !== yearOf(roles[i - 1].end);
          const figure = r.description.flatMap(metricParts).find((p) => p.metric)?.text;
          const sfx = !end ? "On call!" : !freelance && figure ? `${figure}!` : null;
          // a client's stop shows the site that was built; a company's name carries its logo
          const art = freelance && /\.(jpe?g|webp)$/i.test(r.logo) ? r.logo : null;
          return (
            <Scene
              as="li"
              progress={false}
              key={`${r.company}-${r.start}`}
              className={`ch-stop ${i % 2 ? "ch-stop-r" : "ch-stop-l"} ${freelance ? "ch-stop-gig" : ""} ${end ? "" : "is-now"}`}
            >
              <span aria-hidden className="ch-stop-dot" />
              {newYear && (
                <span aria-hidden className="narration ch-year">
                  {year}
                </span>
              )}
              <p className="ch-stamp">
                {r.start} – {end ?? "Now"}
                {length ? <span className="ch-stamp-len">{length}</span> : null}
              </p>
              {sfx && (
                <p aria-hidden className="ch-burst ch-stop-sfx">
                  <span className="sfx">{sfx}</span>
                </p>
              )}
              <h3 className="ch-stop-title">
                {r.title}
                <span className="ch-stop-at">
                  {roleLink(r.title)}{" "}
                  {!art && (
                    <Image src={r.logo} alt="" width={20} height={20} sizes="20px" className="ch-stop-logo" />
                  )}
                  <a href={r.href} target="_blank" rel="noopener noreferrer" className="link-underline">
                    {r.company}
                  </a>
                </span>
              </h3>
              {art && (
                <figure aria-hidden className="ch-clip">
                  <span className="polaroid-tape" />
                  <span className="ch-clip-shot">
                    <Image src={art} alt="" fill sizes="16rem" className="manga-photo" />
                  </span>
                </figure>
              )}
              {lead &&
                (freelance ? (
                  <p className="ch-stop-text">
                    <Figures text={lead} />
                  </p>
                ) : (
                  <p className={`speech ch-stop-speech ${i % 2 ? "" : "speech-right"}`}>
                    <Figures text={said(lead)} />
                  </p>
                ))}
              {!freelance && more[0] && (
                <p className="ch-stop-text">
                  <Figures text={more[0]} />
                </p>
              )}
            </Scene>
          );
        })}
      </Scene>
    </section>
  );
}

/**
 * Chapter IV. The toolbox as the volume's index: every tool in one run of large type, readable at
 * a glance, and beside it the reason each one is there (the chapter's promise), shown for
 * whichever tool the reader points at.
 */
export function Skills() {
  const count = skillsData.categories.reduce((n, c) => n + c.skills.length, 0);
  return (
    <section
      id="skills"
      aria-labelledby="skills-title"
      className="ch-tools screentone border-y-2 border-frame bg-panel py-24 sm:py-32"
    >
      <div className="container-page">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Caption n="IV" label="Toolbox" />
            <h2
              id="skills-title"
              className="display mt-6 text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]"
            >
              The stack I reach for,{" "}
              <span className="italic text-accent">and why it&apos;s there.</span>
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink-2">
              {count} tools · {skillsData.categories.length} kinds of work
            </p>
            <Link href="/uses" className="cta-link">
              What I use <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
        <ToolIndex kits={skillsData.categories} />
      </div>
    </section>
  );
}

/** Chapter V. The year's count, run up like an odometer when it comes into view, over the skyline. */
export function GitHubSection({ data }: { data: GitHubContributions | null }) {
  const login = data?.login ?? GITHUB_LOGIN;
  return (
    <section
      id="activity"
      aria-labelledby="activity-title"
      className="ch-activity container-page pt-24 sm:pt-32"
    >
      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <div>
          <Caption n="V" label="Shipping cadence" />
          <h2
            id="activity-title"
            className="display mt-6 text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]"
          >
            A year of commits,{" "}
            <span className="italic text-accent">stacked into a skyline.</span>
          </h2>
          <a
            href={`https://github.com/${login}`}
            target="_blank"
            rel="noopener noreferrer"
            className="cta-link mt-6"
          >
            @{login} on GitHub <ArrowUpRight className="size-4" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
        {data && (
          <Scene
            progress={false}
            className="ch-count lg:justify-self-end lg:text-right"
          >
            <p className="ch-burst ch-count-burst">
              <span
                className="display ch-count-n"
                style={{ "--to": data.total } as React.CSSProperties}
              >
                <span className="sr-only">
                  {data.total.toLocaleString("en-US")}
                </span>
              </span>
            </p>
            <p className="ch-live mt-3 font-mono text-xs uppercase tracking-[0.16em] text-ink-2">
              <span aria-hidden className="ch-live-dot" />
              contributions in the last year · live from GitHub
            </p>
          </Scene>
        )}
      </div>
      <div className="ch-sky mt-12">
        <p className="narration ch-sky-cue">
          Flip it flat for the classic heat map, or drag the skyline to orbit it.
        </p>
        <GitHubActivity data={data} />
      </div>
    </section>
  );
}

/**
 * Chapter VII. A thread: each person speaks in turn, their bubble popping in from its tail as it
 * comes into view, alternating sides like a conversation.
 */
export function Recommendations() {
  const items = testimonialsData.testimonials;
  return (
    <section
      id="recommendations"
      aria-labelledby="recs-title"
      className="ch-recs py-24 sm:py-32"
    >
      <div className="container-page relative text-center">
        <Polaroid
          src="/img/sahil12.jpeg"
          caption="Their words, not mine"
          tilt={-5}
          sizes="12rem"
          className="absolute left-4 top-0 hidden w-44 xl:block"
        />
        <Polaroid
          src="/img/sahil4.jpeg"
          caption="Unedited, as promised"
          tilt={4}
          sizes="12rem"
          className="absolute right-4 top-10 hidden w-44 xl:block"
        />
        <span aria-hidden className="ch-recs-mark display">
          “
        </span>
        <Caption n="VII" label="Recommendations" className="mx-auto" />
        <h2
          id="recs-title"
          className="display mx-auto mt-6 max-w-3xl text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]"
        >
          What the people{" "}
          <span className="italic text-accent">I&apos;ve shipped with</span>{" "}
          say.
        </h2>
        <p className="mt-5 text-ink-2">
          {items.length} people, in their own words, unedited.
        </p>
        {/* narrower screens: the same two photos, side by side under the heading */}
        <div className="mt-10 flex justify-center gap-5 xl:hidden">
          <Polaroid
            src="/img/sahil12.jpeg"
            caption="Their words, not mine"
            tilt={-5}
            sizes="10rem"
            className="w-32 sm:w-40"
          />
          <Polaroid
            src="/img/sahil4.jpeg"
            caption="Unedited, as promised"
            tilt={4}
            sizes="10rem"
            className="mt-6 w-32 sm:w-40"
          />
        </div>
      </div>
      <ol className="mx-auto mt-16 flex max-w-4xl flex-col gap-12 px-5 sm:px-8">
        {items.map((t, i) => {
          const right = i % 2 === 1;
          return (
            <Scene
              as="li"
              progress={false}
              key={t.name}
              className={`ch-say ${right ? "ch-say-r" : ""}`}
            >
              <figure
                className={`flex flex-col gap-4 ${right ? "items-end" : "items-start"}`}
              >
                <blockquote
                  className={`speech ch-say-bubble display text-[1.15rem] leading-snug text-ink sm:text-xl ${right ? "speech-right" : ""}`}
                >
                  <p>“{t.quote.split("\n\n")[0]}”</p>
                </blockquote>
                <figcaption
                  className={`flex items-center gap-3 ${right ? "flex-row-reverse text-right" : ""}`}
                >
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-frame bg-paper font-mono text-xs font-bold text-ink shadow-[3px_3px_0_rgb(var(--shade))]"
                  >
                    {t.avatar}
                  </span>
                  <span className="min-w-0 text-sm">
                    <a
                      href={t.linkedInUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-underline font-semibold"
                    >
                      {t.name}
                      <span className="sr-only">
                        {" "}
                        on LinkedIn (opens in a new tab)
                      </span>
                    </a>
                    <span className="block text-ink-2">{t.title}</span>
                    {"project" in t && t.project && (
                      <Link
                        href={t.project.href}
                        className="link-underline mt-0.5 inline-flex min-h-8 items-center font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent"
                      >
                        {t.project.label} →
                      </Link>
                    )}
                  </span>
                </figcaption>
              </figure>
            </Scene>
          );
        })}
      </ol>
      <div className="container-page mt-24">
        <h3 className="display mb-8 text-[clamp(1.9rem,3.6vw,3rem)] leading-none">
          And what&apos;s <span className="italic text-accent">on record.</span>
        </h3>
        <Certificates />
      </div>
    </section>
  );
}

/**
 * Chapter VIII. An editorial index: big numbers, titles that rise into place line by line, rules
 * between entries instead of boxes.
 */
export function Writing() {
  const all = POSTS.filter((p) => !p.comingSoon);
  const posts = all.slice(0, 3);
  return (
    <section
      id="writing"
      aria-labelledby="writing-title"
      className="ch-writing container-page py-24 sm:py-32"
    >
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <Caption n="VIII" label="Writing" />
          <h2
            id="writing-title"
            className="display mt-6 text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]"
          >
            Notes from production,{" "}
            <span className="italic text-accent">written down.</span>
          </h2>
        </div>
        <div className="flex items-end gap-5 sm:gap-8 lg:justify-end lg:pb-2">
          <div className="lg:text-right">
            <p className="text-ink-2">The latest three of {all.length}.</p>
            <Link href="/blog" className="cta-link mt-4">
              All writing <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <Polaroid
            src="/img/sahil2.jpeg"
            caption="Drafting the next post"
            tilt={-4}
            sizes="(min-width: 640px) 11rem, 8rem"
            className="w-28 shrink-0 sm:w-40"
          />
        </div>
      </div>
      <ol className="mt-16 border-t-2 border-frame">
        {posts.map((p, i) => {
          const external = isExternal(p);
          return (
            <Scene
              as="li"
              progress={false}
              key={p.title}
              className="ch-entry border-b-2 border-frame"
            >
              <Link
                href={hrefOf(p)}
                {...(external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="group grid gap-x-10 gap-y-3 py-10 md:grid-cols-[7rem_1fr_14rem] md:items-start"
              >
                <span aria-hidden className="ch-entry-n display">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="ch-entry-title display block text-[clamp(1.7rem,3vw,2.8rem)] leading-[1.05] transition-colors group-hover:text-accent">
                    <span>{p.title}</span>
                  </span>
                  <span className="mt-4 block max-w-2xl text-ink-2">
                    {p.description}
                  </span>
                </span>
                <span className="flex flex-col gap-1 font-mono text-xs text-ink-2 md:items-end md:pt-3 md:text-right">
                  <span>{formatDate(p.date)}</span>
                  <span>
                    {topicOf(p).short} · {readingLabel(p) ?? sourceLabel(p)}
                  </span>
                  <ArrowUpRight
                    className="mt-2 size-6 text-ink transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                    aria-hidden
                  />
                </span>
              </Link>
            </Scene>
          );
        })}
      </ol>
    </section>
  );
}
