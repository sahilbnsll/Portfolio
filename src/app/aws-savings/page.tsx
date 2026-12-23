import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import SavingsEstimator from "@/components/tools/SavingsEstimator";
import BookCall from "@/components/contact/BookCall";
import careerData from "@/data/career.json";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";
import { CONTACT_LINK } from "@/components/nav";

export const metadata = metadataFor("savings");

/** The résumé line this tool comes from, read from the résumé itself so the two never disagree. */
function proof() {
  for (const job of careerData.career) {
    for (const role of job.positions) {
      const line = (role.description as string[]).find((d) => /^Cut AWS spend/i.test(d));
      if (line) return { line, at: job.name };
    }
  }
  return null;
}

/**
 * /aws-savings: a rough estimate of what an AWS bill could lose, lever by lever, built from the
 * same levers as Sahil's own cost work. It runs entirely in the browser.
 */
export default function SavingsPage() {
  const p = proof();
  return (
    <>
      <JsonLd data={breadcrumbSchema([["AWS savings estimator", "/aws-savings"]])} />
      <JsonLd data={pageSchemaFor("savings")} />
      <PageHeader
        eyebrow="AWS savings estimator"
        bubble="Same levers I pull on a real audit."
        title={
          <>
            How much could your AWS bill <span className="italic text-accent">lose?</span>
          </>
        }
      />
      <section aria-label="Estimator" className="container-page pb-16">
        <SavingsEstimator />
      </section>
      <section aria-labelledby="savings-next" className="container-page pb-20">
        <div className="grid gap-8 border-t-2 border-frame pt-12 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <h2 id="savings-next" className="display text-3xl">
              Want the real number?
            </h2>
            {p && (
              <p className="speech mt-6 text-[0.95rem] leading-snug text-ink">
                {p.line}, at {p.at}.
              </p>
            )}
            <p className="mt-6 text-ink-2">
              An audit reads your actual Cost and Usage Report, not a slider. You get the spend broken down by service and team,
              and a plan ranked by saving.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <BookCall />
            <Link href={`${CONTACT_LINK.href}?topic=${encodeURIComponent("Contract or freelance")}`} className="cta-link">
              Ask for an audit <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
