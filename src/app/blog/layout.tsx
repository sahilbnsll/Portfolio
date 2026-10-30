import type { Metadata } from "next";
import { SITE_URL, X_HANDLE } from "@/lib/seo";

const title = "Blog";
const description =
  "Articles by Sahil Bansal on Terraform and Terragrunt, Kubernetes, CI/CD, database migrations, security, AI infrastructure and observability, written from real production work.";

export const metadata: Metadata = {
  title: { default: title, template: "%s | Sahil Bansal" },
  description,
  keywords: ["DevOps blog", "Terraform", "Terragrunt", "Kubernetes", "CI/CD", "Observability", "Cloud security", "AI infrastructure"],
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/blog`,
  },
  twitter: {
    site: X_HANDLE,
    creator: X_HANDLE,
    card: "summary_large_image",
    title,
    description,
  },
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
