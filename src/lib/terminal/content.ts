/**
 * Long-form notes the terminal serves as files (`cat cost-optimization.md`,
 * `cat incident-01.log`). Written by Sahil; moved here unchanged from the old terminal.
 */

export const COST_OPTIMIZATION = [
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
];

export const INCIDENT_01 = [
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
];

/** Where the pieces of this site live, for `open` and `ls`. */
export const CAL_URL = "https://cal.com/sahilbansal/quick-chat-with-sahil";
export const REPO_URL = "https://github.com/sahilbnsll/Portfolio";

/** Home page sections `open <name>` can scroll to, in page order. */
export const HOME_SECTIONS = [
  "how-i-work",
  "work",
  "experience",
  "skills",
  "activity",
  "terminal",
  "recommendations",
  "writing",
  "services",
] as const;

/** Older or friendlier names for home sections, so `open github` still lands somewhere real. */
export const SECTION_ALIASES: Record<string, (typeof HOME_SECTIONS)[number]> = {
  comic: "how-i-work",
  "selected-work": "work",
  stack: "skills",
  toolbox: "skills",
  github: "activity",
  testimonials: "recommendations",
  posts: "writing",
  hire: "services",
};

/** Pages `open <name>` can navigate to. */
export const ROUTES: Record<string, string> = {
  home: "/",
  blog: "/blog",
  contact: "/contact",
  resume: "/resume",
  incidents: "/incidents",
  "on-call": "/on-call",
  oncall: "/on-call",
  "aws-savings": "/aws-savings",
  "terraform-plan": "/terraform-plan",
  "break-it": "/break-it",
  downtime: "/downtime",
  "job-match": "/job-match",
  recruiter: "/recruiter",
  stamps: "/stamps",
  wall: "/wall",
  projects: "/projects",
  about: "/about",
  architecture: "/projects/merchant-platform#architecture",
  privacy: "/privacy",
  terms: "/terms",
  cookies: "/cookies",
};
