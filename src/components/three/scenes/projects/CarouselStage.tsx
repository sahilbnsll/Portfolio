"use client";

import * as React from "react";
import { Scene3D } from "../../Scene3D";
import { useGL } from "../../gl-store";
import CarouselScene from "./CarouselScene";

/** A cover that fails to load leaves the ring out, not the page: the strip of covers under the
 *  slot stays, as it does on screens without WebGL. (Errors in the scene would otherwise reach the
 *  site-wide boundary, since the shared canvas renders it.) */
class SceneBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("[projects carousel] 3D covers unavailable:", error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
import type { CarouselMotion } from "./motion";

/**
 * The 3D part of the projects carousel, loaded on its own after the page (three.js stays out of
 * the page's first JavaScript). The caller keeps its strip of covers under the slot until
 * `onReady` says the covers are on the ring.
 */
export default function CarouselStage({
  images,
  motion,
  onOpen,
  onReady,
  className,
}: {
  images: string[];
  motion: CarouselMotion;
  onOpen: (index: number) => void;
  onReady: () => void;
  className: string;
}) {
  const { tier } = useGL();
  return (
    <Scene3D label="Case study covers on a turning ring" className={className}>
      <SceneBoundary>
        <React.Suspense fallback={null}>
          <CarouselScene images={images} motion={motion} lowTier={tier === "low"} onOpen={onOpen} onReady={onReady} />
        </React.Suspense>
      </SceneBoundary>
    </Scene3D>
  );
}
