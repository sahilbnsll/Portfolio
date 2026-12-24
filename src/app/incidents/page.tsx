import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import IncidentIndex from "@/components/incidents/IncidentIndex";
import Artefacts from "@/components/incidents/Artefacts";
import { TOPOLOGY, TOPOLOGY_ORDER } from "@/data/architecture";
import { allIncidents, isList, item, REPORT_001 } from "@/lib/incidents";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";

export const metadata = metadataFor("incidents");

/**
 * /incidents: the full postmortem (the same report the terminal serves as `cat incident-01.log`),
 * every incident written up in the case studies, and config files from the merchant platform.
 */
export default function IncidentsPage() {
  const r = REPORT_001;
  const incidents = allIncidents();
  const files = TOPOLOGY_ORDER.map((id) => TOPOLOGY.find((n) => n.id === id))
    .filter((n): n is (typeof TOPOLOGY)[number] => Boolean(n))
    .map((n) => ({ filename: n.specCode.filename, part: n.label, code: n.specCode.code }));
  const [, headline] = r.title.split(/\s+—\s+/);

  return (
    <>
      <JsonLd data={breadcrumbSchema([["Incidents", "/incidents"]])} />
      <JsonLd data={pageSchemaFor("incidents")} />
      <PageHeader
        eyebrow="Incidents"
        bubble="What broke, why, and what stops it twice."
        title={
          <>
            What broke, <span className="italic text-accent">and what I changed.</span>
          </>
        }
      />

      <section aria-labelledby="report-title" className="container-page pb-20">
        <article className="manga-sheet lg:grid-cols-[18rem_1fr]">
          <header className="manga-cell !bg-panel p-6 sm:p-8">
            <p className="comic-caption">Postmortem #001</p>
            <h2 id="report-title" className="display mt-5 text-3xl leading-tight">
              {headline ?? r.title}
            </h2>
            <dl className="mt-6 space-y-4">
              {r.meta.map((m) => (
                <div key={m.label}>
                  <dt className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-2">{m.label}</dt>
                  <dd className="mt-0.5 font-semibold">{m.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-sm text-ink-2">
              Also in the site&apos;s terminal: <code className="font-mono text-ink">cat incident-01.log</code>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/on-call" className="btn-primary">
                Play this incident
              </Link>
              <Link href="/projects/merchant-platform" className="cta-link">
                The platform <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </header>
          <div className="manga-cell divide-y-2 divide-frame/15 p-6 sm:p-8">
            {r.sections.map((s) => (
              <section key={s.heading} aria-labelledby={`r-${s.heading}`} className="py-5 first:pt-0 last:pb-0">
                <h3 id={`r-${s.heading}`} className={s.heading === "Result" ? "comic-caption" : "font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent"}>
                  {s.heading}
                </h3>
                {s.heading === "Result" ? (
                  <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                    {s.lines.map((l) => (
                      <li key={l} className="border-2 border-frame bg-flood p-4 text-sm font-semibold text-flood-ink">
                        {item(l)}
                      </li>
                    ))}
                  </ul>
                ) : isList(s.lines) ? (
                  <ol className="mt-3 space-y-2 leading-relaxed">
                    {s.lines.map((l, i) => (
                      <li key={l} className="flex gap-3">
                        <span aria-hidden className="font-mono text-sm text-accent">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span>{item(l)}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-3 max-w-3xl leading-relaxed">{s.lines.join(" ")}</p>
                )}
              </section>
            ))}
          </div>
        </article>
      </section>

      <section aria-labelledby="index-title" className="container-page pb-20">
        <div className="mb-8 max-w-2xl">
          <h2 id="index-title" className="display text-3xl">
            From the case studies
          </h2>
          <p className="mt-3 text-ink-2">
            Every incident written up across {new Set(incidents.map((i) => i.slug)).size} projects: what fixed it and what I took
            away.
          </p>
        </div>
        <IncidentIndex incidents={incidents} />
      </section>

      <section aria-labelledby="files-title" className="container-page pb-20">
        <div className="mb-8 max-w-2xl">
          <h2 id="files-title" className="display text-3xl">
            Artefacts
          </h2>
          <p className="mt-3 text-ink-2">
            Config from the{" "}
            <Link href="/projects/merchant-platform" className="underline decoration-accent decoration-2 underline-offset-4">
              merchant platform
            </Link>
            , one file per part of the request path.
          </p>
        </div>
        <Artefacts files={files} />
      </section>
    </>
  );
}
