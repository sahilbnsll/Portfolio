import Link from "next/link";
import { Box, GitPullRequestArrow, ScanSearch, ShieldAlert } from "lucide-react";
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
import StatsOverview from "@/components/StatsOverview";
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
import { HashScroll, HeroAge, Reveal, TerminalIsland, ViewSwitch, Wave } from "./islands";

/**
 * The home page, server-rendered (Phase 4, P1-5). Copy, layout, recent posts and the
 * engineering philosophy are plain server HTML that never hydrates; interactive parts are
 * client islands (hero cards, map, segmented sections, walkthrough, terminal, …) and the
 * section arrival motion is a thin client wrapper (`Reveal`). Only the two recent posts
 * reach the page, not the whole blog index.
 */

type BlogPost = { title: string; date: string; comingSoon?: boolean; href?: string; external?: boolean };
const RECENT_POSTS = ((blogData.posts ?? []) as BlogPost[]).slice(0, 2);

const PHILOSOPHY = [
  { title: "Stateless by Default", body: "Push state to databases, caches, object stores. Compute is cheap; state is a liability.", Icon: Box },
  { title: "Design for Failure", body: "Retries, circuit breakers, graceful degradation. If it can't survive a node down at 3 AM, it's not prod-ready.", Icon: ShieldAlert },
  { title: "Observability > Monitoring", body: "Monitoring says it's broken. Observability says why. Structured logs, traces, SLI-driven alerts.", Icon: ScanSearch },
  { title: "IaC or It Didn't Happen", body: "Not in version control? Doesn't exist. Terraform for infra, Actions for pipelines, PRs for changes.", Icon: GitPullRequestArrow },
] as const;

const CURRENT_STACK = ["AWS", "Terraform", "Kubernetes", "GitHub Actions", "Prometheus"];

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

          <div className="animate-fade-in-up-d1 relative z-10 flex w-full max-w-2xl flex-col items-center text-center opacity-0 md:max-w-[32rem] md:items-start md:text-left">
            <div className="mb-3 flex flex-col items-center gap-2 sm:items-start">
              <h1 className="title text-balance text-[clamp(1.9rem,5.5vw,3rem)] leading-[1.08] sm:text-4xl lg:text-5xl">
                <CharacterReveal text="hi, sahil here. " delay={0.1} />
                <Wave />
              </h1>
              <div className="mt-2 flex items-center justify-center sm:justify-start">
                <AvailableForWorkBadge />
              </div>
            </div>

            <p className="mt-1.5 text-sm font-medium text-muted-foreground sm:text-base">
              <HeroAge />
              yo DevOps engineer from India 🇮🇳
            </p>

            <p className="mt-3.5 max-w-xl text-balance text-sm leading-7 text-muted-foreground sm:mt-4 sm:text-base sm:leading-relaxed">
              {homeContent.introduction.description}
            </p>

            {/* Status + secondary CTA card */}
            <div className="mt-3 max-w-xl overflow-hidden rounded-xl border border-border/50 bg-card/70">
              <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 sm:px-4">
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="inline-flex size-2.5 rounded-full bg-primary" />
                  <span className="text-xs font-semibold text-accent-text">Open to work</span>
                  <span aria-hidden="true" className="mx-1.5 h-3 w-px bg-border/60" />
                  <span className="text-xs text-muted-foreground">DevOps / Platform / SRE</span>
                </div>
                <a
                  href="https://cal.com/sahilbansal/quick-chat-with-sahil"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground transition-[background-color] duration-quick ease-enter hover:bg-secondary"
                >
                  Book a call →
                </a>
              </div>
              <div aria-hidden="true" className="mx-3.5 h-px bg-border/30 sm:mx-4" />
              <div className="px-3.5 py-2.5 sm:px-4">
                <p className="font-mono text-micro tracking-widest text-muted-foreground/70">$ current-stack</p>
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
              <a href="/Sahil_Bansal_Resume.pdf" download="Sahil_Bansal_Resume.pdf" className={buttonVariants({ className: "group" })}>
                <Icon name="download" size={16} className="transition-transform duration-standard ease-enter group-hover:scale-110" />
                <span className="font-semibold">Download Resume</span>
              </a>
              <ProfileLinks />
            </div>
          </div>
        </section>

        <Reveal as="div" id="stack" className="scroll-mt-28">
          <SkillsSection />
        </Reveal>

        <Reveal id="about" className="scroll-mt-28 space-y-6 sm:space-y-8">
          <AboutMe />
          <StatsOverview />
        </Reveal>

        <Reveal id="experience" className="scroll-mt-28">
          <Experience />
        </Reveal>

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

        <Reveal id="skills" className="scroll-mt-28 space-y-6 sm:space-y-8">
          <CoreSkillsExpertiseSection />
        </Reveal>

        <Reveal as="div" id="graph" className="scroll-mt-28">
          <SkillsExplorer />
        </Reveal>

        <Reveal as="div" id="testimonials" className="scroll-mt-28">
          <TestimonialsSection />
        </Reveal>

        <Reveal as="div" id="certifications" className="scroll-mt-28">
          <CertificationsSection />
        </Reveal>

        {/* Always present: if GitHub did not answer, the section says so instead of vanishing. */}
        <Reveal id="github" className="scroll-mt-28">
          <GitHubActivitySection />
        </Reveal>

        {RECENT_POSTS.length > 0 && (
          <Reveal id="posts" className="scroll-mt-28">
            <SectionHeader title="recent posts" />
            <ul className="mt-4 flex flex-col">
              {RECENT_POSTS.map((post) => (
                <li key={post.title} className="flex items-baseline justify-between gap-4 border-b border-border/30 py-3 last:border-0">
                  <span className="text-sm font-medium text-foreground">
                    {post.href && !post.comingSoon ? (
                      isExternalBlogPost(post) ? (
                        <a href={post.href} target="_blank" rel="noreferrer" className="hover:text-primary hover:underline">
                          {post.title}
                        </a>
                      ) : (
                        <Link href={post.href} className="hover:text-primary hover:underline">
                          {post.title}
                        </Link>
                      )
                    ) : (
                      post.title
                    )}
                    {post.comingSoon && (
                      <span className="ml-2 inline-block rounded bg-muted px-1.5 py-0.5 text-micro font-normal text-muted-foreground">soon</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(post.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/blog" className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline">
              All posts →
            </Link>
          </Reveal>
        )}

        <Reveal id="philosophy" className="scroll-mt-28">
          <SectionHeader title="engineering philosophy" description="Defaults I reach for until the problem demands otherwise." />
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {PHILOSOPHY.map((p) => (
              <div key={p.title} className="flex gap-3 rounded-lg border border-border/50 bg-card/40 p-3.5">
                <p.Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <h3 className="text-small font-bold text-foreground">{p.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Reveal>

        <section id="terminal" className="scroll-mt-28 space-y-4">
          <SectionHeader
            title="explore by terminal"
            description={
              <>
                Prefer a prompt? Try <code className={CODE}>help</code>, <code className={CODE}>whoami</code> or{" "}
                <code className={CODE}>route argocd</code>.
              </>
            }
          />
          <div className="relative rounded-2xl border border-border/40 bg-card/50 p-3 pb-4 sm:p-6">
            <TerminalIsland />
          </div>
        </section>
      </article>
      </ContributionsProvider>
    </ViewSwitch>
  );
}
