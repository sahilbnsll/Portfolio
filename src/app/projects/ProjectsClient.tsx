"use client";

import Projects from "@/components/Projects";
import ProjectsCarousel, { type CarouselSlide } from "@/components/three/scenes/ProjectsCarousel";
import type { CardProject } from "@/lib/project-utils";
import type { CSSProperties } from "react";

const at = (i: number) => ({ "--arrive-i": i }) as CSSProperties;

export default function ProjectsClient({ projects, slides }: { projects: CardProject[]; slides: CarouselSlide[] }) {
  return (
    <article className="mt-8 flex flex-col gap-8 pb-16">
      <div className="flex flex-col gap-4">
        <h1 className="title arrive">infrastructure projects.</h1>
        <p className="arrive text-sm leading-relaxed text-muted-foreground sm:text-base" style={at(1)}>
          A selection of systems I&apos;ve architected and problems I&apos;ve
          solved. From zero-downtime migrations to cost optimizations that saved
          $40k+ annually. Here&apos;s what I&apos;ve shipped.
        </p>
      </div>

      <div className="arrive" style={at(2)}>
        <ProjectsCarousel slides={slides} />
      </div>

      <Projects projects={projects} />
    </article>
  );
}
