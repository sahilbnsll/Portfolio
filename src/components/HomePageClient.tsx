"use client";

import Link from "next/link";
import Experience from "@/components/Experience";
import { EASE } from "@/lib/motion";
import AboutMe from "@/components/AboutMe";
import ProfileLinks from "@/components/ProfileLinks";
import SwipeCards from "@/components/SwipeCards";
import SkillsSection from "@/components/SkillsSection";
import CertificationsSection from "@/components/CertificationsSection";
import AvailableForWorkBadge from "@/components/AvailableForWorkBadge";
import TestimonialsSection from "@/components/TestimonialsSection";
import SkillsExplorer from "@/components/SkillsExplorer";
import CharacterReveal from "@/components/CharacterReveal";
import AnimatedNumber from "@/components/AnimatedNumber";
import InteractiveTerminal from "@/components/InteractiveTerminal";
import Projects from "@/components/Projects";
import StatsOverview from "@/components/StatsOverview";
import CoreSkillsExpertiseSection from "@/components/CoreSkillsExpertiseSection";
import InteractiveResume from "@/components/InteractiveResume";
import SystemWalkthrough from "@/components/SystemWalkthrough";
import GitHubActivitySection from "@/components/GitHubActivitySection";
import { Button } from "@/components/ui/Button";
import dynamic from "next/dynamic";

const LocationMap = dynamic(
  () => import("@/components/ui/expand-map").then((mod) => mod.LocationMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-48 sm:h-56 md:h-60 w-full animate-pulse rounded-2xl border border-border/60 bg-muted/20" />
    ),
  }
);
import {
  FileDown,
  Box,
  ShieldAlert,
  ScanSearch,
  GitPullRequestArrow,
} from "lucide-react";
import { motion } from "framer-motion";
import { useViewMode } from "@/contexts/ViewModeContext";
import homeContent from "@/data/home.json";
import blogData from "@/data/blog.json";
import { useEffect, useState } from "react";
import { isExternalBlogPost } from "@/lib/blog-utils";
import type { GitHubContributions } from "@/lib/github-contributions";

const SAHIL_BIRTH_DATE = new Date(2002, 7, 24);

// Sections arrive once as they scroll in: a short rise on the shared ease (src/lib/motion.ts).
const sectionAnim = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" as const },
  transition: { duration: 0.4, ease: EASE },
};

type BlogPost = {
  title: string;
  description?: string;
  date: string;
  comingSoon?: boolean;
  href?: string;
  external?: boolean;
};

const blogPosts = (blogData.posts ?? []) as BlogPost[];

