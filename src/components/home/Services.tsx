import Link from "next/link";
import home from "@/data/home.json";
import { CONTACT_LINK } from "@/components/nav";
import { SectionHead } from "@/components/home/Sections";

/**
 * Chapter IX. What a contract buys: six numbered offers, each with concrete deliverables and one
 * line of proof from the work above, then how an engagement runs.
 */
export function Services() {
  return (
    <section id="services" aria-labelledby="services-title" className="container-page py-24">
      <SectionHead
        id="services-title"
        chapter="IX"
        label="Services"
        title={
          <>
            Hire me for a fix, <span className="italic text-accent">or for the whole platform.</span>
          </>
        }
        link={{ href: `${CONTACT_LINK.href}?topic=${encodeURIComponent("Contract or freelance")}`, label: "Start a project" }}
      />
      <ol className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {home.services.map((s, i) => (
          <li key={s.title} className="comic-panel flex min-w-0 flex-col bg-paper p-6">
            <p aria-hidden className="font-mono text-xs font-semibold tracking-[0.14em] text-accent">
              {String(i + 1).padStart(2, "0")}
            </p>
            <h3 className="display mt-3 text-2xl text-ink">{s.title}</h3>
            <p className="mt-2 text-sm text-ink-2">{s.body}</p>
            <ul className="mt-5 space-y-2 border-t-2 border-dashed border-frame/30 pt-4 text-sm text-ink">
              {s.deliverables.map((d) => (
                <li key={d} className="flex gap-2">
                  <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 bg-accent" />
                  {d}
                </li>
              ))}
            </ul>
            <p className="mt-auto pt-5 font-mono text-[0.7rem] uppercase tracking-[0.1em] text-ink-2">
              <span className="sr-only">Proof: </span>
              {s.proof}
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-16">
        <h3 className="comic-caption mb-6">How an engagement runs</h3>
        <Engagement />
      </div>
    </section>
  );
}

/** Five inked steps, a comic strip on wide screens and a numbered list on phones. Also on About. */
export function Engagement() {
  return (
    <ol className="grid grid-cols-1 border-2 border-frame bg-paper shadow-[4px_4px_0_rgb(var(--shade))] sm:grid-cols-2 lg:grid-cols-5">
      {home.engagement.map((e, i) => (
        <li
          key={e.step}
          className="border-frame p-5 [&:not(:last-child)]:border-b-2 sm:[&:nth-child(odd):not(:last-child)]:border-r-2 lg:[&:not(:last-child)]:border-b-0 lg:[&:not(:last-child)]:border-r-2"
        >
          <p className="font-mono text-xs font-semibold tracking-[0.14em] text-accent">
            {String(i + 1).padStart(2, "0")}
          </p>
          <p className="display mt-2 text-xl text-ink">{e.step}</p>
          <p className="mt-2 text-sm text-ink-2">{e.body}</p>
        </li>
      ))}
    </ol>
  );
}

/** Where I've shipped: an inked strip of the companies' own logos, under the proof numbers. */
export function CompanyStrip({ companies }: { companies: { name: string; logo: string; href: string }[] }) {
  return (
    <section aria-labelledby="companies-title" className="border-b-2 border-frame">
      <div className="container-page flex flex-col gap-5 py-7 lg:flex-row lg:items-center lg:gap-10">
        <h2 id="companies-title" className="eyebrow shrink-0">
          Shipped at
        </h2>
        <ul className="flex flex-wrap items-center gap-x-7 gap-y-4">
          {companies.map((c) => (
            <li key={c.name}>
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold text-ink-2 hover:text-ink"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny, fixed-size logos from the resized copies */}
                <img
                  src={c.logo.endsWith(".svg") ? c.logo : `/img-opt/${c.logo.slice("/img/".length)}-64.webp`}
                  alt=""
                  width={32}
                  height={32}
                  loading="lazy"
                  decoding="async"
                  className="size-8 rounded-md border-2 border-frame bg-white object-contain grayscale transition-[filter] group-hover:grayscale-0"
                />
                {c.name}
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
