"use client";

import * as React from "react";
import { Scene3D } from "@/components/three/Scene3D";
import PipelineBoard from "./InfraHubScene";
import type { Phase, SimState, StageStatus } from "./InfraHub";

/**
 * The 3D slot of "Ship a change", in its own module so that InfraHub can load it lazily: Scene3D
 * pulls in @react-three/drei and three.js, which must never land in the home page's first bundle.
 */
export default function InfraHubSlot({
  status,
  sim,
  phase,
  className,
}: {
  status: StageStatus[];
  sim: React.MutableRefObject<SimState>;
  phase: Phase;
  className?: string;
}) {
  return (
    <Scene3D
      label="The delivery pipeline in 3D: blocks for commit, test, build, plan, sync, canary, verify and promote, lit in turn as a change ships."
      className={className}
      fallback={<div className="h-full w-full" />}
    >
      <PipelineBoard status={status} sim={sim} phase={phase} />
    </Scene3D>
  );
}
