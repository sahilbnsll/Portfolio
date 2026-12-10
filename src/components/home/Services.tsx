import Link from "next/link";
import home from "@/data/home.json";
import { CONTACT_LINK } from "@/components/nav";
import { said } from "@/components/home/Sections";
import { ArrowRight } from "lucide-react";
import Polaroid from "@/components/manga/Polaroid";

/**
 * Chapter IX. What a contract buys: six numbered offers, each with concrete deliverables and one
 * line of proof from the work above, then how an engagement runs.
 */
export function Services() {
  return (
    <section id="services" aria-labelledby="services-title" className="container-page py-24 sm:py-32">
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <p className="comic-caption">Vol. IX — Services</p>
          <h2 id="services-title" className="display mt-6 text-[clamp(2.4rem,5vw,4.8rem)] leading-[0.95]">
            Hire me for a fix, <span className="italic text-accent">or for the whole platform.</span>
          </h2>
        </div>
        <div className="flex items-end gap-5 sm:gap-8 lg:pb-2">
          <div>
            <p className="text-lg text-ink-2">Six things I can do for your team, each one already done for someone else.</p>
            <Link href={`${CONTACT_LINK.href}?topic=${encodeURIComponent("Contract or freelance")}`} className="cta-link mt-5">
              Start a project <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <Polaroid src="/img/sahil5.jpeg" caption="Ready for your project" tilt={3} sizes="(min-width: 640px) 11rem, 8rem" className="w-28 shrink-0 sm:w-40" />
        </div>
      </div>

      {/* a deck: on wide screens each card sticks a little lower than the last and they pile up */}
      <ol className="ch-deck mt-16">
        {home.services.map((s, i) => (
          <li key={s.title} className="ch-card grid gap-8 p-7 sm:p-10 lg:grid-cols-[1.1fr_1fr]" style={{ "--i": i } as React.CSSProperties}>
            <div>
              <p aria-hidden className="display text-[clamp(3rem,6vw,5rem)] leading-none opacity-90">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="display mt-4 text-[clamp(1.8rem,3vw,2.6rem)] leading-tight">{s.title}</h3>
              <p className="mt-3 max-w-md text-ink-2">{s.body}</p>
              {"tool" in s && s.tool && (
                <Link href={s.tool.href} className="cta-link mt-5">
                  {s.tool.label} <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
            </div>
            <div className="flex flex-col justify-between gap-6">
              <ul className="space-y-2">
                {s.deliverables.map((d) => (
                  <li key={d} className="flex gap-2.5">
                    <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 bg-accent" />
                    {d}
                  </li>
                ))}
              </ul>
              <p className="speech self-start text-[0.9rem] leading-snug">
                <span className="sr-only">Proof: </span>
                {said(s.proof)}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-20">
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
      <div className="container-page flex flex-col gap-4 py-7 lg:flex-row lg:items-center lg:gap-8">
        <h2 id="companies-title" className="eyebrow shrink-0">
          Shipped at
        </h2>
        {/* one line where it fits (xl); narrower screens wrap it. A sideways-scrolling row was
            tried and dropped: mobile browsers widen the whole page to fit it */}
        <ul className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 xl:flex-nowrap xl:justify-between">
          {companies.map((c) => (
            <li key={c.name} className="shrink-0">
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-[0.82rem] font-semibold text-ink-2 hover:text-ink"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny, fixed-size logos from the resized copies */}
                <img
                  src={c.logo.endsWith(".svg") ? c.logo : `/img-opt/${c.logo.slice("/img/".length)}-64.webp`}
                  alt=""
                  width={28}
                  height={28}
                  loading="lazy"
                  decoding="async"
                  className="size-7 rounded-md border-2 border-frame bg-white object-contain grayscale transition-[filter] group-hover:grayscale-0"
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
