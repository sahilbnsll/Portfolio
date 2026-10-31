import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/seo";
import { PAGES } from "@/lib/seo-pages";

// Structured data for the privacy policy: the page and its breadcrumbs.
export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  const { path, title, description } = PAGES.privacy;
  return (
    <>
      <JsonLd data={[webPageSchema({ path, name: `${title} | Sahil Bansal`, description }), breadcrumbSchema([["Privacy policy", path]])]} />
      {children}
    </>
  );
}
