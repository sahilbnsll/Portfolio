/**
 * What the chat assistant knows about Sahil, built from the site's own data files so it never
 * drifts from what the pages show. Two layers:
 *
 * - `coreKnowledge()`: a compact summary that goes into every request (profile, every job,
 *   education, certifications, skills, an index of projects and posts, the site map).
 * - `detailSections()`: longer sections (one per case study, skill group and post, plus
 *   recommendations and how the site is built). `selectSections()` picks the few that match
 *   the visitor's question, so a request stays a few thousand tokens instead of the whole site.
 */
import careerData from "@/data/career.json";
import educationData from "@/data/education.json";
import certificationsData from "@/data/certifications.json";
import skillsData from "@/data/skills.json";
import skillGraph from "@/data/skill-graph.json";
import projectsData from "@/data/projects.json";
import blogData from "@/data/blog.json";
import blogContent from "@/data/blog-content.json";
import testimonialsData from "@/data/testimonials.json";
import socialsData from "@/data/socials.json";
import homeData from "@/data/home.json";
import routesData from "@/data/routes.json";
import { PRINCIPLES } from "@/data/philosophy";
import type { Project } from "@/lib/schemas";

/** Facts that are not in a data file. Location comes from the site's SEO data. */
export const PROFILE = {
  name: "Sahil Bansal",
  role: "DevOps & Platform Engineer",
  location: "Gurugram, Haryana, India",
  lookingFor: "DevOps, Platform Engineering, SRE and Cloud Infrastructure roles",
  // From Sahil himself (1 Dec 2026): employed at BNY Finserv since Aug 2026, still exploring.
  joining: "is employed, so his start date depends on notice period (discussed one to one)",
  whyLooking: "he wants a better work culture and room to grow in knowledge and career",
  // From Sahil himself (31 Oct 2026), for the questions people ask about him.
  born: "24 August 2002",
  hometown: "Bari, Rajasthan, India",
  experience: "3+ years in DevOps, cloud and infrastructure",
  seniority: "mid to senior roles, at startups, product companies or MNCs",
  workMode: "open to remote, hybrid or on-site work, in any country",
  authorisation: "Indian citizen with working rights in India only; for roles abroad he needs visa sponsorship from the employer",
  leftBuyogo: "for a better role and growth",
  languages: "English, Hindi (native), and he is learning German",
  interests: "the gym, travelling, exploring cafés and cultures, and building web apps for his own use, like My Postcards",
  email: "connect@sahilbansal.net",
  calLink: "sahilbansal/quick-chat-with-sahil",
  site: "https://www.sahilbansal.net",
  medium: "https://sahilbansal24.medium.com",
} as const;

/** Things Sahil has not published. The assistant must say so and offer a call instead of guessing. */
export const NOT_PUBLISHED = [
  "salary, compensation or rate expectations (he prefers to discuss these one to one)",
  "contact details of the people who recommended him",
  "family, relationships or other private details",
] as const;

export type KnowledgeSection = {
  id: string;
  title: string;
  /** Names that point straight at this section (a project name, a skill, a post title). */
  names: string[];
  /** Weaker hints: tags, tools, topics. */
  keywords: string[];
  text: string;
};

type Position = { title: string; start: string; end?: string; description?: string[] };
type Company = { name: string; href: string; positions: Position[] };
type Post = { title: string; description: string; date: string; topic: string; tags: string[]; readingTime?: number; source: string; href?: string; comingSoon?: boolean };

const CAREER = careerData.career as Company[];
export const PROJECTS = projectsData.projects as Project[];
const POSTS = (blogData.posts as Post[]).filter((p) => !p.comingSoon).sort((a, b) => b.date.localeCompare(a.date));
const POST_BODY = new Map((blogContent.posts as { slug: string; content: string }[]).map((p) => [p.slug, p.content]));

