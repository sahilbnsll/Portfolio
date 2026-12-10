import projectsData from "@/data/projects.json";
import { getProjectSlug } from "@/lib/project-utils";
import { INCIDENT_01 } from "@/lib/terminal/content";

/*
 * The incidents page (/incidents) reads only what is already written: the full report the terminal
 * serves as `cat incident-01.log`, and the incidents listed in each case study.
 */

export type Report = {
  title: string;
  meta: { label: string; value: string }[];
  sections: { heading: string; lines: string[] }[];
};

/** Turn the plain-text report into title, "Key: value" facts and "## " sections. */
export function parseReport(lines: readonly string[]): Report {
  const body = lines.filter((l) => !/^=+$/.test(l.trim()));
  const title = (body.find((l) => l.trim()) ?? "").trim();
  const meta: Report["meta"] = [];
  const sections: Report["sections"] = [];
  for (const raw of body.slice(body.indexOf(title) + 1)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("## ")) {
      sections.push({ heading: line.slice(3).trim(), lines: [] });
    } else if (sections.length) {
      sections[sections.length - 1].lines.push(line);
    } else {
      const m = /^([^:]+):\s+(.+)$/.exec(line);
      if (m) meta.push({ label: m[1].trim(), value: m[2].trim() });
    }
  }
  return { title, meta, sections };
}

export const REPORT_001 = parseReport(INCIDENT_01);

/** Strip a list marker ("1. ", "- ") from a report line. */
export const item = (line: string) => line.replace(/^(\d+\.|-)\s+/, "");
export const isList = (lines: string[]) => lines.length > 1 && lines.every((l) => /^(\d+\.|-)\s+/.test(l));

export type Incident = {
  title: string;
  severity: string;
  resolution: string;
  lesson: string;
  project: string;
  slug: string;
};

/** P1 first. "Medium" and "Low" sit with P2 and P3. */
export function severityRank(s: string) {
  const v = s.trim().toLowerCase();
  if (v === "p1" || v === "critical" || v === "high") return 1;
  if (v === "p2" || v === "medium") return 2;
  return 3;
}

type P = { name: string; slug?: string; href?: string; detail?: { incidents?: Omit<Incident, "project" | "slug">[] } };

/** Every incident from every case study, most severe first, then by project order. */
export function allIncidents(): Incident[] {
  const list: Incident[] = [];
  for (const p of (projectsData as { projects: P[] }).projects) {
    const slug = getProjectSlug(p);
    if (!slug) continue;
    for (const i of p.detail?.incidents ?? []) list.push({ ...i, project: p.name, slug });
  }
  return list
    .map((x, n) => ({ x, n }))
    .sort((a, b) => severityRank(a.x.severity) - severityRank(b.x.severity) || a.n - b.n)
    .map(({ x }) => x);
}
