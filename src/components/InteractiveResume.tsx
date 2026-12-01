"use client";

import Link from "next/link";
import Image from "@/components/ui/image";
import { useState, useMemo, type CSSProperties } from "react";
import careerData from "@/data/career.json";
import educationData from "@/data/education.json";
import skillsData from "@/data/skills.json";
import projectsData from "@/data/projects.json";
import certificationsData from "@/data/certifications.json";
import socialsData from "@/data/socials.json";
import { Timeline, type TimelineEntry } from "@/components/ui/timeline";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import {
  Search,
  Cloud,
  GitBranch,
  Container,
  Shield,
  Terminal,
  Activity,
  Workflow,
  Download,
  Calendar,
  Mail,
  ExternalLink,
  MapPin,
  TrendingUp,
  CheckCircle2,
  Award,
  Sparkles,
  Github,
  Linkedin,
} from "lucide-react";

function XLogo({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("fill-current", className)}
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const GITHUB_URL =
  socialsData.socials.find((s) => s.name === "GitHub")?.href ??
  "https://github.com/sahilbnsll";
const LINKEDIN_URL =
  socialsData.socials.find((s) => s.name === "LinkedIn")?.href ??
  "https://linkedin.com/in/sahilbansal24";
const X_URL =
  socialsData.socials.find((s) => s.name === "X")?.href ??
  "https://x.com/sahilbansalll";

const filterTags = [
  { label: "AWS", icon: Cloud },
  { label: "Terraform", icon: GitBranch },
  { label: "Kubernetes", icon: Container },
  { label: "Docker", icon: Container },
  { label: "GitHub Actions", icon: Workflow },
  { label: "Prometheus", icon: Activity },
  { label: "CI/CD", icon: Terminal },
  { label: "Auth0", icon: Shield },
];

function textMatchesFilter(text: string, filter: string): boolean {
  const lower = text.toLowerCase();
  const filterLower = filter.toLowerCase();
  if (lower.includes(filterLower)) return true;
  const aliases: Record<string, string[]> = {
    aws: [
      "ec2",
      "ecs",
      "eks",
      "rds",
      "s3",
      "iam",
      "vpc",
      "lambda",
      "cloudfront",
      "cloudformation",
      "ecr",
      "efs",
      "sso",
      "codebuild",
    ],
    terraform: ["iac", "infrastructure as code", "clickops", "terragrunt"],
    kubernetes: ["k8s", "eks", "pod", "helm", "kubectl", "karpenter"],
    docker: ["container", "multi-stage", "compose"],
    "github actions": ["ci/cd", "workflow", "pipeline", "actions"],
    prometheus: [
      "alertmanager",
      "observability",
      "monitoring",
      "metrics",
      "grafana",
    ],
    "ci/cd": [
      "pipeline",
      "deploy",
      "github actions",
      "codebuild",
      "devops",
      "jenkins",
      "azure devops",
    ],
    auth0: ["sso", "authentication", "identity", "security"],
  };
  const terms = aliases[filterLower] ?? [filterLower];
  return terms.some((t) => lower.includes(t));
}

/** The matched words inside a bullet, lit up (only the filter text itself; alias matches just light the bullet). */
function Highlight({ text, filters }: { text: string; filters: string[] }) {
  const terms = filters.map((f) => f.trim()).filter((f) => f.length > 1);
  if (!terms.length) return <>{text}</>;
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, (c) => `\\${c}`);
  const re = new RegExp(`(${terms.map(esc).join("|")})`, "ig");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-primary/25 px-0.5 font-medium text-foreground">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

export default function InteractiveResume() {
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const allFilters = useMemo(() => {
    const filters = [...activeFilters];
    if (searchQuery.trim()) filters.push(searchQuery.trim());
    return filters;
  }, [activeFilters, searchQuery]);

  const hasFilters = allFilters.length > 0;

  const toggleFilter = (tag: string) => {
    setActiveFilters((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const clearAllFilters = () => {
    setActiveFilters([]);
    setSearchQuery("");
  };

  // ── Transform Career positions for Timeline ──
  const careerTimelineData: TimelineEntry[] = useMemo(() => {
    const entries: TimelineEntry[] = [];

    // 1. Work positions from career.json
    (careerData.career ?? []).forEach((company) => {
      (company.positions ?? []).forEach((pos) => {
        const endDate: string = (pos as { end?: string }).end || "Present";
        const periodStr = `${pos.start} – ${endDate}`;

        entries.push({
          title: periodStr,
          subtitle: company.name,
          badge:
            endDate === "Present"
              ? "Current Role"
              : endDate.includes("2026")
                ? "Recent Role"
                : undefined,
          content: (
            <div data-animate data-spotlight data-tilt="2.5" className="shadow-xs rounded-2xl border border-border/60 bg-card/50 p-5 transition-colors hover:border-border sm:p-6">
              {/* Header row */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="shadow-xs relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-background p-1">
                    <Image
                      src={company.logo}
                      alt={company.name}
                      fill
                      className="object-contain p-1"
                      sizes="44px"
                    />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-foreground sm:text-lg">
                      {pos.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <a
                        href={company.href}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-foreground transition-colors hover:text-accent-text"
                      >
                        {company.name}
                      </a>
                      <span>•</span>
                      <span>{periodStr}</span>
                    </div>
                  </div>
                </div>

                <span className="flex items-center gap-2">
                  {hasFilters && (
                    <span className="rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 font-mono text-micro text-accent-text">
                      {(pos.description ?? []).filter((b) => allFilters.some((f) => textMatchesFilter(b, f))).length}/{(pos.description ?? []).length} match
                    </span>
                  )}
                  <span className="rounded-full border border-border/60 bg-secondary/80 px-2.5 py-0.5 font-mono text-micro text-muted-foreground">
                    {company.name === "ZabeSync" ? "Freelance" : "Engineering"}
                  </span>
                </span>
              </div>

              {/* Bullet Points with keyword matching */}
              <ul className="mt-4 space-y-2.5">
                {(pos.description ?? []).map((bullet, idx) => {
                  const isMatch =
                    !hasFilters ||
                    allFilters.some((f) => textMatchesFilter(bullet, f));
                  return (
                    <li
                      key={idx}
                      className={`flex items-start gap-2.5 text-sm leading-relaxed transition-opacity ${
                        isMatch
                          ? "font-normal text-foreground"
                          : "text-muted-foreground/35"
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                          isMatch && hasFilters
                            ? "bg-primary shadow-[0_0_8px_hsl(var(--primary))]"
                            : "bg-muted-foreground/40"
                        }`}
                      />
                      <span>{hasFilters && isMatch ? <Highlight text={bullet} filters={allFilters} /> : bullet}</span>
                    </li>
                  );
                })}
              </ul>

              {/* Contextual Case Study Link */}
              {company.name === "BNY Finserv Pvt. Ltd." && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border/40 pt-3">
                  <Link
                    href="/projects/bnypay-jira-service-desk"
                    className="inline-flex items-center gap-1.5 text-micro font-medium text-accent-text hover:underline"
                  >
                    <span>View BnyPay Service Desk Case Study</span>
                    <ExternalLink className="size-3" />
                  </Link>
                </div>
              )}
              {company.name === "Buyogo AG" && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border/40 pt-3">
                  <Link
                    href="/projects/merchant-platform"
                    className="inline-flex items-center gap-1.5 text-micro font-medium text-accent-text hover:underline"
                  >
                    <span>View Merchant Platform Case Study</span>
                    <ExternalLink className="size-3" />
                  </Link>
                  <span className="text-muted-foreground/40">•</span>
                  <Link
                    href="/projects/iac-migration"
                    className="inline-flex items-center gap-1.5 text-micro font-medium text-accent-text hover:underline"
                  >
                    <span>View IaC Migration Case Study</span>
                    <ExternalLink className="size-3" />
                  </Link>
                </div>
              )}
              {company.name === "ZabeSync" && (
                <div className="mt-4 border-t border-border/40 pt-3">
                  <Link
                    href="/projects/zabesync"
                    className="inline-flex items-center gap-1.5 text-micro font-medium text-accent-text hover:underline"
                  >
                    <span>View ZabeSync Automation Case Study</span>
                    <ExternalLink className="size-3" />
                  </Link>
                </div>
              )}
            </div>
          ),
        });
      });
    });

    // 2. Education milestone from education.json
    (educationData.education ?? []).forEach((edu) => {
      (edu.positions ?? []).forEach((pos) => {
        const periodStr = `${pos.start} – ${pos.end ?? "Graduated"}`;
        entries.push({
          title: periodStr,
          subtitle: edu.name,
          badge: "Education",
          content: (
            <div data-animate data-spotlight data-tilt="2.5" className="shadow-xs rounded-2xl border border-border/60 bg-card/50 p-5 transition-colors hover:border-border sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="shadow-xs relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-background p-1">
                    <Image
                      src={edu.logo}
                      alt={edu.name}
                      fill
                      className="object-contain p-1"
                      sizes="44px"
                    />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-foreground sm:text-lg">
                      {pos.title}
                    </h4>
                    <p className="text-xs text-muted-foreground">{edu.name}</p>
                  </div>
                </div>
                <span className="rounded-full border border-border/60 bg-secondary/80 px-2.5 py-0.5 font-mono text-micro text-muted-foreground">
                  {periodStr}
                </span>
              </div>
              <ul className="mt-4 space-y-2">
                {(pos.description ?? []).map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground sm:text-sm"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          ),
        });
      });
    });

    return entries;
  }, [allFilters, hasFilters]);

  // ── Core Skills grouped ──
  const skillCategories = useMemo(() => {
    return (skillsData.categories ?? []).map((cat) => ({
      name: cat.name,
      skills: (cat.skills ?? []).map((s: any) => ({
        name: s.name as string,
        level: typeof s.level === "number" ? s.level : null,
        description: s.description ?? "",
      })),
    }));
  }, []);

  // ── Projects for showcase ──
  const filteredProjects = useMemo(() => {
    return (projectsData.projects ?? []).slice(0, 6).map((p: any) => ({
      name: p.name,
      slug: p.slug ?? (p.href ? p.href.replace(/^\/projects\//, "") : ""),
      summary:
        p.summary ?? p.description?.replace(/\*\*/g, "").slice(0, 160) ?? "",
      tags: p.tags ?? [],
      metrics: p.metrics ?? [],
      image: p.image ?? null,
      isMatch:
        !hasFilters ||
        allFilters.some(
          (f) =>
            (p.tags ?? []).some((t: string) => textMatchesFilter(t, f)) ||
            textMatchesFilter(p.name, f) ||
            textMatchesFilter(p.summary ?? "", f),
        ),
    }));
  }, [allFilters, hasFilters]);

  // How many bullets each quick filter would light, shown on the chip so you can see where the weight is.
  const chipCounts = useMemo(() => {
    const bullets = (careerData.career ?? []).flatMap((c) => (c.positions ?? []).flatMap((p) => p.description ?? []));
    return Object.fromEntries(filterTags.map(({ label }) => [label, bullets.filter((b) => textMatchesFilter(b, label)).length]));
  }, []);

  // ── Count of matching bullet items ──
  const matchCount = useMemo(() => {
    if (!hasFilters) return 0;
    let count = 0;
    (careerData.career ?? []).forEach((c) => {
      (c.positions ?? []).forEach((pos) => {
        (pos.description ?? []).forEach((b) => {
          if (allFilters.some((f) => textMatchesFilter(b, f))) count++;
        });
      });
    });
    return count;
  }, [allFilters, hasFilters]);

  return (
    <div className="space-y-12">
      {/* ── Executive Profile & Action Card ── */}
      <section className="arrive relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card/80 via-card/50 to-background p-6 shadow-sm sm:p-8" style={{ "--arrive-i": 0 } as CSSProperties}
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {/* Avatar with status indicator */}
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-border/80 shadow-md sm:h-24 sm:w-24">
              <Image
                src="/img/sahil1.jpeg"
                alt="Sahil Bansal"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 640px) 80px, 96px"
              />
              <span className="absolute bottom-1.5 right-1.5 flex h-3.5 w-3.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-background bg-primary" />
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Sahil Bansal
                </h2>
                <Badge variant="secondary" className="font-mono text-micro">
                  DevOps / SRE
                </Badge>
              </div>

              <p className="mt-1 text-sm font-medium text-accent-text sm:text-base">
                Software Engineer — DevOps &amp; Cloud Infrastructure
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  Gurugram, India • Remote
                </span>
                <span>•</span>
                <span>3+ Years Production Experience</span>
              </div>

              {/* Social profiles */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-border hover:bg-accent"
                >
                  <Github className="size-3.5" />
                  <span>GitHub</span>
                  <ExternalLink className="size-2.5 opacity-50" />
                </a>
                <a
                  href={LINKEDIN_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-border hover:bg-accent"
                >
                  <Linkedin className="size-3.5" />
                  <span>LinkedIn</span>
                  <ExternalLink className="size-2.5 opacity-50" />
                </a>
                <a
                  href={X_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-border hover:bg-accent"
                >
                  <XLogo className="size-3.5" />
                  <span>@sahilbansalll</span>
                  <ExternalLink className="size-2.5 opacity-50" />
                </a>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/Sahil_Bansal_Resume.pdf"
              download="Sahil_Bansal_Resume.pdf"
              className="shadow-xs inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:brightness-105"
            >
              <Download className="size-3.5" />
              <span>Download PDF</span>
            </a>

            <a
              href="https://cal.com/sahilbansal/quick-chat-with-sahil"
              target="_blank"
              rel="noreferrer"
              className="shadow-xs inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background/80 px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <Calendar className="size-3.5" />
              <span>Book Call</span>
            </a>

            <a
              href="mailto:connect@sahilbansal.net"
              className="shadow-xs inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background/80 px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <Mail className="size-3.5" />
              <span>Email</span>
            </a>
          </div>
        </div>

        {/* Executive summary paragraph */}
        <p className="mt-6 max-w-4xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          DevOps and Cloud Infrastructure Engineer specializing in AWS (EKS,
          ECS), Kubernetes orchestration (Helm, ArgoCD, Karpenter), Terraform
          IaC, and production FinOps. Proven track record cutting AWS spend by
          40% ($40K+ annually), accelerating deployment cycle times from 15 min
          to 6 min, and operating resilient 20+ microservice environments with
          99.9% uptime.
        </p>

        {/* Four Key Impact Metrics Bento */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div data-spotlight data-tilt="3" className="rounded-2xl border border-border/50 bg-background/60 p-4 sm:p-5">
            <span className="block font-serif text-3xl leading-none tracking-tight text-foreground sm:text-4xl">40%</span>
            <span className="mt-2 block font-mono text-micro uppercase tracking-widest text-accent-text">AWS saved</span>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">$40K+/yr cut via Fargate Spot &amp; rightsizing</p>
          </div>
          <div data-spotlight data-tilt="3" className="rounded-2xl border border-border/50 bg-background/60 p-4 sm:p-5">
            <span className="block font-serif text-3xl leading-none tracking-tight text-foreground sm:text-4xl">15→6m</span>
            <span className="mt-2 block font-mono text-micro uppercase tracking-widest text-accent-text">CI/CD</span>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">60% deployment lead time improvement</p>
          </div>
          <div data-spotlight data-tilt="3" className="rounded-2xl border border-border/50 bg-background/60 p-4 sm:p-5">
            <span className="block font-serif text-3xl leading-none tracking-tight text-foreground sm:text-4xl">99.9%</span>
            <span className="mt-2 block font-mono text-micro uppercase tracking-widest text-accent-text">Uptime</span>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">Multi-AZ EKS GitOps with ArgoCD &amp; Helm</p>
          </div>
          <div data-spotlight data-tilt="3" className="rounded-2xl border border-border/50 bg-background/60 p-4 sm:p-5">
            <span className="block font-serif text-3xl leading-none tracking-tight text-foreground sm:text-4xl">1,000+</span>
            <span className="mt-2 block font-mono text-micro uppercase tracking-widest text-accent-text">SSO users</span>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">Zero-downtime enterprise Auth0 migration</p>
          </div>
        </div>
      </section>

      {/* ── Search & Filter Controls (NON-STICKY, normal document flow) ── */}
      <section className="arrive relative" style={{ "--arrive-i": 1 } as CSSProperties}>
        <div className="shadow-xs rounded-2xl border border-border/70 bg-card/40 p-4 sm:p-5">
          {/* Search bar input matching user screenshot */}
          <div className="shadow-2xs flex items-center gap-2.5 rounded-xl border border-border/60 bg-background/80 px-3.5 py-2.5">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills (e.g. Kafka, Python, EKS...)"
              className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/60 sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="rounded-md p-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick filter chips matching user screenshot */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {filterTags.map(({ label, icon: IconComponent }) => {
              const isActive = activeFilters.includes(label);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleFilter(label)}
                  className={`touch-target inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? "border border-primary/60 bg-primary/20 text-accent-text ring-1 ring-primary/40"
                      : "border border-border/60 bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <IconComponent className="size-3.5 shrink-0" />
                  <span>{label}</span>
                  <span className="rounded-full bg-background/60 px-1.5 font-mono text-micro tabular-nums text-muted-foreground">{chipCounts[label]}</span>
                </button>
              );
            })}

            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="touch-target inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>Clear all filters</span>
              </button>
            )}
          </div>

          {/* Active filter status pill */}
          {hasFilters && (
            <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-accent-text" />
                <span aria-live="polite">
                  {matchCount > 0 ? (
                    <>
                      Highlighting <strong>{matchCount}</strong> matching experience bullet points
                    </>
                  ) : (
                    <>Nothing in the experience matches that. Try a broader term, or ask the chat.</>
                  )}
                </span>
              </span>
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-medium text-accent-text hover:underline"
              >
                Reset
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── Core Skills Matrix ── */}
      <section className="arrive space-y-4" style={{ "--arrive-i": 2 } as CSSProperties}>
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Core Competencies &amp; Technical Stack
          </h3>
          <span className="text-micro text-muted-foreground">
            Click any skill to filter experience
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {skillCategories.slice(0, 4).map((cat) => (
            <div
              key={cat.name}
              className="rounded-2xl border border-border/50 bg-card/30 p-4"
            >
              <h4 className="mb-2.5 font-mono text-micro font-bold uppercase tracking-wider text-accent-text">
                {cat.name}
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {cat.skills.map((s) => {
                  const isMatch =
                    hasFilters &&
                    allFilters.some((f) => textMatchesFilter(s.name, f));
                  const isSelected = activeFilters.includes(s.name);
                  return (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => toggleFilter(s.name)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isSelected || isMatch
                          ? "border-primary/60 bg-primary/20 text-accent-text"
                          : hasFilters
                            ? "border-border/30 bg-background/20 text-muted-foreground/40"
                            : "border-border/50 bg-background/60 text-foreground hover:border-border"
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Career & Education Journey Timeline (Aceternity Animated Beam) ── */}
      <section className="arrive pt-2" style={{ "--arrive-i": 3 } as CSSProperties}>
        <Timeline
          title="Career Journey &amp; Milestones"
          description="Chronological engineering track record spanning cloud architecture, platform delivery, and systems reliability."
          data={careerTimelineData}
        />
      </section>

      {/* ── Featured Projects Tied to Resume ── */}
      <section className="arrive space-y-6" style={{ "--arrive-i": 4 } as CSSProperties}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Production Projects &amp; Case Studies
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Deep architectural case studies matching the engineering roles
              above.
            </p>
          </div>
          <Link
            href="/projects"
            className="text-xs font-medium text-accent-text hover:underline"
          >
            All 12 projects →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((proj) => (
            <Link
              key={proj.slug}
              href={`/projects/${proj.slug}`}
              data-spotlight className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-border/60 bg-card/40 transition-colors hover:border-border hover:bg-card/70 ${
                !proj.isMatch ? "opacity-35" : ""
              }`}
            >
              {proj.image && (
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                  <Image
                    src={proj.image}
                    alt={proj.name}
                    fill
                    className="group-hover:scale-103 object-cover transition-transform duration-300"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h4 className="text-sm font-semibold text-foreground transition-colors group-hover:text-accent-text">
                    {proj.name}
                  </h4>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {proj.summary}
                  </p>
                </div>

                <div className="mt-3.5 border-t border-border/40 pt-3">
                  {proj.metrics.length > 0 && (
                    <span className="font-mono text-micro font-medium text-accent-text">
                      {proj.metrics[0]}
                    </span>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {proj.tags.slice(0, 3).map((tag: string) => (
                      <span
                        key={tag}
                        className="rounded-md bg-secondary/60 px-1.5 py-0.5 font-mono text-micro text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Certifications & Credentials ── */}
      <section className="arrive space-y-4" style={{ "--arrive-i": 5 } as CSSProperties}>
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Industry Certifications &amp; Accreditations
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {(certificationsData.certifications ?? []).map((cert) => (
            <a
              key={cert.credentialId}
              href={cert.credentialUrl}
              target="_blank"
              rel="noreferrer"
              data-spotlight className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card/40 p-4 transition-colors hover:border-border hover:bg-card/70"
            >
              <div>
                <div className="flex items-center justify-between">
                  <Award className="size-4 text-accent-text" />
                  <span className="font-mono text-micro text-muted-foreground">
                    {cert.issueDate}
                  </span>
                </div>
                <h4 className="mt-2 text-xs font-bold text-foreground transition-colors group-hover:text-accent-text">
                  {cert.name}
                </h4>
                <p className="mt-0.5 text-micro text-muted-foreground">
                  {cert.organization}
                </p>
                <p className="mt-2 line-clamp-2 text-micro leading-relaxed text-muted-foreground/80">
                  {cert.summary}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-2 font-mono text-micro text-muted-foreground">
                <span>ID: {cert.credentialId.slice(0, 8)}...</span>
                <span className="inline-flex items-center gap-1 text-accent-text group-hover:underline">
                  Verify <ExternalLink className="size-2.5" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* ── Recruiter & Engineering Connect CTA ── */}
      <section className="arrive rounded-3xl border border-border/70 bg-gradient-to-r from-card/80 via-card/50 to-background p-6 text-center sm:p-8" style={{ "--arrive-i": 6 } as CSSProperties}
      >
        <h3 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          Interested in working together?
        </h3>
        <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
          Whether you are looking for a dedicated DevOps / Cloud Infrastructure
          engineer or looking to modernize your AWS EKS and Terraform pipelines,
          let&apos;s connect.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="https://cal.com/sahilbansal/quick-chat-with-sahil"
            target="_blank"
            rel="noreferrer"
            className="shadow-xs inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:brightness-105"
          >
            <Calendar className="size-3.5" />
            <span>Schedule a 15-Minute Chat</span>
          </a>

          <a
            href="mailto:connect@sahilbansal.net"
            className="shadow-xs inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background px-5 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
          >
            <Mail className="size-3.5" />
            <span>connect@sahilbansal.net</span>
          </a>

          <a
            href="/Sahil_Bansal_Resume.pdf"
            download="Sahil_Bansal_Resume.pdf"
            className="shadow-xs inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background px-5 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
          >
            <Download className="size-3.5" />
            <span>Download PDF</span>
          </a>
        </div>

        {/* Social connections */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-border/50 pt-5">
          <span className="mr-1 text-xs font-medium text-muted-foreground">
            Find me on:
          </span>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Github className="size-3.5" />
            <span>GitHub</span>
            <ExternalLink className="size-2.5 opacity-50" />
          </a>
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noreferrer"
            className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Linkedin className="size-3.5" />
            <span>LinkedIn</span>
            <ExternalLink className="size-2.5 opacity-50" />
          </a>
          <a
            href={X_URL}
            target="_blank"
            rel="noreferrer"
            className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            <XLogo className="size-3.5" />
            <span>X (Twitter)</span>
            <ExternalLink className="size-2.5 opacity-50" />
          </a>
        </div>
      </section>
    </div>
  );
}
