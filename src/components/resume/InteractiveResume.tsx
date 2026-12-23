"use client";

/**
 * The résumé as a manga chapter you can interrogate: the whole thing (contacts, summary, experience,
 * skills, case studies, writing, certifications, education) behind one search. Pick a technology or
 * type anything and every section answers: matching lines are inked in the accent, the rest fade,
 * and lists narrow to what matches. Skills are clickable and add themselves to the search.
 *
 * It is the on-screen mode only: printing always uses the plain sheet (see app/resume/page.tsx).
 * Everything time- or locale-dependent (durations, dates) arrives preformatted from the server.
 */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Award, CalendarDays, Check, Copy, Download, Github, Globe, GraduationCap, Linkedin, Mail, MapPin, PenLine, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/sfx";

export type ResumeProfile = {
  name: string;
  title: string;
  location: string;
  email: string;
  bookingUrl: string;
  summary: string;
  links: { label: "LinkedIn" | "GitHub" | "Website" | "Medium"; href: string; display: string }[];
  numbers: { value: string; label: string }[];
};
export type ResumeRole = { company: string; href?: string; title: string; start: string; end?: string; duration: string | null; bullets: string[] };
export type ResumeProject = { slug: string; name: string; summary: string; category: string; tags: string[]; metric?: string };
export type ResumeSkillGroup = { name: string; skills: { name: string; description: string }[] };
export type ResumePost = { title: string; href: string; external: boolean; date: string; topic: string; description: string; tags: string[]; source: string };
export type ResumeCert = { name: string; organization: string; date: string; url?: string; summary?: string; featured?: boolean };
export type ResumeEducation = { school: string; href?: string; degree: string; start: string; end: string; notes: string[] };

type Props = {
  profile: ResumeProfile;
  roles: ResumeRole[];
  skills: ResumeSkillGroup[];
  projects: ResumeProject[];
  posts: ResumePost[];
  certifications: ResumeCert[];
  education: ResumeEducation[];
};

const FILTERS = ["AWS", "Terraform", "Kubernetes", "Docker", "GitHub Actions", "Observability", "Security", "Cost"] as const;

/** What else counts as a mention of each filter, so "EKS" lights up Kubernetes and AWS. */
const ALIASES: Record<string, string[]> = {
  aws: ["aws", "ec2", "ecs", "eks", "rds", "s3", "iam", "vpc", "lambda", "cloudfront", "cloudformation", "ecr", "fargate", "sso", "codebuild", "route 53", "cloudwatch"],
  terraform: ["terraform", "iac", "infrastructure as code", "clickops", "terragrunt", "provisioning"],
  kubernetes: ["kubernetes", "k8s", "eks", "helm", "kubectl", "karpenter", "argocd", "gitops"],
  docker: ["docker", "container", "multi-stage", "compose"],
  "github actions": ["github actions", "ci/cd", "workflow", "pipeline", "jenkins", "codebuild"],
  observability: ["observability", "prometheus", "grafana", "alert", "monitoring", "metrics", "sli", "slo", "on-call", "uptime", "99.9"],
  security: ["security", "auth0", "sso", "iam", "trivy", "scan", "devsecops", "secrets", "least privilege", "governance", "access"],
  cost: ["cost", "spend", "savings", "finops", "$", "rightsizing", "spot", "budget"],
};

const termsFor = (filter: string) => ALIASES[filter.toLowerCase()] ?? [filter.toLowerCase()];
const mentions = (text: string, filter: string) => {
  const lower = text.toLowerCase();
  return termsFor(filter).some((t) => lower.includes(t));
};

const LINK_ICONS = { LinkedIn: Linkedin, GitHub: Github, Website: Globe, Medium: PenLine } as const;
const SECTIONS = [
  { id: "ir-experience", label: "Experience" },
  { id: "ir-skills", label: "Skills" },
  { id: "ir-projects", label: "Case studies" },
  { id: "ir-writing", label: "Writing" },
  { id: "ir-certs", label: "Certifications" },
  { id: "ir-education", label: "Education" },
] as const;

