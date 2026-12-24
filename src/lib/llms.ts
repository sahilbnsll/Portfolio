import career from "@/data/career.json";
import education from "@/data/education.json";
import certifications from "@/data/certifications.json";
import home from "@/data/home.json";
import skills from "@/data/skills.json";
import testimonials from "@/data/testimonials.json";
import { PRINCIPLES } from "@/data/philosophy";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl } from "@/lib/project-utils";
import { POSTS } from "@/lib/blog";
import { PROFILE, depth, yearsOfExperience } from "@/lib/ai-knowledge";
import { dbReady } from "@/lib/db";
import { BOOKING_URL, CONTACT_EMAIL, JOB_TITLE, LOCATION, OPEN_TO, SITE_DESCRIPTION, SITE_NAME, SITE_URL, SOCIAL_LINKS } from "@/lib/seo";

/**
 * /llms.txt and /llms-full.txt (https://llmstxt.org): plain-text guides to the site for language
 * models, built at deploy from the same data as the pages, so they never drift from them.
 *
 * - llms.txt: who Sahil is, the key facts, and an annotated map of the site.
 * - llms-full.txt: the same, plus every role's bullets, every case study's problem, solution and
 *   results, every article's summary and the recommendations, for tools that want the detail in
 *   one request.
 *
 * Only what the site and its assistant already tell visitors. Nothing private: no phone number,
 * no salary, no date of birth.
 */

const abs = (href: string) => (href.startsWith("http") ? href : `${SITE_URL}${href}`);
const plain = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

type Position = { title: string; start: string; end?: string; description?: string[] };
type Company = { name: string; href?: string; positions: Position[] };
const CAREER = career.career as Company[];
const LIVE_POSTS = POSTS.filter((p) => !p.comingSoon && p.href);
const BUILT = new Date().toISOString().slice(0, 10);

function header(full: boolean): string[] {
  const current = CAREER.find((c) => c.positions.some((p) => !p.end && !/freelance/i.test(p.title)));
  const role = current?.positions.find((p) => !p.end);
  return [
    `# ${SITE_NAME}: ${JOB_TITLE}`,
    "",
    `> ${SITE_DESCRIPTION} This is his official portfolio, ${SITE_URL}. Every number below comes from his own work and is shown on the site.`,
    "",
    full
      ? `This is the full version of ${SITE_URL}/llms.txt: everything on the site in one file. Built ${BUILT}.`
      : `A short guide to the site. The full text (roles, case studies, articles) is in ${SITE_URL}/llms-full.txt. Built ${BUILT}.`,
    "",
    "## Key facts",
    `- Name: ${SITE_NAME} (GitHub and site handle: sahilbnsll)`,
    `- Role: ${JOB_TITLE}`,
    `- Experience: ${yearsOfExperience()}+ years in DevOps, cloud and infrastructure`,
    ...(current && role ? [`- Now: ${role.title} at ${current.name} since ${role.start}`] : []),
    `- Open to: ${OPEN_TO.join(", ")} roles${home.availability.open ? " (currently exploring)" : ""}; ${PROFILE.workMode}`,
    `- Location: ${LOCATION} (IST, UTC+5:30), from Rajasthan`,
    `- Work authorisation: ${PROFILE.authorisation}`,
    `- Languages: ${PROFILE.languages}`,
    ...education.education.flatMap((e) => e.positions.map((p) => `- Education: ${p.title}, ${e.name}, ${p.start} to ${p.end} (${p.description.join("; ")})`)),
    `- Certifications: ${certifications.certifications.map((c) => `${c.name} (${c.organization}, ${c.issueDate})`).join("; ")}`,
    `- Contact: ${CONTACT_EMAIL}, or book a 15-minute call: ${BOOKING_URL}`,
    "",
    "## Headline results",
    ...home.proof.map((p) => `- ${p.value} ${p.label}: ${p.detail}`),
    "",
  ];
}

function experience(full: boolean): string[] {
  const out = ["## Experience (newest first)"];
  for (const c of CAREER) {
    for (const p of c.positions) {
      const when = p.end === p.start ? p.start : `${p.start} to ${p.end ?? "present"}`;
      out.push(`- ${c.name}: ${p.title} (${when})`);
      if (full) for (const d of p.description ?? []) out.push(`  - ${d}`);
    }
  }
  return [...out, ""];
}

function skillsList(full: boolean): string[] {
  return [
    "## Skills",
    ...skills.categories.map((c) =>
      full
        ? `- ${c.name}: ${c.skills.map((k) => `${k.name}${k.level == null ? "" : ` (${depth(k.level)})`}`).join(", ")}`
        : `- ${c.name}: ${c.skills.map((k) => k.name).join(", ")}`,
    ),
    "",
  ];
}

function services(): string[] {
  return [
    "## Services (contract and freelance)",
    ...home.services.map((s) => `- ${s.title}: ${s.body} ${s.deliverables.join("; ")}.${"proof" in s && s.proof ? ` Proof: ${s.proof}.` : ""}`),
    "",
  ];
}

