import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/seo";
import { PAGES } from "@/lib/seo-pages";

// Structured data for the resume: a profile page about Sahil, plus breadcrumbs.
export default function ResumeLayout({ children }: { children: React.ReactNode }) {
  const { path, title, description } = PAGES.resume;
  return (
    <>
      <JsonLd data={[webPageSchema({ type: "ProfilePage", path, name: title, description }), breadcrumbSchema([["Resume", path]])]} />
      {children}
    </>
  );
}
