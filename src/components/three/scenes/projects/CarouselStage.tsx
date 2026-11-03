"use client";

import * as React from "react";
import { Scene3D } from "../../Scene3D";
import { useGL } from "../../gl-store";
import CarouselScene from "./CarouselScene";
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
      <React.Suspense fallback={null}>
        <CarouselScene images={images} motion={motion} lowTier={tier === "low"} onOpen={onOpen} onReady={onReady} />
      </React.Suspense>
    </Scene3D>
  );
}
