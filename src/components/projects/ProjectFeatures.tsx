"use client";

import { PlayCard } from "@/components/ui/play-card";
import { PROJECT_VISUALS } from "@/components/projects/visuals";

export type ProjectFeature = { visual: string; title: string; body: string };

/**
 * "What I built" on a case-study page: one card per feature, each with a short animated picture
 * (`PlayCard`: plays when it scrolls into view and on hover, rests on the finished picture, never
 * plays under reduced motion). The pictures are illustrations of how the thing works, labelled as
 * such; the title and sentence come from `projects.json` (`detail.features`).
 */
export default function ProjectFeatures({ features }: { features: ProjectFeature[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {features.map((f) => {
        const Visual = PROJECT_VISUALS[f.visual];
        if (!Visual) return null; // an unknown id is caught by src/lib/project-visuals.test.ts
        return (
          <PlayCard key={f.visual} data-slot="project-feature" data-feature={f.visual} panel={<Visual />} panelClassName="h-48">
            <h3 className="text-heading font-semibold leading-tight text-foreground">{f.title}</h3>
            <p className="mt-1.5 text-small leading-relaxed text-muted-foreground">{f.body}</p>
          </PlayCard>
        );
      })}
    </div>
  );
}
