"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";
import skillsData from "@/data/skills.json";
import careerData from "@/data/career.json";
import certificationsData from "@/data/certifications.json";
import projectsData from "@/data/projects.json";
import { POSTS, formatDate, hrefOf, isExternal, searchText, slugOf, sourceLabel, topicOf } from "@/lib/blog";
import { SKILL_NODES, START_ID, infoFor, labelOf, neighborsOf, nodeById, routeTo } from "@/lib/skill-graph";

type Line = { kind: "cmd" | "out" | "tip"; text: string };

const PROMPT = "sahil@portfolio ~ % ";

function section(title: string, rows: string[] = []) {
  return [``, `=== ${title} ===`, ...rows, ``];
}

const CAL_URL = "https://cal.com/sahilbansal/quick-chat-with-sahil";

/** Home page sections `open <name>` can scroll to. */
// In page order.
const HOME_SECTIONS = [
  "stack",
  "about",
  "experience",
  "projects",
  "architecture",
  "skills",
  "graph",
  "testimonials",
  "certifications",
  "github",
  "posts",
  "philosophy",
  "terminal",
];

/** Pages `open <name>` can navigate to. */
const ROUTES: Record<string, string> = {
  home: "/",
  blog: "/blog",
  contact: "/contact",
  resume: "/resume",
  projects: "/projects",
  privacy: "/privacy",
};

const projectSlugOf = (p: any): string =>
  p.slug ?? (p.href ? String(p.href).split("/projects/")[1] ?? "" : "");

const PROJECT_SLUGS = new Set((projectsData.projects ?? []).map(projectSlugOf).filter(Boolean));

/** Posts hosted on this site, by slug (the rest live on Medium). */
const SITE_POST_SLUGS = new Set(POSTS.map(slugOf).filter((x): x is string => Boolean(x)));

const linkOf = (post: (typeof POSTS)[number]) =>
  isExternal(post) ? hrefOf(post) : `sahilbansal.net${hrefOf(post)}`;

/** Skill graph lookup by id or label, case-insensitive ("argocd", "eks"). */
function findSkillNode(query: string) {
  const q = query.trim().toLowerCase();
  return (
    SKILL_NODES.find((n) => n.id.toLowerCase() === q || labelOf(n).toLowerCase() === q) ??
    SKILL_NODES.find((n) => n.id.toLowerCase().includes(q) || labelOf(n).toLowerCase().includes(q))
  );
}

const OUTPUTS: Record<string, { lines: string[]; tip?: string }> = {
  help: {
    lines: [
      "Sahil Terminal — try commands below:",
      "",
      "  help                  This reference",
      "  whoami                Who Sahil is, in one screen",
      "  ls                    Show portfolio sections",
      "  ls skills             Skill categories (summary)",
      "  skills <keyword>      Find a specific skill",
      "  route <skill>         Path from DevOps to a skill on the skill map",
      "  ls experience         Roles + impact bullets",
      "  ls projects           Projects list",
      "  project <slug>        Project quick summary",
      "  ls blog               Every article, newest first",
      "  blog <keyword>        Search articles",
      "  ls certifications     Certifications",
      "  stats                 Key quantified outcomes",
      "  github                GitHub profile + activity",
      "  contact               Email, 15-min call, socials",
      "  open <name>           A project slug, blog, contact, resume,",
      "                        projects, or a home section (e.g. github)",
      "  cat skills            Skills details (with %)",
      "  cat cost-optimization.md   AWS cost savings breakdown",
      "  cat incident-01.log        Production post-mortem",
      "  clear                 Reset output",
      "",
    ],
  },
  "terraform plan": {
    tip: "Always `terraform fmt && validate` in CI before plan applies to prod.",
    lines: [
      "Terraform used the selected providers to generate the following execution",
      "plan. Resource actions are indicated with the following symbols:",
      "  + create    ~ update in-place    - destroy",
      "",
      "  # aws_eks_cluster.main will be updated in-place",
      "  ~ scaling_config { max_size = 5 → 7 }",
      "",
      "Plan: 1 to add, 2 to change, 0 to destroy.",
      "",
      "→ Next: open a PR; attach plan output; require review for prod workspaces.",
    ],
  },
  "kubectl get pods": {
    tip: "Pair with `kubectl describe pod` and events when restarts spike.",
    lines: [
      "NAME                              READY   STATUS    RESTARTS   AGE",
      "api-7d9f8c6b4-xxvk2               1/1     Running   0          3d",
      "worker-5c8d9f7b-klm4n             1/1     Running   0          3d",
      "ingress-nginx-controller-abc123   1/1     Running   0          12d",
      "",
      "→ Hint: if READY stays 0/1, check image pull + probes first.",
    ],
  },
  "aws sso login": {
    tip: "Use named profiles; rotate sessions—don’t export long-lived keys locally.",
    lines: [
      "$ aws configure sso",
      "SSO session [my-sso]:",
      "SSO start URL [https://d-xxxxxxxx.awsapps.com/start]:",
      "...",
      "",
      "Cheat-sheet:",
      "  aws sso login --profile dev",
      "  export AWS_PROFILE=dev",
      "  aws sts get-caller-identity",
    ],
  },
  "gh workflow list": {
    tip: "Protect default branch with required checks before enabling auto-merge.",
    lines: [
      "NAME                              STATE   UPDATED",
      "ci.yaml                           active  2h ago",
      "deploy-prod.yaml                active  1d ago",
      "release.yaml                    active  3d ago",
      "",
      "→ Try: gh run list --workflow ci.yaml --limit 5",
    ],
  },
};

