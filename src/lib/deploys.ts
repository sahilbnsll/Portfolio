/**
 * Recent production deploys of this site, from the Vercel API (server only: the token never reaches
 * the browser). Used by /status. Without credentials, or when Vercel errors, returns null and the
 * page says so instead of showing anything made up.
 */

export type Deploy = {
  /** blocked: Vercel stopped it before it built (not a failed build) */
  state: "ready" | "error" | "building" | "canceled" | "queued" | "blocked";
  createdAt: number;
  buildSeconds: number | null;
  sha: string | null;
  message: string | null;
};

type Raw = {
  state?: string;
  readyState?: string;
  createdAt?: number;
  buildingAt?: number;
  ready?: number;
  meta?: { githubCommitSha?: string; githubCommitMessage?: string };
};

const STATES: Record<string, Deploy["state"]> = {
  READY: "ready",
  ERROR: "error",
  BUILDING: "building",
  INITIALIZING: "building",
  QUEUED: "queued",
  CANCELED: "canceled",
  BLOCKED: "blocked",
};

export function toDeploy(d: Raw): Deploy {
  const state = STATES[(d.readyState ?? d.state ?? "").toUpperCase()] ?? "queued";
  const built = d.ready && d.buildingAt && d.ready > d.buildingAt ? Math.round((d.ready - d.buildingAt) / 1000) : null;
  return {
    state,
    createdAt: d.createdAt ?? 0,
    buildSeconds: state === "ready" ? built : null,
    sha: d.meta?.githubCommitSha ?? null,
    // first line only: the rest of a commit message is detail
    message: d.meta?.githubCommitMessage?.split("\n")[0].trim() || null,
  };
}

/** Median of the finished builds' durations, in seconds. */
export function medianBuild(deploys: Deploy[]): number | null {
  const s = deploys.map((d) => d.buildSeconds).filter((n): n is number => n !== null).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export async function recentDeploys(limit = 12): Promise<Deploy[] | null> {
  const token = process.env.VERCEL_API_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID;
  if (!token || !projectId) return null;
  const q = new URLSearchParams({ projectId, limit: String(limit), target: "production" });
  if (teamId) q.set("teamId", teamId);
  try {
    const res = await fetch(`https://api.vercel.com/v6/deployments?${q}`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 600 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { deployments?: Raw[] };
    return (json.deployments ?? []).map(toDeploy);
  } catch {
    return null;
  }
}