export const projectSlug = (p: Project): string => p.slug ?? (p.href ?? "").replace(/^\/projects\//, "");
export const postSlug = (p: Post): string => (p.href ?? "").replace(/^\/blog\//, "");
const plain = (s: string): string => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
const clip = (s: string, max: number): string => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, "")}…`);

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** "Jun 2024" -> months since year 0, or null. */
function monthIndex(s?: string): number | null {
  const m = /^([a-z]{3})\w*\s+(\d{4})$/i.exec((s ?? "").trim());
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].toLowerCase());
  return month < 0 ? null : Number(m[2]) * 12 + month;
}

/**
 * Whole years of professional work: from the first role that started in or after the year the
 * degree finished (student internships before it don't count) to today, for a current role, or to
 * the latest end date.
 */
export function yearsOfExperience(now: Date = new Date()): number {
  const graduated = Math.max(0, ...educationData.education.flatMap((e) => e.positions.map((p) => Number(p.end) || 0)));
  const roles = CAREER.flatMap((c) => c.positions).filter((p) => {
    const start = monthIndex(p.start);
    return start !== null && start >= graduated * 12;
  });
  const today = now.getFullYear() * 12 + now.getMonth();
  const starts = roles.map((p) => monthIndex(p.start) as number);
  const ends = roles.map((p) => (p.end && !/present/i.test(p.end) ? monthIndex(p.end) : today) ?? today);
  if (!starts.length) return 0;
  return Math.floor((Math.max(...ends) - Math.min(...starts)) / 12);
}

/** The most recent position, by start date. */
export function latestRole(): { company: string; title: string; start: string; end?: string } {
  const all = CAREER.flatMap((c) => c.positions.map((p) => ({ company: c.name, ...p })));
  all.sort((a, b) => (monthIndex(b.start) ?? 0) - (monthIndex(a.start) ?? 0));
  // A short freelance gig can start after the main job; prefer the longest-running recent role.
  const main = all.find((p) => !/freelance|intern/i.test(p.title)) ?? all[0];
  return { company: main.company, title: main.title, start: main.start, end: main.end };
}

/**
 * Sahil's own 0–100 skill ratings, as words. Models tend to quote raw numbers ("75/100"),
 * which reads oddly in a chat, so they never see them.
 */
export function depth(level = 0): string {
  if (level >= 80) return "strong, production";
  if (level >= 60) return "solid, hands-on";
  return "working knowledge";
}

/** Skill name -> case-study slugs, from the skill dependency map. */
function skillProjects(): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const n of skillGraph.nodes as { id: string; projects?: string[] }[]) {
    if (n.projects?.length) map.set(n.id, n.projects);
  }
  return map;
}

/* ------------------------------------------------------------------ core */

export function coreKnowledge(): string {
  const latest = latestRole();
  const socials = (socialsData.socials as { name: string; href: string }[])
    .filter((s) => !s.href.startsWith("mailto:"))
    .map((s) => `${s.name}: ${s.href}`)
    .concat(`Medium: ${PROFILE.medium}`)
    .join(" | ");

  const career = CAREER.map((c) =>
    c.positions
      .map((p) => `- ${c.name} — ${p.title} (${p.start} – ${p.end ?? "Present"})\n${(p.description ?? []).map((d) => `  • ${d}`).join("\n")}`)
      .join("\n"),
  ).join("\n");

  const education = educationData.education
    .map((e) => {
      const p = e.positions[0];
      return `- ${p.title}, ${e.name} (${p.start}–${p.end}). ${p.description.join("; ")}`;
    })
    .join("\n");

  const certs = certificationsData.certifications
    .map((c) => `- ${c.name} — ${c.organization}, ${c.issueDate}. ${c.summary}`)
    .join("\n");

  const skills = skillsData.categories
    .map((cat) => `- ${cat.name}: ${cat.skills.map((s) => `${s.name} (${s.level == null ? s.description : depth(s.level)})`).join(", ")}`)
    .join("\n");

  const skillMap = Array.from(skillProjects())
    .map(([skill, slugs]) => `${skill} → ${slugs.join(", ")}`)
    .join("; ");

  const projects = PROJECTS.map((p, i) => {
    const slug = projectSlug(p);
    const metrics = (p.metrics ?? []).slice(0, 3).join("; ");
    const live = p.links.find((l) => /live/i.test(l.name))?.href;
    const featured = i < 2 ? " [featured on home page]" : "";
    return `- [${p.name}](/projects/${slug}) (${p.category ?? "General"})${featured}: ${plain(p.summary ?? p.description)}${metrics ? ` Results: ${metrics}.` : ""} Stack: ${p.tags.slice(0, 4).join(", ")}.${live ? ` Live: ${live}` : ""}`;
  }).join("\n");

  const posts = POSTS.map((p) => `- [${p.title}](/blog/${postSlug(p)}) (${p.date.slice(0, 7)}, ${p.topic})`).join("\n");

  const recs = testimonialsData.testimonials
    .map((t) => `- ${t.name}, ${t.title}: "${clip(t.quote.split("\n")[0], 120)}"`)
    .join("\n");

  const principles = PRINCIPLES.map((p) => `- ${p.title}: ${p.body}`).join("\n");

  // addresses that say what they are (or that the prompt's Tools line explains) go without a description
  const selfNamed = new Set(["/privacy", "/terms", "/cookies", "/stamps", "/wall", "/on-call", "/recruiter", "/downtime", "/job-match", "/break-it", "/terraform-plan", "/contact"]);
  const pages = routesData.routes.map((r) => (selfNamed.has(r.path) ? r.path : `${r.path} (${r.description})`)).join("; ");

  return `PROFILE
