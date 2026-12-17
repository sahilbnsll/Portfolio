import Link from "next/link";
import home from "@/data/home.json";
import { CONTACT_LINK } from "@/components/nav";
import { said } from "@/components/home/Sections";
import { ArrowRight } from "lucide-react";
import Polaroid from "@/components/manga/Polaroid";
import Scene from "@/components/manga/Scene";
import Figures from "@/components/home/Figures";
import { metricParts } from "@/lib/experience";

/**
 * Chapter IX. What a contract buys: six offers dealt as a deck that piles up as you scroll, each
 * with its result lettered big, the deliverables ticked off as it lands, and one line of proof
 * from the work above; then how an engagement runs, as a five-panel strip.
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

      {/* a deck: on wide screens each card sticks a little lower than the last and they pile up,
          and the tab along each card's top edge stays readable on the pile, like an index */}
      <ol className="ch-deck mt-16">
        {home.services.map((s, i) => {
          const figure = metricParts(s.proof).find((p) => p.metric && p.text.includes("%"))?.text;
          return (
            <Scene
              as="li"
              progress={false}
              key={s.title}
              className="ch-card"
              style={{ "--i": i } as React.CSSProperties}
            >
              <p aria-hidden className="ch-card-tab">
                <span>{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </p>
              <div className="ch-card-body">
                <div className="ch-card-pitch">
                  {figure && (
                    <p aria-hidden className="ch-burst ch-card-sfx">
                      <span className="sfx">{figure}!</span>
                    </p>
                  )}
                  <h3 className="ch-card-title">{s.title}</h3>
                  <p className="ch-card-lede">{s.body}</p>
                  {"tool" in s && s.tool && (
                    <Link href={s.tool.href} className="cta-link mt-6">
                      {s.tool.label} <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  )}
                </div>
                <div className="ch-card-gets">
                  <p className="narration ch-card-label">What you get</p>
                  <ul className="ch-checks">
                    {s.deliverables.map((d, j) => (
                      <li key={d} style={{ "--j": j } as React.CSSProperties}>
                        <svg aria-hidden viewBox="0 0 24 24" className="ch-check">
                          <rect x="2.5" y="2.5" width="19" height="19" rx="2" />
                          <path d="M6.5 12.5l3.5 3.5 7.5-8.5" pathLength={1} />
                        </svg>
                        {d}
                      </li>
                    ))}
                  </ul>
                  <p className="speech ch-card-proof">
                    <span className="sr-only">Proof: </span>
                    <Figures text={said(s.proof)} />
                  </p>
                </div>
              </div>
            </Scene>
          );
        })}
      </ol>

      <div className="mt-20">
        <h3 className="comic-caption mb-6">How an engagement runs</h3>
        <Engagement />
      </div>
    </section>
  );
}

/** Five steps as a manga strip: inked gutters, each step a panel, the hand-over panel in the accent. Also on About. */
export function Engagement() {
  return (
    <ol className="manga-sheet ch-strip">
      {home.engagement.map((e, i) => (
        <li key={e.step} className="manga-cell ch-strip-cell">
          <p className="narration ch-strip-no">Step {i + 1}</p>
          <p className="display ch-strip-title">{e.step}</p>
          <p className="ch-strip-body">{e.body}</p>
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
