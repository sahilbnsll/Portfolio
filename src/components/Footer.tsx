import SoundToggle from "@/components/SoundToggle";
import RecruiterNote from "@/components/recruiter/RecruiterNote";
import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { CONTACT_LINK, NAV } from "@/components/nav";
import { CONTACT_EMAIL, SITE_URL, SOCIAL_LINKS } from "@/lib/seo";
import { dbReady } from "@/lib/db";
import home from "@/data/home.json";
import FooterWordmark from "@/components/footer/FooterWordmark";
import RightNow from "@/components/footer/RightNow";
import ShareLinks from "@/components/ui/share-links";

const ISSUES_URL = "https://github.com/sahilbnsll/Portfolio/issues/new";

const ELSEWHERE = [
  { label: "LinkedIn", href: SOCIAL_LINKS.linkedin },
  { label: "GitHub", href: SOCIAL_LINKS.github },
  { label: "X", href: SOCIAL_LINKS.x },
  { label: "Medium", href: SOCIAL_LINKS.medium },
];

const MORE = [
  { label: "Recruiter mode", href: "/recruiter" },
  { label: "Now", href: "/now" },
  { label: "Uses", href: "/uses" },
  { label: "AWS savings estimator", href: "/aws-savings" },
  { label: "You're on call", href: "/on-call" },
  { label: "All the tools", href: "/projects#tools" },
  { label: "Incidents", href: "/incidents" },
  { label: "Your stamps", href: "/stamps" },
  ...(dbReady() ? [{ label: "The wall", href: "/wall" }] : []),
  { label: "Status", href: "/status" },
  { label: "RSS feed", href: "/feed.xml" },
];

const LEGAL = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookies" },
];

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer data-site-footer className="mt-24 border-t-2 border-frame">
      <div className="container-page grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-5">
          {home.availability.open && (
            <p className="comic-caption inline-flex items-center gap-2">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full rounded-full bg-ok opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-ok" />
              </span>
              {home.availability.label}
            </p>
          )}
          <p className="display max-w-xs text-2xl">Have a platform that needs to ship faster or stay up longer?</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="link-underline inline-flex min-h-9 items-center text-sm font-semibold text-accent">
            {CONTACT_EMAIL}
          </a>
          <RecruiterNote />
        </div>
        <FooterColumn title="Explore" links={[{ label: "Home", href: "/" }, ...NAV, CONTACT_LINK]} />
        <FooterColumn title="Elsewhere" links={ELSEWHERE} external />
        <FooterColumn title="More" links={MORE} />
      </div>
      <div className="container-page grid gap-10 border-t-2 border-dashed border-frame/30 py-10 md:grid-cols-2 md:items-end">
        <RightNow working="BNY Finserv · DevOps" based="Gurugram, India" />
        <ShareLinks url={`${SITE_URL}/`} title="Sahil Bansal, DevOps & Platform Engineer" label="Share this portfolio" className="md:justify-end" />
      </div>
      <div className="container-page relative overflow-hidden pb-6 pt-6">
        <span aria-hidden className="screentone-fade absolute inset-0" />
        <div className="relative">
          <FooterWordmark />
        </div>
      </div>
      <div className="container-page flex flex-col gap-4 border-t-2 border-frame pb-28 pt-6 text-xs sm:pb-24 text-ink-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
          <p>
            Engineered with Next.js, Tailwind CSS and TypeScript.{" "}
            <span className="whitespace-nowrap">© {year} Sahil Bansal.</span>
          </p>
          <nav aria-label="Legal">
            <ul className="flex gap-4">
              {LEGAL.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center underline-offset-4 hover:text-ink hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <ul className="flex flex-wrap items-center gap-2 font-mono text-[0.7rem] uppercase tracking-[0.1em]">
          <li>
            {/* a link to the live checks, not a claim: the footer can't know whether the site is up */}
            <Link
              href="/status"
              className="press inline-flex min-h-7 items-center gap-1.5 border-2 border-frame bg-paper px-2 text-ink hover:text-accent"
            >
              <span aria-hidden className="relative flex size-1.5 rounded-full bg-ok" />
              Live status
            </Link>
          </li>
          <li className="inline-flex min-h-7 items-center border-2 border-frame bg-paper px-2 text-ink">Edge: Vercel</li>
          <li>
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex min-h-7 items-center gap-1 border-2 border-frame bg-paper px-2 text-ink hover:text-accent"
            >
              Report an issue <ArrowUpRight className="size-3" aria-hidden />
              <span className="sr-only">(opens GitHub in a new tab)</span>
            </a>
          </li>
          <li>
            <a
              href="#main"
              className="press group inline-flex min-h-7 items-center gap-1.5 border-2 border-frame bg-ink px-2 text-paper shadow-[2px_2px_0_rgb(var(--accent))] dark:bg-accent dark:text-accent-ink dark:shadow-[2px_2px_0_rgb(var(--shade))]"
            >
              Back to top <ArrowUp className="size-3 transition-transform group-hover:-translate-y-0.5" aria-hidden />
            </a>
          </li>
          <li className="inline-flex min-h-7 items-center gap-1 border-2 border-frame bg-paper pl-2 text-ink">
            Sound <SoundToggle className="-my-2" />
          </li>
        </ul>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
  external = false,
}: {
  title: string;
  links: readonly { label: string; href: string }[];
  external?: boolean;
}) {
  return (
    <nav aria-label={title}>
      <h2 className="eyebrow mb-4">{title}</h2>
      <ul className="space-y-0.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            {external ? (
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-9 items-center gap-1 text-ink-2 transition-colors hover:text-ink">
                {l.label} <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              <Link href={l.href} className="inline-flex min-h-9 items-center text-ink-2 transition-[color,transform] hover:translate-x-0.5 hover:text-ink">
                {l.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
