import EditorialHero, { type HeroBook } from "@/components/ui/editorial-hero";
import home from "@/data/home.json";
import { getGitHubContributions } from "@/lib/github-contributions";
import { POSTS, formatDate, hrefOf, topicOf, type TopicId } from "@/lib/blog";
import { CONTACT_EMAIL, SOCIAL_LINKS } from "@/lib/seo";

const ART: Record<TopicId, HeroBook["art"]> = {
  security: "shield",
  iac: "blocks",
  kubernetes: "blocks",
  reliability: "pulse",
  observability: "pulse",
  ai: "nodes",
  automation: "nodes",
  cicd: "pipeline",
};

/** The five latest essays, as books. Long titles keep only the part before a colon. */
const BOOKS: HeroBook[] = POSTS.filter((p) => !p.comingSoon)
  .slice(0, 5)
  .map((p, i) => ({
    title: p.title.split(":")[0],
    label: i === 0 ? "Latest essay" : "From the blog",
    topic: topicOf(p).short,
    art: ART[p.topic],
    text: p.description,
    href: hrefOf(p),
    date: formatDate(p.date),
  }));

export default async function Hero() {
  // Deduplicated with the activity section's fetch: one request per refresh.
  const github = await getGitHubContributions();
  return (
    <EditorialHero
      name={{ first: "Sahil", last: "Bansal" }}
      roles={home.roles}
      headline={home.headline}
      description={home.description}
      status={{ label: home.availability.label, detail: "Now at BNY Finserv" }}
      nav={{
        left: [
          { label: "Work", href: "/projects" },
          { label: "Writing", href: "/blog" },
        ],
        right: [
          { label: "About", href: "/about" },
          { label: "Résumé", href: "/resume" },
        ],
        cta: { label: "Get in touch", href: "/contact" },
      }}
      actions={{
        primary: { label: "See the work", href: "/projects" },
        secondary: { label: "Résumé PDF", href: "/resume.pdf" },
      }}
      portrait={{
        src: "/img/portrait-cutout.png",
        alt: "Sahil Bansal in a maroon blazer, looking off to the side",
        width: 900,
        height: 1285,
      }}
      books={BOOKS}
      letter={home.letter}
      githubTotal={github?.total}
      socials={[
        { label: "LinkedIn", href: SOCIAL_LINKS.linkedin },
        { label: "GitHub", href: SOCIAL_LINKS.github },
        { label: "X", href: SOCIAL_LINKS.x },
        { label: "Medium", href: SOCIAL_LINKS.medium },
        { label: "Email", href: `mailto:${CONTACT_EMAIL}` },
      ]}
    />
  );
}
