import careerData from "@/data/career.json";
import home from "@/data/home.json";
import projectsData from "@/data/projects.json";
import skillGraph from "@/data/skill-graph.json";
import skillsData from "@/data/skills.json";
import testimonials from "@/data/testimonials.json";
import { PROFILE, depth } from "@/lib/ai-knowledge";
import { duration, techMentioned, toMonths } from "@/lib/experience";
import { GAPS } from "@/lib/jobmatch-gaps";
import { SITE_URL, SOCIAL_LINKS } from "@/lib/seo";

/**
 * What /recruiter says. Everything is taken from the site's own data (PROFILE holds what Sahil has
 * answered himself), so the page can't drift from the résumé. Server only: it reads every data file.
 */

type Position = { title: string; start: string; end?: string; description?: string[] };
export type Role = {
  company: string;
  /** the name that fits on the line */
  short: string;
  title: string;
  start: string;
  end: string;
  /** months, for the line */
  from: number;
  to: number;
  length: string | null;
  tools: string[];
  did: string[];
  freelance: boolean;
  logo?: string;
};
export const ROLES = (careerData.career as { name: string; logo?: string; positions: Position[] }[]).flatMap((c) =>
  c.positions.map(
    (p): Role => ({
      company: c.name,
      short: c.name.replace(/ (Pvt\. Ltd\.|AG|Fintech|Society)$/, ""),
      title: p.title,
      start: p.start,
      end: p.end ?? "now",
      from: toMonths(p.start)!,
      to: toMonths(p.end)!,
      length: duration(p.start, p.end),
      tools: techMentioned(p.description ?? [], 8),
      did: p.description ?? [],
      freelance: /freelance/i.test(p.title),
      logo: c.logo,
    }),
  ),
);
const JOBS = ROLES.filter((r) => !r.freelance);
const NOW = JOBS[0];

/** The questions of a first screening call: the short answer, and what Sahil would say. */
/** Case studies, for the search over the career: what each is, its best number, and the text it is found by. */
export const WORK = projectsData.projects.map((p) => ({
  name: p.name,
  href: `/projects/${p.slug}`,
  result: p.metrics?.[0] ?? p.description,
  text: [p.name, p.description, ...(p.tags ?? []), ...(p.metrics ?? [])].join(" "),
}));

export type Fact = { label: string; value: string; says: string };
export const FACTS: Fact[] = [
  { label: "Now", value: `${NOW.title}, ${NOW.short}`, says: `I joined ${NOW.short} in ${NOW.start}. I'm building the cloud platform under BNYPay.` },
  {
    label: "Experience",
    value: "3+ years",
    says: `${PROFILE.experience}. Before BNY I spent ${JOBS[1].length?.replace("yrs", "years").replace(/ mos?$/, " month")} at ${JOBS[1].short}.`,
  },
  { label: "Open to", value: "DevOps, platform, SRE, cloud", says: `I'm looking for ${PROFILE.lookingFor}, with room to grow.` },
  { label: "Level", value: "Mid to senior", says: "Mid to senior. A startup, a product company or a multinational would all suit me." },
  { label: "Based in", value: "Gurugram, India", says: `I live in ${PROFILE.location}. I grew up in Bari, Rajasthan.` },
  { label: "Way of working", value: "Remote, hybrid or on-site", says: "Remote, hybrid and on-site all work for me, in any country." },
  {
    label: "Right to work",
    value: "India. Sponsorship elsewhere",
    says: "I'm an Indian citizen, so I can work in India. For a role in another country, I'd need the employer to sponsor my visa.",
  },
  { label: "Start date", value: "After my notice period", says: "I'm employed, so it depends on my notice period. Ask me on a call and we'll work out a date." },
  { label: "Salary", value: "Let's talk", says: "I'd rather discuss that one to one. Bring the range for the role and we'll see if it fits." },
  { label: "Languages", value: "English and Hindi", says: "English, and Hindi is my first language. I'm learning German." },
];

/** What each headline number replaced, and what replaced it. From the case studies. */
const PROOF: Record<string, { was: string; now: string; proof: string; href: string }> = {
  "40%": {
    was: "S3 traffic paid its way through NAT Gateways",
    now: "VPC endpoints, Fargate Spot, Savings Plans and smaller machines",
    proof: "How the bill came down",
    href: "/projects/merchant-platform",
  },
  "15→6": {
    was: "Checks ran one after another",
    now: "They run side by side and share one cache",
    proof: "How the pipelines got faster",
    href: "/projects/cicd-optimization",
  },
  "70%": {
    was: "Changes made by hand in the console",
    now: "Terraform modules, reviewed in pull requests",
    proof: "How it moved to Terraform",
    href: "/projects/iac-migration",
  },
  "99.99%": {
    was: "One FTP server that everything depended on",
    now: "Automated SFTP, with each merchant kept apart",
    proof: "How the platform stays up",
    href: "/projects/merchant-platform#architecture",
  },
};
export const RESULTS = home.proof.map((p) => ({ ...p, ...PROOF[p.value] }));

