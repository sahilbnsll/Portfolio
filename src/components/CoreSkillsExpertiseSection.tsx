"use client";

import type { CSSProperties } from "react";
import {
  Boxes,
  Cloud,
  Code2,
  Database,
  Eye,
  GitBranch,
  Layers,
  PlusIcon,
  Shield,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import skillsData from "@/data/skills.json";
import { fillerCount, hasJunction, totalCells } from "@/lib/logo-grid";
import { showSkillGraph } from "@/lib/skill-explore";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/icon";
import { SectionHeader } from "@/components/ui/section-header";
import { SkillCloud, type Skill } from "@/components/skills/SkillCloud";
import { SkillTile } from "@/components/skills/SkillTile";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * "skills & expertise": the skill areas as one bordered grid of cells with a "+" where four cells
 * meet and a checkerboard of shading, adapted from a "logo cloud" reference. Each cell is a button:
 *
 * - the area's icon and skill count, its name, its three strongest skills in words,
 * - and a row of the area's own tools as logo tiles (a tile with initials where a tool has no logo,
 *   "+N" for the rest), with an arrow that fills in on hover.
 *
 * A cell opens a dialog whose skills are a logo-cloud grid of their own (`SkillCloud`): pick a skill
 * to see its level, description and, when it is in the skill-dependency graph, a Trace button.
 *
 * Cells come from `skills.json`, every area in it (9 today: 3 x 3 from `lg`, 2 columns from `sm` with
 * an empty cell finishing the last row, 1 column on phones). Colours are theme tokens plus each area's
 * own colour. Hover motion is a tint and a staggered rise of the tiles, only where there is a hover and
 * never under reduced motion.
 */

type Meta = { color: string; Icon: LucideIcon };

// The colour and icon of each area are presentation (brand-like data), kept here and not in the JSON.
const META: Record<string, Meta> = {
  "Cloud & Infrastructure": { color: "#3b82f6", Icon: Cloud },
  "Infrastructure as Code": { color: "#10b981", Icon: Boxes },
  "CI/CD & Automation": { color: "#22c55e", Icon: GitBranch },
  "Observability & Monitoring": { color: "#8b5cf6", Icon: Eye },
  "Data Engineering": { color: "#f59e0b", Icon: Layers },
  Databases: { color: "#60a5fa", Icon: Database },
  "Programming & Scripting": { color: "#f97316", Icon: Code2 },
  "Workflow Automation & AI": { color: "#ec4899", Icon: Workflow },
  "Security & DevSecOps": { color: "#ef4444", Icon: Shield },
};
const FALLBACK: Meta = { color: "#64748b", Icon: Layers };

/** Tiles shown on a cell before "+N". */
const TILES = 3;

// Static data: built once at module load. `level` is optional: a skill with no level sorts last.
const AREAS = (skillsData.categories ?? []).map((category) => ({
  name: category.name,
  skills: [...(category.skills as Skill[])].sort((a, b) => (b.level ?? -1) - (a.level ?? -1)),
  meta: META[category.name] ?? FALLBACK,
}));

const N = AREAS.length;
const FILLERS_SM = fillerCount(N, 2); // empty cells that finish the last row in two columns
const FILLERS_LG = fillerCount(N, 3);

/**
 * The inner borders of cell `i`: a line below unless it is on the last row, a line on the right
 * unless it is on the last column, worked out per layout (1, 2 or 3 columns). The grid's own
 * border closes the outside. Written out as whole class names so Tailwind can find them.
 */
function edges(i: number): string {
  const rows2 = totalCells(N, 2) / 2;
  const rows3 = totalCells(N, 3) / 3;
  return cn(
    i < N - 1 ? "border-b" : "border-b-0",
    Math.floor(i / 2) < rows2 - 1 ? "sm:border-b" : "sm:border-b-0",
    Math.floor(i / 3) < rows3 - 1 ? "lg:border-b" : "lg:border-b-0",
    "border-r-0",
    i % 2 < 1 ? "sm:border-r" : "sm:border-r-0",
    i % 3 < 2 ? "lg:border-r" : "lg:border-r-0",
  );
}

/** Checkerboard shading, per layout, so neighbouring cells always differ. */
function shade(i: number): string {
  const sm = (Math.floor(i / 2) + (i % 2)) % 2;
  const lg = (Math.floor(i / 3) + (i % 3)) % 2;
  return cn(
    i % 2 ? "bg-secondary/45" : "bg-card",
    sm ? "sm:bg-secondary/45" : "sm:bg-card",
    lg ? "lg:bg-secondary/45" : "lg:bg-card",
  );
}

/** The "+" at the bottom-right corner of cell `i` where four cells meet (two- and three-column layouts). */
function Junctions({ i, n = N }: { i: number; n?: number }) {
  return (
    <>
      {hasJunction(i, n, 2) && (
        <PlusIcon aria-hidden="true" strokeWidth={1} className="pointer-events-none absolute -bottom-[11px] -right-[11px] z-10 hidden size-5 text-muted-foreground/70 sm:block lg:hidden" />
      )}
      {hasJunction(i, n, 3) && (
        <PlusIcon aria-hidden="true" strokeWidth={1} className="pointer-events-none absolute -bottom-[11px] -right-[11px] z-10 hidden size-5 text-muted-foreground/70 lg:block" />
      )}
    </>
  );
}

