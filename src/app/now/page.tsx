import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import careerData from "@/data/career.json";
import home from "@/data/home.json";
import projectsData from "@/data/projects.json";
import { POSTS, formatDate, hrefOf } from "@/lib/blog";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";

export const metadata = metadataFor("now");

/** When this page was last written. Change it whenever the page changes. */
const UPDATED = "2026-12-10";

type Project = { name: string; slug?: string; updated?: string; description: string };

/**
 * A /now page: what I'm doing at the moment, in the spirit of nownownow.com. Everything except the
 * date comes from the site's own data, so it stays as current as the résumé.
 */
export default function NowPage() {
  const job = careerData.career[0];
  const role = job.positions[0];
  const post = POSTS.find((p) => !p.comingSoon);
  const project = (projectsData.projects as Project[])
    .filter((p) => p.updated && p.slug)
    .sort((a, b) => (b.updated ?? "").localeCompare(a.updated ?? ""))[0];

  const panels = [
    {
      k: "At work",
      body: (
        <>
          <p>
            {role.title} at {job.name}, since {role.start}.
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-2">
            {role.description.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </>
      ),
      wide: true,
    },
    {
      k: "Open to",
      body: (
        <p>
          {home.availability.open ? `${home.availability.label}: ${home.availability.detail}.` : "Not looking right now."}{" "}
          <Link href="/contact" className="font-semibold text-accent underline underline-offset-4">
            Get in touch
          </Link>
        </p>
      ),
    },
    post && {
      k: "Latest writing",
      body: (
        <p>
          <Link href={hrefOf(post)} className="font-semibold underline underline-offset-4 hover:text-accent">
            {post.title}
          </Link>
          <span className="block text-sm text-ink-2">{formatDate(post.date, "long")}</span>
        </p>
      ),
    },
    project && {
      k: "Latest build",
      body: (
        <p>
          <Link href={`/projects/${project.slug}`} className="font-semibold underline underline-offset-4 hover:text-accent">
            {project.name}
          </Link>
          <span className="block text-sm text-ink-2">Updated {formatDate(project.updated ?? UPDATED, "long")}</span>
        </p>
      ),
    },
    {
      k: "This site",
      body: <p>Redrawn as a manga in December 2026: every page a printed page, with sound effects you can mute.</p>,
    },
  ].filter((p): p is { k: string; body: React.JSX.Element; wide?: boolean } => Boolean(p));

  return (
    <>
      <JsonLd data={breadcrumbSchema([["Now", "/now"]])} />
      <JsonLd data={pageSchemaFor("now")} />
      <PageHeader
        eyebrow={`Now · updated ${formatDate(UPDATED, "long")}`}
        bubble="What I'm doing this month, not my whole history."
        title={
          <>
            What I&apos;m doing <span className="italic text-accent">now.</span>
          </>
        }
      />
      <section aria-label="Now" className="container-page pb-20">
        <ul className="manga-sheet md:grid-cols-2">
          {panels.map((p) => (
            <li key={p.k} className={p.wide ? "manga-cell p-6 sm:p-8 md:col-span-2" : "manga-cell p-6 sm:p-8"}>
              <p className="comic-caption mb-5">{p.k}</p>
              {p.body}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink-2">
          A{" "}
          <a href="https://nownownow.com/about" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            now page
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          . See also <Link href="/uses" className="underline underline-offset-4">what I use</Link>.
        </p>
      </section>
    </>
  );
}
