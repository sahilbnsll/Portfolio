/**
 * Pure helpers for the experience timeline (no React, no path aliases) so they can be unit
 * tested on their own: role length, skimmable metrics, and the tech a role's own text names.
 */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "Jun 2024" → months since year 0; "2019" → that year's January (education uses years). */
export function toMonths(value: string | undefined, now: Date = new Date()): number | null {
  if (!value) return now.getUTCFullYear() * 12 + now.getUTCMonth();
  const [a, b] = value.trim().toLowerCase().split(/\s+/);
  if (b) {
    const m = MONTHS.indexOf(a.slice(0, 3));
    const y = Number(b);
    return m >= 0 && Number.isInteger(y) && y > 0 ? y * 12 + m : null;
  }
  const y = Number(a);
  return Number.isInteger(y) && y > 0 ? y * 12 : null;
}

/**
 * Length of a role, e.g. "2 yrs 1 mo", "6 mos". Month ranges count both ends (Jun–Jun is
 * 13 months, as LinkedIn shows it); year-only ranges count whole years. No end date means
 * "until now".
 */
export function duration(start: string, end: string | undefined, now: Date = new Date()): string | null {
  const s = toMonths(start, now);
  const e = toMonths(end, now);
  if (s == null || e == null || e < s) return null;
  const yearOnly = !/\s/.test(start.trim());
  const total = yearOnly ? e - s : e - s + 1;
  const y = Math.floor(total / 12);
  const m = total % 12;
  const parts = [y ? `${y} yr${y > 1 ? "s" : ""}` : "", m ? `${m} mo${m > 1 ? "s" : ""}` : ""];
  return parts.filter(Boolean).join(" ") || null;
}

export type TextPart = { text: string; metric: boolean };

/**
 * Split text so figures that carry a claim ("99.99%", "500+", "~$40k/yr", "1,000+") can be
 * emphasised. Names with digits (EC2, Auth0, S3) and plain years are left as text.
 */
export function metricParts(text: string): TextPart[] {
  const re = /(~?\$\d[\d,.]*k?(?:\/yr)?|(?<![\w.])\d[\d,.]*(?:%|\+))/g;
  return text
    .split(re)
    .map((t, i) => ({ text: t, metric: i % 2 === 1 }))
    .filter((p) => p.text.length > 0);
}

/**
 * Tools a timeline badge may show, with the spellings that count as a mention. Only names
 * that appear in a role's own highlights are ever shown, so nothing is invented.
 */
const TECH: { name: string; match: RegExp }[] = [
  { name: "AWS", match: /\bAWS\b/ },
  { name: "Terraform", match: /\bTerraform\b/ },
  { name: "Kubernetes", match: /\b(Kubernetes|EKS)\b/ },
  { name: "Docker", match: /\bDocker\b/ },
  { name: "GitHub Actions", match: /\bGitHub Actions\b/ },
  { name: "Azure DevOps", match: /\bAzure DevOps\b/ },
  { name: "Prometheus", match: /\bPrometheus\b/ },
  { name: "Grafana", match: /\bGrafana\b/ },
  { name: "Dagster", match: /\bDagster\b/ },
  { name: "DLT", match: /\bDLT\b/ },
  { name: "ClickHouse", match: /\bClickHouse\b/ },
  { name: "Auth0", match: /\bAuth0\b/ },
  { name: "n8n", match: /\bn8n\b/ },
  { name: "Supabase", match: /\bSupabase\b/ },
  { name: "LinkedIn API", match: /\bLinkedIn API\b/ },
  { name: "Discord", match: /\bDiscord\b/ },
  { name: "Slack", match: /\bSlack\b/ },
  { name: "CodeBuild", match: /\bCodeBuild\b/ },
  { name: "EFS", match: /\bEFS\b/ },
  { name: "React", match: /\bReact(JS)?\b/ },
];

/** The tools named in the given text, in the order they are first mentioned, at most `max`. */
export function techMentioned(texts: string[], max = 6): string[] {
  const joined = texts.join(" \n ");
  return TECH.map((t) => ({ name: t.name, at: joined.search(t.match) }))
    .filter((t) => t.at >= 0)
    .sort((a, b) => a.at - b.at)
    .slice(0, max)
    .map((t) => t.name);
}

/** "DevOps Engineer at Buyogo", but "Web Developer (Freelance) for Rays of Wisdom Society": a client is not an employer. */
export const roleLink = (title: string): "at" | "for" => (/freelance|contract/i.test(title) ? "for" : "at");
