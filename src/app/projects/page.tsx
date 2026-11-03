import type { Metadata } from "next";
import { SITE_URL, WEBSITE_ID, absoluteUrl, breadcrumbSchema, personRef } from "@/lib/seo";
import { metadataFor } from "@/lib/seo-pages";
import ProjectsClient from "./ProjectsClient";
import { CARD_PROJECTS, PROJECTS } from "@/lib/projects";

export const metadata: Metadata = metadataFor("projects");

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
      <ProjectsClient
        projects={CARD_PROJECTS}
        slides={PROJECTS.filter((p) => p.image).map((p) => ({
          name: p.name,
          category: p.category,
          image: p.image!,
          href: p.href ?? `/projects/${p.slug}`,
          metric: p.metrics?.[0],
        }))}
      />
    </>
  );
}
