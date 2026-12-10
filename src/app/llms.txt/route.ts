import career from "@/data/career.json";
import education from "@/data/education.json";
import certifications from "@/data/certifications.json";
import home from "@/data/home.json";
import skills from "@/data/skills.json";
import { PROJECTS } from "@/lib/projects";
import { getProjectDetailUrl } from "@/lib/project-utils";
import { POSTS } from "@/lib/blog";
import { CONTACT_EMAIL, JOB_TITLE, LOCATION, OPEN_TO, SITE_DESCRIPTION, SITE_NAME, SITE_URL, SOCIAL_LINKS } from "@/lib/seo";

/**
 * /llms.txt (https://llmstxt.org): a plain-text guide to the site for language models, built at
 * deploy from the same data as the pages, so it never drifts from them (a hand-written copy did).
 */
export const dynamic = "force-static";

const abs = (href: string) => (href.startsWith("http") ? href : `${SITE_URL}${href}`);
const plain = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

export function GET() {
  const lines: string[] = [];
  const push = (...l: string[]) => lines.push(...l);

  push(`# ${SITE_NAME}: ${JOB_TITLE}`, "", `> ${SITE_DESCRIPTION} This is his official portfolio: ${SITE_URL}`, "");

  const current = career.career[0];
  push(
    "## Key facts",
    `- Name: ${SITE_NAME}`,
    `- Role: ${JOB_TITLE}`,
    `- Location: ${LOCATION} (IST, UTC+5:30)`,
    `- Now: ${current.positions[0].title} at ${current.name} since ${current.positions[0].start}${home.availability.open ? `; open to ${OPEN_TO.join(", ")} roles` : ""}`,
    ...education.education.flatMap((e) => e.positions.map((p) => `- Education: ${p.title}, ${e.name}, ${p.start} to ${p.end}`)),
    `- Certifications: ${certifications.certifications.map((c) => `${c.name} (${c.organization}, ${c.issueDate})`).join("; ")}`,
    `- Contact: ${CONTACT_EMAIL}`,
    "",
  );

  push(
    "## What he does",
    `${SITE_NAME} is a DevOps engineer, platform engineer and site reliability engineer (SRE) who builds and runs cloud infrastructure on AWS: Kubernetes (Amazon EKS), Terraform and Terragrunt infrastructure as code, CI/CD with GitHub Actions and ArgoCD, observability, and cloud cost optimisation.`,
    "",
    "## Skills",
    ...skills.categories.map((c) => `- ${c.name}: ${c.skills.map((k) => k.name).join(", ")}`),
    "",
  );

  push("## Experience");
  for (const c of career.career) {
    for (const p of c.positions) push(`- ${c.name}: ${p.title} (${p.start} to ${"end" in p ? p.end : "present"})`);
  }
  push("");

  push("## Results");
  for (const p of home.proof) push(`- ${p.value} ${p.label}: ${p.detail}`);
  push("");

  push("## Services (contract and freelance)");
  for (const s of home.services) push(`- ${s.title}: ${s.body} ${s.deliverables.join("; ")}.`);
  push("");

  push(
    "## Pages",
    `- [Home](${SITE_URL}/): results, how I work, selected work, experience, toolbox, GitHub activity, a terminal, recommendations, writing, services and contact`,
    `- [Case studies](${SITE_URL}/projects): ${PROJECTS.length} DevOps, cloud and web case studies`,
    `- [Résumé](${SITE_URL}/resume): interactive résumé, filterable by technology`,
    `- [Résumé (PDF)](${SITE_URL}/resume.pdf): one page, A4`,
    `- [Writing](${SITE_URL}/blog): articles on DevOps, cloud and infrastructure`,
    `- [About](${SITE_URL}/about): principles, how a project runs, education and certifications`,
    `- [Contact](${SITE_URL}/contact): email, contact form, or book a 15-minute call on the page`,
    `- [Now](${SITE_URL}/now): what he is working on at the moment`,
    `- [Uses](${SITE_URL}/uses): the tools he works with and how this site is built and tested`,
    `- [AWS savings estimator](${SITE_URL}/aws-savings): a rough range of what an AWS bill could save, by lever`,
    `- [Incidents](${SITE_URL}/incidents): a written postmortem and the incidents from every case study, by severity`,
    `- [Status](${SITE_URL}/status): live checks, recent production deploys and the site's speed budgets`,
    `- [Cloud architecture](${SITE_URL}/projects/merchant-platform#architecture): the merchant platform's architecture walkthrough`,
    `- [Privacy](${SITE_URL}/privacy), [Terms](${SITE_URL}/terms), [Cookies](${SITE_URL}/cookies)`,
    `- [RSS feed](${SITE_URL}/feed.xml)`,
    "",
  );

  push("## Case studies");
  for (const p of PROJECTS) {
    const href = getProjectDetailUrl(p);
    if (!href) continue;
    push(`- [${p.name}](${abs(href)}): ${plain(p.summary ?? p.description)}`);
  }
  push("");

  push("## Articles");
  for (const post of POSTS.filter((p) => !p.comingSoon && p.href)) {
    push(`- [${post.title}](${abs(post.href!)}) (${post.date})`);
  }
  push("");

  push(
    "## Profiles",
    `- LinkedIn: ${SOCIAL_LINKS.linkedin}`,
    `- GitHub: ${SOCIAL_LINKS.github}`,
    `- X: ${SOCIAL_LINKS.x}`,
    `- Medium: ${SOCIAL_LINKS.medium}`,
    "",
  );

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
