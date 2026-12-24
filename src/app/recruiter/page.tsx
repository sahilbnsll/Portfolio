import Link from "next/link";
import { ArrowRight, Download, Github, Linkedin, Mail, PenLine, Plus } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import BookCall from "@/components/contact/BookCall";
import CopyText from "@/components/recruiter/CopyText";
import CareerSearch from "@/components/recruiter/CareerSearch";
import FirstCall from "@/components/recruiter/FirstCall";
import Certificates from "@/components/home/Certificates";
import FitCheck from "@/components/recruiter/FitCheck";
import ModeBar from "@/components/recruiter/ModeBar";
import SkillProof from "@/components/recruiter/SkillProof";
import educationData from "@/data/education.json";
import { ANSWERS, brief, FACTS, REFERENCES, RESULTS, ROLES, SKILLS, WORK } from "@/lib/recruiter";
import { CONTACT_EMAIL, SOCIAL_LINKS, breadcrumbSchema } from "@/lib/seo";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";

export const metadata = metadataFor("recruiter");

const SECTIONS = [
  ["about", "First call"],
  ["match", "Fit check"],
  ["results", "Results"],
  ["skills", "Skills"],
  ["career", "Career"],
  ["references", "References"],
  ["questions", "Questions"],
  ["talk", "Talk"],
] as const;

const ELSEWHERE = [
  ["LinkedIn", SOCIAL_LINKS.linkedin, Linkedin],
  ["GitHub", SOCIAL_LINKS.github, Github],
  ["Medium", SOCIAL_LINKS.medium, PenLine],
  ["Email", `mailto:${CONTACT_EMAIL}`, Mail],
] as const;

const TIME = [
  { time: "1 minute", what: "The one-page CV", says: "Roles, results and tools.", href: "/resume.pdf" },
  {
    time: "5 minutes",
    what: "The merchant platform",
    says: "My largest piece of work: the problem, the decisions and what it cost.",
    href: "/projects/merchant-platform",
  },
  { time: "15 minutes", what: "One of my incidents, to play", says: "Send this to the engineer on your panel.", href: "/on-call" },
] as const;

const link = "font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent";

function Heading({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 max-w-2xl">
      <h2 id={`${id}-h`} className="display text-[clamp(2rem,4.5vw,3.25rem)]">
        {title}
      </h2>
      {children && <p className="mt-3 text-lg leading-relaxed text-ink-2">{children}</p>}
    </div>
  );
}

