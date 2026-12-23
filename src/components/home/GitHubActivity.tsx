"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { GitHubContributions } from "@/lib/github-contributions";

// The skyline is a canvas engine near the bottom of the page: loaded on the client only, with a
// placeholder that follows the card's own sizing (see .sky-slot in globals.css) so nothing shifts
// when it arrives.
const ContributionSkyline = dynamic(
  () => import("@/components/ui/contribution-skyline"),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden
        className="sky-slot-box comic-panel screentone rounded-md"
      />
    ),
  },
);

/** "2025-12-14" → "Dec 2025". */
const since = (date?: string) =>
  date
    ? new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "last year";

/** A year of GitHub activity as a heat map that folds up into an isometric skyline. */
export default function GitHubActivity({
  data,
}: {
  data: GitHubContributions | null;
}) {
  // The chart arrives flat and only rises once it is on screen. Until it has, its box keeps the
  // finished height: otherwise everything below moved up by some 400px, and a link straight to a
  // later volume landed past its heading.
  const box = useRef<HTMLDivElement>(null);
  const [risen, setRisen] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        window.clearTimeout(timer);
        if (e.isIntersecting)
          timer = window.setTimeout(() => setRisen(true), 4000);
      },
      { rootMargin: "-25% 0px" },
    );
    io.observe(box.current);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
    };
  }, []);
  if (!data) {
    return (
      <div className="comic-panel screentone rounded-md bg-paper p-8 text-center">
        <p aria-hidden className="sfx mb-3 text-4xl">
          Zzz…
        </p>
        <p className="display text-2xl">The activity chart is napping.</p>
        <p className="mt-2 text-ink-2">
          GitHub didn&apos;t send the calendar on the last refresh (every 6
          hours). The profile has it all in the meantime.
        </p>
      </div>
    );
  }
  return (
    <div ref={box} className="sky-slot">
      <div className={risen ? undefined : "sky-slot-hold"}>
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
      </div>
    </div>
  );
}
