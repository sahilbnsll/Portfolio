"use client";

import Projects from "@/components/Projects";
import type { CardProject } from "@/lib/project-utils";
import { m } from "framer-motion";
import { ARRIVE, ARRIVED, ARRIVE_TRANSITION, staggerDelay } from "@/lib/motion";

export default function ProjectsClient({ projects }: { projects: CardProject[] }) {
  return (
    <article className="mt-8 flex flex-col gap-8 pb-16">
      <div className="flex flex-col gap-4">
        <m.h1
          className="title"
          initial={ARRIVE}
          animate={ARRIVED}
          transition={ARRIVE_TRANSITION}
        >
          infrastructure projects.
        </m.h1>
        <m.p
          className="text-sm leading-relaxed text-muted-foreground sm:text-base"
          initial={ARRIVE}
          animate={ARRIVED}
          transition={{ ...ARRIVE_TRANSITION, delay: staggerDelay(1) }}
        >
          A selection of systems I&apos;ve architected and problems I&apos;ve
          solved. From zero-downtime migrations to cost optimizations that saved
          $40k+ annually. Here&apos;s what I&apos;ve shipped.
        </m.p>
      </div>

      <Projects projects={projects} />
    </article>
  );
}
