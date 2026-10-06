"use client";

import ContributionSkyline from "@/components/ui/contribution-skyline";
import type { GitHubContributions } from "@/lib/github-contributions";

type Props = {
  contributions: GitHubContributions;
};

export default function GitHubActivitySection({ contributions }: Props) {
  const { login, days, total } = contributions;
  const profileUrl = `https://github.com/${login}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 font-mono text-[11px] tracking-widest text-emerald-600 dark:text-emerald-400">
            $ git log --since=&quot;1 year ago&quot;
          </p>
          <h2 className="title text-2xl sm:text-3xl">shipping cadence</h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            A year of GitHub activity, live from my profile. Flip it flat for
            the classic heat map, or drag the skyline to orbit.
          </p>
        </div>
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-mono text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
        >
          @{login} on GitHub →
        </a>
      </div>

      <ContributionSkyline
        data={days}
        palette="emerald"
        lastStat="active-days"
        title={
          <>
            <span className="font-semibold tabular-nums">
              {total.toLocaleString("en-US")}
            </span>{" "}
            {total === 1 ? "contribution" : "contributions"} in the last year
          </>
        }
      />
    </div>
  );
}
