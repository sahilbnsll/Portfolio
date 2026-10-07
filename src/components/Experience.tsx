"use client";

import { useState } from "react";
import careerData from "@/data/career.json";
import educationData from "@/data/education.json";
import { careerSchema, educationSchema, type Experience as Org } from "@/lib/schemas";
import { duration, metricParts, techMentioned } from "@/lib/experience";
import Timeline, { type TimelineEntry } from "@/components/ui/timeline-01";
import { SegmentedControl } from "@/components/ui/segmented-control";

type Kind = "work" | "education";

/** One timeline entry per position, newest organisation first (the order in the data). */
function toEntries(orgs: Org[]): TimelineEntry[] {
  return orgs.flatMap((org) =>
    org.positions.map((p, i) => {
      const bullets = p.description ?? [];
      return {
        id: `${org.name}-${i}`.replace(/\W+/g, "-").toLowerCase(),
        org: org.name,
        href: org.href,
        logo: org.logo,
        title: p.title,
        period: `${p.start} – ${p.end ?? "Present"}`,
        duration: duration(p.start, p.end),
        current: !p.end,
        highlights: bullets.map(metricParts),
        technologies: techMentioned(bullets),
      };
    }),
  );
}

/** Section heading per tab: the title follows what is being shown. */
const HEADINGS: Record<Kind, { title: string; description: string }> = {
  work: { title: "experience", description: "Where I have worked and what changed because of it." },
  education: { title: "education", description: "Where I studied and what I focused on." },
};

// Built once: the data is static.
const ENTRIES: Record<Kind, TimelineEntry[]> = {
  work: toEntries(careerSchema.parse(careerData).career),
  education: toEntries(educationSchema.parse(educationData).education),
};

/** Work and education on one vertical timeline, switched by a segmented control. */
export default function Experience() {
  const [kind, setKind] = useState<Kind>("work");

  return (
    <section aria-labelledby="experience-heading" className="space-y-4">
      {/* Re-keyed so the new title fades in when the tab changes. */}
      <div key={`heading-${kind}`} style={{ animation: "fade-in-soft var(--d2) var(--ease) both" }}>
        <h2 id="experience-heading" className="title text-2xl sm:text-3xl">
          {HEADINGS[kind].title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{HEADINGS[kind].description}</p>
      </div>
      <SegmentedControl
        value={kind}
        onChange={setKind}
        label="Experience type"
        idBase="experience"
        stretch
        options={[
          { value: "work", label: "Work", count: ENTRIES.work.length },
          { value: "education", label: "Education", count: ENTRIES.education.length },
        ]}
      />
      <div
        key={`panel-${kind}`}
        role="tabpanel"
        id={`experience-panel-${kind}`}
        aria-labelledby={`experience-tab-${kind}`}
        className="rounded-xl border border-border bg-card px-5 py-6 shadow-e1 sm:px-7 sm:py-8"
        style={{ animation: "fade-in-soft var(--d2) var(--ease) both" }}
      >
        <Timeline entries={ENTRIES[kind]} />
      </div>
    </section>
  );
}
