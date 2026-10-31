import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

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
    title: "Sahil Bansal Resume | DevOps, Cloud & Infrastructure",
    description:
      "Interactive resume of Sahil Bansal, DevOps, Cloud & Infrastructure Engineer: AWS, Terraform and Kubernetes work at Buyogo AG, Capgemini and Qapita Fintech.",
    keywords: ["Sahil Bansal resume", "DevOps Engineer resume", "Cloud Engineer resume", "AWS", "Terraform", "Kubernetes"],
  },
  contact: {
    path: "/contact",
    title: "Contact: DevOps, Platform & SRE Roles",
    description:
      "Contact Sahil Bansal, DevOps, Cloud & Infrastructure Engineer in Gurugram, India, open to DevOps, platform, SRE and cloud roles. Email or book a call.",
    keywords: ["Hire DevOps Engineer", "DevOps Engineer Gurugram", "Platform Engineer", "SRE", "Cloud Infrastructure Engineer"],
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy",
    description:
      "How sahilbansal.net, Sahil Bansal's portfolio, handles visitor data: no tracking cookies, chatbot messages kept to improve the site, email used only to reply.",
  },
  architecture: {
    path: "/architecture",
    title: "Cloud Architecture & Delivery Pipeline",
    description:
      "How a request moves through a multi-tenant AWS platform (NLB, ALB, EKS, SQS, observability) and how a change reaches production through GitOps.",
  },
} as const;

type PageKey = keyof typeof PAGES;

/** Full metadata for one of the fixed pages. */
export function metadataFor(key: PageKey, extra: Partial<Parameters<typeof pageMetadata>[0]> = {}): Metadata {
  const page = PAGES[key];
  return pageMetadata({
    title: page.title,
    // The resume title already carries the name.
    absoluteTitle: key === "resume",
    description: page.description,
    path: page.path,
    ...("keywords" in page ? { keywords: [...page.keywords] } : {}),
    ...extra,
  });
}