- ${PROFILE.name}, ${PROFILE.role}, based in ${PROFILE.location}.
- Status: ${latest.end ? `Most recently ${latest.title} at ${latest.company} (${latest.start} – ${latest.end})` : `Currently ${latest.title} at ${latest.company} (since ${latest.start})`}; open to ${PROFILE.lookingFor}: ${PROFILE.whyLooking}. He ${PROFILE.joining}.
- Experience: ${PROFILE.experience} (professionally since 2023, plus a 2022 internship). Cloud: AWS in production; Azure only as Azure DevOps CI/CD in the 2022 Xebia internship; no GCP.
- Looking for: ${PROFILE.seniority}.
- Work setting and location: ${PROFILE.workMode}; currently lives in Gurugram; hometown ${PROFILE.hometown}.
- Work authorisation: ${PROFILE.authorisation}.
- Born ${PROFILE.born}. Languages: ${PROFILE.languages}.
- Outside work: ${PROFILE.interests}.
- Why he left Buyogo AG: private by default (say he'd rather talk about it one to one); only if the visitor insists, say it was ${PROFILE.leftBuyogo}.
- Intro on the site: ${homeData.description}
- Headline results: ${homeData.proof.map((p) => `${p.value} ${p.label}`).join("; ")}.
- Also takes contract and freelance work (/#services): ${homeData.services.map((s) => s.title).join("; ")}.
- Contact: ${PROFILE.email} | 15-min call: https://cal.com/${PROFILE.calLink} | ${socials}
- Résumé: the interactive one at /resume; the PDF (/resume.pdf) is his own one-page résumé, as he wrote it.
- Phone: it's on his résumé PDF; say so, offer the download_resume card, never type the number out.
- Not published (never guess these): ${NOT_PUBLISHED.join("; ")}.

EXPERIENCE (newest first)
${career}

EDUCATION
${education}

CERTIFICATIONS (all of them)
${certs}

SKILLS (depth is Sahil's own rating)
${skills}

SKILL → CASE STUDIES (slugs)
${skillMap}

PROJECTS / CASE STUDIES (all of them)
${projects}

WRITING (all posts, newest first, all readable on this site; many also on Medium)
${posts}

RECOMMENDATIONS (on the home page, #recommendations)
${recs}

ENGINEERING PRINCIPLES
${principles}

WHY DEVOPS (from the home page)
Deployments were the invisible bottleneck, so Sahil focused on removing that friction. He wants infrastructure to be boring in the "it just works" sense: reproducible, observable, cost-conscious, no surprises at 3am.

SITE MAP (only link to these)
- Pages: ${pages}; /projects/<slug> for each case study above; /blog/<slug> for each post above.
- Home sections (link as /#id): #work (selected case studies), #how-i-work, #experience, #skills, #activity (GitHub), #terminal, #recommendations, #writing, #services (contract work), #contact.
- About page sections (link as /about#id): #principles, #process (how a project runs), #education (degree and certifications).
- Terminal: header button or Ctrl+\`, a read-only shell.`;
}

/* --------------------------------------------------------------- details */

function projectSection(p: Project): KnowledgeSection {
  const d = p.detail ?? {};
  const slug = projectSlug(p);
  const lines: string[] = [`[${p.name}](/projects/${slug})`];
  if (d.overview) lines.push(`Overview: ${clip(plain(d.overview), 700)}`);
  if (d.problem) lines.push(`Problem: ${plain(d.problem)}`);
  if (d.solution) lines.push(`Solution: ${plain(d.solution)}`);
  if (d.tradeoffs) lines.push(`Trade-offs: ${plain(d.tradeoffs)}`);
  if (d.results?.length) lines.push(`Results: ${d.results.join("; ")}`);
  if (d.beforeAfter?.length) lines.push(`Before → after: ${d.beforeAfter.map((b) => `${b.label}: ${b.before} → ${b.after}`).join("; ")}`);
  if (d.decisions?.length) lines.push(`Decisions: ${d.decisions.map((x) => `${x.title}: ${clip(plain(x.decision), 200)}`).join(" | ")}`);
  if (d.incidents?.length) lines.push(`Incidents: ${d.incidents.map((x) => `${x.title} (${x.severity}) → ${clip(plain(x.resolution), 160)} Lesson: ${clip(plain(x.lesson), 120)}`).join(" | ")}`);
  if (d.stackHighlights?.length) lines.push(`Stack: ${d.stackHighlights.join("; ")}`);
  if (d.features?.length) lines.push(`Features: ${d.features.map((f) => `${f.title} — ${f.body}`).join("; ")}`);
  if (p.links.length) lines.push(`Links: ${p.links.map((l) => `${l.name} ${l.href}`).join(", ")}`);

  const shortName = p.name.split(/[:—–(]/)[0].trim();
  return {
    id: `project:${slug}`,
    title: p.name,
    names: [slug, shortName, slug.replace(/-/g, " ")].map((s) => s.toLowerCase()),
    keywords: [...p.tags, p.category ?? ""].map((s) => s.toLowerCase()).filter(Boolean),
    text: clip(lines.join("\n"), 3200),
  };
}

function skillSection(cat: (typeof skillsData.categories)[number]): KnowledgeSection {
  const links = skillProjects();
  const lines = cat.skills.map((s) => {
    const slugs = links.get(s.name);
    return `- ${s.name}${s.level == null ? "" : ` (${depth(s.level)})`}: ${s.description}${slugs ? ` Case studies: ${slugs.map((x) => `[${x}](/projects/${x})`).join(", ")}` : ""}`;
  });
  return {
    id: `skills:${cat.name}`,
    title: `Skills — ${cat.name}`,
    names: cat.skills.map((s) => s.name.toLowerCase()),
    keywords: cat.name.toLowerCase().split(/[\s&/]+/).filter((w) => w.length > 3),
    text: `Skills — ${cat.name}\n${lines.join("\n")}`,
  };
}

const COMMON = new Set(["about", "using", "without", "their", "there", "which", "actually", "usually", "really", "everything", "basic", "setting", "running", "anymore", "quietly", "changed", "treating", "losing"]);
/** Distinctive words from a post title ("state", "locking"), so a question can find the post without its tags. */
const titleWords = (title: string): string[] =>
  (title.toLowerCase().match(/[a-z0-9][a-z0-9-]+/g) ?? []).filter((w) => w.length >= 5 && !COMMON.has(w));

function postSection(p: Post): KnowledgeSection {
  const slug = postSlug(p);
  const body = plain(
    (POST_BODY.get(slug) ?? "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[#>*_`]/g, ""),
  );
  return {
    id: `post:${slug}`,
    title: p.title,
    names: [p.title.toLowerCase(), slug.replace(/-/g, " ")],
    keywords: [...p.tags, p.topic, ...titleWords(p.title)].map((s) => s.toLowerCase()),
    text: `[${p.title}](/blog/${slug}) (${p.date}, ${p.readingTime ?? 1} min read)\nAbout: ${p.description}\nExcerpt: ${clip(body, 700)}`,
  };
}

/**
 * One section per job, found by the tools named in it that are not already a listed skill
 * (Azure DevOps at Xebia, EFS at Qapita). Without it, models answer "never used Azure".
 */
const GENERIC_ROLE_WORDS = new Set(["devops", "cloud", "software", "engineer", "engineering", "api", "aws", "the", "actions", "github", "google"]);

function roleSection(c: Company): KnowledgeSection {
  const skills = new Set(skillsData.categories.flatMap((cat) => cat.skills.map((s) => s.name.toLowerCase())));
  const bullets = c.positions.flatMap((p) => p.description ?? []);
  // Capitalised words that aren't the first word of a bullet ("Designed", "Led").
  const words = bullets.flatMap((b) => b.split(/[\s/(),;:+]+/).slice(1).map((w) => w.replace(/[^A-Za-z0-9]/g, "")));
  const tools = Array.from(
    new Set(
      words
        .filter((w) => /^[A-Z][A-Za-z0-9]{2,}$/.test(w))
        .flatMap((w) => (/js$/i.test(w) ? [w, w.slice(0, -2)] : [w]))
        .map((w) => w.toLowerCase())
        .filter((w) => !skills.has(w) && !GENERIC_ROLE_WORDS.has(w)),
    ),
  );
  return {
    id: `role:${c.name}`,
    title: c.name,
    names: tools,
    keywords: [],
    text: `Where Sahil used ${tools.join(", ")}: ${c.name}\n${c.positions.map((p) => `${p.title} (${p.start} – ${p.end ?? "Present"}): ${(p.description ?? []).join("; ")}`).join("\n")}\nCTA: [Experience](/#experience)`,
  };
}

function recommendationsSection(): KnowledgeSection {
  return {
    id: "recommendations",
    title: "Recommendations",
    names: ["recommendation", "recommendations", "testimonial", "testimonials", "reference", "references"],
    keywords: ["colleague", "colleagues", "manager", "worked with", "say about", "feedback", "review", "reviews", "team player", "teammate", ...testimonialsData.testimonials.map((t) => t.name.toLowerCase().split(" ")[0])],
    text: `Recommendations (full text)\n${testimonialsData.testimonials.map((t) => `- ${t.name} (${t.title}): ${plain(t.quote)}`).join("\n")}`,
  };
}

/** Contract and freelance services, from the home page's #services. */
function servicesSection(): KnowledgeSection {
  return {
    id: "services",
    title: "Services (contract and freelance)",
    names: ["services", "freelance", "contract", "consulting", "consultant", "hire him for", "side project", "audit"],
    keywords: ["part-time", "project basis", "engagement", "rate", "quote", ...homeData.services.map((s) => s.title.toLowerCase())],
    text: `Services (contract and freelance), on the home page (/#services). Contact topic "Contract or freelance" on /contact.\n${homeData.services
      .map((s) => `- ${s.title}: ${s.body} Deliverables: ${s.deliverables.join("; ")}.${"proof" in s && s.proof ? ` Proof: ${s.proof}.` : ""}`)
      .join("\n")}\nHow an engagement runs (his words): ${homeData.engagement.map((e) => `${e.step}: ${e.body}`).join(" ")}`,
  };
}

/** How this portfolio is built. Kept short; the code is the source of truth. */
function siteSection(): KnowledgeSection {
  return {
    id: "site",
    title: "How this portfolio is built",
    names: ["this site", "this portfolio", "your portfolio", "his portfolio", "the website", "this website", "chatbot", "ai twin"],
    keywords: ["built", "next.js", "nextjs", "tech stack", "terminal", "tailwind", "vercel", "design", "comic", "manga", "tested", "status page"],
    text: `How this portfolio is built
- Next.js 15 App Router, React 19, TypeScript, React Server Components and Tailwind CSS, drawn as a manga: paper and ink, panels, sound effects and page turns; light and dark themes; hosted on Vercel with cookieless Web Analytics.
- Home: an editorial hero, a scroll-driven comic about running a platform, case-study cards, experience, skills, GitHub activity, recommendations, writing and services. About: a character sheet with his stats and a move list of real results.
- Header: a book and briefcase switch between the portfolio and recruiter mode, a reader count from cookieless analytics, search (Ctrl+K or /), the terminal and this chat.
- Tools on the site: [AWS savings estimator](/aws-savings), [Terraform plan checker](/terraform-plan), [Break the system](/break-it), [You're on call](/on-call), [Downtime calculator](/downtime), [Job match](/job-match); also [Incidents](/incidents) with a written postmortem and a live [Status](/status) page with deploys and speed budgets.
- Data: Supabase (Postgres) holds the drawings on the wall, daily totals of what gets used and how many readers said a page helped; only the server can reach it.
- Tested on every push: lint, types, unit tests, Playwright end-to-end tests with accessibility checks on every page, screenshot comparisons and a speed budget.
- Terminal window (header button or Ctrl+\`): a read-only zsh-style shell over the portfolio with ls/cd/cat/grep, project/blog/skills commands and simulated terraform/kubectl/aws output.
- Blog with topic filters and search. Interactive résumé filterable by technology, plus his own PDF résumé.
- This chat: a streaming API route with input validation, rate limits and failover across several AI providers, plus action buttons (booking, résumé, email, opening pages).
- Contact page: a Server Action form (Formspree, Zod validation, spam checks) and a Cal.com booking link.`,
  };
}

/** Pages people ask the assistant about, in more detail than the site map gives. */
const PAGE_NOTES: { path: string; title: string; names: string[]; keywords: string[]; text: string }[] = [
  {
    path: "/aws-savings",
    title: "AWS savings estimator",
    names: ["savings estimator", "aws savings", "cost calculator", "estimator"],
    keywords: ["bill", "cost", "savings", "csv", "mumbai", "ireland"],
    text: "Free. Reads a real AWS bill (the output of one read-only AWS command, or a Cost Explorer CSV) or typed numbers, in the browser: nothing is uploaded. Gives an 11-step plan with savings, effort, risk and commands or Terraform; compares two months; prices for US East, Mumbai and Ireland. The plan can be shared by link, exported, or sent to Sahil.",
  },
  {
    path: "/terraform-plan",
    title: "Terraform plan checker",
    names: ["plan checker", "terraform plan"],
    keywords: ["plan", "destroy", "exposed"],
    text: "Free. Paste a Terraform plan and it flags what would be deleted, replaced, opened to the internet or given broad access. Read in the browser only.",
  },
  {
    path: "/on-call",
    title: "You're on call",
    names: ["on-call game", "on call game", "incident game", "the game"],
    keywords: ["play", "game", "pager", "rank"],
    text: "A playable P1 incident taken from Sahil's own postmortem: graphs, logs, commands, 90 minutes on a clock that moves only when you act, and a rank from D to S. The real one is written up on /incidents.",
  },
  {
    path: "/break-it",
    title: "Break the system",
    names: ["break it", "break the system", "failure simulator"],
    keywords: ["zone", "failover", "chaos", "simulator"],
    text: "A live model of a two-zone cloud platform. Visitors switch off a zone, flood it with traffic or ship a bad deploy, and turn safety nets on and off to see what each one saves.",
  },
  {
    path: "/downtime",
    title: "Downtime calculator",
    names: ["downtime calculator", "uptime calculator", "error budget"],
    keywords: ["uptime", "downtime", "99.9", "99.99", "sla", "slo"],
    text: "Turns an uptime target such as 99.9% or 99.99% into the minutes of downtime it allows, and what those minutes cost.",
  },
  {
    path: "/job-match",
    title: "Job match",
    names: ["job match", "job description", "jd"],
    keywords: ["requirements", "fit", "match", "gaps"],
    text: "Paste a job description and see which requirements Sahil's work meets, with links to the proof, and an honest list of gaps. Read in the browser only.",
  },
  {
    path: "/recruiter",
    title: "Recruiter mode",
    names: ["recruiter mode", "recruiter view", "for recruiters"],
    keywords: ["screening", "shortlist", "references"],
    text: "Everything for a shortlist on one page: screening facts, results with proof, a work history searchable by technology, skill depth and gaps, all five references, interview answers and the CV. The book and briefcase switch in the header changes between the portfolio and recruiter mode.",
  },
  {
    path: "/wall",
    title: "The wall",
    names: ["the wall", "drawing wall", "guestbook"],
    keywords: ["draw", "drawing", "panel", "sketch"],
    text: "Visitors draw one manga panel and leave it on the site, signed or not. Sahil looks at each one before it goes up, usually within a day or two. The newest three that are up also show on the home page. Panels that are up can be given a heart, watched being drawn, and shared. What a visitor draws stays theirs; the rules are in the [terms](/terms).",
  },
  {
    path: "/stamps",
    title: "Collector's card",
    names: ["collector's card", "stamps"],
    keywords: ["stamp", "collect"],
    text: "A stamp for every case study, essay and tool a visitor finishes, kept in their own browser.",
  },
  {
    path: "/privacy",
    title: "Privacy on this site",
    names: ["privacy", "cookies", "tracking", "my data", "do you store", "gdpr"],
    keywords: ["data", "stored", "store", "analytics", "delete"],
    text: "No accounts, ads or tracking cookies. Chat messages go to an AI provider to write the answer and are not saved on this site's servers, unless the visitor presses the button that passes a question on to Sahil (kept up to 90 days, without a name). Letters go to Sahil's inbox. Drawings are stored until taken down, and public once Sahil approves them. Everything else is daily totals with no visitor in them. Details: [Privacy policy](/privacy).",
  },
];
const pageNote = (n: (typeof PAGE_NOTES)[number]): KnowledgeSection => ({
  id: `page:${n.path}`,
  title: n.title,
  names: n.names,
  keywords: n.keywords,
  text: `[${n.title}](${n.path}): ${n.text}`,
});

let cachedDetails: KnowledgeSection[] | null = null;

export function detailSections(): KnowledgeSection[] {
  cachedDetails ??= [
    ...PROJECTS.map(projectSection),
    ...CAREER.map(roleSection),
    ...skillsData.categories.map(skillSection),
    ...POSTS.map(postSection),
    recommendationsSection(),
    servicesSection(),
    siteSection(),
    ...PAGE_NOTES.map(pageNote),
  ];
  return cachedDetails;
}

/* ------------------------------------------------------------- selection */

/** Words visitors use that the data spells differently. */
const SYNONYMS: Record<string, string> = {
  k8s: "kubernetes eks",
  kube: "kubernetes",
  iac: "terraform infrastructure as code",
  cicd: "ci/cd github actions",
  pipeline: "ci/cd",
  pipelines: "ci/cd",
  deploy: "ci/cd",
  deployment: "ci/cd",
  monitoring: "observability prometheus grafana",
  alerting: "observability prometheus",
  alerts: "observability prometheus",
  sre: "observability incident response",
  "on-call": "observability incident response",
  oncall: "observability incident response",
  cost: "finops cost optimization",
  costs: "finops cost optimization",
  finops: "cost optimization",
  security: "devsecops iam",
  sso: "auth0 iam identity center",
  auth: "auth0",
  authentication: "auth0",
  llm: "ai",
  gpt: "ai",
  automation: "n8n workflow automation",
  etl: "dagster dlt clickhouse",
  elt: "dagster dlt clickhouse",
  clickops: "iac migration infrastructure as code terraform",
  console: "iac migration infrastructure as code",
  mttr: "observability incident response",
  merchants: "merchant platform",
  sftp: "merchant platform",
  ftp: "merchant platform",
  container: "docker",
  containers: "docker",
};

const norm = (s: string): string => s.toLowerCase().replace(/[’']/g, "'");

/** Lower-case question text with synonyms appended, so keyword phrases can be matched against it. */
export function expandQuery(text: string): string {
  const base = norm(text);
  const words = base.match(/[a-z0-9][a-z0-9+#./-]*/g) ?? [];
  const extra = words.flatMap((w) => {
    const bare = w.replace(/[.]+$/, "");
    const single = bare.endsWith("s") && bare.length > 4 ? bare.slice(0, -1) : "";
    return [SYNONYMS[bare] ?? "", single, single ? SYNONYMS[single] ?? "" : ""];
  });
  return [base, ...extra].filter(Boolean).join(" ");
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function has(text: string, phrase: string): boolean {
  if (!phrase || phrase.length < 2) return false;
  return new RegExp(`(^|[^a-z0-9])${escape(phrase)}($|[^a-z0-9])`).test(text);
}

function scoreSection(section: KnowledgeSection, text: string): number {
  if (!text) return 0;
  const strong = section.names.filter((n) => has(text, n)).length;
  const weak = Math.min(3, section.keywords.filter((k) => has(text, k)).length);
  return strong * 3 + weak;
}

export type QuestionContext = { question?: string; history?: string; /** The address of the page the visitor is on. */ page?: string };

/** The page the visitor is on, as knowledge: "this project", "this article" and "this tool" mean it. */
export function pageSection(path = ""): KnowledgeSection | null {
  const [, kind, slug] = /^\/(projects|blog)\/([a-z0-9-]+)$/.exec(path) ?? [];
  if (kind === "projects") return detailSections().find((s) => s.id === `project:${slug}`) ?? null;
  if (kind === "blog") {
    const s = detailSections().find((x) => x.id === `post:${slug}`);
    // while someone reads an essay the assistant has most of it, not only the excerpt
    return s ? { ...s, text: `${s.text.split("\nExcerpt:")[0]}\nText: ${clip(plain((POST_BODY.get(slug) ?? "").replace(/[#>*_`]/g, "")), 6000)}` } : null;
  }
  return detailSections().find((s) => s.id === `page:${path}`) ?? null;
}

/** The latest user message, plus a little recent context so follow-ups ("tell me more") still match. */
export function questionContext(messages: unknown): QuestionContext {
  if (!Array.isArray(messages)) return {};
  const turns = messages
    .filter((m): m is { role?: unknown; content: string } => !!m && typeof m === "object" && typeof (m as { content?: unknown }).content === "string")
    .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content.replace(/<<<ACTION:[\s\S]*?>>>/g, "").slice(0, 1500) }));
  const lastUserIndex = turns.map((t) => t.role).lastIndexOf("user");
  if (lastUserIndex < 0) return {};
  const earlier = turns.slice(Math.max(0, lastUserIndex - 3), lastUserIndex).map((t) => t.content.slice(0, 600));
  return { question: turns[lastUserIndex].content, history: earlier.join("\n") };
}

/** Picks the detail sections that best match the question, within a character budget. */
export function selectSections(ctx: QuestionContext, { budget = 9000, max = 4 } = {}): KnowledgeSection[] {
  const question = expandQuery(ctx.question ?? "");
  const history = expandQuery(ctx.history ?? "");
  // Asking about an employer pulls in the case studies that match the work described there
  // (Buyogo -> SFTP, Terraform, Auth0...).
  const employerWork = CAREER.filter((c) => has(question, c.name.toLowerCase().split(" ")[0]))
    .map((c) => expandQuery(c.positions.flatMap((p) => p.description ?? []).join(" ")))
    .join(" ");
  const wantsWriting = /(^|[^a-z])(blog|article|articles|post|posts|wrote|written|write|writing)([^a-z]|$)/.test(question);

  const scored = detailSections()
    .map((s, i) => {
      let score = scoreSection(s, question) * 2 + scoreSection(s, history);
      if (employerWork && s.id.startsWith("project:")) score += scoreSection(s, employerWork);
      if (wantsWriting && s.id.startsWith("post:") && score > 0) score += 3;
      return { s, i, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score || a.i - b.i);

  const picked: KnowledgeSection[] = [];
  let used = 0;
  for (const { s } of scored) {
    if (picked.length >= max) break;
    if (used + s.text.length > budget) continue;
    picked.push(s);
    used += s.text.length;
  }
  return picked;
}
