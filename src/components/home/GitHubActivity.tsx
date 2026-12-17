"use client";

import dynamic from "next/dynamic";
import type { GitHubContributions } from "@/lib/github-contributions";

// The skyline is a canvas engine near the bottom of the page: loaded on the client only, with a
// placeholder that follows the card's own sizing (see .sky-slot in globals.css) so nothing shifts
// when it arrives.
const ContributionSkyline = dynamic(() => import("@/components/ui/contribution-skyline"), {
  ssr: false,
  loading: () => (
    <div aria-hidden className="sky-slot">
      <div className="sky-slot-box comic-panel screentone rounded-md" />
    </div>
  ),
});

/** "2025-12-14" → "Dec 2025". */
const since = (date?: string) =>
  date
    ? new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })
    : "last year";

/** A year of GitHub activity as a heat map that folds up into an isometric skyline. */
export default function GitHubActivity({ data }: { data: GitHubContributions | null }) {
  if (!data) {
    return (
      <div className="comic-panel screentone rounded-md bg-paper p-8 text-center">
        <p aria-hidden className="sfx mb-3 text-4xl">
          Zzz…
        </p>
        <p className="display text-2xl">The activity chart is napping.</p>
        <p className="mt-2 text-ink-2">GitHub didn&apos;t send the calendar on the last refresh (every 6 hours). The profile has it all in the meantime.</p>
      </div>
    );
  }
  return (
    <ContributionSkyline
      data={data.days}
      palette="manga"
      lastStat="active-days"
      // the total is already the chapter's headline; the card says what it is drawing
      title={
        <>
          Day by day, since{" "}
          <span className="font-semibold">{since(data.days[0]?.date)}</span>
        </>
      }
    />
  );
}