export default function CoreSkillsExpertiseSection({ className }: { className?: string }) {
  return (
    <section id="skills-expertise" className={className}>
      <SectionHeader title="skills & expertise" description="Technologies and tools I work with, by area." />

      <ul className="mt-5 grid grid-cols-1 overflow-hidden rounded-2xl border border-border shadow-e1 sm:grid-cols-2 lg:grid-cols-3">
        {AREAS.map((area, i) => {
          const { color, Icon: Glyph } = area.meta;
          const preview = area.skills.slice(0, 3).map((s) => s.name);
          const more = area.skills.length - preview.length;
          const shown = area.skills.slice(0, TILES);
          const rest = area.skills.length - shown.length;
          return (
            <li key={area.name} className={cn("relative flex border-border", edges(i), shade(i))}>
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Show skills: ${area.name}`}
                    data-slot="skill-card"
                    style={{ "--skill-color": color } as CSSProperties}
                    className="group/skill relative flex min-h-[15rem] w-full flex-col p-6 text-left outline-none transition-colors duration-standard ease-enter focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [@media(hover:hover)]:hover:bg-[color-mix(in_srgb,var(--skill-color)_9%,hsl(var(--card)))] active:bg-[color-mix(in_srgb,var(--skill-color)_13%,hsl(var(--card)))]"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-0.5 opacity-0 transition-opacity duration-standard ease-enter group-focus-visible/skill:opacity-100 [@media(hover:hover)]:group-hover/skill:opacity-100"
                      style={{ backgroundColor: color }}
                    />

                    <span className="flex items-start justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-11 place-items-center rounded-xl border"
                        style={{ color, borderColor: `${color}40`, backgroundColor: `${color}1a` }}
                      >
                        <Glyph className="size-5" />
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card/80 py-0.5 pl-2.5 pr-1.5 font-mono text-micro tabular-nums text-muted-foreground transition-colors duration-standard ease-enter [@media(hover:hover)]:group-hover/skill:border-[color-mix(in_srgb,var(--skill-color)_45%,hsl(var(--border)))] [@media(hover:hover)]:group-hover/skill:text-foreground">
                        {area.skills.length} skills
                        <Icon name="arrow_forward" size={12} className="transition-transform duration-standard ease-enter motion-safe:[@media(hover:hover)]:group-hover/skill:translate-x-0.5" />
                      </span>
                    </span>

                    <span className="mt-5 block text-heading font-semibold leading-tight text-foreground">{area.name}</span>
                    <span className="mt-1.5 line-clamp-2 block text-small leading-snug text-muted-foreground">
                      {preview.join(", ")}
                      {more > 0 ? ` +${more}` : ""}
                    </span>

                    <span className="mt-auto flex items-end pt-6">
                      <span aria-hidden="true" className="flex items-center gap-2">
                        {shown.map((s, k) => (
                          <SkillTile
                            key={s.name}
                            name={s.name}
                            color={color}
                            size="sm"
                            className="transition-transform [transition-duration:450ms] ease-out-strong motion-safe:[@media(hover:hover)]:group-hover/skill:-translate-y-1"
                            // Each tile rises a beat after the one before it.
                            style={{ transitionDelay: `${k * 40}ms` }}
                          />
                        ))}
                        {rest > 0 && (
                          <span className="grid size-10 place-items-center rounded-lg border border-dashed border-border bg-card/70 font-mono text-micro tabular-nums text-muted-foreground">
                            +{rest}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </DialogTrigger>

                <DialogContent
                  style={{ "--skill-color": color } as CSSProperties}
                  className="max-h-[88vh] gap-0 overflow-y-auto border-border bg-card p-0 sm:max-h-[90vh] sm:max-w-2xl"
                >
                  <span aria-hidden="true" className="block h-1 w-full" style={{ backgroundColor: color }} />

                  <DialogHeader className="flex-row items-center gap-3 space-y-0 px-6 pb-4 pt-5 text-left">
                    <span
                      aria-hidden="true"
                      className="grid size-11 shrink-0 place-items-center rounded-xl border"
                      style={{ color, borderColor: `${color}40`, backgroundColor: `${color}1a` }}
                    >
                      <Glyph className="size-5" />
                    </span>
                    <div className="min-w-0 pr-6">
                      <DialogTitle className="text-heading font-semibold leading-tight">{area.name}</DialogTitle>
                      <DialogDescription className="mt-0.5 text-caption">
                        {area.skills.length} skills, strongest first. Pick one for the detail.
                      </DialogDescription>
                    </div>
                  </DialogHeader>

                  <SkillCloud skills={area.skills} color={color} />

                  <div className="flex items-center justify-between gap-2 border-t border-border/60 px-6 py-4">
                    <p className="hidden text-micro text-muted-foreground sm:block">
                      <Icon name="hub" size={12} className="mr-1 inline align-[-1px]" />
                      Trace shows where a skill sits in the dependency graph.
                    </p>
                    <div className="ml-auto flex items-center gap-2">
                      <DialogClose asChild>
                        <Button type="button" variant="outline" size="sm">
                          Close
                        </Button>
                      </DialogClose>
                      <DialogClose asChild>
                        <Button type="button" size="sm" onClick={showSkillGraph}>
                          View in graph
                        </Button>
                      </DialogClose>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              <Junctions i={i} />
            </li>
          );
        })}

        {/* Empty cells that finish the last row in the two- and three-column layouts. */}
        {Array.from({ length: Math.max(FILLERS_SM, FILLERS_LG) }, (_, j) => (
          <li
            key={`filler-${j}`}
            aria-hidden="true"
            className={cn(
              "relative hidden min-h-[15rem] border-border bg-secondary/45",
              j < FILLERS_SM ? "sm:block" : "sm:hidden",
              j < FILLERS_LG ? "lg:block" : "lg:hidden",
            )}
          />
        ))}
      </ul>
    </section>
  );
}
