import { jsonLd } from "@/lib/seo";
import { siteGraph } from "@/lib/seo-schema";

/**
 * Structured data. With no props it renders the site-wide Person + WebSite graph (root layout);
 * with `data` it renders that object, e.g. a page's breadcrumbs.
 */
export default function JsonLd({ data }: { data?: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data ?? siteGraph()) }} />;
}
