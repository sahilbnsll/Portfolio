import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/seo";
import { PAGES, metadataFor } from "@/lib/seo-pages";

// Same as the page's own metadata (src/lib/seo-pages.ts), so both always agree.
export const metadata: Metadata = metadataFor("contact");

// Structured data: a contact page about Sahil, plus breadcrumbs.
export default function ContactLayout({ children }: { children: React.ReactNode }) {
  const { path, title, description } = PAGES.contact;
  return (
    <>
      <JsonLd data={[webPageSchema({ type: "ContactPage", path, name: title, description }), breadcrumbSchema([["Contact", path]])]} />
      {children}
    </>
  );
}
