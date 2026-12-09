import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import Comic from "@/components/home/Comic";
import { Experience, GitHubSection, Recommendations, SelectedWork, Skills, Writing } from "@/components/home/Sections";
import { CONTRIBUTIONS_REVALIDATE, getGitHubContributions } from "@/lib/github-contributions";
import ContactSection from "@/components/contact/ContactSection";
import TerminalLauncher from "@/components/terminal/TerminalLauncher";
import JsonLd from "@/components/JsonLd";
import home from "@/data/home.json";
import career from "@/data/career.json";
import { CompanyStrip, Services } from "@/components/home/Services";
import ChapterRail from "@/components/home/ChapterRail";
import { SITE_TITLE, SITE_DESCRIPTION, pageMetadata, profilePageSchema } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: SITE_TITLE,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
  path: "/",
  ogType: "profile",
});

// The GitHub calendar is fetched on the server and refreshed every 6 hours.
export const revalidate = 21600;

export default async function Home() {
  const contributions = await getGitHubContributions();
  return (
    <>
      <JsonLd data={profilePageSchema()} />
      <Hero />
      <section aria-label="Results" className="border-y-2 border-frame">
        <dl className="container-page grid grid-cols-2 lg:grid-cols-4 lg:divide-x-2 lg:divide-frame">
          {home.proof.map((p) => (
            <div key={p.label} className="flex flex-col-reverse px-1 py-8 lg:px-8">
              <dt className="mt-2 text-sm">
                <span className="block font-semibold">{p.label}</span>
                <span className="block text-ink-2">{p.detail}</span>
              </dt>
              <dd className="display text-5xl text-ink">{p.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <CompanyStrip
        companies={career.career.map((c) => ({
          // the strip reads better with short names: "BNY Finserv", not "BNY Finserv Pvt. Ltd."
          name: c.name.replace(/ (Pvt\. Ltd\.|AG|Fintech)$/, ""),
          logo: c.logo,
          href: c.href,
        }))}
      />
      <ChapterRail />
      <Comic />
      <SelectedWork />
      <Experience />
      <Skills />
      <GitHubSection data={contributions} />
      <section id="terminal" aria-labelledby="terminal-title" className="container-page pt-24">
        <p className="comic-caption mb-5">Chapter VI — For the terminal-minded</p>
        <h2 id="terminal-title" className="display mb-10 max-w-3xl text-[clamp(2.2rem,5vw,4rem)]">
          Prefer a shell? <span className="italic text-accent">Explore the site from one.</span>
        </h2>
        <TerminalLauncher />
      </section>
      <Recommendations />
      <Writing />
      <Services />
      <ContactSection />
    </>
  );
}
