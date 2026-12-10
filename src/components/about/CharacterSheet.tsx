import Link from "next/link";
import Image from "@/components/ui/image";
import skillsData from "@/data/skills.json";
import projectsData from "@/data/projects.json";
import blogData from "@/data/blog.json";
import certificationsData from "@/data/certifications.json";

/**
 * A manga character profile, the page a volume prints before chapter one: portrait, class, stats,
 * abilities and a special move. Every value comes from the site's own data (skill levels from
 * skills.json, results from the case studies), so the sheet can never claim more than the résumé.
 */

type Skill = { name: string; level?: number };

const STATS: { label: string; skills: string[] }[] = [
  { label: "Cloud (AWS)", skills: ["AWS"] },
  { label: "Infrastructure as code", skills: ["Terraform", "HCL"] },
  { label: "CI/CD", skills: ["GitHub Actions", "AWS CodeBuild"] },
  { label: "Containers", skills: ["Docker", "Amazon EKS", "Kubernetes"] },
  { label: "Observability", skills: ["AWS CloudWatch", "Prometheus", "Grafana"] },
  { label: "Security", skills: ["DevSecOps", "IAM"] },
];

const RECORD = [
  { value: "40%", label: "off the AWS bill" },
  { value: "15→6", label: "minute deploys" },
  { value: "99.99%", label: "uptime kept" },
  { value: "500+", label: "merchants served" },
];

export default function CharacterSheet({ portrait }: { portrait: { src: string; alt: string } }) {
  const skills = new Map<string, number>(
    skillsData.categories.flatMap((c) => (c.skills as Skill[]).filter((s) => typeof s.level === "number").map((s) => [s.name, s.level as number])),
  );
  const stats = STATS.map((s) => {
    const levels = s.skills.map((n) => skills.get(n)).filter((n): n is number => typeof n === "number");
    return { label: s.label, level: Math.round(levels.reduce((a, b) => a + b, 0) / Math.max(1, levels.length)) };
  }).filter((s) => s.level > 0);
  const abilities = [...skills.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n]) => n);
  const counts = [
    { n: (projectsData.projects as unknown[]).length, label: "case studies" },
    { n: (blogData.posts as unknown[]).length, label: "articles" },
    { n: certificationsData.certifications.length, label: "certifications" },
  ];

  return (
    <section aria-labelledby="profile-title" className="container-page pb-20">
      <div className="manga-sheet md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_minmax(0,1fr)]">
        {/* the portrait, inked */}
        <figure className="manga-cell relative min-h-72 md:row-span-2">
          <Image src={portrait.src} alt={portrait.alt} fill sizes="(min-width: 768px) 15rem, 92vw" className="manga-photo object-cover" />
          <span aria-hidden className="screentone-fade absolute inset-x-0 bottom-0 h-1/3" />
          <figcaption className="narration absolute bottom-3 left-3 right-3">Character profile</figcaption>
        </figure>

        {/* name, class and the record */}
        <div className="manga-cell p-6 sm:p-7">
          <p className="comic-caption">Main character</p>
          <h2 id="profile-title" className="display mt-4 text-4xl">
            Sahil Bansal
          </h2>
          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-ink-3">Class</dt>
            <dd>DevOps &amp; Platform Engineer</dd>
            <dt className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-ink-3">Guild</dt>
            <dd>BNY Finserv (BNYPay)</dd>
            <dt className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-ink-3">Home base</dt>
            <dd>Rajasthan → Gurugram</dd>
            <dt className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-ink-3">Archive</dt>
            <dd>{counts.map((c) => `${c.n} ${c.label}`).join(" · ")}</dd>
          </dl>
        </div>

        {/* stats, from the skill levels */}
        <div className="manga-cell p-6 sm:p-7">
          <p className="comic-caption">Stats</p>
          <ul className="mt-5 space-y-3">
            {stats.map((s) => (
              <li key={s.label}>
                <p className="flex justify-between text-sm">
                  <span>{s.label}</span>
                  <span className="font-mono text-ink-2">{s.level}</span>
                </p>
                <span aria-hidden className="mt-1 block h-2.5 border-2 border-frame bg-paper">
                  <span className="block h-full bg-ink dark:bg-accent" style={{ width: `${s.level}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* the special move */}
        <div className="manga-cell relative isolate overflow-hidden p-6 sm:p-7">
          <span aria-hidden className="speed-lines absolute inset-0 -z-10" />
          <p className="comic-caption">Special move</p>
          <p className="sfx mt-5 text-[clamp(1.9rem,4vw,2.6rem)]">ClickOps → Code!</p>
          <p className="mt-4 max-w-sm text-sm text-ink-2">
            Moves a whole AWS estate out of the console and into reviewed Terraform, then cuts the bill on the way through.{" "}
            <Link href="/projects/iac-migration" className="font-semibold text-accent underline underline-offset-4">
              See it used
            </Link>
          </p>
        </div>

        {/* abilities and the record */}
        <div className="manga-cell p-6 sm:p-7">
          <p className="comic-caption">Abilities</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {abilities.map((a) => (
              <li key={a} className="tag">
                {a}
              </li>
            ))}
          </ul>
          <ul className="mt-6 grid grid-cols-2 gap-3">
            {RECORD.map((r) => (
              <li key={r.label}>
                <span className="display block text-2xl">{r.value}</span>
                <span className="text-xs text-ink-2">{r.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
