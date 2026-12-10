import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import Comic from "@/components/home/Comic";
import { Experience, GitHubSection, Recommendations, SelectedWork, Skills, Writing } from "@/components/home/Sections";
import { CONTRIBUTIONS_REVALIDATE, getGitHubContributions } from "@/lib/github-contributions";
import ContactSection from "@/components/contact/ContactSection";
import JsonLd from "@/components/JsonLd";
import home from "@/data/home.json";
import career from "@/data/career.json";
import { CompanyStrip, Services } from "@/components/home/Services";
import ChapterRail from "@/components/home/ChapterRail";
import MangaChapter from "@/components/manga/MangaChapter";
import OpenTerminalButton from "@/components/terminal/OpenTerminalButton";
import { Bubble, ChapterTitle, Narration, Panel, Sfx } from "@/components/manga/Panel";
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
      <MangaChapter
        id="terminal"
        labelledBy="terminal-title"
        tone="night"
        grid="md:grid-cols-6"
      >
        <ChapterTitle
          id="terminal-title"
          chapter="VI"
          label="For the terminal-minded"
          className="md:col-span-4"
          title={
            <>
              Prefer a shell? <span className="italic text-accent">Explore the site from one.</span>
            </>
          }
        />
        <Panel className="flex flex-col justify-center gap-4 md:col-span-2" tone="lines">
          <Narration>Every page of this site, read-only, from a prompt.</Narration>
          <Bubble right className="font-mono text-[0.85rem]">
            Try <b>help</b>, then <b>cd projects &amp;&amp; ls</b> or <b>cat about.md</b>.
          </Bubble>
          <Sfx className="text-[clamp(1.8rem,3vw,2.6rem)]">CLACK CLACK</Sfx>
        </Panel>
        <Panel className="flex flex-wrap items-center gap-x-5 gap-y-3 md:col-span-6">
          <OpenTerminalButton />
          <span className="text-sm text-ink-2">
            or press <kbd className="rounded border border-line bg-panel px-1.5 py-0.5 font-mono text-[0.72rem] text-ink">Ctrl</kbd>{" "}
            <kbd className="rounded border border-line bg-panel px-1.5 py-0.5 font-mono text-[0.72rem] text-ink">`</kbd> anywhere on the site
          </span>
        </Panel>
      </MangaChapter>
      <Recommendations />
      <Writing />
      <Services />
      <ContactSection />
    </>
  );
}
