import type { Metadata } from "next";
import { pageMetadata, webPageSchema } from "@/lib/seo";

/**
 * Titles and descriptions for the site's fixed pages, in one place so a section's layout and its
 * page can't drift apart. Titles get " | Sahil Bansal" from the root template (about 50-55
 * characters in all); descriptions are about 150-160 characters.
 */
export const PAGES = {
  projects: {
    path: "/projects",
    title: "DevOps & Cloud Infrastructure Projects",
    description:
      "Case studies by Sahil Bansal: Terraform on AWS, Kubernetes platforms, CI/CD pipelines, observability and zero-downtime migrations, with measured results.",
    keywords: ["DevOps projects", "Cloud infrastructure case studies", "Terraform", "AWS", "Kubernetes", "CI/CD", "Observability"],
  },
  blog: {
    path: "/blog",
    title: "DevOps, Cloud & Infrastructure Blog",
    description:
      "Articles by Sahil Bansal on Terraform, Kubernetes, CI/CD security, database migrations, observability and AI infrastructure, written from real production work.",
    keywords: ["DevOps blog", "Cloud infrastructure blog", "Terraform", "Terragrunt", "Kubernetes", "CI/CD security", "Observability"],
  },
  resume: {
    path: "/resume",
    title: "Sahil Bansal Resume | DevOps & Platform Engineer",
    description:
      "Resume of Sahil Bansal, DevOps & Platform Engineer: AWS, Terraform and Kubernetes work at BNY Finserv, Buyogo AG, Capgemini and Qapita Fintech.",
    keywords: ["Sahil Bansal resume", "DevOps Engineer resume", "Cloud Engineer resume", "AWS", "Terraform", "Kubernetes"],
  },
  contact: {
    path: "/contact",
    title: "Contact: DevOps, Platform & SRE Roles",
    description:
      "Contact Sahil Bansal, DevOps & Platform Engineer in Gurugram, India, open to DevOps, platform, SRE and cloud roles. Email or book a call.",
    keywords: ["Hire DevOps Engineer", "DevOps Engineer Gurugram", "Platform Engineer", "SRE", "Cloud Infrastructure Engineer"],
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy",
    description:
      "How sahilbansal.net handles your data: no tracking cookies, chat messages passed to AI providers but not stored by the site, contact details used only to reply.",
  },
  about: {
    path: "/about",
    title: "About Sahil Bansal | DevOps & Platform Engineer",
    description:
      "Sahil Bansal is a DevOps and platform engineer from Rajasthan, based in Gurugram: how he works, his views on reliability, his education and certifications.",
  },
  terms: {
    path: "/terms",
    title: "Terms of Use",
    description:
      "The terms for using sahilbansal.net: who owns its content and code samples, what the AI assistant can and cannot promise, and how the contact form is used.",
  },
  cookies: {
    path: "/cookies",
    title: "Cookie Policy",
    description: "sahilbansal.net sets no tracking or advertising cookies. What it does store in your browser, and why.",
  },
  now: {
    path: "/now",
    title: "Now: What Sahil Is Working On",
    description:
      "What Sahil Bansal, DevOps and platform engineer, is doing now: building BNYPay's AWS foundation at BNY Finserv, writing, and what he is open to next.",
  },
  uses: {
    path: "/uses",
    title: "Uses: Tools, Stack and How This Site Is Built",
    description:
      "The tools Sahil Bansal uses for DevOps and platform work (AWS, Terraform, Kubernetes, GitHub Actions) and the stack this site is built and tested with.",
  },
  savings: {
    path: "/aws-savings",
    title: "AWS Savings Estimator: Where Your Bill Shrinks",
    description:
      "Free AWS savings calculator. Paste your Cost Explorer bill and get a step-by-step plan to cut it, with commands. Your numbers never leave your browser.",
    keywords: ["AWS cost optimization", "AWS savings calculator", "reduce AWS bill", "Cost Explorer", "FinOps", "Savings Plans", "Spot instances", "NAT gateway cost"],
  },
  incidents: {
    path: "/incidents",
    title: "Incidents: Postmortems from Production",
    description:
      "Postmortems by Sahil Bansal: what broke in production, the root cause, the fix and what changed after, plus config files from the platforms behind them.",
    keywords: ["postmortem", "incident report", "SRE", "root cause analysis", "production incidents", "Terraform"],
  },
  oncall: {
    path: "/on-call",
    title: "You're On Call: A Playable Production Incident",
    description:
      "A P1 from a real merchant platform, playable in your browser. Read the graphs and logs, find the root cause, fix it, then compare with the postmortem.",
    keywords: ["incident response game", "SRE game", "on-call simulator", "incident simulation", "PgBouncer", "N+1 query", "postmortem"],
  },
  downtime: {
    path: "/downtime",
    title: "Downtime Calculator: Uptime to Minutes and Money",
    description:
      "Turn 99.9% or 99.99% uptime into the minutes of downtime it allows a day, month and year. Add up dependent services and see what an outage costs.",
    keywords: ["downtime calculator", "uptime calculator", "99.99 uptime", "sla calculator", "slo calculator", "error budget calculator", "cost of downtime", "five nines"],
  },
  recruiter: {
    path: "/recruiter",
    title: "For Recruiters: Sahil Bansal, DevOps Engineer",
    description:
      "Everything to shortlist a DevOps engineer on one page: screening facts, results with proof, skill depth and gaps, references, and a job description check.",
    keywords: ["hire devops engineer", "devops engineer india", "sre candidate", "devops engineer cv", "aws engineer for hire", "Sahil Bansal"],
  },
  jobmatch: {
    path: "/job-match",
    title: "Job Match: Is Sahil Right for Your Role?",
    description:
      "Recruiters: paste any tech job description and see Sahil Bansal's matching work, with proof for each requirement and an honest list of gaps.",
    keywords: ["hire devops engineer", "devops engineer india", "sre candidate", "platform engineer portfolio", "aws engineer for hire", "Sahil Bansal"],
  },
  wall: {
    path: "/wall",
    title: "The Wall: Leave a Drawing",
    description: "Draw one manga panel in your browser and leave it on Sahil Bansal's portfolio. Sign it or don't. Every panel is looked at before it goes up.",
    keywords: ["guestbook", "drawing guestbook", "visitor wall", "manga portfolio", "Sahil Bansal"],
  },
  stamps: {
    path: "/stamps",
    title: "Your Collector's Card",
    description: "Every case study, essay and tool you finish on Sahil Bansal's portfolio leaves a stamp on this card. It's kept in your own browser, nowhere else.",
    keywords: ["Sahil Bansal", "portfolio", "reading stamps"],
  },
  breakit: {
    path: "/break-it",
    title: "Break the System: a Live Failure Simulator",
    description:
      "Take down a zone, flood it with traffic or ship a bad version, and watch a cloud platform fail or recover. Switch off a safety net to see what it was for.",
    keywords: ["chaos engineering simulator", "high availability demo", "availability zone failure", "multi-az failover", "kubernetes autoscaling demo", "canary deployment", "connection pooling", "site reliability"],
  },
  tfplan: {
    path: "/terraform-plan",
    title: "Terraform Plan Checker: Safe to Apply?",
    description:
      "Paste a Terraform plan and see what it would delete, replace or open to the internet before you apply. Free, and the plan never leaves your browser.",
    keywords: ["terraform plan checker", "terraform plan review", "terraform show json", "terraform destroy safety", "infrastructure as code", "moved block", "security group 0.0.0.0/0"],
  },
  status: {
    path: "/status",
    title: "Status: Live Checks, Deploys and Budgets",
    description:
      "Is sahilbansal.net up? Live checks from your own browser, the latest production deploys from Vercel, and the performance budgets every build must meet.",
  },
} as const;

type PageKey = keyof typeof PAGES;

/** Full metadata for one of the fixed pages. */
export function metadataFor(key: PageKey, extra: Partial<Parameters<typeof pageMetadata>[0]> = {}): Metadata {
  const page = PAGES[key];
  return pageMetadata({
    title: page.title,
    // These titles already carry the name.
    absoluteTitle: key === "resume" || key === "about",
    description: page.description,
    path: page.path,
    ...("keywords" in page ? { keywords: [...page.keywords] } : {}),
    ...extra,
  });
}

/** What kind of page each fixed page is, for its structured data (schema.org types). */
export function pageSchemaFor(key: PageKey, type?: Parameters<typeof webPageSchema>[0]["type"]) {
  const { path, title, description } = PAGES[key];
  return webPageSchema({ type, path, name: title, description });
}
