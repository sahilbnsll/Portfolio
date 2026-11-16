import Link from "next/link";
import AboutMe from "@/components/AboutMe";
import AvailableForWorkBadge from "@/components/AvailableForWorkBadge";
import CertificationsSection from "@/components/CertificationsSection";
import CharacterReveal from "@/components/CharacterReveal";
import CoreSkillsExpertiseSection from "@/components/CoreSkillsExpertiseSection";
import Experience from "@/components/Experience";
import GitHubActivitySection from "@/components/GitHubActivitySection";
import HeroMap from "@/components/HeroMap";
import ProfileLinks from "@/components/ProfileLinks";
import Projects from "@/components/Projects";
import SkillsExplorer from "@/components/SkillsExplorer";
import SkillsSection from "@/components/SkillsSection";
import SwipeCards from "@/components/SwipeCards";
import SystemWalkthrough from "@/components/SystemWalkthrough";
import TestimonialsSection from "@/components/TestimonialsSection";
import { buttonVariants } from "@/components/ui/Button";
import { Icon } from "@/components/ui/icon";
import { SectionHeader } from "@/components/ui/section-header";
import blogData from "@/data/blog.json";
import homeContent from "@/data/home.json";
import { isExternalBlogPost } from "@/lib/blog-utils";
import { CARD_PROJECTS } from "@/lib/projects";
import type { GitHubContributions } from "@/lib/github-contributions";
import { ContributionsProvider } from "@/contexts/ContributionsContext";
import PhilosophyBento from "@/components/philosophy/PhilosophyBento";
import TerminalLauncher from "@/components/terminal/TerminalLauncher";
import InfraHub from "@/components/three/scenes/InfraHub";
import { HashScroll, HeroAge, Reveal, ViewSwitch, Wave } from "./islands";
import { ChapterGroup } from "./Story";

/**
 * The home page, server-rendered (Phase 4, P1-5). Copy, layout and recent posts
 * are plain server HTML that never hydrates (the engineering philosophy cards are server HTML too,
 * with a small client island that only plays their pictures); interactive parts are
 * client islands (hero cards, map, segmented sections, walkthrough, terminal, …) and the
 * section arrival motion is a thin client wrapper (`Reveal`). Only the two recent posts
 * reach the page, not the whole blog index.
 */

type BlogPost = { title: string; date: string; description?: string; topic?: string; readingTime?: number; comingSoon?: boolean; href?: string; external?: boolean };
const RECENT_POSTS = ((blogData.posts ?? []) as BlogPost[]).slice(0, 3);

const CURRENT_STACK = ["AWS", "Terraform", "Kubernetes", "GitHub Actions", "Prometheus"];

/** Three proof numbers under the introduction, read like an instrument panel. */
const HERO_METRICS = [
  { value: "40%", label: "AWS spend cut" },
  { value: "99.99%", label: "Ingress uptime" },
  { value: "15→6m", label: "Deploy time" },
];

const CODE = "rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground";