function pages(): string[] {
  return [
    "## Pages",
    `- [Home](${SITE_URL}/): results, how he works, selected case studies, experience, skills, GitHub activity, a terminal, recommendations, writing, services and contact`,
    `- [Case studies](${SITE_URL}/projects): ${PROJECTS.length} DevOps, cloud and web case studies, each with the problem, the decisions and measured results`,
    `- [Résumé](${SITE_URL}/resume): interactive résumé, filterable by technology`,
    `- [Résumé (PDF)](${SITE_URL}/resume.pdf): his one-page résumé, as he wrote it`,
    `- [Writing](${SITE_URL}/blog): ${LIVE_POSTS.length} articles on DevOps, cloud and infrastructure`,
    `- [About](${SITE_URL}/about): character sheet, principles, how a project runs, education and certifications`,
    `- [Contact](${SITE_URL}/contact): email, a contact form, or book a 15-minute call on the page`,
    `- [Now](${SITE_URL}/now): what he is working on at the moment`,
    `- [Uses](${SITE_URL}/uses): the tools he works with and how this site is built and tested`,
    `- [AWS savings estimator](${SITE_URL}/aws-savings): reads an AWS bill in the browser and writes a step-by-step savings plan, with the commands to carry it out`,
    `- [Incidents](${SITE_URL}/incidents): a written postmortem and the incidents from every case study, by severity`,
    `- [You're on call](${SITE_URL}/on-call): his first written postmortem as a playable incident, with graphs, logs and a score`,
    `- [Downtime calculator](${SITE_URL}/downtime): turns an uptime target into minutes of downtime and their cost`,
    `- [Recruiter mode](${SITE_URL}/recruiter): screening facts, results with proof, skill depth, references and interview answers on one page`,
    `- [Job match](${SITE_URL}/job-match): compares a pasted job description with Sahil's work, with proof and gaps`,
    `- [Break the system](${SITE_URL}/break-it): an interactive model of a two-zone cloud platform that visitors can break`,
    `- [Terraform plan checker](${SITE_URL}/terraform-plan): reads a Terraform plan in the browser and flags data loss, public exposure, broad access and outages`,
    `- [Collector's card](${SITE_URL}/stamps): the pages a visitor has finished, kept in their own browser`,
    ...(dbReady() ? [`- [The wall](${SITE_URL}/wall): visitors draw one manga panel and leave it on the site`] : []),
    `- [Status](${SITE_URL}/status): live checks, recent production deploys and the site's speed budgets`,
    "",
  ];
}

function caseStudies(full: boolean): string[] {
  const out = ["## Case studies"];
  for (const p of PROJECTS) {
    const href = getProjectDetailUrl(p);
    if (!href) continue;
    if (!full) {
      out.push(`- [${p.name}](${abs(href)}): ${plain(p.summary ?? p.description)}`);
      continue;
    }
    const d = p.detail ?? {};
    out.push("", `### ${p.name}`, `URL: ${abs(href)}`);
    if (p.category) out.push(`Category: ${p.category}`);
    out.push(`Summary: ${plain(p.summary ?? p.description)}`);
    if (d.problem) out.push(`Problem: ${plain(d.problem)}`);
    if (d.solution) out.push(`Solution: ${plain(d.solution)}`);
    if (d.tradeoffs) out.push(`Trade-offs: ${plain(d.tradeoffs)}`);
    const results = d.results?.length ? d.results : p.metrics;
    if (results?.length) out.push(`Results: ${results.map(plain).join("; ")}`);
    if (d.beforeAfter?.length) out.push(`Before and after: ${d.beforeAfter.map((b) => `${b.label}: ${b.before} to ${b.after}`).join("; ")}`);
    out.push(`Stack: ${p.tags.join(", ")}`);
  }
  return [...out, ""];
}

function articles(full: boolean): string[] {
  return [
    "## Articles (newest first)",
    ...LIVE_POSTS.map((post) =>
      full ? `- [${post.title}](${abs(post.href!)}) (${post.date}): ${plain(post.description)}` : `- [${post.title}](${abs(post.href!)}) (${post.date})`,
    ),
    "",
  ];
}

function principles(): string[] {
  return ["## How he works", ...PRINCIPLES.map((p) => `- ${p.title}: ${plain(p.body)}`), ""];
}

function recommendations(): string[] {
  return [
    "## Recommendations (from LinkedIn, shown on the home page)",
    ...testimonials.testimonials.map((t) => `- ${t.name}, ${t.title}: "${plain(t.quote)}"`),
    "",
  ];
}

function profiles(full: boolean): string[] {
  return [
    "## Profiles",
    `- LinkedIn: ${SOCIAL_LINKS.linkedin}`,
    `- GitHub: ${SOCIAL_LINKS.github}`,
    `- X: ${SOCIAL_LINKS.x}`,
    `- Medium: ${SOCIAL_LINKS.medium}`,
    "",
    "## Optional",
    full ? `- [Short version](${SITE_URL}/llms.txt): the key facts and the site map only` : `- [Full text](${SITE_URL}/llms-full.txt): every role, case study, article summary and recommendation in one file`,
    `- [RSS feed](${SITE_URL}/feed.xml) and [JSON Feed](${SITE_URL}/feed.json): every article, with its full text`,
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    `- [Privacy](${SITE_URL}/privacy), [Terms](${SITE_URL}/terms), [Cookies](${SITE_URL}/cookies)`,
    "",
  ];
}

export function llmsText(): string {
  return [...header(false), ...experience(false), ...skillsList(false), ...services(), ...pages(), ...caseStudies(false), ...articles(false), ...profiles(false)].join("\n");
}

export function llmsFullText(): string {
  return [
    ...header(true),
    ...experience(true),
    ...skillsList(true),
    ...services(),
    ...principles(),
    ...pages(),
    ...caseStudies(true),
    ...articles(true),
    ...recommendations(),
    ...profiles(true),
  ].join("\n");
}

// No noindex: some AI answer engines only read what their search index holds.
export const textHeaders = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } as const;
