"use client";

import skillsData from "@/data/skills.json";
import Image from "@/components/ui/image";
import { cn } from "@/lib/utils";
import { m } from "framer-motion";
import { D2, EASE } from "@/lib/motion";
import { getToolIcon } from "@/lib/tool-icons";

// Flatten all skills from all categories into a unique list
const allSkills = Array.from(
  new Map(
    skillsData.categories
      .flatMap((cat) => cat.skills)
      .map((s) => [s.name, s]),
  ).values(),
);

export default function SkillsSection({ className }: { className?: string }) {
  const coreSkills = [
    "AWS",
    "Kubernetes",
    "Docker",
    "Terraform",
    "Prometheus",
    "Grafana",
    "n8n",
    "Supabase",
  ];
  const preferred = allSkills.filter((s) => coreSkills.includes(s.name));
  const skillsToRender =
    preferred.length > 0 ? preferred : allSkills.slice(0, coreSkills.length);

  return (
    <section className={cn("scroll-mt-28", className)}>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-3 sm:grid-cols-4">
        {skillsToRender.map((skill) => {
          const icon = getToolIcon(skill.name);
          return (
            // The outer element is the hover target and never moves; only the tile inside
            // lifts, so the cursor can't fall off its edge and start a hover on/off loop.
            <m.div key={skill.name} data-animate="scale" initial="rest" animate="rest" whileHover="hover" className="group" title={skill.description}>
            <m.div
              variants={{ rest: { y: 0, scale: 1 }, hover: { y: -3, scale: 1.02 } }}
              transition={{ duration: D2, ease: EASE }}
              className="relative flex min-h-[92px] flex-col items-center justify-between gap-2 rounded-xl border border-border/60 bg-card/80 px-2.5 py-3 text-center text-micro font-medium text-foreground transition-colors duration-300 cursor-pointer sm:min-h-[104px] sm:px-3 sm:text-xs"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg sm:h-9 sm:w-9">
                <div className="flex h-full w-full items-center justify-center rounded-lg bg-background/30 transition duration-300 group-hover:bg-primary/10">
                  {icon && (
                    <Image
                      src={icon.url}
                      alt={`${skill.name} icon`}
                      width={20}
                      height={20}
                      className="size-4 sm:size-5 grayscale opacity-70 transition duration-300 group-hover:grayscale-0 group-hover:opacity-100 group-hover:drop-shadow-[0_0_16px_rgba(255,255,255,0.22)]"
                    />
                  )}
                </div>
              </div>
              <span className="mt-0.5 line-clamp-2 leading-tight transition-colors duration-300 group-hover:text-primary">
                {skill.name}
              </span>
            </m.div>
            </m.div>
          );
        })}
      </div>
    </section>
  );
}
