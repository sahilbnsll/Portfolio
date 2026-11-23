"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useGL, useWantGLNear } from "../gl-store";
import { CarouselMotion } from "./projects/motion";
import CoverStrip from "./projects/CoverStrip";

export type CarouselSlide = {
  name: string;
  category?: string;
  image: string;
  href: string;
  /** The headline result, shown under the cover. */
  metric?: string;
};

type Stage = typeof import("./projects/CarouselStage").default;

const SLOT = "h-[clamp(260px,72vw,320px)] w-full select-none touch-pan-y sm:h-[360px] lg:h-[400px]";

/**
 * The case studies on a slowly turning ring of covers, at the top of the Projects page.
 * Drag or swipe spins it, clicking the front cover opens its case study. Under it, the front
 * project's name, category and headline result are real text, with buttons (and the arrow keys)
 * to step through. Without WebGL the ring becomes a sideways strip of covers.
 */
export default function ProjectsCarousel({ slides }: { slides: CarouselSlide[] }) {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const { ready, tier } = useGL();
  const wantGL = useWantGLNear<HTMLElement>();
  const motion = React.useMemo(() => new CarouselMotion(slides.length), [slides.length]);
  const [front, setFront] = React.useState(0);
  const [stepped, setStepped] = React.useState(false);
  const [Stage, setStage] = React.useState<Stage | null>(null);
  const [sceneReady, setSceneReady] = React.useState(false);
  const onReady = React.useCallback(() => setSceneReady(true), []);

  React.useEffect(() => {
    motion.onFront = (i, byUser) => {
      setFront(i);
      if (byUser) setStepped(true);
    };
    return () => void (motion.onFront = undefined);
  }, [motion]);

  React.useEffect(() => {
    motion.reduced = reduced;
  }, [motion, reduced]);

  // three.js arrives only where it will be used.
  React.useEffect(() => {
    if (!ready || tier === "off" || Stage) return;
    let live = true;
    import("./projects/CarouselStage").then((m) => live && setStage(() => m.default));
    return () => {
      live = false;
    };
  }, [ready, tier, Stage]);

  const slide = slides[front];
  React.useEffect(() => {
    if (slide) router.prefetch(slide.href);
  }, [router, slide]);

  const images = React.useMemo(() => slides.map((s) => s.image), [slides]);
  const open = React.useCallback((i: number) => router.push(slides[i].href), [router, slides]);
  const step = (d: number) => motion.go(d);

  const strip = <CoverStrip slides={slides} front={front} follow={stepped} />;
  if (!slide) return null;

  return (
    <section
      ref={wantGL}
      aria-roledescription="carousel"
      aria-label="Case studies"
      className="-mx-4 flex flex-col gap-2 sm:mx-0"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
        else return;
        e.preventDefault();
      }}
    >
      {/* The strip holds the place (server HTML, no WebGL, covers still loading) and fades out
          once the ring is drawn over it. */}
      <div className="relative">
        <div
          className={cn(
            SLOT,
            Stage && "pointer-events-none absolute inset-0 transition-opacity duration-500",
            sceneReady && "invisible opacity-0",
          )}
          aria-hidden={Stage ? true : undefined}
        >
          {strip}
        </div>
        {Stage && <Stage images={images} motion={motion} onOpen={open} onReady={onReady} className={SLOT} />}
      </div>

      <div className="flex items-center gap-3 px-4 sm:gap-6 sm:px-0">
        <StepButton dir={-1} onClick={() => step(-1)} />
        <div
          className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center"
          aria-live={stepped ? "polite" : "off"}
          aria-atomic="true"
        >
          <p className="flex items-center gap-2 text-micro font-semibold uppercase tracking-widest text-muted-foreground">
            {slide.category && <span className="text-accent-text">{slide.category}</span>}
            {slide.category && <span aria-hidden="true">·</span>}
            <span className="tabular-nums">
              {String(front + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>
          </p>
          <Link
            href={slide.href}
            className="max-w-full truncate font-serif text-xl font-normal tracking-[-0.015em] text-foreground underline-offset-4 transition-colors duration-standard hover:text-accent-text hover:underline sm:text-2xl"
          >
            {slide.name}
          </Link>
          {slide.metric && (
            <p className="max-w-full truncate text-sm text-muted-foreground">{slide.metric.replace(/->/g, "→")}</p>
          )}
        </div>
        <StepButton dir={1} onClick={() => step(1)} />
      </div>
    </section>
  );
}

function StepButton({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir < 0 ? "Previous case study" : "Next case study"}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground shadow-e1 transition-[background-color,border-color,transform] duration-quick ease-enter hover:border-input hover:bg-secondary active:scale-[0.95]"
    >
      <Icon name={dir < 0 ? "chevron_left" : "chevron_right"} size={20} />
    </button>
  );
}
