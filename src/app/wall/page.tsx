import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import DrawPad from "@/components/wall/DrawPad";
import Drawing from "@/components/wall/Drawing";
import WallItem from "@/components/wall/WallItem";
import { dbReady } from "@/lib/db";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";
import { newestPanels } from "@/lib/wall-data";

export const metadata = metadataFor("wall");
export const revalidate = 3600;

/** /wall: draw one manga panel and leave it on the site. Approved ones hang below. */
export default async function WallPage() {
  const up = await newestPanels();
  return (
    <>
      <JsonLd data={breadcrumbSchema([["The wall", "/wall"]])} />
      <JsonLd data={pageSchemaFor("wall")} />
      <PageHeader
        eyebrow="The wall"
        bubble="Stick figures welcome."
        title={
          <>
            Leave me <span className="italic text-accent">a panel</span>
          </>
        }
        lead="Every volume needs a page by someone else. Draw something, sign it or don't."
      />
      <div className="container-page pb-16">
        <DrawPad open={dbReady()} />
      </div>
      <section aria-labelledby="wall-up" className="container-page pb-20">
        <h2 id="wall-up" className="display border-b-[3px] border-frame pb-4 text-3xl">
          {up.length ? "On the wall" : "Nothing up yet"}
        </h2>
        {up.length ? (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {up.map((p) => (
              <li key={p.id}>
                <WallItem {...p}>
                  <Drawing art={p} />
                </WallItem>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 max-w-prose leading-relaxed text-ink-2">
            The first panel gets the whole wall to itself. A server is a fine place to start: it&apos;s under Stamp. Draw the fire yourself.
          </p>
        )}
      </section>
    </>
  );
}
