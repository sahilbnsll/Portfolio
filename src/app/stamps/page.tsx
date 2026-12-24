import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import StampCard, { type Shelf } from "@/components/stamps/StampCard";
import { hrefOf, isExternal, POSTS } from "@/lib/blog";
import { getProjectDetailUrl } from "@/lib/project-utils";
import { PROJECTS } from "@/lib/projects";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";
import { TOOL_STAMPS } from "@/lib/stamps";

export const metadata = metadataFor("stamps");

/** /stamps: a collector's card of everything a visitor has finished. */
export default function StampsPage() {
  const shelves: Shelf[] = [
    {
      name: "Case studies",
      how: "Read one to the end.",
      items: PROJECTS.flatMap((p) => (getProjectDetailUrl(p) ? [{ href: getProjectDetailUrl(p)!, title: p.name }] : [])),
    },
    {
      name: "Essays",
      how: "Read one to the end.",
      items: POSTS.filter((p) => !p.comingSoon && !isExternal(p)).map((p) => ({ href: hrefOf(p), title: p.title })),
    },
    { name: "Things to try", how: "Use one for a moment.", items: TOOL_STAMPS.map(([href, title]) => ({ href, title })) },
  ];
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Stamps", "/stamps"]])} />
      <JsonLd data={pageSchemaFor("stamps")} />
      <PageHeader
        eyebrow="Stamps"
        bubble="No prizes. Just stamps."
        title={
          <>
            Your <span className="italic text-accent">collector&apos;s card</span>
          </>
        }
      />
      <div className="container-page pb-20">
        <StampCard shelves={shelves} />
      </div>
    </>
  );
}
