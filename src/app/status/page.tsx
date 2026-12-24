import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import LiveChecks from "@/components/status/LiveChecks";
import { DeploymentPipeline } from "@/components/ui/deployment-pipeline";
import budget from "../../../perf-budget.json";
import { medianBuild, recentDeploys, type Deploy } from "@/lib/deploys";
import { latestRun } from "@/lib/ci";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata = metadataFor("status");
export const revalidate = 600;

const REPO = "https://github.com/sahilbnsll/Portfolio";

const when = (ms: number) =>
  new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

const secs = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`);

const BUDGET_LABELS: Record<string, [string, (v: number) => string]> = {
  lcp_ms: ["Largest paint", (v) => `${(v / 1000).toFixed(1)} s`],
  tbt_to_load_ms: ["Main thread blocked while loading", (v) => `${(v / 1000).toFixed(1)} s`],
  cls: ["Layout shift", (v) => String(v)],
  js_kb: ["JavaScript", (v) => `${v} KB`],
  css_kb: ["CSS", (v) => `${v} KB`],
};

/**
 * /status: is the site up, what is deployed, and what every build must meet. Live checks run in the
 * visitor's browser; deploys come from the Vercel API (refreshed every ten minutes); the budgets are
 * perf-budget.json, which CI enforces.
 */
export default async function StatusPage() {
  const [deploys, run] = await Promise.all([recentDeploys(12), latestRun()]);
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  const ref = process.env.VERCEL_GIT_COMMIT_REF;
  const built = process.env.BUILD_TIME;
  const finished = deploys?.filter((d) => d.state === "ready" || d.state === "error") ?? [];
  const ok = finished.filter((d) => d.state === "ready").length;
  const median = deploys ? medianBuild(deploys) : null;

  return (
    <>
      <JsonLd data={breadcrumbSchema([["Status", "/status"]])} />
      <JsonLd data={pageSchemaFor("status")} />
      <PageHeader
        eyebrow="Status"
        bubble="Don't take my word for it. Check."
        title={
          <>
            Is it up? <span className="italic text-accent">Check for yourself.</span>
          </>
        }
      />

      <section aria-labelledby="live-title" className="container-page pb-16">
        <h2 id="live-title" className="display mb-6 text-3xl">
          Right now
        </h2>
        <LiveChecks />
      </section>

      {run && (
        <section aria-labelledby="run-title" className="container-page pb-16">
          <h2 id="run-title" className="display mb-6 text-3xl">
            The last change
          </h2>
          <div className="manga-sheet lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
            <div className="manga-cell !bg-panel p-6 sm:p-8">
              <p className="text-lg font-semibold leading-snug">{run.message}</p>
              <p className="mt-2 text-sm text-ink-2">{when(Date.parse(run.startedAt))}</p>
              <p className="mt-5 max-w-prose leading-relaxed text-ink-2">
                Every push goes through these, in the open. If one fails, the run turns red and I fix it.
              </p>
              <a href={run.url} target="_blank" rel="noopener noreferrer" className="cta-link mt-6 inline-flex">
                See the run on GitHub<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
            <div className="manga-cell min-w-0 p-6 sm:p-8">
              <DeploymentPipeline stages={run.stages} label="Checks on the last change" />
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="deploys-title" className="container-page pb-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <h2 id="deploys-title" className="display text-3xl">
            Recent deploys
          </h2>
          {deploys && finished.length > 0 && (
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-2">
              {ok} of {finished.length} succeeded{median ? ` · median build ${secs(median)}` : ""}
            </p>
          )}
        </div>
        {deploys && deploys.length > 0 ? (
          <div className="manga-sheet">
            <ol className="manga-cell divide-y-2 divide-frame/10">
              {deploys.map((d: Deploy) => (
                <li key={`${d.createdAt}-${d.sha}`} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[6.5rem_1fr_auto] sm:items-center sm:gap-5">
                  <span
                    className={cn(
                      "w-fit border-2 border-frame px-2 py-0.5 font-mono text-[0.7rem] font-bold uppercase",
                      d.state === "ready" ? "bg-paper text-ink" : d.state === "error" ? "bg-accent text-accent-ink" : "bg-panel text-ink-2",
                    )}
                  >
                    {d.state === "ready" ? "live" : d.state}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">{d.message ?? "Deploy"}</span>
                    <span className="font-mono text-xs text-ink-2">
                      {when(d.createdAt)}
                      {d.sha && (
                        <>
                          {" · "}
                          <a href={`${REPO}/commit/${d.sha}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                            {d.sha.slice(0, 7)}
                            <span className="sr-only"> (commit on GitHub, opens in a new tab)</span>
                          </a>
                        </>
                      )}
                    </span>
                  </span>
                  <span className="font-mono text-xs text-ink-2 sm:text-right">{d.buildSeconds ? `built in ${secs(d.buildSeconds)}` : ""}</span>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <p className="text-ink-2">The deploy history isn&apos;t available right now. The live checks above still are.</p>
        )}
      </section>

      <section aria-labelledby="build-title" className="container-page pb-20">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 id="build-title" className="display mb-6 text-3xl">
              This build
            </h2>
            <dl className="manga-sheet sm:grid-cols-2">
              <div className="manga-cell p-5">
                <dt className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-2">Commit</dt>
                <dd className="mt-1 font-mono">
                  {sha ? (
                    <a href={`${REPO}/commit/${sha}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      {sha.slice(0, 7)}
                      <span className="sr-only"> (on GitHub, opens in a new tab)</span>
                    </a>
                  ) : (
                    "local build"
                  )}
                  {ref ? <span className="text-ink-2"> on {ref}</span> : null}
                </dd>
              </div>
              <div className="manga-cell p-5">
                <dt className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-2">Built</dt>
                <dd className="mt-1 font-mono">{built ? when(Date.parse(built)) : "unknown"}</dd>
              </div>
            </dl>
            <p className="mt-5 text-sm text-ink-2">
              The source is public on{" "}
              <a href={REPO} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                GitHub
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              . Reader numbers are under the chart in the header.
            </p>
          </div>
          <div>
            <h2 id="budget-title" className="display mb-6 text-3xl">
              Every build must meet
            </h2>
            <div className="manga-sheet">
              <table className="manga-cell w-full text-left text-sm" aria-labelledby="budget-title">
                <thead>
                  <tr className="border-b-2 border-frame bg-panel">
                    <th scope="col" className="px-5 py-3 font-mono text-[0.7rem] uppercase tracking-[0.12em]">
                      On a throttled phone
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-mono text-[0.7rem] uppercase tracking-[0.12em]">
                      At most
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-frame/10">
                  {Object.entries(budget.max).map(([k, v]) => (
                    <tr key={k}>
                      <td className="px-5 py-3">{BUDGET_LABELS[k]?.[0] ?? k}</td>
                      <td className="px-5 py-3 text-right font-mono">{BUDGET_LABELS[k]?.[1](v) ?? v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-5 text-sm text-ink-2">
              Measured on the home page, 4× slower CPU and a slow mobile connection, every push. A build over budget fails. More on{" "}
              <Link href="/uses" className="underline underline-offset-4">
                how the site is built
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
