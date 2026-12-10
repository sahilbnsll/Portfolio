import Link from "next/link";
import Image from "@/components/ui/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import ProjectMorphCard from "@/components/ui/project-morph-card";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl } from "@/lib/project-utils";
import { POSTS, formatDate, hrefOf, isExternal, readingLabel, sourceLabel, topicOf } from "@/lib/blog";
import { duration, roleLink } from "@/lib/experience";
import careerData from "@/data/career.json";
import skillsData from "@/data/skills.json";
import testimonialsData from "@/data/testimonials.json";
import { CONTACT_EMAIL } from "@/lib/seo";
import GitHubActivity from "@/components/home/GitHubActivity";
import MangaChapter from "@/components/manga/MangaChapter";
import { Bubble, ChapterTitle, Narration, Panel, Sfx } from "@/components/manga/Panel";
import type { GitHubContributions } from "@/lib/github-contributions";
import { GITHUB_LOGIN } from "@/lib/github-contributions";

const FEATURED = ["merchant-platform", "iac-migration", "cicd-optimization", "observability-platform", "auth0-migration", "lumacv"];

/** The first sentence of a summary. */
const firstLine = (t: string) => (t.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? t).trim();

/**
 * Chapter II. The comic's status light floods the screen orange and shows this chapter's heading;
 * the chapter carries on in the same orange as a manga page of case studies: each panel is the
 * project's picture inked in black and white, its headline number, and its summary said out loud.
 */
export function SelectedWork() {
  const projects = FEATURED.map((slug) => PROJECTS.find((p) => p.slug === slug)).filter((p) => p !== undefined);
  const spans = ["md:col-span-4", "md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-2", "md:col-span-2"];
  return (
    <MangaChapter id="work" labelledBy="work-title" tone="flood" grid="md:grid-cols-6" className="halftone">
      <Panel className="flex flex-col justify-between gap-5 md:col-span-2" tone="lines">
        <h2 id="work-title" className="sr-only">
          Selected work: platforms that paid for themselves
        </h2>
        <Narration>Six case studies. Every one of them had to pay for itself.</Narration>
        <Sfx className="text-[clamp(2rem,3.4vw,3rem)]">KA-CHING!</Sfx>
        <Link href="/projects" className="cta-link self-start">
          All {PROJECTS.length} case studies <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Panel>
      {projects.map((p, i) => {
        const href = getProjectDetailUrl(p) ?? "/projects";
        return (
          <Panel key={p.slug} className={`group flex flex-col gap-4 ${spans[i] ?? "md:col-span-2"}`}>
            {p.image && (
              <span className="relative block aspect-[16/8] overflow-hidden border-2 border-frame bg-panel">
                <Image src={p.image} alt="" fill sizes="(min-width: 768px) 40vw, 92vw" className="manga-photo object-cover" />
                <span aria-hidden className="screentone-fade absolute inset-x-0 bottom-0 h-1/2" />
              </span>
            )}
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
              <h3 className="text-lg font-semibold leading-snug tracking-tight">
                <Link href={href} className="link-underline">
                  {p.name}
                </Link>
              </h3>
              {p.metrics?.[0] && <p className="display text-xl text-accent">{p.metrics[0]}</p>}
            </div>
            <Bubble right={i % 2 === 1} className="text-[0.92rem] leading-snug">
              {firstLine(p.summary ?? p.description)}
            </Bubble>
          </Panel>
        );
      })}
    </MangaChapter>
  );
}

/** "Cut AWS spend…" → "I cut AWS spend…": a résumé line, said in my own voice. */
export function said(line: string): string {
  return `I ${line.charAt(0).toLowerCase()}${line.slice(1)}${/[.!?]$/.test(line) ? "" : "."}`;
}

/**
 * Chapter III as a manga page: a panel per role, the dates in a narration box, the role's headline
 * result in my own words in a speech bubble, the rest of its lines under it.
 */
