"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SectionHeader } from "@/components/ui/section-header";
import SkillNavigator from "./SkillNavigator";
import SkillBento from "./skills/SkillBento";
import { START_ID, nodeById } from "@/lib/skill-graph";
import { SKILL_EXPLORE_EVENT } from "@/lib/skill-explore";
import { useGL, useWantGLNear } from "@/components/three/gl-store";

// d3 is only fetched if someone switches to the force graph.
const SkillDependenciesGraph = dynamic(() => import("./SkillDependenciesGraph"), {
  ssr: false,
  loading: () => <div className="h-[28rem] w-full rounded-2xl border border-border/50 bg-card/50" />,
});

// The 3D orbit, also only fetched on demand.
const SkillOrbit = dynamic(() => import("./three/scenes/SkillOrbit"), {
  ssr: false,
  loading: () => <div className="h-[26rem] w-full rounded-2xl border border-border/50 bg-card/40 sm:h-[32rem]" />,
});

type Mode = "overview" | "explore" | "graph";
type Dim = "3d" | "2d";

const DESCRIPTIONS: Record<Mode, string> = {
  overview: "How the skills fit together, at a glance. Select anything to explore it.",
  explore: "Start at DevOps and follow the connections. Hover a skill to preview it, select it to move there.",
  graph: "Everything at once. Hover or tap a skill to trace its route back to the centre.",
};
const GRAPH_3D = "Everything at once, in three dimensions. Drag to turn it, hover a skill to light up its connections, select one to explore from there.";

/** "Skill dependencies" section with three ways to read the same map: at a glance, step by step, or all at once (in 3D where the device can draw it, flat otherwise). */
export default function SkillsExplorer() {
  const [mode, setMode] = useState<Mode>("overview");
  const [trail, setTrail] = useState<string[]>([START_ID]);
  // The Graph tab is 3D by default; the switch only appears where WebGL is available.
  const { ready, tier } = useGL();
  const wantGL = useWantGLNear<HTMLElement>();
  const canSee3d = ready && tier !== "off";
  const [dim, setDim] = useState<Dim>("3d");
  const show3d = canSee3d && dim === "3d";

  const exploreFrom = (id: string) => {
    setTrail(id === START_ID ? [START_ID] : [START_ID, id]);
    setMode("explore");
  };

  // A skill in the "skills & expertise" dialogs can ask for the map to start from it.
  useEffect(() => {
    const onExplore = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (typeof id === "string" && nodeById(id)) exploreFrom(id);
    };
    window.addEventListener(SKILL_EXPLORE_EVENT, onExplore);
    return () => window.removeEventListener(SKILL_EXPLORE_EVENT, onExplore);
  }, []);

  return (
    <section ref={wantGL} id="skill-graph" className="flex scroll-mt-28 flex-col gap-5 sm:gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader title="skill dependencies" description={mode === "graph" && show3d ? GRAPH_3D : DESCRIPTIONS[mode]} />
        <SegmentedControl
          value={mode}
          onChange={setMode}
          label="Skill view"
          idBase="skills-view"
          className="shrink-0"
          options={[
            { value: "overview", label: "Overview", icon: <Icon name="grid_view" size={16} /> },
            { value: "explore", label: "Explore", icon: <Icon name="arrow_outward" size={16} /> },
            { value: "graph", label: "Graph", icon: <Icon name="hub" size={16} /> },
          ]}
        />
      </div>

      <div role="tabpanel" id={`skills-view-panel-${mode}`} aria-labelledby={`skills-view-tab-${mode}`}>
        {mode === "overview" ? (
          <SkillBento onExplore={exploreFrom} />
        ) : mode === "explore" ? (
          <SkillNavigator trail={trail} onTrailChange={setTrail} />
        ) : (
          <div className="flex flex-col gap-3">
            {canSee3d && (
              <SegmentedControl
                value={dim}
                onChange={setDim}
                label="Graph style"
                idBase="skills-dim"
                className="self-end"
                options={[
                  { value: "3d", label: "3D", icon: <Icon name="public" size={16} /> },
                  { value: "2d", label: "2D", icon: <Icon name="hub" size={16} /> },
                ]}
              />
            )}
            {show3d ? (
              <SkillOrbit onExplore={exploreFrom} fallback={<SkillDependenciesGraph hideHeader onExplore={exploreFrom} />} />
            ) : (
              <SkillDependenciesGraph hideHeader onExplore={exploreFrom} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
