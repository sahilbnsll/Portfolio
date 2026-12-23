"use client";

import { useMemo, useState } from "react";
import ProjectMorphCard, { type MorphCardProject } from "@/components/ui/project-morph-card";
import { cn } from "@/lib/utils";
import { packPanels } from "@/lib/panels";

export type GridProject = MorphCardProject & { slug: string; tags: string[] };

/** The case-study index: filter chips by category, then the morph cards. */
export default function ProjectGrid({ projects, categories }: { projects: GridProject[]; categories: string[] }) {
  const [active, setActive] = useState<string>("All");
  const shown = useMemo(() => (active === "All" ? projects : projects.filter((p) => p.category === active)), [active, projects]);
  const wide = packPanels(shown.length, 3, (i) => (i % 7 === 0 || i % 7 === 6 ? 2 : 1));
  const [dealt, setDealt] = useState(false);
  const count = (c: string) => (c === "All" ? projects.length : projects.filter((p) => p.category === c).length);

  return (
    <div>
      <div role="group" aria-label="Filter by category" className="mb-10 flex flex-wrap gap-2.5">
        {["All", ...categories].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={active === c}
            onClick={() => {
              setActive(c);
              setDealt(true);
            }}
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
      {/* one manga page: panels in inked gutters, a wide panel opening and closing every seven */}
      <ul key={active} className={cn("manga-sheet sm:grid-cols-2 lg:grid-cols-3", dealt && "deal")}>
        {shown.map((p, i) => (
          <li
            key={p.slug}
            style={{ "--i": i } as React.CSSProperties}
            className={cn(
              "manga-cell",
              // two columns (tablets): an odd last panel takes the whole row
              shown.length % 2 === 1 && i === shown.length - 1 && "sm:max-lg:col-span-2",
              wide[i] === 2 && "pmc-wide lg:col-span-2",
              wide[i] === 3 && "pmc-wide pmc-full lg:col-span-3",
            )}
          >
            <ProjectMorphCard project={p} priority={i < 3} />
          </li>
        ))}
      </ul>
    </div>
  );
}