/** Skills by how deep they go (Sahil's own rating), and what he'd still have to learn. */
type Skill = { name: string; note: string; work: { name: string; href: string }[] };
export type SkillGroup = { title: string; says: string; missing?: boolean; skills: Skill[] };
const projects = projectsData.projects as { slug?: string; name: string }[];
const nodes = skillGraph.nodes as { id: string; projects?: string[] }[];
const skills = skillsData.categories.flatMap((c) => c.skills as { name: string; level?: number; description: string }[]);
/** Skills whose name on the site isn't the graph's, or that the graph leaves out. */
const GRAPH_ID: Record<string, string> = { "Amazon EKS": "EKS", "Amazon ECS": "ECS", "AWS CodeBuild": "CodeBuild", "AWS CloudWatch": "CloudWatch" };
const ALSO: Record<string, string[]> = { Auth0: ["auth0-migration"], "LinkedIn API": ["zabesync"], "Jira Service Management": ["bnypay-jira-service-desk"] };
const at = (level: string): Skill[] =>
  skills
    .filter((s) => s.level != null && depth(s.level) === level)
    .map((s) => ({
      name: s.name,
      note: s.description,
      work: (ALSO[s.name] ?? nodes.find((n) => n.id === (GRAPH_ID[s.name] ?? s.name))?.projects ?? []).slice(0, 3).flatMap((slug) => {
        const p = projects.find((x) => x.slug === slug);
        return p ? [{ name: p.name, href: `/projects/${slug}` }] : [];
      }),
    }));
const GAP_IDS = ["gcp", "gitlab", "ansible", "go", "datadog", "kafka"];
export const SKILLS: SkillGroup[] = [
  { title: "Strong", says: "used in production", skills: at("strong, production") },
  { title: "Solid", says: "hands-on, less often", skills: at("solid, hands-on") },
  {
    title: "Not yet",
    says: "often asked for, and I haven't used it at work",
    missing: true,
    skills: GAP_IDS.map((id) => {
      const g = GAPS.find((x) => x[0] === id)!;
      const first = g[3][0];
      return { name: typeof first === "string" ? first : first[0], note: `I haven't used this at work. The closest I have: ${g[2]}.`, work: [] };
    }),
  },
];

/** One or two sentences from each recommendation, word for word (recruiter.test.ts checks). */
const EXCERPTS: Record<string, string> = {
  "Arshaque Mohammed":
    "He handled day-to-day tasks well, supported deployments, and optimised the architecture to reduce cost without reducing the throughput and availability of the system.",
  "Manhal Rahman": "He is an exceptional engineer who takes the lead of delivering features and owning them at an exceptional quality, along with his versatility of helping across the engineering org.",
  "Taylan Kutay": "Sahil's technical depth and proactive mindset made him someone I could trust with critical systems.",
  "Yash Garg": "He is proactive, quick to troubleshoot edge cases, and consistently delivers solutions that save engineering hours and operational overhead.",
  "Astha Shah": "He understood the vision and delivered something that truly reflects my professional identity.",
};
export const REFERENCES = Object.entries(EXCERPTS).map(([name, quote]) => {
  const t = testimonials.testimonials.find((x) => x.name === name)!;
  return { name, quote, title: t.title, href: t.linkedInUrl, full: t.quote };
});

export const ANSWERS = [
  {
    q: "How did you cut the AWS bill by 40%?",
    a: "Fargate Spot, Savings Plans, rightsizing and regular cost reviews across 20+ production services at Buyogo. S3 traffic also moved off NAT Gateway onto VPC endpoints. It came to more than $40K a year.",
    label: "The merchant platform",
    href: "/projects/merchant-platform",
  },
  {
    q: "What happens when production breaks?",
    a: "Alerts are sorted by severity, so a critical one pages someone and the rest go to Slack. Dashboards show latency, traffic, errors and saturation for each service, which took finding a problem from hours to under 10 minutes. Afterwards I write down what happened.",
    label: "A postmortem I wrote",
    href: "/incidents",
  },
  {
    q: "How do you keep a change from causing an outage?",
    a: "Every infrastructure change is a Terraform plan in a pull request, and a person approves it before it reaches production. Tests and checks have to pass before anything merges, with no exceptions.",
    label: "Moving a platform to Terraform",
    href: "/projects/iac-migration",
  },
  {
    q: "What are you building at the moment?",
    a: "BNYPay's cloud platform at BNY Finserv: separate AWS accounts for each environment, the networking and access controls around them, and GitHub Actions pipelines that deploy its services to Amazon ECS.",
    label: "The full résumé",
    href: "/resume",
  },
] as const;

/** Plain text for a message, an email or a tracking system. */
export function brief(): string {
  return [
    `${PROFILE.name}, ${PROFILE.role}`,
    "",
    ...FACTS.map((f) => `${f.label}: ${f.value}`),
    "",
    "Results:",
    ...home.proof.map((p) => `- ${p.value} ${p.label} (${p.detail})`),
    "",
    `Strongest in: ${SKILLS[0].skills.slice(0, 14).map((k) => k.name).join(", ")}`,
    "",
    `CV: ${SITE_URL}/resume.pdf`,
    `Work: ${SITE_URL}/projects`,
    `LinkedIn: ${SOCIAL_LINKS.linkedin}`,
    `Email: ${PROFILE.email}`,
    `Book a call: https://cal.com/${PROFILE.calLink}`,
  ].join("\n");
}
