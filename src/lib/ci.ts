import type { Stage, StageStatus } from "@/components/ui/deployment-pipeline";

/**
 * The latest run of this site's own checks on GitHub (.github/workflows/ci.yml), for /status. The
 * repository is public, so no token is needed. When GitHub doesn't answer, returns null and the page
 * leaves the section out.
 */

type Step = { name: string; status: string; conclusion: string | null; started_at: string | null; completed_at: string | null };
type Job = { name: string; status: string; conclusion: string | null; started_at: string | null; steps?: Step[] };
type Run = { id: number; head_sha: string; html_url: string; run_started_at: string; head_commit?: { message?: string } };
export type CiRun = { url: string; sha: string; message: string; startedAt: string; stages: Stage[] };

/** The steps worth showing, in the order a change goes through them. Checkouts and installs are left out. */
const STEPS: [match: string, name: string, log: string[]][] = [
  ["Run npm run lint", "Lint", ["$ npm run lint", "Code style and accessibility rules"]],
  ["Run npm run typecheck", "Types", ["$ npm run typecheck", "TypeScript, strict"]],
  ["Run npm test", "Unit tests", ["$ npm test", "The estimator, the plan checker, the terminal and the rest of the logic"]],
  ["Run npm run build", "Production build", ["$ npm run build"]],
  [
    "End-to-end",
    "End-to-end tests",
    ["$ npx playwright test", "Every page in a real browser: does it work, is it accessible, does it still look the same"],
  ],
  ["Speed budget", "Speed budget", ["$ npm run perf:budget", "The home page on a slow phone; over budget fails the build"]],
];

function statusOf(s: Step): StageStatus {
  if (s.status === "in_progress") return "running";
  if (s.status !== "completed") return "queued";
  return s.conclusion === "success" ? "passed" : s.conclusion === "skipped" ? "skipped" : s.conclusion === "cancelled" ? "cancelled" : "failed";
}

export function toStages(jobs: Job[]): Stage[] {
  const steps = jobs.flatMap((j) => j.steps ?? []);
  return STEPS.flatMap(([match, name, logs]): Stage[] => {
    const s = steps.find((x) => x.name.startsWith(match));
    if (!s) return [];
    const ms = s.completed_at && s.started_at ? Date.parse(s.completed_at) - Date.parse(s.started_at) : NaN;
    const status = statusOf(s);
    return [
      {
        id: name.toLowerCase().replace(/\W+/g, "-"),
        name,
        status,
        logs,
        ...((status === "passed" || status === "failed") && ms >= 0 ? { durationMs: ms } : {}),
      },
    ];
  });
}

export async function latestRun(): Promise<CiRun | null> {
  const get = async <T>(path: string): Promise<T> => {
    const res = await fetch(`https://api.github.com/repos/sahilbnsll/Portfolio/actions/${path}`, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(String(res.status));
    return res.json() as Promise<T>;
  };
  try {
    const { workflow_runs } = await get<{ workflow_runs: Run[] }>("runs?branch=master&event=push&per_page=1");
    const run = workflow_runs[0];
    if (!run) return null;
    const stages = toStages((await get<{ jobs: Job[] }>(`runs/${run.id}/jobs`)).jobs);
    if (!stages.length) return null;
    return {
      url: run.html_url,
      sha: run.head_sha,
      message: run.head_commit?.message?.split("\n")[0] ?? "Push to master",
      startedAt: run.run_started_at,
      stages,
    };
  } catch {
    return null;
  }
}
