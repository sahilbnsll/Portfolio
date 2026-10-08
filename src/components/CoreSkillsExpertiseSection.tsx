"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { m } from "framer-motion";
import skillsData from "@/data/skills.json";
import { getToolIcon } from "@/lib/tool-icons";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Cloud,
  Boxes,
  GitBranch,
  Eye,
  Database,
  Code2,
  Shield,
  Layers,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { ARRIVE, ARRIVED, ARRIVE_TRANSITION, staggerDelay } from "@/lib/motion";

const CORE_SKILL_CATEGORIES = [
  "Cloud & Infrastructure",
  "Infrastructure as Code",
  "CI/CD & Automation",
  "Observability & Monitoring",
  "Data Engineering",
  "Databases",
  "Programming & Scripting",
  "Security & DevSecOps",
] as const;

type CategoryName = (typeof CORE_SKILL_CATEGORIES)[number];

const categoryMeta: Record<
  CategoryName,
  { color: string; Icon: (props: React.SVGAttributes<SVGSVGElement> & { className?: string }) => JSX.Element; key: string }
> = {
  "Cloud & Infrastructure": { color: "#3b82f6", Icon: Cloud as any, key: "cloud" },
  "Infrastructure as Code": { color: "#10b981", Icon: Boxes as any, key: "iac" },
  "CI/CD & Automation": { color: "#22c55e", Icon: GitBranch as any, key: "cicd" },
  "Observability & Monitoring": { color: "#8b5cf6", Icon: Eye as any, key: "obs" },
  "Data Engineering": { color: "#f59e0b", Icon: Layers as any, key: "data-eng" },
  Databases: { color: "#60a5fa", Icon: Database as any, key: "db" },
  "Programming & Scripting": { color: "#f97316", Icon: Code2 as any, key: "code" },
  "Security & DevSecOps": { color: "#ef4444", Icon: Shield as any, key: "sec" },
};

// Static data, so the card list is built once at module load.
const CATEGORIES = skillsData.categories ?? [];
const SKILL_COUNTS = new Map(CATEGORIES.map((c) => [c.name, c.skills.length]));
const ITEMS = CORE_SKILL_CATEGORIES.map((name) => ({
  name,
  count: SKILL_COUNTS.get(name) ?? 0,
  meta: categoryMeta[name],
}));

export default function CoreSkillsExpertiseSection({
  className,
}: {
  className?: string;
}) {
  const items = ITEMS;

  return (
    <section
      id="skills-expertise"
      className={className}
    >
      <SectionHeader title="skills & expertise" description="Technologies and tools I work with, by area." />

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {items.map((item, idx) => {
          const { Icon, color, key } = item.meta;
          const category = CATEGORIES.find((c) => c.name === item.name);
          return (
            <Dialog key={key}>
              <DialogTrigger asChild>
                <m.button
                  initial={ARRIVE}
                  whileInView={ARRIVED}
                  viewport={{ once: true, margin: "-30px" }}
                  transition={{ ...ARRIVE_TRANSITION, delay: staggerDelay(idx) }}
                  className="group relative rounded-xl border border-border/50 bg-card/60 p-3.5 cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  type="button"
                  aria-label={`Show skills: ${item.name}`}
                  style={
                    {
                      ["--skill-color" as any]: color,
                    } as CSSProperties
                  }
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[color:var(--skill-color)]/30 bg-background/30 transition duration-300 group-hover:bg-[color:var(--skill-color)]/20 group-hover:border-[color:var(--skill-color)]/60">
                      <Icon
                        style={{ color: "var(--skill-color)" }}
                        className="size-5 opacity-70 transition duration-300 group-hover:opacity-100 group-hover:drop-shadow-[0_0_14px_rgba(255,255,255,0.22)] group-hover:scale-110"
                        aria-hidden
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-foreground">
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-micro text-muted-foreground">
                        {item.count} skills
                      </div>
                    </div>
                  </div>
                </m.button>
              </DialogTrigger>
              <DialogContent
                style={
                  {
                    ["--skill-color" as any]: color,
                  } as CSSProperties
                }
                className="border-border/60 bg-card/80 max-h-[85vh] overflow-y-auto sm:max-h-[90vh]"
              >
                <DialogHeader>
                  <DialogTitle>{item.name}</DialogTitle>
                  <DialogDescription>
                    {category?.skills.length ?? 0} skills in this lane
                  </DialogDescription>
                </DialogHeader>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(category?.skills ?? []).map((s) => (
                    <div
                      key={s.name}
                      className="rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs text-foreground/90 transition-colors hover:border-[color:var(--skill-color)]/70 hover:bg-[color:var(--skill-color)]/10"
                      title={s.description}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex size-5 items-center justify-center rounded-md border border-[color:var(--skill-color)]/35 bg-[color:var(--skill-color)]/10">
                            {getToolIcon(s.name) ? (
                              <Image
                                src={getToolIcon(s.name)!.url}
                                alt={`${s.name} icon`}
                                width={14}
                                height={14}
                                className="size-3.5 object-contain"
                              />
                            ) : (
                              <span className="text-micro">•</span>
                            )}
                          </span>
                          <span className="truncate font-medium">{s.name}</span>
                        </div>
                        <span className="shrink-0 text-micro text-muted-foreground">
                          {s.level}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted/50">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${s.level}%`,
                            backgroundColor: `var(--skill-color)`,
                          }}
                        />
                      </div>
                      <p className="mt-2 line-clamp-2 text-micro leading-relaxed text-muted-foreground">
                        {s.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-end gap-2">
                  <DialogClose asChild>
                    <button
                      type="button"
                      className="rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-primary/40"
                    >
                      Close
                    </button>
                  </DialogClose>
                  <DialogClose asChild>
                    <button
                      type="button"
                      className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-[filter,transform] duration-quick ease-enter hover:brightness-[0.94] active:scale-[0.97] dark:hover:brightness-110"
                      onClick={() => {
                        document
                          .getElementById("skill-graph")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    >
                      View in graph
                    </button>
                  </DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          );
        })}
      </div>
    </section>
  );
}