export default function HomePageClient({
  contributions,
}: {
  contributions: GitHubContributions | null;
}) {
  const [currentAge, setCurrentAge] = useState<number | null>(null);
  const { isRecruiter } = useViewMode();

  useEffect(() => {
    const today = new Date();
    let age = today.getFullYear() - SAHIL_BIRTH_DATE.getFullYear();
    const hasHadBirthdayThisYear =
      today.getMonth() > SAHIL_BIRTH_DATE.getMonth() ||
      (today.getMonth() === SAHIL_BIRTH_DATE.getMonth() &&
        today.getDate() >= SAHIL_BIRTH_DATE.getDate());
    if (!hasHadBirthdayThisYear) age--;
    setCurrentAge(age);
  }, []);

  // Handle direct navigation to hash anchors (e.g. /#architecture, /#experience, /#skills)
  useEffect(() => {
    const scrollToHash = () => {
      if (typeof window !== "undefined" && window.location.hash) {
        const hash = window.location.hash.replace("#", "");
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    };

    const timer = setTimeout(scrollToHash, 300);
    window.addEventListener("hashchange", scrollToHash);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, []);

  if (isRecruiter) {
    return (
      <div className="pb-16 pt-8">
        <header className="mb-8">
          <div className="mb-2 font-mono text-[11px] tracking-widest text-emerald-500">
            $ cat ~/resume.yaml | grep -i &quot;impact&quot;
          </div>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">
            Interactive Resume
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Click a technology to highlight matching experience.
          </p>
        </header>
        <InteractiveResume />
      </div>
    );
  }

  return (
    <article className="mt-4 flex flex-col gap-10 pb-14 sm:mt-6 sm:gap-12 sm:pb-16">
      {/* Location Map Banner at Hero Top */}
      <div className="w-full">
        <LocationMap />
      </div>

      <section
        id="top"
        className="relative -mt-6 sm:-mt-8 flex flex-col items-center gap-8 md:flex-row-reverse md:items-start md:justify-between md:gap-12"
      >
        <div className="animate-fade-in-up relative z-10 mx-auto w-full max-w-[220px] self-center sm:max-w-[240px] md:mx-0 md:w-auto md:max-w-none md:pt-4">
          <SwipeCards className="mx-auto md:mr-2 lg:mr-8" />
        </div>

        <div className="animate-fade-in-up-d1 relative z-10 flex w-full max-w-2xl flex-col items-center text-center opacity-0 md:max-w-[32rem] md:items-start md:text-left">
          <div className="mb-3 flex flex-col items-center gap-2 sm:items-start">
            <h1 className="title text-balance text-[2.4rem] leading-[1] sm:text-4xl lg:text-5xl">
              <CharacterReveal text="hi, sahil here. " delay={0.1} />
              <motion.span
                className="ml-2 inline-block origin-[70%_70%] cursor-pointer"
                initial={{ rotate: 0 }}
                animate={{ rotate: [0, 14, -8, 14, -4, 10, 0, 0] }}
                transition={{
                  duration: 2,
                  ease: "easeInOut",
                  times: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1],
                  delay: 0.5,
                }}
                whileHover={{
                  rotate: [0, 14, -8, 14, -4, 10, 0],
                  transition: {
                    duration: 2,
                    ease: "easeInOut",
                    times: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1],
                  },
                }}
              >
                👋
              </motion.span>
            </h1>

            <div className="mt-2 flex items-center justify-center sm:justify-start">
              <AvailableForWorkBadge />
            </div>
          </div>

          <p className="mt-1.5 text-sm font-medium text-muted-foreground sm:text-base">
            {currentAge !== null && <AnimatedNumber target={currentAge} />}
            yo DevOps engineer from India 🇮🇳
          </p>

          <p className="mt-3.5 max-w-xl text-balance text-sm leading-7 text-muted-foreground sm:mt-4 sm:text-base sm:leading-relaxed">
            {homeContent.introduction.description}
          </p>

          {/* ── Status + CTA card ── */}
          <div className="mt-3 max-w-xl overflow-hidden rounded-xl border border-border/50 bg-card/70">
            {/* top row: status + stack */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 sm:px-4">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
                </span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Open to work
                </span>
                <span className="mx-1.5 h-3 w-px bg-border/60" />
                <span className="text-xs text-muted-foreground">
                  DevOps / Platform / SRE
                </span>
              </div>
              <a
                href="https://cal.com/sahilbansal/quick-chat-with-sahil"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
              >
                Book a call →
              </a>
            </div>
            {/* divider */}
            <div className="mx-3.5 h-px bg-border/30 sm:mx-4" />
            {/* bottom row: current stack */}
            <div className="px-3.5 py-2.5 sm:px-4">
              <p className="font-mono text-[10px] tracking-widest text-muted-foreground/70">
                $ current-stack
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {["AWS", "Terraform", "Kubernetes", "GitHub Actions", "Prometheus"].map((t) => (
                  <span
                    key={t}
                    className="rounded-md border border-border/50 bg-muted/30 px-2 py-0.5 font-mono text-[10px] text-foreground/70"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <section className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-6 sm:gap-4 md:justify-start">
            <a
              href="/Sahil_Bansal_Resume.pdf"
              download="Sahil_Bansal_Resume.pdf"
            >
              <Button className="group relative overflow-hidden transition-all duration-300 hover:shadow-lg">
                <FileDown className="mr-2 size-4 transition-transform duration-300 group-hover:scale-110" />
                <span className="font-semibold">Download Resume</span>
              </Button>
            </a>
            <ProfileLinks contributions={contributions} />
          </section>
        </div>
      </section>

      <motion.div {...sectionAnim} id="stack" className="scroll-mt-28">
        <SkillsSection />
      </motion.div>

      <motion.section
        {...sectionAnim}
        id="about"
        className="scroll-mt-28 space-y-6 sm:space-y-8"
      >
        <AboutMe />
        <StatsOverview />
      </motion.section>

      <motion.section {...sectionAnim} id="experience" className="scroll-mt-28">
        <Experience />
      </motion.section>

      <motion.section
        {...sectionAnim}
        id="projects"
        className="scroll-mt-28"
      >
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="title text-2xl sm:text-3xl">featured projects</h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Infra and automation work I ship.
            </p>
          </div>
          <Projects limit={2} showFilters={false} compact />
          <Link
            href="/projects"
            className="inline-flex w-fit text-sm font-semibold text-primary hover:underline"
          >
            More projects →
          </Link>
        </div>
      </motion.section>

      <motion.section
        {...sectionAnim}
        id="architecture"
        className="scroll-mt-28"
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="title text-2xl sm:text-3xl">cloud architecture & systems</h2>
              <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                How the multi-tenant merchant platform handles a request, and how a change gets to production safely.
              </p>
            </div>
            <Link
              href="/projects/merchant-platform"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-accent-text underline-offset-4 hover:underline"
            >
              Read the case study
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <SystemWalkthrough />
        </div>
      </motion.section>

      <motion.section
        {...sectionAnim}
        id="skills"
        className="scroll-mt-28 space-y-6 sm:space-y-8"
      >
        <CoreSkillsExpertiseSection />
      </motion.section>

      <motion.div {...sectionAnim} id="graph" className="scroll-mt-28">
        <SkillsExplorer />
      </motion.div>

      <motion.div {...sectionAnim} id="testimonials" className="scroll-mt-28">
        <TestimonialsSection />
      </motion.div>

      <motion.div {...sectionAnim} id="certifications" className="scroll-mt-28">
        <CertificationsSection />
      </motion.div>

      {contributions && (
        <motion.section {...sectionAnim} id="github" className="scroll-mt-28">
          <GitHubActivitySection contributions={contributions} />
        </motion.section>
      )}

      {blogPosts.length > 0 && (
        <motion.section {...sectionAnim} id="posts" className="scroll-mt-28">
          <h2 className="title text-2xl sm:text-3xl">recent posts</h2>
          <ul className="mt-4 flex flex-col gap-0">
            {blogPosts.slice(0, 2).map((post) => (
              <li
                key={post.title}
                className="flex items-baseline justify-between gap-4 border-b border-border/30 py-3 last:border-0"
              >
                <span className="text-sm font-medium text-foreground">
                  {post.href && !post.comingSoon ? (
                    isExternalBlogPost(post) ? (
                      <a
                        href={post.href}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-primary hover:underline"
                      >
                        {post.title}
                      </a>
                    ) : (
                      <Link
                        href={post.href}
                        className="hover:text-primary hover:underline"
                      >
                        {post.title}
                      </Link>
                    )
                  ) : (
                    post.title
                  )}
                  {post.comingSoon && (
                    <span className="ml-2 inline-block rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                      soon
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {new Date(post.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </li>
            ))}
          </ul>
          <Link
            href="/blog"
            className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline"
          >
            All posts →
          </Link>
        </motion.section>
      )}

      <motion.section {...sectionAnim} id="philosophy" className="scroll-mt-28">
        <h2 className="title text-2xl sm:text-3xl">engineering philosophy</h2>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Defaults I reach for until the problem demands otherwise.
        </p>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {([
            {
              title: "Stateless by Default",
              body: "Push state to databases, caches, object stores. Compute is cheap; state is a liability.",
              Icon: Box,
            },
            {
              title: "Design for Failure",
              body: "Retries, circuit breakers, graceful degradation. If it can't survive a node down at 3 AM, it's not prod-ready.",
              Icon: ShieldAlert,
            },
            {
              title: "Observability > Monitoring",
              body: "Monitoring says it's broken. Observability says why. Structured logs, traces, SLI-driven alerts.",
              Icon: ScanSearch,
            },
            {
              title: "IaC or It Didn't Happen",
              body: "Not in version control? Doesn't exist. Terraform for infra, Actions for pipelines, PRs for changes.",
              Icon: GitPullRequestArrow,
            },
          ] as const).map((p) => (
            <div
              key={p.title}
              className="flex gap-3 rounded-lg border border-border/50 bg-card/40 p-3.5"
            >
              <p.Icon className="mt-0.5 size-4 shrink-0 text-emerald-500" />
              <div>
                <h3 className="text-[13px] font-bold text-foreground">
                  {p.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {p.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </motion.section>

      <section id="terminal" className="scroll-mt-28 space-y-4">
        <div>
          <h2 className="title text-2xl sm:text-3xl">explore by terminal</h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Prefer a prompt? Try <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground">help</code>, <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground">whoami</code> or <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground">route argocd</code>.
          </p>
        </div>
        <div className="relative rounded-2xl border border-border/40 bg-card/50 p-3 pb-4 sm:p-6">
          <div className="relative z-10 flex flex-col gap-4">
            <div className="min-w-0 flex-1">
              <InteractiveTerminal className="min-h-[240px] sm:min-h-[320px]" />
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}