function normalizeCmd(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

function getResponseForCmd(cmd: string): { lines: string[]; tip?: string } {
  // Portfolio-specific commands.
  if (cmd === "ls") {
    return {
      lines: section("Portfolio Sections", [
        "skills",
        "expertise",
        "experience",
        "certifications",
        "projects",
        "blog",
        "Try: ls skills",
      ]),
      tip: "Home sections you can jump to: " + HOME_SECTIONS.join(", ") + " (try `open github`).",
    };
  }

  if (cmd === "ls skills" || cmd === "ls expertise") {
    const categories = (skillsData.categories ?? []).map((c) => ({
      name: c.name,
      count: c.skills.length,
    }));

    return {
      lines: section(
        "Skills & Expertise",
        categories.map((c) => `- ${c.name} (${c.count} skills)`),
      ),
      tip: cmd === "ls skills" ? "Use `ls expertise` too; same lanes in this portfolio." : undefined,
    };
  }

  if (cmd.startsWith("skills ")) {
    const query = cmd.replace(/^skills\s+/, "").trim();
    const all = (skillsData.categories ?? []).flatMap((c) => c.skills ?? []);
    const matches = all.filter((s: any) =>
      `${s.name} ${s.description}`.toLowerCase().includes(query),
    );
    if (matches.length === 0) {
      return {
        lines: section("Skill Search", [
          `No skills matched "${query}".`,
          "Try: skills aws",
        ]),
      };
    }
    return {
      lines: section(
        `Skill Search: ${query}`,
        matches.slice(0, 8).map((s: any) => `- ${s.name} (${s.level}%) - ${s.description}`),
      ),
    };
  }

  if (cmd === "ls experience") {
    const roles = (careerData.career ?? []).flatMap((org) =>
      (org.positions ?? []).map((pos) => ({
        org: org.name,
        title: pos.title,
        start: pos.start,
        end: (pos as any).end as string | undefined,
        description: pos.description ?? [],
      })),
    );

    return {
      lines: [
        ...section("Experience"),
        ...roles.map((r) => {
          const when = r.end ? `${r.start} → ${r.end}` : r.start;
          const bullets = r.description.slice(0, 2).map((d) => `    • ${d}`);
          return [`  ${r.org} — ${r.title} (${when})`, ...bullets].join("\n");
        }),
      ].flatMap((s) => s.split("\n")),
      tip: "Want projects matching this impact? Try `ls projects` and open a case study.",
    };
  }

  if (cmd === "ls certifications") {
    const certs = certificationsData.certifications ?? [];
    return {
      lines: [
        ...section("Certifications"),
        ...certs.map(
          (c: any) =>
            `  - ${c.name} (${c.organization}) — ${c.issueDate}`,
        ),
      ],
    };
  }

  if (cmd === "ls projects") {
    const projects = projectsData.projects ?? [];
    return {
      lines: [
        ...section("Projects"),
        ...projects.map((p: any) => `- ${p.name}  [${projectSlugOf(p)}]`),
      ],
      tip: "Open one: `open <project-slug>` (example: `open merchant-platform`).",
    };
  }

  if (cmd === "ls blog") {
    return {
      lines: [
        ...section(`Blog Index (${POSTS.length} articles, newest first)`),
        ...POSTS.map((p) => `- ${formatDate(p.date)}  ${p.title}  [${sourceLabel(p)}]`),
      ],
      tip: "Search with `blog <keyword>`, or `open blog` for the full page.",
    };
  }

  if (cmd.startsWith("blog ")) {
    const query = cmd.replace(/^blog\s+/, "").trim();
    const matches = POSTS.filter((p) => searchText(p).includes(query));
    if (matches.length === 0) {
      return {
        lines: section("Blog Search", [`No articles matched "${query}".`, "Try: blog terraform"]),
      };
    }
    return {
      lines: [
        ...section(`Blog Search: ${query} (${matches.length})`),
        ...matches.slice(0, 6).flatMap((p) => [
          `- ${p.title}`,
          `    ${formatDate(p.date)} · ${topicOf(p).short} · ${sourceLabel(p)}`,
          `    ${linkOf(p)}`,
        ]),
      ],
      tip: SITE_POST_SLUGS.size ? "Articles on this site open with `open <slug>`." : undefined,
    };
  }

  if (cmd === "route" || cmd.startsWith("route ")) {
    const query = cmd.replace(/^route\s*/, "").trim();
    if (!query) {
      return {
        lines: section("Route", ["Usage: route <skill>", "Try: route argocd"]),
      };
    }
    const node = findSkillNode(query);
    if (!node) {
      return {
        lines: section("Route", [`"${query}" is not on the skill map.`, "Try: route karpenter"]),
      };
    }
    const chain = routeTo(node.id).chain.map((id) => {
      const n = nodeById(id);
      return n ? labelOf(n) : id;
    });
    const info = infoFor(node);
    const next = neighborsOf(node.id, 6).map(labelOf);
    return {
      lines: section(`Route: ${labelOf(node)}`, [
        node.id === START_ID ? `${labelOf(node)} is the centre of the map.` : chain.join(" → "),
        ...(info.level ? [`Level: ${info.level}%`] : []),
        ...(info.text ? [info.text] : []),
        ...(next.length ? [`Connected: ${next.join(", ")}`] : []),
      ]),
      tip: "The same map is in the Skill Dependencies section (`open graph`).",
    };
  }

  if (cmd === "whoami") {
    const latest = careerData.career?.[0];
    const role = latest?.positions?.[0];
    const end = role && "end" in role && role.end ? role.end : "Present";
    return {
      lines: section("whoami", [
        "Sahil Bansal — DevOps & Cloud Infrastructure Engineer",
        "AWS · Terraform · Kubernetes (EKS) · GitOps · Observability · FinOps",
        ...(latest && role ? [`Most recently: ${role.title} at ${latest.name} (${role.start} – ${end})`] : []),
        "Based in Gurugram, Haryana, India",
      ]),
      tip: "Try `stats` for outcomes or `contact` to get in touch.",
    };
  }

  if (cmd === "github") {
    return {
      lines: section("GitHub", [
        "Profile: github.com/sahilbnsll",
        "The contribution calendar is live on this page:",
        "  - GitHub Activity section (3D skyline)  →  open github",
        "  - Hover the GitHub card under the intro for a profile preview",
      ]),
    };
  }

  // Exact matches first.
  const direct = OUTPUTS[cmd];
  if (direct) return direct;

  if (cmd === "stats") {
    return {
      lines: section("Impact Highlights", [
        "- 99.99% platform availability (500+ merchants)",
        "- 40% AWS cost reduction (~$40k/year)",
        "- 40% lower MTTR after the ClickOps → Terraform migration",
        "- ~30% faster deployments (rebuilt GitHub Actions pipelines)",
        "- 0-downtime Auth0 migration for 1,000+ users",
        "- Real-time ELT (Dagster, DLT, ClickHouse): minutes → ms",
      ]),
    };
  }

  if (cmd === "contact") {
    return {
      lines: section("Contact", [
        "Email:    connect@sahilbansal.net",
        `Call:     15-min chat → ${CAL_URL.replace("https://", "")}`,
        "LinkedIn: linkedin.com/in/sahilbansal24",
        "X:        x.com/sahilbansalll",
        "GitHub:   github.com/sahilbnsll",
        "Medium:   sahilbansal24.medium.com",
      ]),
      tip: "`open contact` has the message form and the booking calendar.",
    };
  }

  if (cmd.startsWith("project ")) {
    const slug = cmd.replace(/^project\s+/, "").trim();
    const p = (projectsData.projects ?? []).find((x: any) => projectSlugOf(x) === slug);
    if (!p) {
      return { lines: section("Project", [`No project found for slug "${slug}".`, "Try: ls projects"]) };
    }
    return {
      lines: section(p.name, [
        p.summary ?? "No summary",
        ...(p.metrics?.length ? [`Metrics: ${p.metrics.join(" · ")}`] : []),
        `Case study: /projects/${projectSlugOf(p)}`,
      ]),
      tip: "Run `open <slug>` to navigate directly.",
    };
  }

  if (cmd === "blog") {
    const latest = POSTS[0];
    return {
      lines: section("Blog", [
        `${POSTS.length} articles on IaC, Kubernetes, CI/CD, security, AI infrastructure and observability.`,
        ...(latest ? [`Latest: ${latest.title} (${formatDate(latest.date)})`] : []),
        "Open: /blog",
      ]),
      tip: "Try `ls blog` or `blog kubernetes`.",
    };
  }

  // Portfolio-specific "cat" (detailed view).
  if (cmd.startsWith("cat ")) {
    const topic = cmd.replace(/^cat\s+/, "").trim();
    if (!topic) {
      return {
        lines: [
          "Usage:",
          "  cat skills",
          "  cat experience",
          "  cat projects",
          "  cat certifications",
          "  cat cost-optimization.md",
          "  cat incident-01.log",
        ],
        tip: "Use `ls` first to see available sections.",
      };
    }

    if (topic === "skills" || topic === "expertise") {
      const cats = skillsData.categories ?? [];
      return {
        lines: [
          "skills & expertise:",
          ...cats.flatMap((c) =>
            (c.skills ?? []).map((s: any) => {
              const level = typeof s.level === "number" ? `${s.level}%` : "";
              const desc = s.description ? ` - ${s.description}` : "";
              return `  - ${s.name}${level ? ` ${level}` : ""}${desc}`;
            }),
          ),
        ],
        tip: "Trace one through the skill map with `route <skill>`.",
      };
    }

    if (topic === "experience") {
      const roles = (careerData.career ?? []).flatMap((org) =>
        (org.positions ?? []).map((pos) => ({
          org: org.name,
          title: pos.title,
          start: pos.start,
          end: (pos as any).end as string | undefined,
          description: pos.description ?? [],
        })),
      );
      return {
        lines: [
          "experience:",
          ...roles.flatMap((r) => {
            const when = r.end ? `${r.start} → ${r.end}` : r.start;
            return [
              `  ${r.org} — ${r.title} (${when})`,
              ...r.description.map((d) => `    • ${d}`),
            ];
          }),
        ],
      };
    }

    if (topic === "certifications") {
      const certs = certificationsData.certifications ?? [];
      return {
        lines: [
          "certifications:",
          ...certs.map((c: any) => `  - ${c.name} (${c.organization}) — ${c.issueDate} [${c.credentialId}]`),
        ],
      };
    }

    if (topic === "projects") {
      const projects = projectsData.projects ?? [];
      return {
        lines: [
          "projects:",
          ...projects.map((p: any) => {
            const url = p.slug ? `/projects/${p.slug}` : p.href ?? "";
            return `  - ${p.name} ${url ? `→ ${url}` : ""}`;
          }),
        ],
        tip: "Use: open <project-slug>",
      };
    }

    if (topic === "cost-optimization.md") {
      return {
        lines: [
          "# Cost Optimization: Buyogo AG AWS Infrastructure",
          "",
          "## Problem",
          "NAT Gateway processing ~2TB/month of S3-bound traffic at $0.045/GB.",
          "Untracked resources from manual ClickOps provisioning inflating spend.",
          "",
          "## Actions Taken",
          "1. Replaced NAT Gateway with S3 Gateway VPC Endpoint (free) for internal traffic",
          "2. Migrated all infra to Terraform — identified and removed orphaned resources",
          "3. Implemented Karpenter for right-sized node autoscaling (spot + reserved mix)",
          "4. Added cost allocation tags via Terraform for per-team tracking",
          "",
          "## Results",
          "- $40k/year total AWS cost reduction",
          "- $12k/year saved on data transfer alone (VPC endpoints)",
          "- NAT Gateway throughput freed up for actual internet-bound traffic",
          "- Every resource now tagged and auditable",
          "",
          "## Lesson",
          "Most cloud cost savings come from routing optimization and resource hygiene,",
          "not from negotiating reserved instance pricing.",
        ],
        tip: "Run `open merchant-platform` to see the full case study.",
      };
    }

    if (topic === "incident-01.log") {
      return {
        lines: [
          "=====================================",
          "INCIDENT REPORT #001 — API Latency Spike",
          "=====================================",
          "",
          "Severity:    P1 (customer-facing)",
          "Duration:    ~45 minutes",
          "Detected:    Prometheus alert — p99 latency > 500ms",
          "",
          "## What Broke",
          "API latency spiked from 120ms → 900ms during peak merchant onboarding.",
          "SFTP file ingestion backed up. Workers stalled waiting on DB connections.",
          "",
          "## Root Cause",
          "N+1 query in the tenant lookup service — each file upload triggered",
          "a separate DB query per merchant config field instead of a single JOIN.",
          "Combined with no connection pooling: 500 merchants = 500 concurrent",
          "connections exhausting the RDS connection limit.",
          "",
          "## Fix Applied",
          "1. Rewrote query: single JOIN replacing N+1 lookups",
          "2. Added PgBouncer for connection pooling (max 50 pooled connections)",
          "3. Created composite index on (tenant_id, config_key)",
          "4. Added query duration metrics to Prometheus",
          "",
          "## Result",
          "Latency: 900ms → 120ms (p99)",
          "DB connections: 500 → 50 (pooled)",
          "Added alerting: query duration > 200ms triggers warning",
          "",
          "## Prevention",
          "- Mandatory EXPLAIN ANALYZE for queries touching tenant tables",
          "- Load testing with 500+ concurrent tenant simulations before deploy",
        ],
        tip: "Production debugging starts with metrics, not logs. Check dashboards first.",
      };
    }

    return {
      lines: [`cat: ${topic}: No such file`, "Available: skills, experience, projects, certifications, cost-optimization.md, incident-01.log"],
    };
  }

  // Terraform quick guidance.
  if (cmd.startsWith("terraform ")) {
    const sub = cmd.replace("terraform ", "");
    const tip =
      "Make changes reviewable: run `terraform fmt && validate`, then require review for `apply` in shared environments.";
    const lines: string[] = [`Terraform ${sub} preview:`, "1) validate config", "2) confirm providers and variables", "3) execute with least privilege"];
    return { lines, tip };
  }

  // kubectl quick guidance.
  if (cmd.startsWith("kubectl ")) {
    const tip =
      "When something breaks: start with `kubectl get`, then `describe`, then `logs`—and check events for the real cause.";
    const lines: string[] = [
      "kubectl preview:",
      "• `get` shows state",
      "• `describe` shows events + probe config",
      "• `logs` shows application output",
    ];
    return { lines, tip };
  }

  // AWS quick guidance.
  if (cmd.startsWith("aws ")) {
    const tip =
      "Verify identity + region first, then apply least-privilege IAM and explicit tagging for cost tracking.";
    const lines: string[] = [
      "aws preview:",
      "Try common checks:",
      "• `aws sso login --profile <name>`",
      "• `aws sts get-caller-identity`",
      "• `aws eks update-kubeconfig --name <cluster>`",
    ];
    return { lines, tip };
  }

  // GH quick guidance.
  if (cmd.startsWith("gh ")) {
    return {
      lines: [
        "gh preview:",
        "• `gh workflow list` to see CI pipelines",
        "• `gh run list` to inspect run history",
        "• `gh pr list` to triage PRs quickly",
      ],
      tip: "Always link PRs to build results; require checks before merging.",
    };
  }

  // Docker quick guidance.
  if (cmd.startsWith("docker ")) {
    return {
      lines: [
        "docker preview:",
        "• `docker ps` list running containers",
        "• `docker logs <container>` inspect output",
        "• `docker images` view build history",
      ],
      tip: "When logs are noisy, use timestamps and limit output to the time window around the incident.",
    };
  }

  // Git quick guidance.
  if (cmd.startsWith("git ")) {
    return {
      lines: [
        "git preview:",
        "• `git status` see local changes",
        "• `git diff` inspect what will change",
        "• `git log --oneline` browse history",
      ],
      tip: "Keep commits small and descriptive; use a clean PR diff for reviewers.",
    };
  }

  // Linux quick guidance.
  if (cmd === "pwd")
    return { lines: ["/home/sahil/portfolio (preview)"], tip: "Use absolute paths to avoid “works on my machine” issues." };
  if (cmd.startsWith("grep "))
    return {
      lines: ["Searching… (preview)"],
      tip: "Use `grep -n` for line numbers and quote the pattern to avoid shell surprises.",
    };
  if (cmd.startsWith("cd "))
    return { lines: [`Moved to ${cmd.replace("cd ", "")} (preview)`], tip: "Use `cd -` to return to the previous directory." };

  // Claude Superpack quick guidance.
  if (cmd.startsWith("claude-superpack")) {
    return {
      lines: [
        "claude-superpack preview:",
        "• `npx @sahilbnsll/claude-superpack` - Status and always-on context cost",
        "• `npx @sahilbnsll/claude-superpack doctor` - Check for duplicate installs and stale v4 skills",
        "• `npx @sahilbnsll/claude-superpack install` - Install the 9 skills into ~/.claude/skills/",
        "• `npx @sahilbnsll/claude-superpack uninstall` - Remove the skills",
      ],
      tip: "Nine risk-tiered skills at ~742 tokens always-on, down 73% from the old 33-skill v4.",
    };
  }

  // Naukri Bot quick guidance.
  if (cmd.includes("export_cookies.py") || cmd.includes("debug_local.py") || cmd.startsWith("python3 naukri_bot.py")) {
    return {
      lines: [
        "naukri-bot preview:",
        "• Launching visible browser context to solve OTP...",
        "• Extracting persistent session cookies...",
        "• ✓ Session exported. Paste base64 string into Render environment.",
      ],
      tip: "Session persistence bypassing OTP is crucial for 24/7 headless automation reliability.",
    };
  }

  // Fallback: always respond with something useful.
  return {
    lines: [
      `Unknown command: ${cmd}`,
      "Try:",
      "  help",
      "  whoami",
      "  ls projects",
    ],
    tip: "This terminal is portfolio-specific. Use the `ls` commands to explore.",
  };
}

export default function InteractiveTerminal({
  className,
}: {
  className?: string;
}) {
  const router = useRouter();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [lines, setLines] = useState<Line[]>([
    {
      kind: "out",
      text: "Sahil Terminal — type `help` to explore skills, experience, projects and articles.",
    },
  ]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const didInitRef = useRef(false);

  const scrollEnd = useCallback(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, []);

  useEffect(() => {
    // Avoid jumping the whole page down to the terminal on initial load.
    if (!didInitRef.current) {
      didInitRef.current = true;
      return;
    }
    scrollEnd();
  }, [lines, scrollEnd]);

  // Intentionally do NOT auto-focus on mount:
  // focusing would scroll the page down to the terminal.

  const run = useCallback(
    (raw: string) => {
      const cmd = normalizeCmd(raw);
      if (busy) return;

      if (cmd.startsWith("open ")) {
        const name = cmd.replace(/^open\s+/, "").replace(/^#/, "").trim();

        setBusy(true);
        setLines((L) => [...L, { kind: "cmd", text: PROMPT + raw }]);

        const say = (text: string) => setLines((L) => [...L, { kind: "out", text }]);
        const delay = prefersReducedMotion ? 0 : 250;
        window.setTimeout(() => {
          setDraft("");
          setBusy(false);

          if (PROJECT_SLUGS.has(name)) {
            say(`Opening case study: /projects/${name}`);
            router.push(`/projects/${name}`);
          } else if (SITE_POST_SLUGS.has(name)) {
            say(`Opening article: /blog/${name}`);
            router.push(`/blog/${name}`);
          } else if (ROUTES[name]) {
            say(`Opening ${ROUTES[name]}`);
            router.push(ROUTES[name]);
          } else if (HOME_SECTIONS.includes(name)) {
            const el = document.getElementById(name);
            if (el) {
              say(`Scrolling to #${name}`);
              el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
            } else {
              say(`The ${name} section isn't on this page right now.`);
            }
          } else {
            say("Nothing to open by that name. Try `ls projects`, `ls blog` or `open contact`.");
          }
        }, delay);

        return;
      }

      if (cmd === "clear") {
        setLines([{ kind: "out", text: "Cleared. Type `help` for common commands." }]);
        setDraft("");
        return;
      }

      setBusy(true);
      setLines((L) => [...L, { kind: "cmd", text: PROMPT + raw }]);

      const delay = prefersReducedMotion ? 0 : 320;
      window.setTimeout(() => {
        const pack = getResponseForCmd(cmd);
        if (pack) {
          setLines((L) => [
            ...L,
            ...pack.lines.map((text) => ({ kind: "out" as const, text })),
            ...(pack.tip
              ? [{ kind: "tip" as const, text: `Tip: ${pack.tip}` }]
              : []),
          ]);
        } else {
          setLines((L) => [
            ...L,
            {
              kind: "out",
              text: "No preview found. Try `help` for common workflows.",
            },
          ]);
        }
        setDraft("");
        setBusy(false);
      }, delay);
    },
    [busy, prefersReducedMotion, router],
  );

  const chips = [
    "help",
    "whoami",
    "ls projects",
    "route argocd",
    "ls blog",
    "contact",
    "clear",
  ];

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border/70 bg-term text-term-fg shadow-xl ring-1 ring-term-line",
        className,
      )}
      onMouseDown={() => inputRef.current?.focus()}
    >
      <div className="border-b border-term-line bg-term-chrome px-3 py-2 text-micro font-mono text-term-muted">
        Sahil Terminal
      </div>
      <div className="relative max-h-[280px] min-h-[220px] overflow-y-auto p-3 font-mono text-micro leading-relaxed sm:max-h-[320px] sm:text-xs">
        {lines.map((line, idx) => (
          <div
            key={`${idx}-${line.text.slice(0, 24)}`}
            className={cn(
              "whitespace-pre-wrap break-words",
              line.kind === "cmd" && "text-term-accent",
              line.kind === "out" &&
                (line.text.startsWith("===")
                  ? "my-1 rounded-md border border-term-line bg-term-key px-2 py-1 font-semibold text-term-fg"
                  : line.text.startsWith("- ")
                    ? "pl-2 text-term-fg"
                    : line.text.startsWith("Try:")
                      ? "text-term-fg"
                      : "text-term-fg-2"),
              line.kind === "tip" &&
                "mt-1 border-l-2 border-term-warn pl-2 text-term-warn",
            )}
          >
            {line.text}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div
        className="border-t border-term-line bg-term-chrome px-2 py-2"
        onMouseDown={() => inputRef.current?.focus()}
      >
        <div className="mb-2 flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button
              key={c}
              type="button"
              disabled={busy}
              onClick={() => run(c)}
              className="touch-target rounded-md border border-term-line bg-term-key px-2 py-1 text-micro text-term-fg-2 transition-[border-color,color,transform] duration-quick hover:border-term-accent/40 hover:text-term-fg active:scale-[0.97] disabled:opacity-40"
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="shrink-0 font-mono text-micro text-term-accent">
            {PROMPT}
          </span>
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (busy || !draft.trim()) return;
                run(draft);
              }
            }}
            disabled={busy}
            style={{ caretColor: "#34d399" }}
            className="min-w-0 flex-1 bg-transparent px-0 py-0.5 font-mono text-micro text-term-fg caret-term-accent outline-none"
            aria-label="Terminal command input"
          />
        </div>
      </div>
    </div>
  );
}