export default function RecruiterPage() {
  const degree = educationData.education[0];
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Recruiter mode", "/recruiter"]])} />
      <JsonLd data={pageSchemaFor("recruiter", "ProfilePage")} />

      <div className="pt-16">
        <ModeBar sections={SECTIONS} />

        <header id="about" className="container-page scroll-mt-32 pt-8 sm:pt-10">
          <div className="manga-sheet lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)]">
            <div className="manga-cell isolate p-5 sm:p-9">
              <span aria-hidden className="screentone-fade absolute inset-y-0 right-0 -z-10 w-2/3" />
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
                Sahil Bansal, DevOps &amp; Platform Engineer
                <span className="inline-flex items-center gap-2 text-sm">
                  <span aria-hidden className="size-2 rounded-full bg-ok" /> Open to opportunities
                </span>
              </p>
              <h1 className="display mt-5 text-[clamp(2.4rem,5vw,4.6rem)]">
                Everything you need <em className="text-accent">to decide.</em>
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-2">
                The answers from a first call, proof behind each claim, and a check against your own role. The gaps are here too.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#talk" className="btn-primary">
                  Book a call
                </a>
                <CopyText text={brief()} label="Copy a summary" />
                <a href="/resume.pdf" download="Sahil_Bansal_Resume.pdf" className="btn-ghost gap-2">
                  <Download className="size-4" aria-hidden /> Download CV
                </a>
              </div>
              <ul aria-label="Elsewhere" className="mt-6 flex gap-2.5">
                {ELSEWHERE.map(([name, href, Icon]) => (
                  <li key={name}>
                    <a
                      href={href}
                      {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      title={name}
                      className="press grid size-11 place-items-center rounded-full border-2 border-frame bg-paper shadow-[2px_2px_0_rgb(var(--shade))] transition-colors hover:bg-accent hover:text-accent-ink"
                    >
                      <Icon className="size-[1.1rem]" aria-hidden />
                      <span className="sr-only">
                        {name}
                        {href.startsWith("http") && " (opens in a new tab)"}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <FirstCall facts={FACTS} />
          </div>
        </header>

        <section id="match" aria-labelledby="match-h" className="container-page scroll-mt-24 pt-20">
          <Heading id="match" title="Would I fit your role?">
            Each match links to the work behind it. It all runs in your browser, so nothing about the role is sent to me.
          </Heading>
          <FitCheck />
        </section>

        <section id="results" aria-labelledby="results-h" className="container-page scroll-mt-24 pt-24">
          <Heading id="results" title="What I've changed at work" />
          <ul className="manga-sheet sm:grid-cols-2 xl:grid-cols-4">
            {RESULTS.map((r) => (
              <li key={r.value} className="manga-cell flex flex-col p-5 sm:p-6">
                <span aria-hidden className="speed-lines absolute inset-x-0 -top-24 h-96 ![mask-image:linear-gradient(#000_35%,transparent_85%)]" />
                <span className="relative flex h-28 items-center">
                  <span className="sfx rv-figure-in text-[4.25rem] xl:text-[3.9rem]">{r.value}</span>
                </span>
                <h3 className="text-xl font-bold leading-snug first-letter:uppercase">{r.label}</h3>
                <p className="mt-0.5 text-sm text-ink-2">{r.detail}</p>
                <dl className="mb-5 mt-5 space-y-3 leading-snug">
                  <div>
                    <dt className="text-sm text-ink-2">Before</dt>
                    <dd className="text-ink-2">{r.was}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-ink-2">After</dt>
                    <dd className="font-semibold">{r.now}</dd>
                  </div>
                </dl>
                <Link href={r.href} className={`${link} mt-auto inline-flex min-h-10 items-center self-start`}>
                  {r.proof}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="skills" aria-labelledby="skills-h" className="container-page scroll-mt-24 pt-24">
          <Heading id="skills" title="What I know, and how well">
            Pick a skill to see what I used it for. The depth is my own rating, so test it on the call.
          </Heading>
          <SkillProof groups={SKILLS} />
        </section>

        <section id="career" aria-labelledby="career-h" className="container-page scroll-mt-24 pt-24">
          <Heading id="career" title="Where I've worked">
            Pick a technology to see every line of my work history about it.
          </Heading>
          <CareerSearch roles={ROLES} work={WORK} from={Math.min(...ROLES.map((r) => r.from))} to={ROLES[0].to + 1} />
          <h3 className="display mt-16 text-3xl">Degree</h3>
          <p className="mt-3 max-w-prose leading-relaxed">
            <b>{degree.positions[0].title}</b>
            <span className="block text-ink-2">
              {degree.name}, {degree.positions[0].start} to {degree.positions[0].end}. {degree.positions[0].description.join(". ")}.
            </span>
          </p>
          <h3 className="display mb-6 mt-12 text-3xl">Certificates</h3>
          <Certificates />
        </section>

        <section id="references" aria-labelledby="references-h" className="container-page scroll-mt-24 pt-24">
          <Heading id="references" title="People you can ask">
            People I&apos;ve worked with, quoted from their recommendations. Each name opens their LinkedIn profile.
          </Heading>
          <ul className="grid items-start gap-x-10 gap-y-12 md:grid-cols-2">
            {REFERENCES.map((r) => (
              <li key={r.name} className="flex flex-col md:first:col-span-2">
                <blockquote className="speech text-lg leading-relaxed [&:has(details[open])>p]:hidden">
                  <p>{r.quote}</p>
                  <details className="mt-3">
                    <summary className="cursor-pointer list-none text-base font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent [&::-webkit-details-marker]:hidden">
                      <span className="[details[open]_&]:hidden">Read all of it</span>
                      <span className="hidden [details[open]_&]:inline">Read less</span>
                    </summary>
                    <p className="mt-3 whitespace-pre-line text-base">{r.full}</p>
                  </details>
                </blockquote>
                <p className="mt-7 pl-9 leading-snug">
                  <a href={r.href} target="_blank" rel="noopener noreferrer" className={link}>
                    {r.name}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                  <span className="block text-ink-2">{r.title}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section id="questions" aria-labelledby="questions-h" className="container-page scroll-mt-24 pt-24">
          <div className="grid gap-x-14 gap-y-16 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div>
              <Heading id="questions" title="Interview questions, answered early" />
              <div className="border-t-2 border-frame">
                {ANSWERS.map((x, i) => (
                  <details key={x.q} open={i === 0} className="group border-b-2 border-frame/15">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold hover:text-accent [&::-webkit-details-marker]:hidden">
                      {x.q}
                      <Plus aria-hidden className="size-5 shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none" />
                    </summary>
                    <p className="max-w-prose pb-5 leading-relaxed">
                      {x.a}{" "}
                      <Link href={x.href} className={link}>
                        {x.label}
                      </Link>
                    </p>
                  </details>
                ))}
              </div>
            </div>
            <div>
              <h2 className="display mb-8 text-[clamp(1.75rem,3vw,2.25rem)]">How long do you have?</h2>
              <ul className="border-t-2 border-frame">
                {TIME.map((t) => (
                  <li key={t.time}>
                    <a href={t.href} className="group flex items-center gap-4 border-b-2 border-frame/15 py-4 hover:border-frame">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-ink-2">{t.time}</span>
                        <span className="block text-lg font-bold group-hover:text-accent">{t.what}</span>
                        <span className="block leading-snug text-ink-2">{t.says}</span>
                      </span>
                      <ArrowRight
                        aria-hidden
                        className="size-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="talk" aria-labelledby="next-h" className="container-page scroll-mt-24 pt-24">
          <div className="manga-sheet">
            <div className="manga-cell !bg-flood p-6 text-flood-ink sm:p-12">
              <h2 id="next-h" className="display max-w-2xl text-[clamp(2.2rem,5vw,4rem)]">
                Think it could work? Let&apos;s talk.
              </h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed">
                Fifteen minutes is enough to cover notice period, salary and anything this page left out.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <BookCall />
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=A%20role%20for%20you`}
                  className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4"
                >
                  {CONTACT_EMAIL}
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
