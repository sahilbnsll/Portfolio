import type { ContributionDay } from "@/components/ui/contribution-skyline";

export const GITHUB_LOGIN = "sahilbnsll";

/** How often the cached calendar is refreshed (ISR), in seconds. */
export const CONTRIBUTIONS_REVALIDATE = 21600; // 6h

export type GitHubContributions = {
  login: string;
  /** One entry per day; `level` is GitHub's own 0-4 intensity for that day. */
  days: (ContributionDay & { level: 0 | 1 | 2 | 3 | 4 })[];
  total: number;
  fetchedAt: string;
};

/**
 * Reads the public contribution calendar (the same one on github.com/sahilbnsll).
 * Mirrors the profile README's scraper: the parse is cross-checked against
 * GitHub's own "N contributions in the last year" headline and each cell's
 * level, so a markup change returns null instead of publishing zeros.
 */
export async function getGitHubContributions(
  login = GITHUB_LOGIN
): Promise<GitHubContributions | null> {
  try {
    const res = await fetch(`https://github.com/users/${login}/contributions`, {
      headers: { "User-Agent": `${login}-portfolio` },
      next: { revalidate: CONTRIBUTIONS_REVALIDATE },
    });
    if (!res.ok) throw new Error(`calendar → ${res.status}`);
    const html = await res.text();

    const byId = new Map<string, { date: string; level: number; count: number }>();
    for (const m of html.matchAll(
      /data-date="(\d{4}-\d{2}-\d{2})"\s+id="([^"]+)"\s+data-level="(\d)"/g
    )) {
      byId.set(m[2], { date: m[1], level: Number(m[3]), count: 0 });
    }
    for (const m of html.matchAll(
      /for="([^"]+)"[^>]*>\s*(\d[\d,]*|No) contributions?/g
    )) {
      const d = byId.get(m[1]);
      if (d) d.count = m[2] === "No" ? 0 : Number(m[2].replace(/,/g, ""));
    }
    const cells = Array.from(byId.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    const headline = html.match(/([\d,]+)\s+contributions?\s+in the last year/);
    const total = cells.reduce((n, d) => n + d.count, 0);
    if (!cells.length) throw new Error("no calendar cells — markup changed?");
    if (!headline) throw new Error("calendar headline not found — markup changed?");
    if (Number(headline[1].replace(/,/g, "")) !== total) {
      throw new Error(`calendar parse mismatch: ${total} vs "${headline[0]}"`);
    }
    if (cells.some((d) => d.level > 0 !== d.count > 0)) {
      throw new Error("calendar levels disagree with parsed counts");
    }

    return {
      login,
      days: cells.map(({ date, count, level }) => ({ date, count, level: Math.min(4, Math.max(0, level)) as 0 | 1 | 2 | 3 | 4 })),
      total,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error("[github-contributions]", err);
    return null;
  }
}