export default function HomePage({ contributions }: { contributions: GitHubContributions | null }) {
  return (
    <ViewSwitch>
      <ContributionsProvider value={contributions}>
      <HashScroll />
      <article className="mt-4 flex flex-col gap-10 pb-14 sm:mt-6 sm:gap-12 sm:pb-16">
        {/* Location map banner: static picture first, live map once the page is idle */}
        <HeroMap />

        <section
          id="top"
          className="relative -mt-6 flex flex-col items-center gap-8 sm:-mt-8 md:flex-row-reverse md:items-start md:justify-between md:gap-12"
        >
          <div className="animate-fade-in-up relative z-10 mx-auto w-full max-w-[220px] self-center sm:max-w-[240px] md:mx-0 md:w-auto md:max-w-none md:pt-4">
            <SwipeCards className="mx-auto md:mr-2 lg:mr-8" />
          </div>

          <div className="hero-cascade animate-fade-in-up-d1 relative z-10 flex w-full max-w-2xl flex-col items-center text-center opacity-0 md:max-w-[36rem] md:items-start md:text-left">
            {/* Telemetry line: where and what, set like an instrument readout. */}
            <p className="mb-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-micro uppercase tracking-widest text-muted-foreground md:justify-start">
              <span className="inline-flex items-center gap-1.5 text-accent-text">
                <span aria-hidden="true" className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                </span>
                Online
              </span>
              <span aria-hidden="true" className="h-3 w-px bg-border" />
              <span>Gurugram, IN · 28.46°N 77.03°E</span>
              <span aria-hidden="true" className="hidden h-3 w-px bg-border sm:block" />
              <span className="hidden sm:inline">DevOps / Platform / SRE</span>
            </p>
            <div className="mb-3 flex flex-col items-center gap-2 sm:items-start">
              <h1 className="title text-balance font-serif text-[clamp(2.6rem,9vw,4.75rem)] leading-[0.95]">
                <CharacterReveal text="hi, sahil here. " delay={0.1} />
                <Wave />
                {/* The full name and role, for screen readers and search engines; the greeting stays as drawn. */}
                <span className="sr-only">Sahil Bansal, DevOps, Cloud and Infrastructure Engineer</span>
              </h1>
              <div className="mt-2 flex items-center justify-center sm:justify-start">
                <AvailableForWorkBadge />
              </div>
            </div>

            <p className="mt-1.5 text-sm font-medium text-muted-foreground sm:text-base">
              <HeroAge />
              yo DevOps, cloud &amp; infrastructure engineer from India 🇮🇳
            </p>

            <p className="mt-3.5 max-w-xl text-balance text-sm leading-7 text-muted-foreground sm:mt-4 sm:text-base sm:leading-relaxed">
              {homeContent.introduction.description}
            </p>

            <dl className="mt-5 grid w-full max-w-xl grid-cols-3 border-y border-border/70">
              {HERO_METRICS.map((m, i) => (
                <div key={m.label} className={`flex flex-col items-center gap-1 py-3 md:items-start ${i ? "border-l border-border/70 md:pl-4" : ""}`}>
                  <dt className="order-2 font-mono text-micro uppercase tracking-widest text-muted-foreground">{m.label}</dt>
                  <dd className="order-1 font-serif text-2xl leading-none text-foreground sm:text-3xl">{m.value}</dd>
                </div>
              ))}
            </dl>

            {/* What I run today */}
            <div className="mt-4 w-full max-w-xl overflow-hidden rounded-xl border border-border/50 bg-card/70">
              <div className="px-3.5 py-2.5 sm:px-4">
                <p className="font-mono text-micro tracking-widest text-muted-foreground">$ current-stack</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {CURRENT_STACK.map((t) => (
                    <span key={t} className="rounded-md border border-border/50 bg-muted/30 px-2 py-0.5 font-mono text-micro text-foreground/70">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-6 sm:gap-4 md:justify-start">
              {/* The one filled call to action. A link styled as a button (no <button> inside <a>). */}
              <a href="/Sahil_Bansal_Resume.pdf" download="Sahil_Bansal_Resume.pdf" data-magnetic className={buttonVariants({ className: "group" })}>
                <Icon name="download" size={16} className="transition-transform duration-standard ease-enter group-hover:scale-110" />
                <span className="font-semibold">Download Resume</span>
              </a>
              <a
                data-magnetic
                href="https://cal.com/sahilbansal/quick-chat-with-sahil"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", className: "font-semibold" })}
              >
                Book a call →
              </a>
              <ProfileLinks />
            </div>
          </div>
        </section>

        <ChapterGroup n={1}>
          <Reveal as="div" id="stack" className="scroll-mt-28">
            <SkillsSection />
          </Reveal>

          <Reveal id="about" className="scroll-mt-28">
            <AboutMe />
          </Reveal>
        </ChapterGroup>

        <ChapterGroup n={2}>
          <Reveal id="experience" className="scroll-mt-28">
            <Experience />
          </Reveal>
        </ChapterGroup>

        <ChapterGroup n={3}>
          <Reveal id="projects" className="scroll-mt-28">
            <div className="flex flex-col gap-4">
              <SectionHeader title="featured projects" description="Infra and automation work I ship." />
              <Projects projects={CARD_PROJECTS.slice(0, 2)} showFilters={false} compact />
              <Link href="/projects" className="inline-flex w-fit text-sm font-semibold text-primary hover:underline">
                More projects →
              </Link>
            </div>
          </Reveal>

          <Reveal id="architecture" className="scroll-mt-28">
            <div className="flex flex-col gap-5">
              <SectionHeader
                title="cloud architecture & systems"
                description="How the multi-tenant merchant platform handles a request, and how a change gets to production safely."
                action={
                  <Link
                    href="/projects/merchant-platform"
                    className="inline-flex items-center gap-1 text-sm font-medium text-accent-text underline-offset-4 hover:underline"
                  >
                    Read the case study
                    <span aria-hidden="true">→</span>
                  </Link>
                }
              />
              <SystemWalkthrough />
            </div>
          </Reveal>
        </ChapterGroup>

        <ChapterGroup n={4}>
          <Reveal id="ship" className="scroll-mt-28 space-y-5">
            <div>
              <h2 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl">ship a change.</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Every change is tested, scanned, planned, synced by GitOps and proven on a canary before users see it, in about six
                minutes. Ship one and watch it go, or ship a bad one and watch the system catch it and roll itself back.
              </p>
            </div>
            <InfraHub />
          </Reveal>

          <Reveal id="skills" className="scroll-mt-28 space-y-6 sm:space-y-8">
            <CoreSkillsExpertiseSection />
          </Reveal>

          <Reveal as="div" id="graph" className="scroll-mt-28">
            <SkillsExplorer />
          </Reveal>

          <Reveal id="philosophy" className="scroll-mt-28">
            <SectionHeader title="engineering philosophy" description="Defaults I reach for until the problem demands otherwise." />
            <PhilosophyBento />
          </Reveal>
        </ChapterGroup>

        <ChapterGroup n={5}>
          <Reveal as="div" id="testimonials" className="scroll-mt-28">
            <TestimonialsSection />
          </Reveal>

          <Reveal as="div" id="certifications" className="scroll-mt-28">
            <CertificationsSection />
          </Reveal>
        </ChapterGroup>

        <ChapterGroup n={6}>
          {/* Always present: if GitHub did not answer, the section says so instead of vanishing. */}
          <Reveal id="github" className="scroll-mt-28">
            <GitHubActivitySection />
          </Reveal>

          {RECENT_POSTS.length > 0 && (
            <Reveal id="posts" className="scroll-mt-28">
              <SectionHeader
                title="recent posts"
                description="Notes from production: what broke, what held, and what I would do again."
                action={
                  <Link href="/blog" className="touch-target inline-flex items-center gap-1 text-sm font-semibold text-accent-text hover:underline">
                    All posts <Icon name="arrow_forward" size={16} />
                  </Link>
                }
              />
              {/* Each post is one row: big title, its summary, a data line; the whole row is the link. */}
              <ul className="mt-6 flex flex-col border-t border-border/70">
                {RECENT_POSTS.map((post) => {
                  const live = post.href && !post.comingSoon;
                  const external = live && isExternalBlogPost(post);
                  const title = (
                    <>
                      {post.title}
                      {post.comingSoon && (
                        <span className="ml-2 inline-block rounded-full bg-muted px-2 py-0.5 align-middle text-micro font-medium text-muted-foreground">
                          soon
                        </span>
                      )}
                    </>
                  );
                  return (
                    <li key={post.title} className="group relative border-b border-border/70">
                      <div className="flex items-start gap-4 py-5 transition-[padding] duration-standard ease-enter sm:gap-6 sm:group-hover:pl-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif text-xl leading-snug text-foreground transition-colors group-hover:text-accent-text sm:text-2xl">
                            {live ? (
                              external ? (
                                <a href={post.href} target="_blank" rel="noreferrer" className="after:absolute after:inset-0 focus-visible:outline-none">
                                  {title}
                                </a>
                              ) : (
                                <Link href={post.href!} className="after:absolute after:inset-0 focus-visible:outline-none">
                                  {title}
                                </Link>
                              )
                            ) : (
                              title
                            )}
                          </h3>
                          {post.description && <p className="mt-1.5 line-clamp-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{post.description}</p>}
                          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-micro uppercase tracking-[0.12em] text-ink-3">
                            <time dateTime={post.date}>
                              {new Date(post.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            </time>
                            {post.readingTime ? <span>{post.readingTime} min read</span> : null}
                            {post.topic ? <span className="text-accent-text">{post.topic}</span> : null}
                          </p>
                        </div>
                        <Icon
                          name={external ? "arrow_outward" : "arrow_forward"}
                          size={22}
                          className="mt-1 shrink-0 text-muted-foreground transition-[transform,color] duration-standard ease-enter group-hover:translate-x-1 group-hover:text-accent-text"
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          )}
        </ChapterGroup>

        <ChapterGroup n={7}>
          <section id="terminal" className="scroll-mt-28 space-y-4">
            <SectionHeader
              title="explore by terminal"
              description={
                <>
                  Prefer a prompt? Open the terminal and try <code className={CODE}>help</code>, <code className={CODE}>whoami</code> or{" "}
                  <code className={CODE}>route argocd</code>.
                </>
              }
            />
            <TerminalLauncher />
          </section>
        </ChapterGroup>
      </article>
      </ContributionsProvider>
    </ViewSwitch>
  );
}
