import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import Downtime from "@/components/tools/Downtime";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";
import { toolSchema } from "@/lib/seo-tools";
import { allowed, PERIODS, showTarget, spell, TARGETS } from "@/lib/uptime";

export const metadata = metadataFor("downtime");

const link = "font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4";

/** /downtime: what an uptime target allows, what it takes and what it costs. */
export default function DowntimePage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Downtime calculator", "/downtime"]])} />
      <JsonLd data={pageSchemaFor("downtime")} />
      <JsonLd
        data={toolSchema("/downtime", "Downtime calculator", "BusinessApplication", [
          "Downtime allowed per day, month and year",
          "Combined uptime of dependent services",
          "Cost of an outage",
        ])}
      />
      <PageHeader
        eyebrow="Downtime calculator"
        bubble="Four nines? That's four minutes."
        title={
          <>
            How long can it <span className="italic text-accent">stay down?</span>
          </>
        }
        lead="Turn an uptime promise into minutes, and the minutes into money."
      />
      <div className="container-page pb-20">
        <Downtime />
      </div>
      <section aria-labelledby="uptime-table" className="container-page pb-16">
        <h2 id="uptime-table" className="display text-3xl">
          All of them at once
        </h2>
        <div className="mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Uptime table, scrolls sideways">
          <table className="w-full min-w-[40rem] text-left">
            <thead>
              <tr className="border-b-2 border-frame">
                <th scope="col" className="py-3 pr-4">
                  Uptime
                </th>
                {PERIODS.map((p) => (
                  <th key={p.id} scope="col" className="py-3 pr-4 font-semibold">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TARGETS.map((t) => (
                <tr key={t} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 font-mono">
                    {showTarget(t)}
                  </th>
                  {PERIODS.map((p) => (
                    <td key={p.id} className="py-3 pr-4 font-mono text-sm tabular-nums">
                      {spell(allowed(t, p.seconds))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-8 max-w-prose leading-relaxed text-ink-2">
          A month is 30 days here. To see where the minutes go,{" "}
          <Link href="/break-it" className={link}>
            break a system
          </Link>{" "}
          and watch its error budget, or{" "}
          <Link href="/on-call" className={link}>
            take a call
          </Link>{" "}
          with the clock running.
        </p>
      </section>
    </>
  );
}
