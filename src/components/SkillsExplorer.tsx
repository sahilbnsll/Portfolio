"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Compass, Network } from "lucide-react";
import SectionHeader from "./SectionHeader";
import SkillNavigator from "./SkillNavigator";
import { START_ID } from "@/lib/skill-graph";
import { cn } from "@/lib/utils";

// d3 is only fetched if someone switches to the force graph.
const SkillDependenciesGraph = dynamic(() => import("./SkillDependenciesGraph"), {
  ssr: false,
  loading: () => <div className="h-[28rem] w-full animate-pulse rounded-2xl border border-border/50 bg-card/50" />,
});

type Mode = "explore" | "graph";

const OPTIONS: { id: Mode; label: string; Icon: typeof Network }[] = [
  { id: "explore", label: "Explore", Icon: Compass },
  { id: "graph", label: "Graph", Icon: Network },
];

const DESCRIPTIONS: Record<Mode, string> = {
  explore: "Start at DevOps and follow the connections. Hover a skill to preview it, select it to move there.",
  graph: "Everything at once. Hover or tap a skill to trace its route back to the centre.",
};

/** "Skill dependencies" section with two ways to read the same map: step-by-step or all at once. */
export default function SkillsExplorer() {
  const [mode, setMode] = useState<Mode>("explore");
  const [trail, setTrail] = useState<string[]>([START_ID]);

  const exploreFrom = (id: string) => {
    setTrail(id === START_ID ? [START_ID] : [START_ID, id]);
    setMode("explore");
  };

  return (
    <section id="skill-graph" className="flex scroll-mt-28 flex-col gap-5 sm:gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader title="skill dependencies" description={DESCRIPTIONS[mode]} />
        <div
          role="group"
          aria-label="Skill view"
          className="inline-flex w-fit shrink-0 rounded-lg border border-border/70 bg-card/60 p-0.5"
        >
          {OPTIONS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === "explore" ? (
        <SkillNavigator trail={trail} onTrailChange={setTrail} />
      ) : (
        <SkillDependenciesGraph hideHeader onExplore={exploreFrom} />
      )}
    </section>
  );
}