export function Experience() {
  const roles = careerData.career.flatMap((c) => c.positions.map((p) => ({ ...p, company: c.name, href: c.href })));
  return (
    <MangaChapter
      id="experience"
      labelledBy="experience-title"
      grid="md:grid-cols-6"
    >
      <ChapterTitle
        id="experience-title"
        chapter="III"
        label="Experience"
        className="md:col-span-4"
        title={
          <>
            Three years of production, <span className="italic text-accent">on call for all of it.</span>
          </>
        }
        link={{ href: "/resume", label: "Full résumé" }}
      />
      <Panel className="flex flex-col justify-center gap-4 md:col-span-2" tone="lines">
        <Narration>
          {roles.length} roles, {new Set(roles.map((r) => r.company)).size} teams, one rule: if I did it by hand twice, it becomes code.
        </Narration>
        <Sfx className="self-end text-[clamp(2rem,3.4vw,3rem)]">BEEP BEEP!</Sfx>
      </Panel>
      {roles.map((r) => {
        const end = "end" in r ? r.end : undefined;
        const length = duration(r.start, end);
        const [lead, ...more] = r.description;
        // the page keeps two more lines a role; the résumé has them all
        const rest = more.slice(0, 2);
        return (
          <Panel key={`${r.company}-${r.start}`} className="md:col-span-2">
            <Narration className="mb-4 inline-block">
              {r.start} – {end ?? "Present"}
              {length ? ` · ${length}` : ""}
              {!end && " · now"}
            </Narration>
            <h3 className="text-lg font-semibold leading-snug tracking-tight">
              {r.title}{" "}
              <span className="font-normal text-ink-2">
                {roleLink(r.title)}{" "}
                <a href={r.href} target="_blank" rel="noopener noreferrer" className="link-underline text-ink">
                  {r.company}
                </a>
              </span>
            </h3>
            {lead && <Bubble className="mt-4 mb-5 text-[0.95rem] leading-snug">{said(lead)}</Bubble>}
            {rest.length > 0 && (
              <ul className="space-y-1.5 text-[0.85rem] leading-relaxed text-ink-2">
                {rest.map((d) => (
                  <li key={d} className="relative pl-4 before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2 before:bg-accent">
                    {d}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        );
      })}
      {roles.length % 3 !== 0 && (
        <Panel className={roles.length % 3 === 1 ? "flex flex-col justify-center gap-5 md:col-span-4" : "flex flex-col justify-center gap-5 md:col-span-2"} tone="lines">
          <Sfx className="text-[clamp(1.8rem,3vw,2.6rem)]">To be continued…</Sfx>
          <Link href="/resume" className="cta-link self-start">
            Every line on the résumé <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Panel>
      )}
    </MangaChapter>
  );
}

/** The first sentence in a skill's description that reports a result (it has a number in it). */
function result(text?: string): string | undefined {
  return text?.split(/(?<=\.)\s+/).find((x) => /\d+(%|\+|x\b)|\bby \d|\bfrom \d/.test(x) && /^[A-Z]/.test(x) && x.length < 160);
}

/** Chapter IV as a manga page: a panel per shelf of the toolbox, with the result each tool earned its place by. */
export function Skills() {
  return (
    <MangaChapter id="skills" labelledBy="skills-title" tone="panel" grid="md:grid-cols-6" className="screentone border-y-2 border-frame">
      <ChapterTitle
        id="skills-title"
        chapter="IV"
        label="Toolbox"
        className="md:col-span-4"
        title={
          <>
            The stack I reach for, <span className="italic text-accent">and why it&apos;s there.</span>
          </>
        }
        link={{ href: "/uses", label: "What I use" }}
      />
      <Panel className="flex flex-col justify-center gap-4 md:col-span-2" tone="lines">
        <Narration>Nine shelves. Hover a tool for what I did with it.</Narration>
        <Sfx className="self-end text-[clamp(2rem,3.4vw,3rem)]">CLANK!</Sfx>
      </Panel>
      {skillsData.categories.map((c, i) => {
        const line = c.skills.map((s) => result(s.description)).find(Boolean);
        return (
          <Panel key={c.name} className="md:col-span-2">
            <h3 className="eyebrow mb-3 text-ink">{c.name}</h3>
            {line && (
              <Bubble right={i % 2 === 1} className="mb-4 text-[0.85rem] leading-snug">
                {line}
              </Bubble>
            )}
            <ul className="flex flex-wrap gap-1.5">
              {c.skills.map((s) => (
                <li key={s.name} title={s.description} className="tag bg-paper text-[0.75rem] text-ink">
                  {s.name}
                </li>
              ))}
            </ul>
          </Panel>
        );
      })}
    </MangaChapter>
  );
}

export function GitHubSection({ data }: { data: GitHubContributions | null }) {
  const login = data?.login ?? GITHUB_LOGIN;
  return (
    <MangaChapter
      id="activity"
      labelledBy="activity-title"
      grid="md:grid-cols-6"
      after={
        <div className="container-page pb-4">
          <GitHubActivity data={data} />
        </div>
      }
    >
      <ChapterTitle
        id="activity-title"
        chapter="V"
        label="Shipping cadence"
        className="md:col-span-4"
        title={
          <>
            A year of commits, <span className="italic text-accent">stacked into a skyline.</span>
          </>
        }
        link={{ href: `https://github.com/${login}`, label: `@${login} on GitHub` }}
      />
      <Panel className="flex flex-col justify-center gap-4 md:col-span-2" tone="lines">
        <Narration>Live from my GitHub profile, every six hours.</Narration>
        {data && (
          <Bubble right className="text-[0.92rem]">
            {data.total.toLocaleString("en-US")} contributions this year. Flip it flat for the heat map, or drag the skyline to orbit it.
          </Bubble>
        )}
        <Sfx className="text-[clamp(1.8rem,3vw,2.6rem)]">PUSH!</Sfx>
      </Panel>
    </MangaChapter>
  );
}

export function Recommendations() {
  const items = testimonialsData.testimonials;
  return (
    <MangaChapter id="recommendations" labelledBy="recs-title" grid="md:grid-cols-6">
      <ChapterTitle
        id="recs-title"
        chapter="VII"
        label="Recommendations"
        className="md:col-span-4"
        title={
          <>
            What the people <span className="italic text-accent">I&apos;ve shipped with</span> say.
          </>
        }
      />
      <Panel className="flex flex-col justify-center gap-4 md:col-span-2" tone="lines">
        <Narration>{items.length} people, in their own words, unedited.</Narration>
      </Panel>
      {/* each person speaks in a bubble, their face and name under its tail; tails alternate sides */}
      {items.map((t, i) => {
        const wide = i === 0 && items.length % 2 === 1;
        const right = !wide && i % 2 === 0;
        return (
          <Panel key={t.name} className={wide ? "md:col-span-6" : "md:col-span-3"}>
            <figure className="flex h-full flex-col justify-between gap-6">
              <blockquote className={`speech cp-bubble ${right ? "speech-right" : ""} ${wide ? "display max-w-4xl text-xl leading-snug" : "display text-lg leading-snug"} text-ink`}>
                <p>“{t.quote.split("\n\n")[0]}”</p>
              </blockquote>
              <figcaption className={`flex flex-wrap items-center gap-x-3 gap-y-3 ${right ? "flex-row-reverse text-right" : ""}`}>
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-frame bg-paper font-mono text-xs font-bold text-ink shadow-[3px_3px_0_rgb(var(--shade))]"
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
          </Panel>
        );
      })}
    </MangaChapter>
  );
}

export function Writing() {
  const posts = POSTS.filter((p) => !p.comingSoon).slice(0, 3);
  return (
    <MangaChapter id="writing" labelledBy="writing-title" grid="md:grid-cols-6">
      <ChapterTitle
        id="writing-title"
        chapter="VIII"
        label="Writing"
        className="md:col-span-4"
        title={
          <>
            Notes from production, <span className="italic text-accent">written down.</span>
          </>
        }
        link={{ href: "/blog", label: "All writing" }}
      />
      <Panel className="flex flex-col justify-center gap-4 md:col-span-2" tone="lines">
        <Narration>The latest three, from {POSTS.filter((p) => !p.comingSoon).length} so far.</Narration>
        <Sfx className="self-end text-[clamp(1.8rem,3vw,2.6rem)]">SCRIBBLE!</Sfx>
      </Panel>
      {posts.map((p, i) => {
        const external = isExternal(p);
        return (
          <Panel key={p.title} className="flex flex-col gap-4 md:col-span-2">
            <Narration className="self-start">
              {formatDate(p.date)} · {topicOf(p).short} · {readingLabel(p) ?? sourceLabel(p)}
            </Narration>
            <h3 className="display text-2xl leading-tight">
              <Link href={hrefOf(p)} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="link-underline">
                {p.title}
              </Link>
            </h3>
            <Bubble right={i % 2 === 1} className="text-[0.9rem] leading-snug">
              {p.description}
            </Bubble>
          </Panel>
        );
      })}
    </MangaChapter>
  );
}

