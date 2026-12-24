import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import BreakIt from "@/components/breakit/BreakIt";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";
import { toolSchema } from "@/lib/seo-tools";

export const metadata = metadataFor("breakit");

const link = "font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4";

/** /break-it: a two-zone platform visitors can break, and switch the safety nets off. */
export default function BreakItPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Break the system", "/break-it"]])} />
      <JsonLd data={pageSchemaFor("breakit")} />
      <JsonLd data={toolSchema("/break-it", "Break the system", "DeveloperApplication", ["Availability zone failure", "Traffic spikes and autoscaling", "Bad deploys and canaries", "Database failover"])} />
      <PageHeader
        eyebrow="Break the system"
        bubble="Go on. That's what it's for."
        title={
          <>
            Break it. <span className="italic text-accent">I&apos;ll wait.</span>
          </>
        }
        lead="A small copy of the kind of platform I run: two zones, one database and hundreds of merchants sending orders. Take something away and see what holds."
      />
      <div className="container-page pb-16">
        <BreakIt />
      </div>
      <section aria-labelledby="breakit-true" className="container-page pb-16">
        <h2 id="breakit-true" className="display text-3xl">
          How real is it?
        </h2>
        <p className="mt-4 max-w-prose leading-relaxed text-ink-2">
          It&apos;s a simplified model running in your browser, about ten times faster than life. The order things fail in is right; the exact numbers are
          mine. The error budget is what a 99.99% promise allows in a month: 4 minutes 19 seconds. The real thing is in{" "}
          <Link href="/projects/merchant-platform" className={link}>
            the merchant platform case study
          </Link>
          , and what went wrong with it is in{" "}
          <Link href="/incidents" className={link}>
            the incident reports
          </Link>
          .
        </p>
      </section>
    </>
  );
}
