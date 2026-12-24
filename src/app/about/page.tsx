import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Image from "@/components/ui/image";
import { Quote } from "@/components/ui/dot-pattern-1";
import PageHeader from "@/components/PageHeader";
import CharacterSheet from "@/components/about/CharacterSheet";
import CareerWalk from "@/components/about/CareerWalk";
import PlayOnce from "@/components/about/PlayOnce";
import { VISUALS } from "@/components/about/PrincipleVisuals";
import WhyDevops from "@/components/about/WhyDevops";
import { Engagement } from "@/components/home/Services";
import "@/components/home/chapters.css"; // Engagement is styled there
import JsonLd from "@/components/JsonLd";
import { PRINCIPLES } from "@/data/philosophy";
import { PHOTOS } from "@/data/photos";
import educationData from "@/data/education.json";
import certificationsData from "@/data/certifications.json";
import { metadataFor } from "@/lib/seo-pages";
import { breadcrumbSchema, profilePageSchema } from "@/lib/seo";
import "@/app/prose.css";

export const metadata = metadataFor("about");

const GALLERY = ["/img/sahil4.jpeg", "/img/sahil10.jpeg", "/img/sahil12.jpeg", "/img/sahil14.jpeg"];

export default function AboutPage() {
  const lead = PHOTOS.find((p) => p.src === "/img/sahil1.jpeg") ?? PHOTOS[0];
  const gallery = GALLERY.map((src) => PHOTOS.find((p) => p.src === src)).filter((p) => p !== undefined);
  const school = educationData.education[0];

  return (
    <>
      <JsonLd data={profilePageSchema()} />
      <JsonLd data={breadcrumbSchema([["About", "/about"]])} />
      <PageHeader
        eyebrow="About"
        chapter="I"
        bubble="From Rajasthan to Gurugram, by way of four platform teams."
        title={
          <>
            I like production <span className="italic text-accent">boring.</span>
          </>
        }
      />

      <section aria-label="Introduction" className="container-page grid gap-12 pb-20 lg:grid-cols-[1fr_24rem] lg:gap-16">
        <div className="prose-site max-w-none text-[1.125rem]">
          <p>
            I&apos;m Sahil, a DevOps and platform engineer from Rajasthan, now in Gurugram. For a little over three years I&apos;ve built and run cloud
            platforms on AWS: the Terraform underneath, the Kubernetes clusters on top, and the pipelines that carry code between them.
          </p>
          <p>
            At Buyogo, a Swiss SaaS company, I spent two years as the person who owned the infrastructure: cutting the AWS bill by 40%, bringing
            deployments from fifteen minutes to six, moving everything from console clicks into Terraform, and keeping a multi-tenant platform at
            99.99% for more than a hundred suppliers and their 500-plus merchants. Before that I tightened CI/CD at Capgemini and put security gates into the pipelines at Qapita.
          </p>
          <p>
            Since August 2026 I&apos;ve been a DevOps engineer at BNY Finserv, building the multi-account AWS foundation for BNYPay: environment
            isolation, IAM, networking and the delivery pipelines, from the first commit. I&apos;m still open to new opportunities in DevOps, platform
            and SRE work.
          </p>
          <p>
            Away from a terminal you&apos;ll find me at the gym, travelling, trying a new café, or building small apps for my own use, like{" "}
            <Link href="/projects/mypostcards">My Postcards</Link>, a photo journal of those trips.
          </p>
          <div className="not-prose flex flex-wrap gap-3 pt-4">
            <Link href="/resume" className="btn-primary">
              Read the résumé
            </Link>
            <Link href="/contact" className="btn-ghost">
              Get in touch
            </Link>
          </div>
        </div>
        <figure className="relative">
          <div className="comic-panel relative aspect-[4/5] overflow-hidden rounded-md bg-panel">
            <Image src={lead.src} alt={lead.alt} fill priority sizes="(min-width: 1024px) 24rem, 92vw" className="manga-photo object-cover" />
          </div>
          <figcaption className="comic-caption absolute bottom-4 left-4 normal-case tracking-normal">Gurugram, India · IST (UTC+5:30)</figcaption>
        </figure>
      </section>

      <WhyDevops />

      <CharacterSheet portrait={PHOTOS.find((p) => p.src === "/img/sahil11.jpeg") ?? lead} />

      <CareerWalk />

      <div className="container-page pb-20">
        <Quote
          lead="The lesson I repeat most"
          source={
            <Link href="/blog/observability-oncall-actually-uses" className="font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
              From the essay on observability
            </Link>
          }
        >
          An alert route you haven&apos;t tested is <span className="italic text-accent">an alert you don&apos;t have.</span>
        </Quote>
      </div>

      <section id="principles" aria-labelledby="principles-title" className="bg-night py-20 text-night-ink">
        <div className="container-page">
          <p className="comic-caption comic-caption-light mb-6">How I work</p>
          <h2 id="principles-title" className="display mb-12 max-w-3xl text-[clamp(2.2rem,5vw,4rem)]">
            Four defaults <span className="italic text-[#fb923c]">I don&apos;t argue with myself about.</span>
          </h2>
          <ol className="grid gap-5 sm:grid-cols-2">
            {PRINCIPLES.map((p, i) => {
              const Picture = VISUALS[p.id];
              return (
              <li key={p.id} className="border-2 border-night-ink/85 bg-night shadow-[6px_6px_0_#fb923c] dark:border-frame dark:bg-panel">
                <PlayOnce className="relative h-60 overflow-hidden border-b-2 border-night-ink/85 bg-panel text-ink dark:border-frame">
                  <div className="screentone absolute inset-0" />
                  <div className="relative h-full"><Picture /></div>
                </PlayOnce>
                <div className="p-7">
                <p className="inline-block bg-[#fb923c] px-2 py-0.5 font-mono text-xs font-semibold text-[#15171a]">Rule 0{i + 1}</p>
                <h3 className="display mt-3 text-2xl">{p.title}</h3>
                <p className="mt-3 leading-relaxed text-night-ink/75">{p.body}</p>
                </div>
              </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section id="process" aria-labelledby="process-title" className="container-page py-20">
        <p className="comic-caption mb-6">How a project runs</p>
        <h2 id="process-title" className="display mb-10 max-w-3xl text-[clamp(2rem,4.5vw,3.25rem)]">
          From audit to hand-over, <span className="italic text-accent">in five panels.</span>
        </h2>
        <Engagement />
        <p className="mt-6 text-sm text-ink-2">
          What I take on is on the{" "}
          <Link href="/#services" className="link-underline font-semibold text-ink">
            services list
          </Link>
          .
        </p>
      </section>

      <section id="education" aria-labelledby="education-title" className="container-page grid gap-12 py-20 lg:grid-cols-2">
        <div>
          <p className="comic-caption mb-6">Education</p>
          <h2 id="education-title" className="display text-3xl">
            {school.name}
          </h2>
          {school.positions.map((pos) => (
            <div key={pos.title} className="mt-4">
              <p className="font-semibold">{pos.title}</p>
              <p className="font-mono text-xs text-ink-2">
                {pos.start} – {pos.end}
              </p>
              <ul className="mt-3 space-y-1 text-ink-2">
                {pos.description.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div>
          <p className="comic-caption mb-6">Certifications</p>
          {/* the AWS one leads, as its own panel */}
          {certificationsData.certifications
            .filter((c) => "featured" in c && c.featured)
            .map((c) => (
              <a
                key={c.name}
                href={c.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="comic-panel-link group relative mb-6 block overflow-hidden bg-paper p-6"
              >
                <span aria-hidden className="speed-lines absolute inset-0" />
                <span className="relative flex items-start justify-between gap-4">
                  <span>
                    <span className="sfx block text-4xl text-accent">AWS</span>
                    <span className="display mt-3 block text-2xl">{c.name}</span>
                    <span className="mt-1 block text-sm text-ink-2">
                      {c.organization} · {c.issueDate}
                    </span>
                    <span className="mt-3 block max-w-md text-sm text-ink-2">{c.summary}</span>
                  </span>
                  <ArrowUpRight className="mt-1 size-5 shrink-0 text-ink-3 group-hover:text-accent" aria-hidden />
                </span>
                <span className="sr-only">(verify the credential, opens in a new tab)</span>
              </a>
            ))}
          <ul className="divide-y divide-line border-y-2 border-frame">
            {certificationsData.certifications.filter((c) => !("featured" in c && c.featured)).map((c) => (
              <li key={c.name}>
                <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer" className="group flex items-start justify-between gap-4 py-4">
                  <span>
                    <span className="block font-semibold group-hover:text-accent">{c.name}</span>
                    <span className="block text-sm text-ink-2">
                      {c.organization} · {c.issueDate}
                    </span>
                  </span>
                  <ArrowUpRight className="mt-1 size-4 shrink-0 text-ink-3 group-hover:text-accent" aria-hidden />
                  <span className="sr-only">(verify the credential, opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="Photos" className="container-page pb-12">
        {/* a manga page: panels in ink gutters, inked in black and white until you look closer */}
        <ul className="grid grid-cols-2 gap-2 border-2 border-frame bg-ink p-2 shadow-[6px_6px_0_rgb(var(--accent))] dark:bg-black md:grid-cols-4">
          {gallery.map((p) => (
            <li key={p.src} className="relative aspect-[3/4] overflow-hidden bg-panel">
              <Image src={p.src} alt={p.alt} fill sizes="(min-width: 768px) 25vw, 50vw" className="manga-photo manga-photo-reveal object-cover" />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
