"use client";

import { useMemo, useState } from "react";
import ProjectMorphCard, { type MorphCardProject } from "@/components/ui/project-morph-card";
import { cn } from "@/lib/utils";

export type GridProject = MorphCardProject & { slug: string; tags: string[] };

/** The case-study index: filter chips by category, then the morph cards. */
export default function ProjectGrid({ projects, categories }: { projects: GridProject[]; categories: string[] }) {
  const [active, setActive] = useState<string>("All");
  const shown = useMemo(() => (active === "All" ? projects : projects.filter((p) => p.category === active)), [active, projects]);
  const count = (c: string) => (c === "All" ? projects.length : projects.filter((p) => p.category === c).length);

  return (
    <div>
      <div role="group" aria-label="Filter by category" className="mb-10 flex flex-wrap gap-2.5">
        {["All", ...categories].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={active === c}
            onClick={() => setActive(c)}
            className="chip"
          >
            {c}
            <span className={cn("font-mono text-xs", active === c ? "text-paper/70" : "text-ink-3")}>{count(c)}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {shown.length} {shown.length === 1 ? "case study" : "case studies"}
        {active === "All" ? "" : ` in ${active}`}.
      </p>
      <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p, i) => (
          <li key={p.slug}>
            <ProjectMorphCard project={p} priority={i < 3} />
          </li>
        ))}
      </ul>
    </div>
  );
}