/** The words that made a line match, inked with a highlighter stroke. */
function Highlight({ text, filters }: { text: string; filters: string[] }) {
  const terms = filters.flatMap(termsFor).filter((t) => t.length > 1);
  if (!terms.length) return <>{text}</>;
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${[...terms].sort((a, b) => b.length - a.length).map(esc).join("|")})`, "ig");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded-sm bg-transparent px-0.5 font-semibold text-ink shadow-[inset_0_-0.5em_0_rgb(var(--accent)/0.4)]">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** A section of the chapter: a numbered caption, a heading, and a match count while searching. */
function Section({ id, n, title, count, total, active, children }: { id: string; n: number; title: string; count: number; total: number; active: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-44">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3 border-b-2 border-frame pb-3">
        <div>
          <p className="comic-caption">Panel {String(n).padStart(2, "0")}</p>
          <h2 id={`${id}-h`} className="display mt-3 text-3xl sm:text-4xl">
            {title}
          </h2>
        </div>
        {active && (
          <span className={cn("border-2 border-frame px-2 py-0.5 font-mono text-[0.7rem] font-bold uppercase tracking-[0.1em]", count ? "bg-accent text-accent-ink" : "bg-paper text-ink-3")}>
            {count} / {total} match
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="speech inline-block text-sm text-ink-2">{children}</p>;
}

export default function InteractiveResume({ profile, roles, skills, projects, posts, certifications, education }: Props) {
  const [picked, setPicked] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [allProjects, setAllProjects] = useState(false);
  const [allPosts, setAllPosts] = useState(false);
  const [copied, setCopied] = useState(false);

  const filters = useMemo(() => (query.trim().length > 1 ? [...picked, query.trim()] : picked), [picked, query]);

  // The experience line follows the reader: a marker rides down it with the part of the page being
  // read, the line inks in behind it, and each role's dot fills once the marker reaches it.
  const timeline = useRef<HTMLOListElement>(null);
  const [reached, setReached] = useState(1);
  useEffect(() => {
    const ol = timeline.current;
    if (!ol) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const dots = [...ol.children].filter((c): c is HTMLLIElement => c.tagName === "LI").map((li) => li.offsetTop + 32);
      if (!dots.length) return;
      const y = Math.min(Math.max(window.innerHeight * 0.4 - ol.getBoundingClientRect().top, dots[0]), dots[dots.length - 1]);
      ol.style.setProperty("--tl-y", `${y}px`);
      setReached(dots.filter((d) => d <= y + 1).length);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    const grow = new ResizeObserver(queue);
    grow.observe(ol);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      grow.disconnect();
    };
  }, []);
  const active = filters.length > 0;
  // A thing matches when it mentions every active filter: picking two narrows, as a search should.
  const hit = (text: string) => filters.every((f) => mentions(text, f));

  const toggle = (f: string) => setPicked((cur) => (cur.some((x) => x.toLowerCase() === f.toLowerCase()) ? cur.filter((x) => x.toLowerCase() !== f.toLowerCase()) : [...cur, f]));
  const isPicked = (f: string) => picked.some((x) => x.toLowerCase() === f.toLowerCase());
  const clear = () => {
    setPicked([]);
    setQuery("");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      sfx("copy", document.activeElement);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  // what matches, per section
  const lines = roles.reduce((n, r) => n + r.bullets.length, 0);
  const lineHits = active ? roles.reduce((n, r) => n + r.bullets.filter(hit).length, 0) : lines;
  const allSkills = skills.flatMap((g) => g.skills);
  const skillHit = (s: { name: string; description: string }) => hit(`${s.name} ${s.description}`);
  const skillHits = active ? allSkills.filter(skillHit).length : allSkills.length;
  const projectList = active ? projects.filter((p) => hit([p.name, p.summary, p.category, p.metric ?? "", ...p.tags].join(" "))) : projects;
  const postList = active ? posts.filter((p) => hit([p.title, p.description, p.topic, ...p.tags].join(" "))) : posts;
  const certHit = (c: ResumeCert) => hit(`${c.name} ${c.organization} ${c.summary ?? ""}`);
  const certHits = active ? certifications.filter(certHit).length : certifications.length;
  const eduHit = (e: ResumeEducation) => hit(`${e.school} ${e.degree} ${e.notes.join(" ")}`);
  const eduHits = active ? education.filter(eduHit).length : education.length;
  const counts: Record<(typeof SECTIONS)[number]["id"], number> = {
    "ir-experience": lineHits,
    "ir-skills": skillHits,
    "ir-projects": projectList.length,
    "ir-writing": postList.length,
    "ir-certs": certHits,
    "ir-education": eduHits,
  };
  const everything = lineHits + skillHits + projectList.length + postList.length + certHits + eduHits;

  const shownProjects = active || allProjects ? projectList : projectList.slice(0, 6);
  const shownPosts = active || allPosts ? postList : postList.slice(0, 5);

  return (
    <div className="space-y-16">
      {/* ── the title page: who, how to reach, the numbers ── */}
      <header className="comic-panel relative overflow-hidden rounded-md bg-paper p-6 sm:p-10">
        <span aria-hidden className="screentone-fade pointer-events-none absolute -right-10 -top-10 size-64" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="comic-caption">Résumé</p>
            <h2 className="display mt-4 text-5xl sm:text-6xl">{profile.name}</h2>
            <p className="mt-2 text-lg font-semibold text-accent">{profile.title}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-ink-2">
              <MapPin aria-hidden className="size-4" /> {profile.location}
              <span aria-hidden className="mx-1.5">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2 rounded-full bg-ok" /> Open to DevOps, Platform and SRE roles
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:max-w-[22rem] lg:justify-end">
            <a href={profile.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn-accent">
              <CalendarDays aria-hidden className="size-4" /> Book a 15-min call
              <span className="sr-only"> (opens cal.com in a new tab)</span>
            </a>
            <Link href="/contact" className="btn-ghost">
              <Mail aria-hidden className="size-4" /> Write to me
            </Link>
          </div>
        </div>

        {/* contacts */}
        <ul className="relative mt-7 flex flex-wrap gap-2" aria-label="Contact">
          <li>
            <span className="chip !gap-0 !p-0">
              <a href={`mailto:${profile.email}`} className="inline-flex min-h-10 items-center gap-2 pl-4 pr-3 hover:text-accent">
                <Mail aria-hidden className="size-4" /> {profile.email}
              </a>
              <button type="button" onClick={copy} aria-label={copied ? "Email copied" : "Copy email address"} className="grid min-h-10 w-10 place-items-center border-l-2 border-frame hover:bg-accent hover:text-accent-ink">
                {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
              </button>
            </span>
          </li>
          {profile.links.map((l) => {
            const Icon = LINK_ICONS[l.label];
            return (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="chip group">
                  <Icon aria-hidden className="size-4" />
                  <span className="sr-only">{l.label}: </span>
                  {l.display}
                  <ArrowUpRight aria-hidden className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            );
          })}
        </ul>

        {/* summary */}
        <p className="relative mt-7 max-w-3xl text-[1.05rem] leading-relaxed">
          {active && hit(profile.summary) ? <Highlight text={profile.summary} filters={filters} /> : profile.summary}
        </p>

        {/* the numbers, as small panels */}
        <dl className="relative mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {profile.numbers.map((x) => (
            <div key={x.label} className="rounded-md border-2 border-frame bg-panel p-4 shadow-[3px_3px_0_rgb(var(--shade))]">
              <dt className="sr-only">{x.label}</dt>
              <dd>
                <span className="sfx block text-4xl [-webkit-text-stroke-width:1.5px] [text-shadow:3px_3px_0_rgb(var(--shade))]">{x.value}</span>
                <span className="mt-2 block text-xs leading-snug text-ink-2">{x.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {/* ── the search, pinned while you read ── */}
      <div className="sticky top-[4.5rem] z-30 -mx-1 sm:top-20">
        <div className="comic-panel glass-strong rounded-md p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="relative block lg:w-80 lg:shrink-0">
              <span className="sr-only">Search the résumé</span>
              <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search: EKS, cost, Auth0, 99.99…" className="field !pl-11" />
            </label>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by technology">
              {FILTERS.map((f) => (
                <button key={f} type="button" aria-pressed={isPicked(f)} onClick={() => toggle(f)} className="chip !min-h-8 !px-2.5 !text-xs">
                  {f}
                </button>
              ))}
              {picked
                .filter((p) => !FILTERS.some((f) => f.toLowerCase() === p.toLowerCase()))
                .map((p) => (
                  <button key={p} type="button" aria-pressed onClick={() => toggle(p)} className="chip !min-h-8 !px-2.5 !text-xs">
                    {p} <X aria-hidden className="size-3" />
                  </button>
                ))}
              {active && (
                <button type="button" onClick={clear} className="inline-flex min-h-8 items-center gap-1 px-2 text-xs font-bold uppercase tracking-[0.08em] text-accent hover:underline">
                  <X aria-hidden className="size-3.5" /> Clear
                </button>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p aria-live="polite" className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-2">
              {active ? (
                <>
                  <span className="font-bold text-accent">{everything}</span> hits for <span className="normal-case tracking-normal">“{filters.join(" + ")}”</span>
                </>
              ) : (
                <>Pick a technology, click a skill, or type anything.</>
              )}
            </p>
            <nav aria-label="Résumé sections">
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className={cn("link-underline inline-flex min-h-7 items-center", active && !counts[s.id] && "text-ink-3")}>
                      {s.label}
                      {active && <span className="ml-1 font-mono text-accent">{counts[s.id]}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </div>

      {/* ── experience ── */}
      <Section id="ir-experience" n={1} title="Experience" count={lineHits} total={lines} active={active}>
        <ol ref={timeline} className="relative space-y-10 border-l-2 border-frame pl-6 sm:ml-3 sm:pl-10">
          {/* the inked part of the line, and the marker riding it (positions set by the effect above) */}
          <span aria-hidden className="pointer-events-none absolute -left-[2px] top-0 w-[2px] bg-accent" style={{ height: "var(--tl-y, 32px)" }} />
          <span
            aria-hidden
            className="pointer-events-none absolute -left-[11px] z-10 size-5 rounded-full border-2 border-frame bg-accent shadow-[2px_2px_0_rgb(var(--shade))]"
            style={{ top: "calc(var(--tl-y, 32px) - 10px)" }}
          />
          {roles.map((r, i) => {
            const n = r.bullets.filter(hit).length;
            const quiet = active && n === 0;
            return (
              <li key={`${r.company}-${r.start}`} className={cn("relative transition-opacity duration-300", quiet && "opacity-60")}>
                <span aria-hidden className={cn("absolute -left-[33px] top-6 size-4 rounded-full border-2 border-frame bg-paper transition-[transform,background-color] duration-300 sm:-left-[49px]", (i < reached || (active && n > 0)) && "bg-accent", active && n > 0 && "scale-125")} />
                <article className="comic-panel relative rounded-md bg-paper p-5 pt-8 sm:p-7 sm:pt-9">
                  <p className="comic-caption absolute -top-3.5 left-5">
                    {r.start} – {r.end ?? "Present"}
                  </p>
                  {active && (
                    <span className={cn("absolute -top-3.5 right-5 border-2 border-frame px-2 py-0.5 font-mono text-[0.7rem] font-bold uppercase tracking-[0.1em]", n ? "bg-accent text-accent-ink" : "bg-paper text-ink-3")}>
                      {n}/{r.bullets.length}
                    </span>
                  )}
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                    <h3 className="display text-2xl sm:text-3xl">{r.title}</h3>
                    {r.duration && <p className="shrink-0 font-mono text-xs text-ink-2">{r.duration}</p>}
                  </div>
                  <p className="mt-1 font-semibold text-accent">
                    {r.href ? (
                      <a href={r.href} target="_blank" rel="noopener noreferrer" className="link-underline">
                        {r.company}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      r.company
                    )}
                  </p>
                  <ul className="mt-4 space-y-2.5 text-[0.95rem] leading-relaxed">
                    {r.bullets.map((b) => {
                      const on = active && hit(b);
                      return (
                        <li key={b} className={cn("border-l-[3px] pl-4 transition-[opacity,border-color] duration-300", on ? "border-accent text-ink" : "border-line text-ink-2", active && !on && !quiet && "opacity-45")}>
                          {on ? <Highlight text={b} filters={filters} /> : b}
                        </li>
                      );
                    })}
                  </ul>
                </article>
              </li>
            );
          })}
        </ol>
      </Section>

      {/* ── skills: click one to search for it ── */}
      <Section id="ir-skills" n={2} title="Skills" count={skillHits} total={allSkills.length} active={active}>
        <p className="-mt-3 mb-6 text-sm text-ink-2">Click a skill to see where it shows up.</p>
        <div className="grid gap-6 sm:grid-cols-2">
          {skills.map((g) => (
            <div key={g.name} className="comic-panel rounded-md bg-paper p-5">
              <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-ink-2">{g.name}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {g.skills.map((s) => {
                  const on = isPicked(s.name);
                  const lit = active && skillHit(s);
                  return (
                    <li key={s.name}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(s.name)}
                        title={s.description}
                        className={cn("chip !min-h-8 !px-2.5 !text-xs transition-opacity", lit && !on && "!border-accent !text-accent", active && !lit && !on && "opacity-40")}
                      >
                        {s.name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* ── case studies ── */}
      <Section id="ir-projects" n={3} title="Case studies" count={projectList.length} total={projects.length} active={active}>
        {shownProjects.length ? (
          <ul className="grid gap-6 md:grid-cols-2">
            {shownProjects.map((p) => (
              <li key={p.slug}>
                <Link href={`/projects/${p.slug}`} className="comic-panel-link group flex h-full flex-col rounded-md bg-paper p-5">
                  <span className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-3">{p.category}</span>
                  <span className="mt-2 text-lg font-semibold leading-snug group-hover:text-accent">{p.name}</span>
                  <span className="mt-2 text-sm leading-relaxed text-ink-2">{active ? <Highlight text={p.summary} filters={filters} /> : p.summary}</span>
                  {p.metric && <span className="mt-3 inline-block w-fit border-2 border-frame bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">{p.metric}</span>}
                  <span className="mt-auto flex flex-wrap gap-1.5 pt-4">
                    {p.tags.slice(0, 4).map((t) => (
                      <span key={t} className={cn("tag", active && hit(t) && "!border-accent !text-accent")}>
                        {t}
                      </span>
                    ))}
                  </span>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold">
                    Read the case study <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No case study on that one yet. Try another word, or ask me about it.</Empty>
        )}
        {!active && projects.length > 6 && (
          <button type="button" onClick={() => setAllProjects((v) => !v)} aria-expanded={allProjects} className="cta-link mt-8">
            {allProjects ? "Show fewer" : `Show all ${projects.length} case studies`}
          </button>
        )}
      </Section>

      {/* ── writing ── */}
      <Section id="ir-writing" n={4} title="Writing" count={postList.length} total={posts.length} active={active}>
        {shownPosts.length ? (
          <ul className="divide-y-2 divide-frame border-y-2 border-frame">
            {shownPosts.map((p) => {
              const inner = (
                <>
                  <span className="flex flex-wrap items-center gap-x-2 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-3">
                    {p.date} · {p.topic} · {p.source}
                  </span>
                  <span className="mt-1.5 flex items-start justify-between gap-4">
                    <span className="text-lg font-semibold leading-snug group-hover:text-accent">{active ? <Highlight text={p.title} filters={filters} /> : p.title}</span>
                    {p.external ? <ArrowUpRight aria-hidden className="mt-1 size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /> : <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 transition-transform group-hover:translate-x-1" />}
                  </span>
                </>
              );
              return (
                <li key={p.title}>
                  {p.external ? (
                    <a href={p.href} target="_blank" rel="noopener noreferrer" className="group block py-4 transition-[padding] hover:pl-2">
                      {inner}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    <Link href={p.href} className="group block py-4 transition-[padding] hover:pl-2">
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>Nothing written on that yet.</Empty>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          {!active && posts.length > 5 && (
            <button type="button" onClick={() => setAllPosts((v) => !v)} aria-expanded={allPosts} className="cta-link">
              {allPosts ? "Show fewer" : `Show all ${posts.length} articles`}
            </button>
          )}
          <Link href="/blog" className="cta-link">
            Go to the blog <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </Section>

      {/* ── certifications ── */}
      <Section id="ir-certs" n={5} title="Certifications" count={certHits} total={certifications.length} active={active}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {certifications.map((c) => {
            const dim = active && !certHit(c);
            return (
              <li
                key={c.name}
                className={cn(
                  "rounded-md border-2 border-frame bg-paper p-4 shadow-[3px_3px_0_rgb(var(--shade))] transition-opacity",
                  // the AWS one leads: a full-width panel with an accent shadow
                  c.featured && "sm:col-span-2 border-[3px] p-5 shadow-[5px_5px_0_rgb(var(--accent))]",
                  dim && "opacity-40",
                )}
              >
                <p className="flex items-start gap-2.5">
                  <Award aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
                  <span>
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-accent">
                        {active ? <Highlight text={c.name} filters={filters} /> : c.name}
                        <span className="sr-only"> (credential, opens in a new tab)</span>
                      </a>
                    ) : (
                      <span className="font-semibold">{c.name}</span>
                    )}
                    <span className="mt-0.5 block text-sm text-ink-2">
                      {c.organization} · {c.date}
                    </span>
                    {c.featured && c.summary && <span className="mt-2 block text-sm text-ink-2">{c.summary}</span>}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      </Section>

      {/* ── education ── */}
      <Section id="ir-education" n={6} title="Education" count={eduHits} total={education.length} active={active}>
        <ul className="space-y-4">
          {education.map((e) => (
            <li key={e.degree} className={cn("comic-panel rounded-md bg-paper p-5 transition-opacity", active && !eduHit(e) && "opacity-40")}>
              <p className="flex items-start gap-2.5">
                <GraduationCap aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
                <span>
                  <span className="block font-semibold">{e.degree}</span>
                  <span className="block text-sm text-ink-2">
                    {e.href ? (
                      <a href={e.href} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
                        {e.school}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      e.school
                    )}{" "}
                    · {e.start} – {e.end}
                  </span>
                  <span className="mt-2 block text-sm text-ink-2">{e.notes.join(" · ")}</span>
                </span>
              </p>
            </li>
          ))}
        </ul>
      </Section>

      {/* ── the closing panel ── */}
      <aside aria-label="Next step" className="halftone relative overflow-hidden rounded-md border-2 border-[#15171a] bg-flood p-7 text-flood-ink shadow-[6px_6px_0_rgb(var(--shade))] sm:p-10">
        <span aria-hidden className="sfx pointer-events-none absolute right-6 top-4 hidden rotate-[-8deg] text-6xl sm:block">
          Hired?
        </span>
        <p className="comic-caption comic-caption-light">To be continued…</p>
        <p className="display mt-4 max-w-xl text-3xl sm:text-4xl">If this reads like the engineer you need, let&rsquo;s talk.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href={profile.bookingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#15171a] bg-[#fcd34d] px-5 text-sm font-bold text-[#15171a] shadow-[4px_4px_0_#15171a] transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#15171a]">
            <CalendarDays aria-hidden className="size-4" /> Book a 15-min call
            <span className="sr-only"> (opens cal.com in a new tab)</span>
          </a>
          <Link href="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#15171a] bg-[#fdf8ee] px-5 text-sm font-bold text-[#15171a] shadow-[4px_4px_0_#15171a] transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#15171a]">
            <Mail aria-hidden className="size-4" /> Send a letter
          </Link>
          <a href="/resume.pdf" download className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#15171a] bg-[#fdf8ee] px-5 text-sm font-bold text-[#15171a] shadow-[4px_4px_0_#15171a] transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#15171a]">
            <Download aria-hidden className="size-4" /> Résumé PDF
          </a>
        </div>
      </aside>
    </div>
  );
}
