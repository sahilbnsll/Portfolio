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
