"use client";

import dynamic from "next/dynamic";
import LazyMount from "@/components/LazyMount";
import { GITHUB_LOGIN } from "@/lib/github-contributions";
import { useContributions } from "@/contexts/ContributionsContext";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";

// The skyline is a ~55 KB canvas engine near the bottom of the page: fetched only as the
// section approaches the viewport. Placeholder heights are the rendered card measured at
// 320-1920 px (its canvas height is computed in JS, so they are close, not exact).
const SKYLINE_SLOT = "h-[540px] sm:h-[600px] lg:h-[654px]";
const ContributionSkyline = dynamic(
  () => import("@/components/ui/contribution-skyline"),
  {
    ssr: false,
    loading: () => <div aria-hidden="true" className={SKYLINE_SLOT} />,
  },
);

/** Reads the calendar from ContributionsProvider (null when GitHub did not return it;
 * fetched at build time, revalidated every 6 h). */
export default function GitHubActivitySection() {
  const contributions = useContributions();
  const login = contributions?.login ?? GITHUB_LOGIN;
  const profileUrl = `https://github.com/${login}`;

  return (
    <div className="flex flex-col gap-4">
      <SectionHeader
        eyebrow={<>$ git log --since=&quot;1 year ago&quot;</>}
        title="shipping cadence"
        description="A year of GitHub activity, live from my profile. Flip it flat for the classic heat map, or drag the skyline to orbit."
        action={
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs font-medium text-accent-text hover:underline"
          >
            @{login} on GitHub →
          </a>
        }
      />

      {contributions ? (
        <LazyMount placeholderClassName={SKYLINE_SLOT}>
          <ContributionSkyline
            data={contributions.days}
            palette="emerald"
            lastStat="active-days"
            title={
              <>
                <span className="font-semibold tabular-nums">
                  {contributions.total.toLocaleString("en-US")}
                </span>{" "}
                {contributions.total === 1 ? "contribution" : "contributions"}{" "}
                in the last year
              </>
            }
          />
        </LazyMount>
      ) : (
        <EmptyState icon="cloud_off" title="Activity is unavailable right now">
          GitHub did not return the contribution calendar on the last refresh
          (every 6 hours). The profile linked above has everything in the
          meantime.
        </EmptyState>
      )}
    </div>
  );
}
