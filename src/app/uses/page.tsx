import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import skillsData from "@/data/skills.json";
import pkg from "../../../package.json";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";

export const metadata = metadataFor("uses");

type Skill = { name: string; level?: number };

const major = (v: string) => v.replace(/^\D*/, "").split(".")[0];

/** What this site is built, tested and served with: the same list as package.json. */
const SITE = [
  { name: `Next.js ${major(pkg.dependencies.next)}`, note: "App Router, mostly server-rendered, static where it can be" },
  { name: `React ${major(pkg.dependencies.react)} and TypeScript`, note: "strict types, Zod for the data files" },
  { name: "Tailwind CSS", note: "plus plain CSS for the manga print: ink, gutters, screentone" },
  { name: "Motion", note: "the hero, the comic and the page turns; all of it respects reduced motion" },
  { name: "Web Audio", note: "the sound effects, synthesised in the browser, no audio files" },
  { name: "Playwright and axe", note: "end-to-end and accessibility checks on every page, screenshot comparisons of the key ones" },
  { name: "Vitest", note: "unit tests for the data and the terminal" },
  { name: "Vercel", note: "hosting, Web Analytics and Speed Insights, without cookies" },
  { name: "GitHub Actions", note: "lint, types, tests, accessibility and speed budgets on every push and pull request" },
];

/**
 * A /uses page: the tools behind the work and behind this site. The work list is the skill list
 * (data/skills.json), so the two never disagree.
 */
export default function UsesPage() {
  const groups = skillsData.categories
    .map((c) => ({
      name: c.name,
      skills: (c.skills as Skill[])
        .slice()
        .sort((a, b) => (b.level ?? 0) - (a.level ?? 0))
        .map((s) => s.name),
    }))
    .filter((g) => g.skills.length);

  return (
    <>
      <JsonLd data={breadcrumbSchema([["Uses", "/uses"]])} />
      <JsonLd data={pageSchemaFor("uses")} />
      <PageHeader
        eyebrow="Uses"
        bubble="The kit. Most-used first in every list."
        title={
          <>
            What I <span className="italic text-accent">use.</span>
          </>
        }
      />
      <section aria-labelledby="uses-work" className="container-page pb-16">
        <h2 id="uses-work" className="display mb-6 text-3xl">
          At work
        </h2>
        <ul className="manga-sheet sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <li key={g.name} className="manga-cell p-6">
              <p className="comic-caption mb-4">{g.name}</p>
              <ul className="flex flex-wrap gap-2">
                {g.skills.map((s) => (
                  <li key={s} className="tag">
                    {s}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="uses-site" className="container-page pb-20">
        <h2 id="uses-site" className="display mb-6 text-3xl">
          This site
        </h2>
        <ul className="manga-sheet md:grid-cols-3">
          {SITE.map((s) => (
            <li key={s.name} className="manga-cell p-6">
              <p className="font-semibold">{s.name}</p>
              <p className="mt-1.5 text-sm text-ink-2">{s.note}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink-2">
          See how it&apos;s running on the <Link href="/status" className="underline underline-offset-4">status page</Link>, or{" "}
          <Link href="/now" className="underline underline-offset-4">what I&apos;m doing now</Link>.
        </p>
      </section>
    </>
  );
}
