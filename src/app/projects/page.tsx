import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, WEBSITE_ID, absoluteUrl, breadcrumbSchema, personRef } from "@/lib/seo";
import ProjectsClient from "./ProjectsClient";
import { CARD_PROJECTS } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Case studies by Sahil Bansal, DevOps and cloud engineer: AWS, Terraform, Kubernetes, CI/CD, observability, AI tools and web apps.",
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

// Structured data: the page is a collection of case studies, each one a listed item, so search
// engines can show the projects as a list and tie each one to this page. `<` is escaped so content
// can never close the script tag.
const COLLECTION_LD = JSON.stringify([
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/projects#page`,
    url: absoluteUrl("/projects"),
    name: "Projects | Sahil Bansal",
    isPartOf: { "@id": WEBSITE_ID },
    author: personRef,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: CARD_PROJECTS.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.name,
        url: absoluteUrl(p.href ?? `/projects/${p.slug}`),
      })),
    },
  },
  breadcrumbSchema([["Projects", "/projects"]]),
]).replace(/</g, "\\u003c");

export default function ProjectPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: COLLECTION_LD }} />
      <ProjectsClient projects={CARD_PROJECTS} />
    </>
  );
}
