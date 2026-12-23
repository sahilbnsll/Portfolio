import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import SavingsEstimator from "@/components/tools/SavingsEstimator";
import BookCall from "@/components/contact/BookCall";
import careerData from "@/data/career.json";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { absoluteUrl, breadcrumbSchema } from "@/lib/seo";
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

/** The tool itself, for search engines: free, and it runs in a browser. */
const APP = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": `${absoluteUrl("/aws-savings")}#app`,
  name: "AWS savings estimator",
  url: absoluteUrl("/aws-savings"),
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList: [
    "Reads a Cost Explorer CSV or AWS CLI export in the browser",
    "Ranks eleven ways to cut the bill",
    "AWS CLI and Terraform for each step",
    "Twelve-month forecast",
    "Share link, checklist, CSV and PDF",
  ],
};

const QUESTIONS: { q: string; a: string }[] = [
  {
    q: "Is it safe to put a real bill in here?",
    a: "The file is read by the page in your browser. There is no upload and no account, and the numbers are kept only in your browser's own storage. The command only asks AWS for costs and usage, never for what is inside your account.",
  },
  {
    q: "Where do the numbers come from?",
    a: "Prices and one-year discounts are from AWS's public price lists for us-east-1, read in December 2026. Shares like “30–60% of volumes are still gp2” are typical ranges, marked Assumed. Import a bill or fill in a count and they are replaced with yours, marked Counted.",
  },
  {
    q: "Why is the answer a range?",
    a: "Because nobody can know how over-sized your servers are from a bill alone. Every step works from what the ones before it left, so the total never counts a dollar twice, and the low end assumes most things go only half as well as they could.",
  },
  {
    q: "Why does committing come last?",
    a: "A Savings Plan is a promise to keep spending. If you sign it first and shrink afterwards, you pay for servers you no longer run. Clean up, resize and move first, then commit to what is left.",
  },
];

/**
 * /aws-savings: reads an AWS bill in the browser and writes a plan to cut it, built from the same
 * steps as Sahil's own cost work.
 */
export default function SavingsPage() {
  const p = proof();
  return (
    <>
      <JsonLd data={breadcrumbSchema([["AWS savings estimator", "/aws-savings"]])} />
      <JsonLd data={pageSchemaFor("savings")} />
      <JsonLd data={APP} />
      <PageHeader
        eyebrow="AWS savings estimator"
        bubble="Same steps I take on a real audit."
        lead="Paste a real bill or type in a rough one. You get a plan, step by step, with the commands to carry it out."
        title={
          <>
            How much could your AWS bill <span className="italic text-accent">lose?</span>
          </>
        }
      />
      <section aria-label="Estimator" className="container-page pb-16">
        <SavingsEstimator />
      </section>
      <section aria-labelledby="savings-questions" className="container-page pb-16 print:hidden">
        <h2 id="savings-questions" className="display text-3xl">
          Fair questions
        </h2>
        <dl className="mt-7 grid gap-x-12 gap-y-8 border-t-2 border-frame pt-8 md:grid-cols-2">
          {QUESTIONS.map(({ q, a }) => (
            <div key={q}>
              <dt className="text-lg font-semibold">{q}</dt>
              <dd className="mt-2 max-w-[62ch] leading-relaxed text-ink-2">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="savings-next" className="container-page pb-20 print:hidden">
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
              A bill shows what you pay, not why. An audit looks at utilisation, architecture and who owns what, and ends with the
              changes made, not only listed.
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
