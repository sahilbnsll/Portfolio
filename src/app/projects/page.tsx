import type { Metadata } from "next";
import { SITE_NAME, absoluteUrl } from "@/lib/seo";
import ProjectsClient from "./ProjectsClient";
import { CARD_PROJECTS } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Production DevOps case studies, AWS cloud architectures, Terraform modules, Kubernetes deployments, and automated pipelines architected and deployed by Sahil Bansal.",
  alternates: {
    canonical: absoluteUrl("/projects"),
  },
  openGraph: {
    title: "Projects | Sahil Bansal",
    description:
      "Production DevOps case studies, AWS cloud architectures, Terraform modules, Kubernetes deployments, and automated pipelines.",
    url: absoluteUrl("/projects"),
    siteName: SITE_NAME,
    type: "website",
  },
};

export default function ProjectPage() {
  return <ProjectsClient projects={CARD_PROJECTS} />;
}
